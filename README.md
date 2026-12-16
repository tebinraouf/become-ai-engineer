# Become an AI Engineer

A hands-on program that gets you to **AI Engineer fluent** through broken code, failing evals and production incidents, not lectures.

> Anyone can ask AI for an answer. This program is built so that asking AI for the answer doesn't help you pass. The evals decide.

## How it works

Every level runs the same loop:

| Step | What you do | Why |
|---|---|---|
| **1. Predict** | Read the mission and write down what you *think* will happen before running anything. | Wrong predictions are where learning happens. |
| **2. Fix** | Each level starts with code that *almost* works. Make it work. | Real engineering is mostly debugging something that exists. |
| **3. Eval** | `npm run eval -- 01` scores you. You're done when it's 100%. | No "looks right to me", only pass or fail. |
| **4. Explain back** | Answer the level's questions in your own words. The tutor grades them. | If you can't explain it, you don't own it yet. |
| **5. Drill** | A timed production incident built on the same concept. | This is the part courses skip and jobs require. |
| **6. Ship it** | Make something small and public from the level. | Visible progress, every level. |

## The Studio

```bash
npm run studio     # → http://localhost:4242
```

A local, zero-dependency web app that makes the loop interactive:

- **Code tab.** A full editor (CodeMirror) beside the live eval list, so you don't need VS Code. Click a failing test to jump to the function it's testing. **⌘/Ctrl+S** saves and re-runs the evals, and tests flip green in front of you. VS Code still works if you prefer it: edits made there show up live in the Studio.
- **Scratchpad.** Run snippets against your own code (`bpe.train(...)`, `cost.requestCost(...)`) with **⌘/Ctrl+Enter**. Predict the output, then run it.
- **Hint ladder.** Hints unlock one tier at a time. Opening a tier-3 hint marks the level *assisted*.
- **Explain back and postmortem editors** with live preview. They save straight to the Markdown files in the repo.
- **Drill mode.** A 45-minute incident clock, the drill's evals, and the postmortem, all on one screen.
- **Tutor panel** (optional). Start with `ANTHROPIC_API_KEY=… npm run studio`. It sees your code, your eval results and the hints you've opened, and it follows the same rules as the tutor below. Set `TUTOR_MODEL` to change the model.
- **XP and streaks.** XP is awarded the first time each eval passes, and finishing a suite earns a bonus. Progress is saved in `progress.json`; commit it.

## The tutor

Open this repo in Claude Code (or any coding agent that reads `AGENTS.md`). The agent becomes a **Socratic tutor**. It asks questions, gives hints in tiers, and won't write your solution. You can still ask it anything, but it's set up to make you think, not to do the work for you.

Any hint past tier 2 gets your level marked **assisted** on the scoreboard. That's fine. Just be honest about it.

## Quick start

```bash
# Node 22.18+ (runs TypeScript directly, no build step, no dependencies)
git clone https://github.com/tebinraouf/become-ai-engineer
cd become-ai-engineer
npm run eval -- 01        # watch it fail
npm run studio            # or do it in the browser
```

Then open `levels/01-tokens-and-cost/README.md`.

## The ladder

| # | Level | You build by hand | Status |
|---|---|---|---|
| 01 | [Tokens & cost](levels/01-tokens-and-cost) | A BPE tokenizer and a cost model | ✅ ready |
| 02 | Prompting as code | Versioned prompts with regression evals | planned |
| 03 | Structured output | Schema validation + retry/repair loop | planned |
| 04 | Embeddings & search | Vector search from scratch | planned |
| 05 | RAG that works | Fix a broken RAG pipeline to an eval target | planned |
| 06 | The agent loop | A tool-calling loop, no framework | planned |
| 07 | MCP | Your own MCP server | planned |
| 08 | Evals & observability | An eval harness + tracing | planned |
| 09 | Security | Red-team a prompt-injection drill | planned |
| 10 | Fine-tuning | LoRA on a small model (Python) | planned |
| 👾 | Boss levels | Real projects with real stakes | planned |

See [CURRICULUM.md](CURRICULUM.md) for what each level covers.

## Rules

1. **Frameworks are earned.** You build each primitive by hand once. After that, use whatever you like.
2. **Evals are the truth.** If the eval says no, it's no.
3. **Budgets are real.** Some levels set cost or latency limits. Treat them like production SLOs.
4. **Track your progress.** `npm run eval` appends to [scoreboard.md](scoreboard.md). Commit it.
5. **No published solutions.** Solutions spoil the program for the next learner.
