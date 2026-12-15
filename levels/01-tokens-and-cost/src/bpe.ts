// Byte-level Byte Pair Encoding (BPE), built from scratch.
//
// This file *almost* works. The evals in ../evals/bpe.test.ts say where it doesn't.
// Don't rewrite it from zero. Find the bugs and fix them. Each one is a
// mistake real tokenizer code has shipped with.

/** A merge rule: the pair [left, right] becomes token id 256 + (index in merges). */
export type Merge = [number, number];

export interface TrainResult {
  /** Merge rules in the order they were learned. Index = rank. */
  merges: Merge[];
  /** The training text, encoded with the merges as they were learned. */
  ids: number[];
}

/** Text → UTF-8 bytes. Every byte (0–255) is a starting token. */
export function toBytes(text: string): number[] {
  return Array.from(new TextEncoder().encode(text));
}

/**
 * Count every adjacent pair. Overlaps count: [5, 5, 5] has the pair (5,5) twice.
 * Keys are "left,right". The Map keeps first-seen order, and train() relies on that
 * to break ties.
 */
export function countPairs(ids: number[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (let i = 0; i < ids.length - 1; i++) {
    const key = `${ids[i]},${ids[i + 1]}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

/**
 * Replace every occurrence of `pair` with `newId`, scanning left to right
 * without overlaps: merging (5,5) in [5, 5, 5] gives [newId, 5].
 */
export function mergePair(ids: number[], pair: Merge, newId: number): number[] {
  const out: number[] = [];
  let i = 0;
  while (i < ids.length) {
    if (i < ids.length - 1 && ids[i] === pair[0] && ids[i + 1] === pair[1]) {
      out.push(newId);
      i += 1;
    } else {
      out.push(ids[i]);
      i += 1;
    }
  }
  return out;
}

/**
 * Learn merges until the vocabulary has `vocabSize` tokens (256 bytes + merges).
 * Each round merges the most frequent pair. Ties go to the pair seen first.
 * Stops early if no pair appears at least twice.
 */
export function train(text: string, vocabSize: number): TrainResult {
  if (vocabSize < 256) throw new Error("vocabSize must be at least 256");

  let ids = toBytes(text);
  const merges: Merge[] = [];

  while (256 + merges.length < vocabSize) {
    const counts = countPairs(ids);
    let best: string | undefined;
    let bestCount = 0;
    for (const [key, count] of counts) {
      if (count > bestCount) {
        best = key;
        bestCount = count;
      }
    }
    if (!best || bestCount < 2) break;

    const pair = best.split(",").map(Number) as Merge;
    const newId = 256 + merges.length;
    ids = mergePair(ids, pair, newId);
    merges.push(pair);
  }

  return { merges, ids };
}

/**
 * Encode new text with learned merges.
 * Must produce exactly the ids that training produced for the same text.
 */
export function encode(text: string, merges: Merge[]): number[] {
  let ids = toBytes(text);
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < ids.length - 1; i++) {
      const rank = merges.findIndex(([a, b]) => a === ids[i] && b === ids[i + 1]);
      if (rank !== -1) {
        ids = mergePair(ids, merges[rank], 256 + rank);
        changed = true;
        break;
      }
    }
  }
  return ids;
}

/** Map each token id to the bytes it stands for. */
export function buildVocab(merges: Merge[]): Map<number, number[]> {
  const vocab = new Map<number, number[]>();
  for (let b = 0; b < 256; b++) vocab.set(b, [b]);
  merges.forEach(([a, b], rank) => {
    vocab.set(256 + rank, [...vocab.get(a)!, ...vocab.get(b)!]);
  });
  return vocab;
}

/** Token ids → text. Must round-trip any string, in any language. */
export function decode(ids: number[], merges: Merge[]): string {
  const vocab = buildVocab(merges);
  const bytes = ids.flatMap((id) => {
    const piece = vocab.get(id);
    if (!piece) throw new Error(`Unknown token id ${id}`);
    return piece;
  });
  return bytes.map((b) => String.fromCharCode(b)).join("");
}
