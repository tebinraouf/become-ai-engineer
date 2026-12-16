// Review data for a level: where each failing eval points, why, and AI fix suggestions.
// Also runs a suggestion in a sandbox copy of the level, so you see its real effect.
import { readFileSync, existsSync, cpSync, rmSync, writeFileSync, mkdtempSync } from "node:fs";
import { join, basename } from "node:path";
import { tmpdir } from "node:os";
import { runSuite, suiteExists, type SuiteResult } from "./evals.ts";

export interface Edit {
  pattern: string;
  flags?: string;
  replace: string;
}
export interface Suggestion {
  id: string;
  says: string;
  edits: Edit[] | "same-as-fix";
  verdict: "accept" | "reject";
  reason: string;
}
export interface Bug {
  id: string;
  file: string;
  fn: string;
  lines: string[];
  firstLineOnly?: boolean;
  tests: string[];
  todo?: boolean;
  why?: string;
  fix?: string;
  edits?: Edit[];
  suggestions?: Suggestion[];
}

export function loadReview(levelDir: string): Bug[] {
  const path = join(levelDir, "review.json");
  if (!existsSync(path)) return [];
  return (JSON.parse(readFileSync(path, "utf8")) as { bugs: Bug[] }).bugs;
}

export function suggestionEdits(bug: Bug, s: Suggestion): Edit[] {
  return s.edits === "same-as-fix" ? (bug.edits ?? []) : s.edits;
}

/** Apply regex edits. Returns null if any pattern doesn't match (the code changed). */
export function applyEdits(content: string, edits: Edit[]): string | null {
  for (const e of edits) {
    const re = new RegExp(e.pattern, e.flags ?? "");
    if (!re.test(content)) return null;
    content = content.replace(new RegExp(e.pattern, e.flags ?? ""), e.replace);
  }
  return content;
}

export interface SandboxResult {
  applied: boolean;
  core?: SuiteResult;
  /** Other bugs whose reference fix couldn't be applied (probably already fixed by you) */
  skipped: string[];
}

/**
 * Copy the level, apply the reference fix for every OTHER bug (so only this change matters),
 * then apply `edits` for the target bug (or nothing), and run the core evals.
 */
export async function sandbox(levelDir: string, targetBugId: string, edits: Edit[] | null): Promise<SandboxResult> {
  const bugs = loadReview(levelDir);
  const root = mkdtempSync(join(tmpdir(), "bae-sandbox-"));
  const dir = join(root, basename(levelDir));
  try {
    cpSync(levelDir, dir, { recursive: true });
    const skipped: string[] = [];
    for (const b of bugs) {
      if (b.todo || b.id === targetBugId || !b.edits) continue;
      const path = join(dir, b.file);
      const next = applyEdits(readFileSync(path, "utf8"), b.edits);
      if (next === null) skipped.push(b.id);
      else writeFileSync(path, next);
    }
    if (edits) {
      const target = bugs.find((b) => b.id === targetBugId)!;
      const path = join(dir, target.file);
      const next = applyEdits(readFileSync(path, "utf8"), edits);
      if (next === null) return { applied: false, skipped };
      writeFileSync(path, next);
    }
    const core = suiteExists(dir, "core") ? await runSuite(dir, "core") : undefined;
    return { applied: true, core, skipped };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
