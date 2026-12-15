// Scores a level: runs its evals, prints a progress bar, and logs the result to scoreboard.md.
// Usage: npm run eval -- 01          (all suites in level 01)
//        npm run eval -- 01 drill    (just the drill)
import { spawnSync } from "node:child_process";
import { appendFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const [levelArg, suiteArg] = process.argv.slice(2);
if (!levelArg) {
  console.error("Usage: npm run eval -- <level> [suite]\nExample: npm run eval -- 01");
  process.exit(1);
}

const levelNum = levelArg.padStart(2, "0");
const levelDir = readdirSync("levels").find((d) => d.startsWith(`${levelNum}-`));
if (!levelDir) {
  console.error(`No level ${levelNum} found in levels/.`);
  process.exit(1);
}

const suites: Record<string, string> = {
  core: join("levels", levelDir, "evals"),
  drill: join("levels", levelDir, "drill"),
};

const selected = suiteArg ? [suiteArg] : Object.keys(suites);

function bar(ratio: number, width = 24): string {
  const filled = Math.round(ratio * width);
  return "█".repeat(filled) + "░".repeat(width - filled);
}

let allPassed = true;

for (const name of selected) {
  const dir = suites[name];
  if (!dir || !existsSync(dir)) {
    console.error(`Suite "${name}" not found for level ${levelNum}.`);
    process.exit(1);
  }

  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".test.ts"))
    .map((f) => join(dir, f));

  const run = spawnSync(process.execPath, ["--test", "--test-reporter=tap", ...files], {
    encoding: "utf8",
  });
  const out = run.stdout + run.stderr;

  const pass = Number(out.match(/^# pass (\d+)/m)?.[1] ?? 0);
  const fail = Number(out.match(/^# fail (\d+)/m)?.[1] ?? 0);
  const total = pass + fail;
  const ratio = total ? pass / total : 0;
  if (ratio < 1) allPassed = false;

  // Show failing test names, so the learner knows where to look.
  const failing = [...out.matchAll(/^\s*not ok \d+ - (.+)$/gm)]
    .map((m) => m[1])
    .filter((n) => !files.some((f) => f.endsWith(n)));

  console.log(`\nLevel ${levelNum} · ${name}`);
  console.log(`${bar(ratio)}  ${pass}/${total}  (${Math.round(ratio * 100)}%)`);
  for (const n of failing) console.log(`  ✗ ${n}`);

  const date = new Date().toISOString().slice(0, 10);
  appendFileSync(
    "scoreboard.md",
    `| ${date} | ${levelNum} | ${name} | ${pass}/${total} | ${Math.round(ratio * 100)}% | ${ratio === 1 ? "clean" : ""} |\n`,
  );
}

console.log(
  allPassed
    ? "\n✅ All green. Next: answer explain-back.md, then ship it."
    : "\nKeep going. Run `npm run eval -- " + levelNum + "` again after each change.",
);
process.exit(allPassed ? 0 : 1);
