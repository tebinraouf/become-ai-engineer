# Curriculum

Each level has: a **mission**, something you **build by hand**, an **eval target**, a **drill** (production incident), and a **ship-it** artifact.

TypeScript is the default (that's how most AI products ship). Level 10 switches to Python, because that's where training tools live.

---

### 01 · Tokens & cost ✅
- **Build:** a byte-level BPE tokenizer and a cost model with prompt caching.
- **Learn:** why tokens aren't words, why some languages cost 3–5× more, why chat costs grow quadratically.
- **Drill:** *The bill went up 6×.* Find out why from the request logs.

### 02 · Prompting as code
- **Build:** a prompt registry with versions, variables, and a regression eval that runs on every change.
- **Learn:** prompts are code. Diff them, test them, roll them back.
- **Drill:** *A "small wording tweak" broke 12% of outputs.* Bisect the prompt history.

### 03 · Structured output
- **Build:** schema validation plus a repair/retry loop with a retry budget.
- **Learn:** JSON mode vs. tool schemas vs. constrained decoding; how retries fail.
- **Drill:** *A retry storm hit at 3 a.m.* Cap it without dropping requests.

### 04 · Embeddings & search
- **Build:** cosine similarity, a brute-force index, then an approximate one.
- **Learn:** what an embedding space is, and the recall-vs-latency tradeoff.
- **Drill:** *Search results got worse after a model upgrade.* (Mixed embedding versions.)

### 05 · RAG that works
- **Build:** fix a broken RAG pipeline (chunking, retrieval, reranking) to hit a faithfulness score.
- **Learn:** most RAG failures are retrieval failures, not model failures.
- **Drill:** *The bot confidently cites a policy that was retired last year.*

### 06 · The agent loop
- **Build:** a raw tool-calling loop with step limits, error feedback, and a trace, with no framework.
- **Learn:** an agent is a while-loop with good error handling.
- **Drill:** *An agent is stuck calling the same tool forever and burning money.*

### 07 · MCP
- **Build:** an MCP server exposing tools and resources from a real API.
- **Learn:** the protocol, tool design, auth, and what makes a tool easy for a model to use.
- **Drill:** *A tool description is misleading the model into wrong calls.*

### 08 · Evals & observability
- **Build:** an eval harness (exact match, rubric/LLM-as-judge, pairwise) plus tracing.
- **Learn:** how to trust an LLM judge, and when not to.
- **Drill:** *A model swap shipped, metrics look fine, and users are angry.*

### 09 · Security
- **Build:** defenses against direct and indirect prompt injection, and data-exfiltration guards.
- **Learn:** the lethal trifecta: private data + untrusted content + an outbound channel.
- **Drill:** *A support email made the agent leak another customer's data.* Red-team it, then fix it.

### 10 · Fine-tuning (Python)
- **Build:** a LoRA fine-tune of a small open model, with an eval before and after.
- **Learn:** when fine-tuning beats prompting and RAG, and when it doesn't.
- **Drill:** *The fine-tune got better at the task and worse at everything else.*

---

### 👾 Boss levels
Real projects, judged by real evals:
- **Low-resource language:** build TTS or ASR evals for a language the big models handle badly (e.g. Kurdish Sorani).
- **Voice agent:** an agent that books appointments, with an eval suite of simulated callers.
- **Your own product:** pick a real problem, write the evals first, then build to them.
