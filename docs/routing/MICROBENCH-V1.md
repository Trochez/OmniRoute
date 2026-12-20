---
title: "OmniRoute MicroBench V1"
---

# OmniRoute MicroBench V1

## Scope

The offline fixture CLI is deterministic. Managed runs use an authenticated API and explicit inference consent.

## Profiles

| Profile | Target tokens/model | Target exercises | Nested in |
|---|---:|---:|---|
| nano | 1000 | 12 | micro |
| micro | 3500 | 42 | standard |
| standard | 10000 | 100 | extended |
| extended | 30000 | 300 | - |

Targets do not authorize spending or guarantee execution of every exercise.

## Weights, thresholds and sampling

```json
{
  "weights": {
    "power": 0.3,
    "consistency": 0.2,
    "responseQuality": 0.2,
    "hallucinationAbsence": 0.15,
    "responseSpeed": 0.15
  },
  "thresholdVersion": "v1-2026-12",
  "thresholds": {
    "ttftMs": 500,
    "outputTokensPerSec": 20,
    "totalLatencyMs": 10000
  },
  "adaptive": {
    "initialSamples": 3,
    "maxAdditionalSamples": 7,
    "confidence": 0.95,
    "stopWidth": 0.29
  }
}
```

## Contracts

Semantic outcomes, transport and usage reporting are separate. Insufficient evidence may yield a null composite. Sampling uses supplied observations without duplicating them to manufacture evidence.

Budget must be finite and nonnegative; zero blocks reservations. Unknown identity and missing or invalid prices are rejected. Test prices are fixtures, not market prices. Reservation must match the selected provider/model. authorizeAndRecordReservation checks cumulative limits before recording; a settled overrun blocks future authorizations.

## Offline execution

```sh
node --import tsx scripts/benchmarks/run-microbench.mjs --offline-fixture --out-dir NEW_DIRECTORY
```

NEW_DIRECTORY must not exist and its parent must exist. The CLI rejects missing arguments, unsupported modes and overwrites. It writes fixture-export.json, fixture-checkpoint.json and runtime-contract.json. Answers, usage and timing are simulated. JSON files do not demonstrate operational resume.

## Validation

```sh
node --import tsx --test tests/unit/microbench/*.test.ts
```

Local acceptance requires all tests, at least 60% in statements, lines, functions and branches, and scoped lint, TypeScript and Git integrity. Global build, global lint, live providers and router integration require separate evidence.

## Managed runs

Open Models → MicroBench. Select one to twenty distinct provider/model pairs, a profile, seed, aggregate USD and token limits, and optionally SSE. Preparing the plan spends nothing. Check the saved plan before authorizing inference. Stop takes effect after the active request. Select a previous run to resume, compare, sort columns or export JSON. Prices in the catalog are USD per million tokens. A price entry does not prove model availability.

The CLI uses the same management API on loopback. Set OMNIROUTE_API_KEY privately with management permissions and API_PORT if the server uses a port other than 20128. Copy exact target objects from the catalog into a plan with fields `targets`, `seed`, `profile`, `tokenBudget`, `budgetUsd` and `stream`. Both limits must be positive.

```sh
node scripts/benchmarks/microbench.mjs list
node scripts/benchmarks/microbench.mjs create PLAN.json
node scripts/benchmarks/microbench.mjs show ID
node scripts/benchmarks/microbench.mjs resume ID --allow-inference
node scripts/benchmarks/microbench.mjs pause ID
```

Only resume dispatches paid requests. Ctrl+C stops the loop after the current step. Pause applies to a ready run. Protect exported files and the data directory, which stores answers and connection identifiers. Each authorized step reserves 256 tokens with an output cap of 64. The estimate excludes provider-specific fees. Actual usage can exceed a reservation. Unknown usage or cost, changed pricing, failed identity checks and overruns stop further dispatch. Reconcile pending or blocked runs manually before considering another run. Never replay uncertain requests.

The adapter targets API-key OpenAI chat completions, compatible connections, and NVIDIA chat completions subject to native executor checks. NVIDIA benchmarks require the exact official chat completions endpoint. Custom JSON transports are excluded from strict dispatch. It pins the connection and exact model and rejects mismatched responses. A single-host filesystem with hard links is required under DATA_DIR/microbench-v1. Checkpoints retain the latest two snapshots and empty older version markers to prevent duplicate steps. Back up this directory before maintenance.

Three unanimous binary results stop sampling early. Mixed results allow up to ten observations per exercise within budget. The Wilson bounds describe observed accuracy. Adaptive stopping and repeated tasks preclude interpreting these as guaranteed sequential coverage. Compare runs with the same profile, seed, streaming mode and sample mix. The global score uses available evidence under the core scoring rules. Points/USD divides global points by total measured cost, so compare similar sample sizes. Missing values remain unavailable. Streaming rate approximates generation from the first to last content chunks. Latency starts at the dispatch fence and includes response consumption.

## Integration checks

```sh
node --import tsx --test tests/integration/microbench-router.test.ts tests/integration/microbench-interfaces.test.mjs
```

These checks use simulated transport and DOM. A live pilot requires a separate spending decision.
