// Shared eval runner used by `npm run eval` and the studio.
import { run } from "node:test";
import { readdirSync, existsSync, appendFileSync } from "node:fs";
import { join, relative } from "node:path";

export type Suite = "core" | "drill";
export const SUITES: Suite[] = ["core", "drill"];

export interface TestResult {
  name: string;
  ok: boolean;
  /** Failure message, if any */
  message?: string;
}

export interface SuiteResult {
  suite: Suite;
  tests: TestResult[];
  pass: number;
  total: number;
  /** A file that failed to load (syntax error, bad import) */
  loadError?: string;
}

export function findLevelDir(root: string, level: string): string | undefined {
  const num = level.padStart(2, "0");
  const dir = readdirSync(join(root, "levels")).find((d) => d.startsWith(`${num}-`));
  return dir ? join(root, "levels", dir) : undefined;
}

export function suiteDir(levelDir: string, suite: Suite): string {
  return join(levelDir, suite === "core" ? "evals" : "drill");
}

export function suiteExists(levelDir: string, suite: Suite): boolean {
  const dir = suiteDir(levelDir, suite);
  return existsSync(dir) && readdirSync(dir).some((f) => f.endsWith(".test.ts"));
}

/** Runs one suite in child processes, so every run sees the latest code. */
export function runSuite(levelDir: string, suite: Suite): Promise<SuiteResult> {
  const dir = suiteDir(levelDir, suite);
  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".test.ts"))
    .map((f) => join(dir, f));

  return new Promise((resolve) => {
    const tests: TestResult[] = [];
    let loadError: string | undefined;
    const stream = run({ files });

    stream.on("test:pass", (d) => {
      if (d.details?.type === "suite") return;
      tests.push({ name: d.name, ok: true });
    });
    stream.on("test:fail", (d) => {
      if (d.details?.type === "suite") return;
      const err = d.details?.error as { cause?: { message?: string }; message?: string } | undefined;
      const message = String(err?.cause?.message ?? err?.message ?? "failed").trim();
      // A failure named after the file itself means the file couldn't run at all.
      if (files.some((f) => d.name === f || f.endsWith(d.name))) {
        loadError = `${relative(process.cwd(), d.name)}: ${message}`;
        return;
      }
      tests.push({ name: d.name, ok: false, message });
    });
    stream.on("end", () => {
      const pass = tests.filter((t) => t.ok).length;
      resolve({ suite, tests, pass, total: tests.length, loadError });
    });
    stream.resume();
  });
}

export function recordScore(root: string, level: string, r: SuiteResult): void {
  const date = new Date().toISOString().slice(0, 10);
  const pct = r.total ? Math.round((r.pass / r.total) * 100) : 0;
  appendFileSync(
    join(root, "scoreboard.md"),
    `| ${date} | ${level.padStart(2, "0")} | ${r.suite} | ${r.pass}/${r.total} | ${pct}% | ${pct === 100 ? "clean" : ""} |\n`,
  );
}
