# 🚨 Drill: The bill nearly doubled

**Time box: 45 minutes.** Start a timer.

> **#alerts · Finance bot**
> Daily LLM spend for `support-assistant` went from **$9.60** on Dec 1 to **$17.82** on Dec 2 (+86%).
> Product says traffic was "up a little". Nobody changed the model. The CFO would like an explanation by end of day.

You have one day of normal logs and one day of bad logs in `requests.jsonl` (2,870 requests).

## Your job

1. Write the functions in `analyze.ts` until `npm run eval -- 01 drill` is green.
2. Use them to find **what** changed, **when**, and **why it costs money**.
3. Fill in `POSTMORTEM.md`. The tutor will review it like an incident reviewer would. A root cause without evidence is a guess.

## Ground rules

- Look at the data before you form a theory. `head -3 requests.jsonl` is a fine first step.
- "Traffic went up" is not a root cause until the numbers say so.
- If you use the tutor, ask it to play incident commander.

## Stretch

- How much did the incident cost, in dollars, compared with a day where nothing broke? Show your math.
- Propose an alert that would have caught this within one hour. What metric, what threshold?
