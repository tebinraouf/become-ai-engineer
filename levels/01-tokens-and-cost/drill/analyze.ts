// Drill: The bill spiked. Build the tools to find out why.
//
// Nothing here is implemented yet, apart from loading the logs. That part is free.
// Write each function, run `npm run eval -- 01 drill`, repeat.
// Reuse your requestCost() from Level 1. That's what it's for.

import { readFileSync } from "node:fs";
import type { Pricing } from "../src/cost.ts";

export interface RequestLog {
  /** ISO-8601 timestamp, UTC */
  ts: string;
  requestId: string;
  sessionId: string;
  /** 1-based turn number within the session */
  turn: number;
  model: string;
  /** Hash of the system prompt that was sent */
  systemPromptHash: string;
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  latencyMs: number;
}

/** The price card for atlas-medium, the model in these logs. */
export const ATLAS_MEDIUM: Pricing = { inputPerMTok: 3, cachedInputPerMTok: 0.3, outputPerMTok: 15 };

export function loadLogs(path: string | URL): RequestLog[] {
  return readFileSync(path, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as RequestLog);
}

/** Total USD cost per UTC day. Keys look like "2026-12-01". */
export function costByDay(logs: RequestLog[], pricing: Pricing): Record<string, number> {
  throw new Error("Not implemented");
}

/** Requests per UTC day. Keys look like "2026-12-01". */
export function requestsByDay(logs: RequestLog[]): Record<string, number> {
  throw new Error("Not implemented");
}

export interface HourStat {
  /** UTC hour, like "2026-12-02T14" */
  hour: string;
  value: number;
}

/**
 * Cache hit rate for each UTC hour, sorted by hour:
 * total cached input tokens ÷ total input tokens in that hour.
 */
export function cacheHitRateByHour(logs: RequestLog[]): HourStat[] {
  throw new Error("Not implemented");
}

/**
 * The first hour whose cache hit rate is below `threshold`, coming after at least
 * one hour that was at or above it. Returns null if that never happens.
 */
export function findRegressionStart(logs: RequestLog[], threshold = 0.5): string | null {
  throw new Error("Not implemented");
}

/** How many distinct systemPromptHash values appear in each UTC hour, sorted by hour. */
export function systemPromptVariantsByHour(logs: RequestLog[]): HourStat[] {
  throw new Error("Not implemented");
}
