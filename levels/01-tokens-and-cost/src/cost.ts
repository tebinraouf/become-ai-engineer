// A cost model for LLM requests, including prompt caching.
//
// Like bpe.ts, this almost works. The evals in ../evals/cost.test.ts say where it doesn't.
//
// Conventions (most providers use these; read your provider's docs before trusting any number):
//   - Prices are in USD per *million* tokens.
//   - `inputTokens` is the TOTAL input, and it INCLUDES the cached tokens.
//     Cached tokens are billed at the cheaper cached rate, not on top of the normal rate.

export interface Pricing {
  /** USD per 1M uncached input tokens */
  inputPerMTok: number;
  /** USD per 1M cached input tokens (cache reads) */
  cachedInputPerMTok: number;
  /** USD per 1M output tokens */
  outputPerMTok: number;
}

export interface Usage {
  /** Total input tokens, cached ones included */
  inputTokens: number;
  /** How many of inputTokens were served from cache */
  cachedInputTokens: number;
  outputTokens: number;
}

/** Cost in USD for one request. */
export function requestCost(usage: Usage, pricing: Pricing): number {
  const { inputTokens, cachedInputTokens, outputTokens } = usage;
  if ([inputTokens, cachedInputTokens, outputTokens].some((n) => n < 0)) {
    throw new Error("Token counts cannot be negative");
  }

  const input = (inputTokens * pricing.inputPerMTok) / 1_000;
  const cached = (cachedInputTokens * pricing.cachedInputPerMTok) / 1_000;
  const output = (outputTokens * pricing.outputPerMTok) / 1_000;
  return input + cached + output;
}

export interface ConversationShape {
  /** Tokens in the system prompt, sent on every turn */
  systemTokens: number;
  /** Tokens the user sends each turn */
  userTokensPerTurn: number;
  /** Tokens the assistant replies with each turn */
  assistantTokensPerTurn: number;
  /** Number of user → assistant turns */
  turns: number;
  /**
   * If true, everything already sent in an earlier turn (system prompt + history)
   * is a cache hit. Only the new user message is uncached. Turn 1 has no hits.
   */
  promptCaching: boolean;
}

export interface ConversationCost {
  /** Usage for each turn, in order */
  perTurn: Usage[];
  totalInputTokens: number;
  totalCost: number;
}

/**
 * Project the cost of a whole chat. A chat API is stateless: every turn sends
 * the system prompt, the FULL history so far, and the new user message.
 */
export function conversationCost(shape: ConversationShape, pricing: Pricing): ConversationCost {
  const perTurn: Usage[] = [];

  for (let turn = 1; turn <= shape.turns; turn++) {
    const inputTokens = shape.systemTokens + shape.userTokensPerTurn;
    const cachedInputTokens = shape.promptCaching && turn > 1 ? shape.systemTokens : 0;
    perTurn.push({
      inputTokens,
      cachedInputTokens,
      outputTokens: shape.assistantTokensPerTurn,
    });
  }

  return {
    perTurn,
    totalInputTokens: perTurn.reduce((sum, u) => sum + u.inputTokens, 0),
    totalCost: perTurn.reduce((sum, u) => sum + requestCost(u, pricing), 0),
  };
}
