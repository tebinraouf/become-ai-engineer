import { test } from "node:test";
import assert from "node:assert/strict";
import { requestCost, conversationCost, type Pricing } from "../src/cost.ts";

// A made-up model. Real prices change, so look them up when it matters.
const pricing: Pricing = { inputPerMTok: 3, cachedInputPerMTok: 0.3, outputPerMTok: 15 };

const close = (actual: number, expected: number, msg?: string) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, msg ?? `expected ${expected}, got ${actual}`);

test("requestCost: prices are per MILLION tokens", () => {
  close(requestCost({ inputTokens: 1_000_000, cachedInputTokens: 0, outputTokens: 0 }, pricing), 3);
  close(requestCost({ inputTokens: 0, cachedInputTokens: 0, outputTokens: 1_000_000 }, pricing), 15);
});

test("requestCost: cached tokens are part of inputTokens, not extra", () => {
  // 10k input, of which 8k came from cache: 2k at $3/M + 8k at $0.30/M
  const cost = requestCost({ inputTokens: 10_000, cachedInputTokens: 8_000, outputTokens: 0 }, pricing);
  close(cost, (2_000 * 3 + 8_000 * 0.3) / 1_000_000);
});

test("requestCost: rejects more cached tokens than input tokens", () => {
  assert.throws(() =>
    requestCost({ inputTokens: 100, cachedInputTokens: 200, outputTokens: 0 }, pricing),
  );
});

const shape = {
  systemTokens: 1_000,
  userTokensPerTurn: 100,
  assistantTokensPerTurn: 300,
  turns: 10,
  promptCaching: false,
};

test("conversationCost: every turn resends the whole history", () => {
  const { perTurn } = conversationCost(shape, pricing);
  // turn k sends: system + (k-1) earlier user/assistant pairs + the new user message
  perTurn.forEach((u, i) => {
    assert.equal(u.inputTokens, 1_000 + i * (100 + 300) + 100, `turn ${i + 1}`);
  });
});

test("conversationCost: total input tokens for 10 turns", () => {
  assert.equal(conversationCost(shape, pricing).totalInputTokens, 29_000);
});

test("conversationCost: doubling the turns MORE than doubles the cost", () => {
  const ten = conversationCost(shape, pricing).totalCost;
  const twenty = conversationCost({ ...shape, turns: 20 }, pricing).totalCost;
  assert.ok(twenty > ten * 2.2, `10 turns: $${ten.toFixed(4)}, 20 turns: $${twenty.toFixed(4)}`);
});

test("conversationCost: with caching, everything but the new message is a cache hit", () => {
  const { perTurn } = conversationCost({ ...shape, promptCaching: true }, pricing);
  assert.equal(perTurn[0].cachedInputTokens, 0, "turn 1 has nothing cached yet");
  perTurn.slice(1).forEach((u, i) => {
    assert.equal(u.cachedInputTokens, u.inputTokens - 100, `turn ${i + 2}`);
  });
});

test("conversationCost: caching cuts a 20-turn chat's cost by more than 40%", () => {
  const long = { ...shape, turns: 20 };
  const without = conversationCost(long, pricing).totalCost;
  const withCache = conversationCost({ ...long, promptCaching: true }, pricing).totalCost;
  assert.ok(withCache < without * 0.6, `without: $${without.toFixed(4)}, with: $${withCache.toFixed(4)}`);
});
