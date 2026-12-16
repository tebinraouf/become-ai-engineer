# Become an AI Engineer

A hands-on program that gets you to **AI Engineer fluent** through broken code, failing evals and production incidents, not lectures.

> Anyone can ask AI what's wrong. So here, **finding the bug is free and understanding it is the skill**: explaining why it fails, directing AI, and catching AI when it's confidently wrong.

## How it works

Every level runs the same loop:

| Step | What you do | Why |
|---|---|---|
| **1. Predict** | Read the mission and write down what you *think* will happen before running anything. | Wrong predictions are where learning happens. |
| **2. Understand** | Each level starts with code that *almost* works. The Studio highlights where each bug is. You say in one sentence *why* it fails. | Location is cheap now. Understanding is what lets you judge a fix. |
| **3. Fix & verify** | Fix it yourself, with AI, or by reviewing AI-proposed fixes. Some are subtly wrong, so run them in the sandbox and decide. | Accepting AI output you can't check is the real risk. |
| **4. Eval** | `npm run eval -- 01` scores you. You're done when it's 100%. | No "looks right to me", only pass or fail. |
| **5. Explain back** | Answer the level's questions in your own words. The tutor grades them. | If you can't explain it, you don't own it yet. |
| **6. Drill** | A timed production incident built on the same concept. | This is the part courses skip and jobs require. |
| **7. Ship it** | Make something small and public from the level. | Visible progress, every level. |

## The Studio

```bash
npm run studio     # → http://localhost:4242
```

A local, zero-dependency web app that makes the loop interactive:

- **Code tab.** A full editor (CodeMirror) beside the live eval list, so you don't need VS Code. Failing code is highlighted in red. Click a failing test to jump straight to the line.
- **Why → fix.** Each failing test has a card: write one sentence on *why* it fails (graded by Claude, or by comparing with the reference if there's no API key), then apply the fix. Or click **Ask AI**, which is fine, but it counts as *AI explained*.
- **Is the AI right?** Each bug comes with AI-proposed fixes, some correct and some subtly wrong (they pass the test you're looking at and break another, or fix the symptom). Run one in a **sandbox** (a copy of the level with every other bug fixed, so you see only this change), then accept or reject it. **⌘/Ctrl+S** saves and re-runs the evals, and tests flip green in front of you. VS Code still works if you prefer it: edits made there show up live in the Studio.
- **Scratchpad.** Run snippets against your own code (`bpe.train(...)`, `cost.requestCost(...)`) with **⌘/Ctrl+Enter**. Predict the output, then run it.
- **Concept hints.** Hints unlock one tier at a time, for when you want to understand the idea and not just the bug.
- **Explain back and postmortem editors** with live preview. They save straight to the Markdown files in the repo.
- **Drill mode.** A 45-minute incident clock, the drill's evals, and the postmortem, all on one screen.
- **Tutor panel** (optional). Start with `ANTHROPIC_API_KEY=… npm run studio`. It sees your code, your eval results and the hints you've opened, and it follows the same rules as the tutor below. Set `TUTOR_MODEL` to change the model.
- **Score what matters.** Time to green, bugs you explained yourself vs. ones the AI explained first, and how many AI fixes you judged correctly. Plus XP and streaks. Progress is saved in `progress.json`; commit it.

## The tutor

Open this repo in Claude Code (or any coding agent that reads `AGENTS.md`), or use the Studio's tutor panel. It will tell you exactly where a problem is, but it asks for your *why* before it hands you a fix, and it asks how you'd verify any fix before you accept it, its own included.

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
2. **Location is free; understanding isn't.** Get to the bug fast, then prove you know why.
3. **Evals are necessary, not sufficient.** If the eval says no, it's no. If it says yes, still read the change.
4. **Budgets are real.** Some levels set cost or latency limits. Treat them like production SLOs.
5. **Track your progress.** `npm run eval` appends to [scoreboard.md](scoreboard.md). Commit it.
6. **Be honest about AI help.** Asking AI is how you'll work. Just know which parts you understood yourself.
