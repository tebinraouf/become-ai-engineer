# Level 01 · Tokens & cost

> Models don't read words, they read tokens, and you pay per token. An engineer who understands tokens can predict cost, latency and failure before sending a single request.

## Mission

You've joined a team running a support assistant. Before they trust you with the product, they need you to understand the two things every AI bill comes down to: **how text becomes tokens** and **how tokens become dollars**.

Both modules in `src/` were written by someone who left. They *almost* work.

## 1 · Predict (5 min)

Before running anything, write your answers in `explain-back.md` under **Predictions**:

1. A tokenizer trained on English text gets a sentence in Kurdish. More tokens per character, fewer, or about the same? By how much?
2. A 20-turn chat vs. a 10-turn chat with the same message sizes. How much more does the 20-turn chat cost: 2×, less, or more?
3. What fraction of a long chat's input tokens could prompt caching serve?

## 2 · Fix

```bash
npm run eval -- 01 core
```

| File | What it does | Evals |
|---|---|---|
| `src/bpe.ts` | Byte-level BPE tokenizer: train, encode, decode | `evals/bpe.test.ts` |
| `src/cost.ts` | Per-request cost with caching, and whole-conversation projection | `evals/cost.test.ts` |

There are **8 bugs** in total, each one a mistake that has shipped in real code. In the Studio (`npm run studio`, Code tab) each bug's line is highlighted. For each one:

1. **Say why** it fails, in one sentence. Then fix it, yourself or with AI.
2. **Review the AI fixes.** Each bug has proposed fixes, some subtly wrong. Run them in the sandbox and decide whether to accept or reject them.

Want the concept behind a bug? `hints.md` has hints for the idea, not just the line. `review.json` holds the bug locations, explanations and AI fixes the Studio uses. Reading it is spoiling yourself, but it's your call.

## 3 · Explain back

Answer the questions in `explain-back.md` in your own words, then ask the tutor to grade them.

## 4 · Drill

```bash
npm run eval -- 01 drill
```

A production incident built on this level. See [`drill/README.md`](drill/README.md). Time box: 45 minutes.

## 5 · Ship it

Make one public thing from this level. Ideas:
- A chart: tokens per character for 5 languages using your tokenizer. Who pays the "language tax"?
- A one-pager: "Why your chatbot bill grows quadratically, and the one-line fix."
- Your postmortem from the drill, written up as a short incident story.

## Done when

- [ ] `npm run eval -- 01` is 100% green
- [ ] Explain-back graded *pass* on every question
- [ ] Postmortem reviewed
- [ ] Shipped something
