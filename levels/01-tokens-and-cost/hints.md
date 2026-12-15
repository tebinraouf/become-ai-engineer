# Hints

Open one hint at a time. Tier 3 hints mark the level **assisted** on your scoreboard.

## mergePair

<details><summary>Tier 0</summary>

After a match, how many input elements have you consumed? How far does `i` move?
</details>

<details><summary>Tier 2</summary>

Merging `(1,2)` in `[1,2,3]` gives `[256, 2, 3]`. The `2` gets counted twice.
</details>

## encode

<details><summary>Tier 0</summary>

During training, merge #0 was applied to the whole text before merge #1 existed. Does `encode` respect that order?
</details>

<details><summary>Tier 1</summary>

A merge's **rank** (its position in the list) is its priority. When several known pairs are present, the one learned earliest has to win, wherever it sits in the text.
</details>

<details><summary>Tier 2</summary>

`encode` merges the *leftmost* pair it recognizes. Try `"aab"` with merges `[[97,98],[97,97]]` (`ab` has rank 0). The correct result is `[97, 256]`. What does yours return?
</details>

## decode

<details><summary>Tier 0</summary>

The English round-trip and the Kurdish round-trip fail differently. Why would that be?
</details>

<details><summary>Tier 1</summary>

`ژ` is one character but two UTF-8 bytes. What does `String.fromCharCode` do with each of those bytes on its own?
</details>

## requestCost

<details><summary>Tier 0</summary>

Price the request by hand: 1,000,000 input tokens at $3 per million. What does the function return?
</details>

<details><summary>Tier 1</summary>

Read the convention at the top of `cost.ts` again: `inputTokens` *includes* the cached ones. How many tokens are being billed twice?
</details>

## conversationCost

<details><summary>Tier 0</summary>

On turn 5, what does the API receive? Write out the messages in the request.
</details>

<details><summary>Tier 1</summary>

The API is stateless. It has no memory of turn 4 unless you send turn 4 again. That goes for both the user's message and the assistant's reply.
</details>

<details><summary>Tier 2</summary>

Once history is in the input, the caching line is wrong too: on turn 5, what *exactly* was already sent before?
</details>
