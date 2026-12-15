# Explain back

Write your answers below in your own words. No copy-paste from docs or AI. Then ask the tutor to grade each one *pass / partial / fail*.

## Predictions (write these before running the evals)

1. Kurdish vs. English tokens per character:
2. 20-turn vs. 10-turn chat cost:
3. Fraction of a long chat that caching could serve:

**After the level:** which predictions were wrong, and why?

## Questions

1. Why does BPE start from **bytes** instead of characters? What does that guarantee?
2. Why must `encode` apply merges in rank order rather than left to right? Give a concrete example of the difference.
3. Your tokenizer was trained on English. Why does Kurdish cost more, and who ends up paying for that in a real product?
4. Why does the input cost of a chat grow roughly with the **square** of the number of turns?
5. Prompt caching only works on an exact **prefix** match. Name two code changes that would silently break caching. (The drill has one.)
6. Output tokens cost about 5× input tokens here. Name two product decisions that change output length.
7. You're asked "what will this feature cost per month?" What numbers do you need, and where would you get each one?

## Grades

| Q | Grade | Note |
|---|---|---|
| 1 | | |
| 2 | | |
| 3 | | |
| 4 | | |
| 5 | | |
| 6 | | |
| 7 | | |
