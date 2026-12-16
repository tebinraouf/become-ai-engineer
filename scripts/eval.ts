// Scores a level: runs its evals, prints a progress bar, and logs the result to scoreboard.md.
// Usage: npm run eval -- 01          (all suites in level 01)
//        npm run eval -- 01 drill    (just the drill)
import { findLevelDir, runSuite, recordScore, suiteExists, SUITES, type Suite } from "./lib/evals.ts";

const [levelArg, suiteArg] = process.argv.slice(2);
if (!levelArg) {
  console.error("Usage: npm run eval -- <level> [suite]\nExample: npm run eval -- 01");
  process.exit(1);
}

const root = process.cwd();
const levelNum = levelArg.padStart(2, "0");
const levelDir = findLevelDir(root, levelNum);
if (!levelDir) {
  console.error(`No level ${levelNum} found in levels/.`);
  process.exit(1);
}

const selected = (suiteArg ? [suiteArg] : SUITES) as Suite[];
const bar = (ratio: number, width = 24) =>
  "█".repeat(Math.round(ratio * width)) + "░".repeat(width - Math.round(ratio * width));

let allPassed = true;
for (const suite of selected) {
  if (!SUITES.includes(suite) || !suiteExists(levelDir, suite)) {
    console.error(`Suite "${suite}" not found for level ${levelNum}.`);
    process.exit(1);
  }
  const r = await runSuite(levelDir, suite);
  const ratio = r.total ? r.pass / r.total : 0;
  if (ratio < 1 || r.loadError) allPassed = false;

  console.log(`\nLevel ${levelNum} · ${suite}`);
  if (r.loadError) console.log(`  ⚠ could not load: ${r.loadError}`);
  console.log(`${bar(ratio)}  ${r.pass}/${r.total}  (${Math.round(ratio * 100)}%)`);
  for (const t of r.tests.filter((t) => !t.ok)) console.log(`  ✗ ${t.name}`);
  recordScore(root, levelNum, r);
}

console.log(
  allPassed
    ? "\n✅ All green. Next: answer explain-back.md, then ship it."
    : `\nKeep going. Run \`npm run eval -- ${levelNum}\` again after each change, or try \`npm run studio\`.`,
);
process.exit(allPassed ? 0 : 1);
