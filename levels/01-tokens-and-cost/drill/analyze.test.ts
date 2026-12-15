import { test } from "node:test";
import assert from "node:assert/strict";
import {
  loadLogs,
  costByDay,
  requestsByDay,
  cacheHitRateByHour,
  findRegressionStart,
  systemPromptVariantsByHour,
  ATLAS_MEDIUM,
} from "./analyze.ts";

const logs = loadLogs(new URL("./requests.jsonl", import.meta.url));

test("costByDay: matches the invoice", () => {
  const cost = costByDay(logs, ATLAS_MEDIUM);
  assert.deepEqual(Object.keys(cost).sort(), ["2026-12-01", "2026-12-02"]);
  assert.ok(Math.abs(cost["2026-12-01"] - 9.6024882) < 1e-6, `Dec 1: got ${cost["2026-12-01"]}`);
  assert.ok(Math.abs(cost["2026-12-02"] - 17.8246605) < 1e-6, `Dec 2: got ${cost["2026-12-02"]}`);
});

test("requestsByDay: counts requests per day", () => {
  assert.deepEqual(requestsByDay(logs), { "2026-12-01": 1299, "2026-12-02": 1571 });
});

test("traffic growth alone does not explain the spike", () => {
  const cost = costByDay(logs, ATLAS_MEDIUM);
  const reqs = requestsByDay(logs);
  const costGrowth = cost["2026-12-02"] / cost["2026-12-01"];
  const trafficGrowth = reqs["2026-12-02"] / reqs["2026-12-01"];
  assert.ok(
    costGrowth > trafficGrowth * 1.4,
    `cost grew ${costGrowth.toFixed(2)}x, traffic grew ${trafficGrowth.toFixed(2)}x`,
  );
});

test("cacheHitRateByHour: one entry per hour, sorted, between 0 and 1", () => {
  const rates = cacheHitRateByHour(logs);
  assert.equal(rates.length, 47);
  assert.equal(rates[0].hour, "2026-12-01T00");
  assert.ok(rates.every((r, i) => i === 0 || rates[i - 1].hour < r.hour), "not sorted");
  assert.ok(rates.every((r) => r.value >= 0 && r.value <= 1), "rate out of range");
});

test("findRegressionStart: pinpoints the hour things broke", () => {
  assert.equal(findRegressionStart(logs), "2026-12-02T14");
});

test("findRegressionStart: returns null when nothing regresses", () => {
  const healthy = logs.filter((l) => l.ts < "2026-12-02T14");
  assert.equal(findRegressionStart(healthy), null);
});

test("systemPromptVariantsByHour: shows the evidence", () => {
  const variants = systemPromptVariantsByHour(logs);
  const before = variants.filter((v) => v.hour < "2026-12-02T14");
  const after = variants.filter((v) => v.hour >= "2026-12-02T14");
  assert.ok(before.every((v) => v.value === 1), "expected one system prompt before the regression");
  assert.ok(after.every((v) => v.value > 20), "expected many system prompt variants after");
});
