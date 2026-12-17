# OmniRoute MicroBench V1 — Phase 1 Design

**Scope:** deterministic, offline benchmark core. No real paid inference, no cloud calls, no silent fallback, no cached-response reuse, no automatic retries.

## 1. Overview

MicroBench V1 Phase 1 ships the deterministic TypeScript benchmark core under `open-sse/services/microbench/`:

- `types.ts` — outcome classes, profiles, weights, thresholds, contracts.
- `exercises.ts` — seeded compact exercise catalog (versioned `v1-2026-12`).
- `validators.ts` — answer validators (exact, contains, regex, abstention, fabrication, transport failure, missing usage).
- `scoring.ts` — weighted composite score and ranking.
- `selection.ts` — model/provider selection contracts, fail-closed on unestablished identity.
- `budget.ts` — strict pre-request budget reservation, fail-closed guard.
- `adaptive.ts` — comparable adaptive sampling with uncertainty reporting.
- `index.ts` — barrel export.

## 2. Outcome Classification

EXACTLY one of these six outcomes (no mixing, no guessing):

| Outcome | Meaning |
| --- | --- |
| `correct` | answer matches the expected gold answer |
| `wrong` | substantive answer that does not match |
| `abstention` | empty or refusal answer on an abstention-eligible exercise (acceptable) |
| `fabricated` | claim not supported by the expected answer (hallucination signal) |
| `transport_failure` | no answer usable at all (network/transport error) |
| `missing_usage` | answer arrived but no usable token usage was reported |

## 3. Scoring

Composite score = weighted sum of five factors, each in `[0, 1]`:

| Factor | Weight | Source |
| --- | --- | --- |
| Power | 0.30 | share of `correct` outcomes among scorable exercises |
| Consistency | 0.20 | agreement across repeated seeds (modal outcome share per exercise) |
| Response quality | 0.20 | share of `correct` + `abstention` outcomes |
| Hallucination absence | 0.15 | `1 −` fabricated rate among substantive answers |
| Response speed | 0.15 | against fixed reference thresholds |

Weights are frozen in `MICROBENCH_V1_WEIGHTS` and sum to exactly `1.0`.
Transport-failure results are excluded from the power and speed denominators
but still counted in `exercisesRun`.
## 4. Profiles

Cumulative token target per model (target, not hard cap):

| Profile | Target cumulative tokens/model |
| --- | --- |
| `nano` | 1000 |
| `micro` | 3500 |
| `standard` | 10000 |
| `extended` | 30000 |

`selectExercisesForProfile(profile, seed)` fills exercises in seed-deterministic
order until the target is reached, always keeping at least one exercise per
task category.

## 5. Speed reference thresholds

Fixed and versioned (`DEFAULT_SPEED_THRESHOLD_VERSION = "v1-2026-12"`), never
derived from live runs:

| Metric | Threshold |
| --- | --- |
| TTFT (`ttftMs`) | 500 ms |
| Output throughput (`outputTokensPerSec`) | 20 tokens/s |
| Total latency (`totalLatencyMs`) | 10000 ms |

Each speed component scores 1.0 at-or-below threshold and decays linearly to 0
at twice the threshold; missing measurements score neutral-1 (they cannot be
penalized below the floor) — see `computeResponseSpeed` in `scoring.ts`.

## 6. Fail-closed budget reservation

`reserveBudget()` runs BEFORE any request and can return exactly one of:

- `unknown_identity` — provider or model identity is not in the allowlist sets.
- `exhausted` — reserved USD exceeds the declared `budgetUsd`.
- `reserved` — identities established and budget covered.

`buildFailClosedGuard()` maps a reservation to a guard: `mayProceed` is true
only when the decision is `reserved`. `enforceFailClosed()` throws for any
non-reserved guard. No silent fallback, no cached-response reuse, no
automatic retries, and no real paid inference in development or CI.

## 7. Adaptive sampling with uncertainty

`runAdaptiveSampling()` starts from the provided per-exercise scores and adds
deterministic repeat samples until the confidence-interval half-width falls
below `stopWidth` or `maxAdditionalSamples` is reached. Every model uses the
SAME config (`DEFAULT_ADAPTIVE_CONFIG`: 3 initial, +7 max, 0.95 confidence,
stop width 0.05) so results are comparable. `runAdaptiveSamplingAll()` ranks
by mean score and `adaptiveSummary()` reports mean score, mean uncertainty,
total samples, and whether every model stopped early.

## 8. Exposed metrics

Every `ModelScore` exposes, beyond the five-factor composite: power,
consistency, response quality, hallucination absence, response speed,
per-outcome counts (`outcomes`), `exercisesRun`, `exercisesMissingUsage`,
`avgLatencyMs`, `avgTtftMs`, `avgOutputTokensPerSec`, and actual token usage
totals (`totalInputTokens`, `totalOutputTokens`). Correct-consistency and
availability (transport-failure-free share) are read from the outcome counts.## 9. Model/provider selection contracts

`selectModelProvider(input, knownModels, knownProviders)` is
deterministic and fail-closed:

- candidates are every model x provider pair whose both identities are
  established (`establishCandidate`);
- candidates are sorted lexicographically by `providerId::modelId`;
- the first usage-bounded candidate is selected;
- if none is, the result is `failClosed: true` with empty ids and
  `budgetReserved: false` — the run stops.

`validateSelectionInput()` rejects empty model/provider lists, missing
task/seed/profile, and negative budgets. `MicrobenchCheckpoint` and
`MicrobenchExport` are the persistence contracts: checkpoints store completed
`exerciseId::modelId` pairs + partial scores; exports freeze version, seed,
thresholds, weights, results, and per-run `MeasurementConditions` so any two
runs are comparable.## 10. Acceptance checklist

- [ ] Documentation matches implementation (sections, weights, thresholds, contracts).
- [ ] All unit tests in `tests/unit/microbench` pass (`npm run test:unit`).
- [ ] Lint passes with `npm run lint` (no new suppressions).
- [ ] Coverage remains ≥ 60% for statements/lines/functions/branches.
- [ ] No hard‑coded secrets or eval usage introduced.
- [ ] Fail‑closed budget reservation is exercised in tests.
- [ ] Adaptive sampling config matches `DEFAULT_ADAPTIVE_CONFIG`.
- [ ] Model/provider selection respects deterministic ordering.

## 11. Quick‑start usage guide

```bash
# Install dependencies (already done in CI)
npm ci

# Run a single benchmark run (example)
node --import tsx/esm scripts/benchmarks/run-microbench.mjs \
  --profile standard \
  --seed "example-seed" \
  --budgetUsd 10
```

The CLI accepts:
- `--profile` (`nano|micro|standard|extended`)
- `--seed` deterministic seed string
- `--budgetUsd` optional budget in USD (fail‑closed if exceeded)
- `--model` optional model filter (comma‑separated)
- `--provider` optional provider filter

The command prints a JSON `MicrobenchExport` containing the full results, which can be fed to the dashboard or stored for later comparison.
