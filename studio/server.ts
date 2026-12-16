// Become an AI Engineer: Studio
// A local, zero-dependency web app: live evals as you edit, hints, explain-back, drills, and a tutor.
// Run: npm run studio  →  http://localhost:4242
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { rmSync } from "node:fs";
import { readFileSync, writeFileSync, existsSync, readdirSync, watch } from "node:fs";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import {
  findLevelDir,
  runSuite,
  recordScore,
  suiteExists,
  SUITES,
  type Suite,
  type SuiteResult,
} from "../scripts/lib/evals.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT ?? 4242);
const PROGRESS_FILE = join(ROOT, "progress.json");
const TUTOR_MODEL = process.env.TUTOR_MODEL ?? "claude-sonnet-5-5";

// ---------- progress ----------

interface LevelProgress {
  hints: Record<string, number>; // topic → highest tier revealed
  assisted: boolean;
  drillStartedAt: string | null;
  completed: Partial<Record<Suite, string>>; // suite → date first 100%
}
interface Progress {
  xp: number;
  days: string[];
  passedEver: Record<string, string>; // "01/core/<test name>" → date
  levels: Record<string, LevelProgress>;
}

function loadProgress(): Progress {
  if (!existsSync(PROGRESS_FILE)) return { xp: 0, days: [], passedEver: {}, levels: {} };
  return JSON.parse(readFileSync(PROGRESS_FILE, "utf8"));
}
function saveProgress(p: Progress): void {
  writeFileSync(PROGRESS_FILE, JSON.stringify(p, null, 2) + "\n");
}
function levelProgress(p: Progress, id: string): LevelProgress {
  return (p.levels[id] ??= { hints: {}, assisted: false, drillStartedAt: null, completed: {} });
}
const today = () => new Date().toISOString().slice(0, 10);

/** Award XP for newly passing tests and newly completed suites. Returns what was gained. */
function award(id: string, r: SuiteResult, giveXp = true): { xp: number; newlyPassed: string[]; completed: boolean } {
  const p = loadProgress();
  const lp = levelProgress(p, id);
  let xp = 0;
  const newlyPassed: string[] = [];
  for (const t of r.tests) {
    const key = `${id}/${r.suite}/${t.name}`;
    if (t.ok && !p.passedEver[key]) {
      p.passedEver[key] = today();
      if (giveXp) {
        newlyPassed.push(t.name);
        xp += 10;
      }
    }
  }
  let completed = false;
  if (r.total > 0 && r.pass === r.total && !r.loadError && !lp.completed[r.suite]) {
    lp.completed[r.suite] = today();
    completed = true;
    if (giveXp) xp += 50;
  }
  p.xp += xp;
  if (giveXp && !p.days.includes(today())) p.days.push(today());
  saveProgress(p);
  return { xp, newlyPassed, completed };
}

function streak(days: string[]): number {
  const set = new Set(days);
  let n = 0;
  const d = new Date();
  // Today not practiced yet doesn't break the streak.
  if (!set.has(d.toISOString().slice(0, 10))) d.setUTCDate(d.getUTCDate() - 1);
  while (set.has(d.toISOString().slice(0, 10))) {
    n++;
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return n;
}

// ---------- level content ----------

interface Hint { tier: number; body: string }
interface HintTopic { topic: string; hints: Hint[] }

function parseHints(md: string): HintTopic[] {
  const topics: HintTopic[] = [];
  for (const section of md.split(/^## /m).slice(1)) {
    const [title, ...rest] = section.split("\n");
    const body = rest.join("\n");
    const hints = [...body.matchAll(/<summary>Tier (\d)<\/summary>([\s\S]*?)<\/details>/g)].map((m) => ({
      tier: Number(m[1]),
      body: m[2].trim(),
    }));
    topics.push({ topic: title.trim(), hints });
  }
  return topics;
}

const read = (path: string) => (existsSync(path) ? readFileSync(path, "utf8") : null);

/** Files the learner edits and the studio may show or save. */
const EDITABLE: Record<string, string> = {
  "explain-back": "explain-back.md",
  postmortem: "drill/POSTMORTEM.md",
};

function levelInfo(id: string) {
  const dir = findLevelDir(ROOT, id);
  if (!dir) return null;
  const p = loadProgress();
  const lp = levelProgress(p, id);
  const hintsMd = read(join(dir, "hints.md")) ?? "";
  const topics = parseHints(hintsMd).map((t) => {
    const revealed = lp.hints[t.topic] ?? -1;
    // Only send the hints the learner has unlocked. No peeking via dev tools.
    return {
      topic: t.topic,
      tiers: t.hints.map((h) => h.tier),
      revealed: t.hints.filter((h) => h.tier <= revealed),
    };
  });
  return {
    id,
    dir: basename(dir),
    readme: read(join(dir, "README.md")),
    drillReadme: read(join(dir, "drill/README.md")),
    explainBack: read(join(dir, EDITABLE["explain-back"])),
    postmortem: read(join(dir, EDITABLE.postmortem)),
    hints: topics,
    suites: SUITES.filter((s) => suiteExists(dir, s)),
    progress: lp,
  };
}

/** Code files the learner works on: src/*.ts and the drill's analyze.ts. Paths are relative to the level. */
function codeFiles(dir: string): string[] {
  const files: string[] = [];
  const srcDir = join(dir, "src");
  if (existsSync(srcDir)) {
    for (const f of readdirSync(srcDir).sort()) if (f.endsWith(".ts") && !f.endsWith(".test.ts")) files.push(`src/${f}`);
  }
  if (existsSync(join(dir, "drill/analyze.ts"))) files.push("drill/analyze.ts");
  return files;
}

function learnerCode(dir: string): string {
  return codeFiles(dir).map((f) => `--- ${f} ---\n${readFileSync(join(dir, f), "utf8")}`).join("\n\n");
}

/** Run a snippet with the level's modules pre-imported, in a child process with a timeout. */
function runScratch(dir: string, code: string): Promise<{ output: string; ok: boolean; ms: number }> {
  const imports = codeFiles(dir)
    .map((f) => `import * as ${f.split("/").pop()!.replace(/\.ts$/, "").replace(/\W/g, "_")} from ${JSON.stringify(pathToFileURL(join(dir, f)).href)};`)
    .join("\n");
  const file = join(tmpdir(), `bae-scratch-${process.pid}-${Date.now()}.ts`);
  writeFileSync(file, `${imports}\nconst LEVEL_DIR = ${JSON.stringify(dir)};\n${code}\n`);
  const started = Date.now();
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [file], { cwd: dir });
    let output = "";
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (output += d));
    const timer = setTimeout(() => {
      child.kill();
      output += "\n⏱ Stopped after 5 seconds.";
    }, 5000);
    child.on("close", (exitCode) => {
      clearTimeout(timer);
      rmSync(file, { force: true });
      resolve({
        output: output.replaceAll(pathToFileURL(file).href, "scratch.ts").replaceAll(file, "scratch.ts").slice(0, 20_000),
        ok: exitCode === 0,
        ms: Date.now() - started,
      });
    });
  });
}

// ---------- live results (SSE) ----------

const clients = new Set<ServerResponse>();
const lastResults = new Map<string, SuiteResult>(); // "01/core" → result
const running = new Map<string, Promise<SuiteResult>>();

function broadcast(event: object): void {
  const data = `data: ${JSON.stringify(event)}\n\n`;
  for (const c of clients) c.write(data);
}

async function evaluate(id: string, suite: Suite, record = false, warmup = false) {
  const dir = findLevelDir(ROOT, id)!;
  const key = `${id}/${suite}`;
  broadcast({ type: "running", level: id, suite });
  // Coalesce: if a run is already going, wait for it and then run once more.
  const prev = running.get(key);
  if (prev) await prev.catch(() => {});
  const job = runSuite(dir, suite);
  running.set(key, job);
  const result = await job;
  running.delete(key);

  const before = lastResults.get(key);
  lastResults.set(key, result);
  const gained = award(id, result, !warmup);
  if (record) recordScore(ROOT, id, result);
  const flipped = before
    ? result.tests.filter((t) => t.ok && before.tests.find((b) => b.name === t.name && !b.ok)).map((t) => t.name)
    : [];
  broadcast({ type: "results", level: id, suite, result, gained, flipped });
  return result;
}

// Watch learner code. Any save re-runs the right suite.
const timers = new Map<string, NodeJS.Timeout>();
watch(join(ROOT, "levels"), { recursive: true }, (_event, file) => {
  if (!file || !file.endsWith(".ts") || file.endsWith(".test.ts")) return;
  const m = file.match(/^(\d\d)-[^/\\]+[/\\](src|drill)[/\\]/);
  if (!m) return;
  const [, id, area] = m;
  const suites: Suite[] = area === "src" ? ["core", "drill"] : ["drill"];
  for (const suite of suites) {
    const key = `${id}/${suite}`;
    clearTimeout(timers.get(key));
    timers.set(
      key,
      setTimeout(() => {
        broadcast({ type: "changed", level: id, file });
        evaluate(id, suite).catch((e) => console.error(e));
      }, 250),
    );
  }
});

// ---------- tutor ----------

async function tutor(req: IncomingMessage, res: ServerResponse, id: string) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    return json(res, 400, {
      error:
        "No ANTHROPIC_API_KEY set. Restart the studio with the key in your environment, or open this repo in Claude Code to use the tutor there.",
    });
  }
  const { messages } = JSON.parse(await body(req)) as { messages: { role: string; content: string }[] };
  const dir = findLevelDir(ROOT, id)!;
  const info = levelInfo(id)!;
  const results = SUITES.map((s) => lastResults.get(`${id}/${s}`))
    .filter(Boolean)
    .map((r) => `${r!.suite}: ${r!.pass}/${r!.total}\n` + r!.tests.map((t) => `  ${t.ok ? "✓" : "✗"} ${t.name}${t.ok ? "" : ` → ${t.message}`}`).join("\n"))
    .join("\n\n");
  const hintState = info.hints.map((h) => `${h.topic}: highest tier revealed ${h.revealed.at(-1)?.tier ?? "none"}`).join("\n");

  const system = [
    readFileSync(join(ROOT, "AGENTS.md"), "utf8"),
    "## Studio rules",
    "You are inside the Studio chat panel, not a coding agent. You cannot edit files.",
    "Whenever you give a tier 3 or tier 4 hint, start that message with the exact tag [TIER 3] or [TIER 4]. The Studio uses it to mark the level assisted. Never omit it.",
    "Keep replies short: this is a side panel.",
    `## Level ${id} README\n${info.readme}`,
    `## Latest eval results\n${results || "(not run yet)"}`,
    `## Hints already revealed in the Studio\n${hintState}`,
    `## Learner's current code\n${learnerCode(dir)}`,
  ].join("\n\n");

  const upstream = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${key}`,
      "anthropic-version": "2026-10-21",
    },
    body: JSON.stringify({ model: TUTOR_MODEL, max_tokens: 1024, system, messages, stream: true }),
  });
  if (!upstream.ok || !upstream.body) {
    return json(res, 502, { error: `Tutor request failed (${upstream.status}): ${await upstream.text()}` });
  }

  res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-cache" });
  const decoder = new TextDecoder();
  let buffer = "";
  for await (const chunk of upstream.body) {
    buffer += decoder.decode(chunk, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop()!;
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      try {
        const ev = JSON.parse(line.slice(6));
        if (ev.type === "content_block_delta" && ev.delta?.type === "text_delta") res.write(ev.delta.text);
      } catch {
        /* ignore keep-alives */
      }
    }
  }
  res.end();
}

// ---------- http ----------

function json(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(data));
}
function body(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let s = "";
    req.on("data", (c) => (s += c));
    req.on("end", () => resolve(s));
    req.on("error", reject);
  });
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", "http://localhost");
    const parts = url.pathname.split("/").filter(Boolean);

    if (url.pathname === "/" || url.pathname === "/index.html") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      return res.end(readFileSync(join(ROOT, "studio/index.html")));
    }

    if (url.pathname === "/vendor/codemirror.js") {
      res.writeHead(200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "max-age=86400" });
      return res.end(readFileSync(join(ROOT, "studio/vendor/codemirror.js")));
    }

    if (url.pathname === "/api/events") {
      res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive" });
      res.write(`data: ${JSON.stringify({ type: "hello" })}\n\n`);
      clients.add(res);
      req.on("close", () => clients.delete(res));
      return;
    }

    if (url.pathname === "/api/overview") {
      const p = loadProgress();
      const curriculum = JSON.parse(readFileSync(join(ROOT, "curriculum.json"), "utf8")) as { id: string }[];
      const levels = curriculum.map((l) => ({
        ...l,
        ready: !!findLevelDir(ROOT, l.id),
        progress: p.levels[l.id] ?? null,
        results: Object.fromEntries(SUITES.map((s) => [s, lastResults.get(`${l.id}/${s}`) ?? null])),
      }));
      return json(res, 200, {
        xp: p.xp,
        streak: streak(p.days),
        tutorAvailable: !!process.env.ANTHROPIC_API_KEY,
        levels,
        scoreboard: read(join(ROOT, "scoreboard.md")),
      });
    }

    // /api/level/:id/...
    if (parts[0] === "api" && parts[1] === "level" && /^\d\d$/.test(parts[2] ?? "")) {
      const id = parts[2];
      const dir = findLevelDir(ROOT, id);
      if (!dir) return json(res, 404, { error: "No such level" });
      const action = parts[3];

      if (!action && req.method === "GET") return json(res, 200, levelInfo(id));

      if (action === "eval" && req.method === "POST") {
        const suite = parts[4] as Suite;
        if (!SUITES.includes(suite) || !suiteExists(dir, suite)) return json(res, 404, { error: "No such suite" });
        return json(res, 200, await evaluate(id, suite, url.searchParams.get("record") === "1"));
      }

      if (action === "file" && EDITABLE[parts[4]]) {
        const path = join(dir, EDITABLE[parts[4]]);
        if (req.method === "GET") return json(res, 200, { content: read(path) });
        if (req.method === "PUT") {
          const { content } = JSON.parse(await body(req));
          if (typeof content !== "string") return json(res, 400, { error: "content must be a string" });
          writeFileSync(path, content);
          return json(res, 200, { ok: true });
        }
      }

      if (action === "code") {
        const files = codeFiles(dir);
        if (req.method === "GET") {
          return json(res, 200, { files: files.map((path) => ({ path, content: readFileSync(join(dir, path), "utf8") })) });
        }
        if (req.method === "PUT") {
          const { path, content } = JSON.parse(await body(req));
          if (!files.includes(path)) return json(res, 403, { error: "Not an editable file" });
          if (typeof content !== "string") return json(res, 400, { error: "content must be a string" });
          writeFileSync(join(dir, path), content); // the watcher re-runs the evals
          return json(res, 200, { ok: true });
        }
      }

      if (action === "scratch" && req.method === "POST") {
        const { code } = JSON.parse(await body(req));
        if (typeof code !== "string") return json(res, 400, { error: "code must be a string" });
        return json(res, 200, await runScratch(dir, code));
      }

      if (action === "hint" && req.method === "POST") {
        const { topic } = JSON.parse(await body(req));
        const topicInfo = parseHints(read(join(dir, "hints.md")) ?? "").find((t) => t.topic === topic);
        if (!topicInfo) return json(res, 404, { error: "No such hint topic" });
        const p = loadProgress();
        const lp = levelProgress(p, id);
        const current = lp.hints[topic] ?? -1;
        const next = topicInfo.hints.find((h) => h.tier > current);
        if (!next) return json(res, 400, { error: "All hints revealed" });
        lp.hints[topic] = next.tier;
        if (next.tier >= 3) lp.assisted = true;
        saveProgress(p);
        return json(res, 200, next);
      }

      if (action === "assisted" && req.method === "POST") {
        const p = loadProgress();
        levelProgress(p, id).assisted = true;
        saveProgress(p);
        return json(res, 200, { ok: true });
      }

      if (action === "drill-timer" && req.method === "POST") {
        const { reset } = JSON.parse((await body(req)) || "{}");
        const p = loadProgress();
        const lp = levelProgress(p, id);
        lp.drillStartedAt = reset ? null : (lp.drillStartedAt ?? new Date().toISOString());
        saveProgress(p);
        return json(res, 200, { drillStartedAt: lp.drillStartedAt });
      }

      if (action === "tutor" && req.method === "POST") return await tutor(req, res, id);
    }

    json(res, 404, { error: "Not found" });
  } catch (e) {
    console.error(e);
    if (!res.headersSent) json(res, 500, { error: String(e) });
    else res.end();
  }
});

server.listen(PORT, "127.0.0.1", async () => {
  console.log(`\n  Studio running → http://localhost:${PORT}`);
  console.log(`  Edit your code in any editor. Evals re-run on every save.`);
  console.log(`  Tutor: ${process.env.ANTHROPIC_API_KEY ? `on (${TUTOR_MODEL})` : "off (set ANTHROPIC_API_KEY to enable)"}\n`);
  // Warm up: run every ready level once so the board isn't empty.
  for (const dir of readdirSync(join(ROOT, "levels"))) {
    const id = dir.slice(0, 2);
    for (const s of SUITES) if (suiteExists(join(ROOT, "levels", dir), s)) await evaluate(id, s, false, true).catch(() => {});
  }
});
