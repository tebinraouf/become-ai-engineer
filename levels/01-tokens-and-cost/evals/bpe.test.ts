import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mergePair, train, encode, decode, toBytes } from "../src/bpe.ts";

const corpus = readFileSync(new URL("../data/corpus.txt", import.meta.url), "utf8");
const { merges, ids: trainedIds } = train(corpus, 512);

test("mergePair: replaces every occurrence", () => {
  assert.deepEqual(mergePair([1, 2, 3, 1, 2], [1, 2], 256), [256, 3, 256]);
});

test("mergePair: does not overlap matches ([5,5,5] → [X,5])", () => {
  assert.deepEqual(mergePair([5, 5, 5], [5, 5], 256), [256, 5]);
});

test("train: learns merges in the right order on a tiny example", () => {
  // "aaabdaaabac": aa → 256, then (256,a) → 257, then (257,b) → 258
  const { merges } = train("aaabdaaabac", 259);
  assert.deepEqual(merges, [
    [97, 97],
    [256, 97],
    [257, 98],
  ]);
});

test("train: compresses the corpus to under half its byte length", () => {
  const bytes = toBytes(corpus).length;
  assert.ok(
    trainedIds.length < bytes / 2,
    `expected < ${bytes / 2} tokens, got ${trainedIds.length}`,
  );
});

test("encode: matches what training produced for the same text", () => {
  // If encode applies merges in a different order than training did, you get a
  // different (and usually longer) token sequence for the same text.
  assert.deepEqual(encode(corpus, merges), trainedIds);
});

test("round-trip: English", () => {
  const text = "The engineer reads the logs.";
  assert.equal(decode(encode(text, merges), merges), text);
});

test("round-trip: Kurdish Sorani", () => {
  const text = "ژیری دەستکرد لە ٣٠ چرکەدا";
  assert.equal(decode(encode(text, merges), merges), text);
});

test("round-trip: emoji and accents", () => {
  const text = "café 🚀 naïve";
  assert.equal(decode(encode(text, merges), merges), text);
});

test("insight: the same tokenizer costs Kurdish 3x+ more tokens per character", () => {
  const en = "The engineer reads the logs and finds the cause.";
  const ku = "ئەندازیار لۆگەکان دەخوێنێتەوە و هۆکارەکە دەدۆزێتەوە.";
  const enRatio = encode(en, merges).length / [...en].length;
  const kuRatio = encode(ku, merges).length / [...ku].length;
  assert.ok(
    kuRatio > enRatio * 3,
    `tokens/char: English ${enRatio.toFixed(2)}, Kurdish ${kuRatio.toFixed(2)}`,
  );
});
