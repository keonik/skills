---
name: benchmark
description: Measure whether one version, setting, library or runtime is better than another, fairly enough to act on, and write it up in the repo. Use when asked to benchmark, compare performance before and after a change, run an A/B of two builds or engines, or prove an optimisation helped.
---

# Benchmark

Someone will make a decision from this report. An unfair comparison is worse than none, because it looks like evidence.

Read `docs/agents/benchmark.md` (repo, then `~/.claude/docs/agents/`) for `Report dir:` and `Min runs:`; with none, use the defaults below and suggest `setup-project` once.

## Steps

1. **State the question.** Write down the decision it informs, what would change the user's mind, and the one or two numbers
   that decide it. Prefer what a user feels, such as time to first response or a whole page load on the running app. A
   micro-benchmark explains a result; it doesn't replace one. Done when you can say what each outcome would lead to.

2. **Pick the contenders.** Look up the latest release of each one today, not from memory. Compare with what is deployed
   now and with the best version available. Beating an old release proves little. Done when each version is written down
   with where you read it.

3. **Match the settings.** List every setting that can affect the result, for each side, including the defaults you didn't
   choose: versions, build flags, hardware, memory and CPU limits, concurrency, cache state, input data, and for models the
   weights, quantization, reasoning level, context and temperature. Each row matches, or the difference is the thing under
   test. Give each side the tuning its own docs recommend. Done when no row differs without a reason.

4. **Check that both sides do the same work.** Compare their outputs before their speeds. A faster run that returned an
   error, an empty result or a cached answer is a failed run. Done when the outputs match.

5. **Run it.** Record the machine's load first, and stop if other work is competing for it. Don't load a shared server
   without asking. Warm up, then alternate the sides (A, B, A, B) so drift hits both. Repeat until the spread is clearly
   smaller than the difference, with at least five runs each. Measure cold starts separately. Save the raw results.

6. **Question a surprise.** For a very large win, a loss nobody expected or a wide spread, look for the cause before
   reporting it. It is usually a setting. After fixing one, **rerun every side**: never mix results from two setups.

7. **Report.** Write markdown in the repo, beside earlier reports if it has any:
   - the answer in the first sentence, with its size and whether it matters to a user;
   - a table with the median, the spread and the number of runs for each side;
   - the settings table, the versions and the exact commands;
   - what it doesn't show, and what would change the answer.

   When the spreads overlap, say there was no measurable difference. Done when someone else could rerun it from the page.

## For a change in a PR

Measure the base commit and the branch the same way, and put the before and after in the PR's Evidence. If the gain is
within the spread, say so and let the user decide whether the change is still worth its complexity.
