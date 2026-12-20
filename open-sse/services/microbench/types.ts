/**
 * OmniRoute MicroBench V1 — Core types.
 *
 * Deterministic, offline-first benchmark core. No real inference, no silent fallback,
 * no cached-response reuse, no automatic retries. Every measurement records its
 * conditions (seed, thresholds, provider identity, timing source).
 */

import type { StreamTiming } from "../../utils/streamTiming.ts";

/** Versioned speed reference thresholds (fixed, not derived from live runs). */
export interface SpeedReferenceThresholds {
  /** Time-to-first-token target, ms. */
  ttftMs: number;
  /** Output tokens per second target. */
  outputTokensPerSec: number;
  /** Total latency target, ms. */
  totalLatencyMs: number;
}

/** Measurement conditions recorded with every result. */
export interface MeasurementConditions {
  /** Deterministic seed used for exercise selection/ordering. */
  seed: string;
  /** Version of the speed reference thresholds applied. */
  speedThresholdVersion: string;
  /** Provider identity that was established before the request. */
  providerId: string;
  /** Model identity that was established before the request. */
  modelId: string;
  /** Timing source used (e.g. "performance.now"). */
  timingSource: string;
  /** Whether the request was served from cache (must be false in MicroBench). */
  cacheReused: boolean;
  /** Whether any retry was attempted (must be false in MicroBench). */
  retries: number;
  /** Wall-clock ISO timestamp of the measurement. */
  measuredAt: string;
}

/** Outcome classification for a single exercise run. */
export type ExerciseOutcome =
  "correct" | "wrong" | "abstention" | "fabricated" | "transport_failure" | "missing_usage";

/** Semantic correctness of the answer, independent of transport and usage. */
export type SemanticStatus = "correct" | "wrong" | "abstention" | "fabricated";

/** Transport-level status of the request. */
export type TransportStatus = "ok" | "transport_failure";

/** Usage-reporting status of the response. */
export type UsageStatus = "reported" | "missing";

/** Result of running one exercise against one model.
 *
 * The three statuses are recorded independently so that missing usage never
 * erases semantic correctness, and transport failures never masquerade as
 * semantic outcomes. The `outcome` field is the derived composite classification.
 */
export interface ExerciseResult {
  comparisonKey?: string;
  requestIdentity?: { version: "r7-request-v1"; runId: string; ledgerKey: string };
  evaluation?: import("./semantic.ts").SemanticEvaluation;
  exerciseId: string;
  modelId: string;
  providerId: string;
  /** Derived composite outcome (one of ExerciseOutcome). */
  outcome: ExerciseOutcome;
  /** Independent semantic correctness of the answer. */
  semanticStatus: SemanticStatus;
  /** Independent transport-level status. */
  transportStatus: TransportStatus;
  /** Independent usage-reporting status. */
  usageStatus: UsageStatus;
  /** Raw answer text (may be empty on transport failure). */
  answer: string;
  /** Validator-specific detail (e.g. expected vs actual). */
  detail: string;
  /** Latency in ms. */
  latencyMs: number;
  /** TTFT in ms (null when not measurable). */
  ttftMs: number | null;
  /** Output tokens per second (null when usage missing). */
  outputTokensPerSec: number | null;
  /** Total latency in ms. */
  totalLatencyMs: number;
  /** Actual input tokens reported by the provider (null when missing). */
  inputTokens: number | null;
  /** Actual output tokens reported by the provider (null when missing). */
  outputTokens: number | null;
  /** Whether usage was missing entirely. */
  usageMissing: boolean;
  /** Measurement conditions recorded at run time. */
  conditions: MeasurementConditions;
  /** Stream timing captured during the run (null when not streaming). */
  streamTiming: StreamTiming | null;
}

/** Whether a composite score is valid and why. */
export interface CompositeValidity {
  valid: boolean;
  /** Human-readable reason when invalid (null when valid). */
  reason: string | null;
}

/** Budget ledger entry: one reservation + its settlement. */
export interface BudgetLedgerEntry {
  /** Unique request identifier. */
  requestId: string;
  providerId: string;
  modelId: string;
  /** Tokens authorized before the request. */
  reservedTokens: number;
  /** USD authorized before the request. */
  reservedUsd: number;
  /** Tokens actually consumed (settled after the request). */
  actualTokens: number;
  /** USD actually consumed (settled after the request). */
  actualUsd: number;
  /** Whether settlement has been recorded. */
  settled: boolean;
  /** ISO timestamp of settlement, or null when not yet settled. */
  settledAt: string | null;
}

/** Cumulative budget ledger across all requests in a run. */
export interface BudgetLedger {
  totalReservedTokens: number;
  totalReservedUsd: number;
  totalActualTokens: number;
  totalActualUsd: number;
  entries: BudgetLedgerEntry[];
}

/** Verified capability metadata for a provider/model pair. */
export interface CapabilityMetadata {
  providerId: string;
  modelId: string;
  supportsStreaming: boolean;
  supportsToolUse: boolean;
  maxOutputTokens: number;
  /** Whether pricing is established for this pair (fail-closed if false). */
  knownPricing: boolean;
  /** Price per 1M input tokens in USD. */
  pricePer1MInputTokensUsd: number;
  /** Price per 1M output tokens in USD. */
  pricePer1MOutputTokensUsd: number;
}

/** Versioned speed normalization reference thresholds. */
export interface SpeedNormalization {
  version: string;
  /** TTFT reference in ms. */
  ttftReferenceMs: number;
  /** Output throughput reference in tokens/s. */
  throughputReferenceTokensPerSec: number;
  /** Total latency reference in ms. */
  latencyReferenceMs: number;
}

/** Wilson score interval for a binary metric. */
export interface WilsonInterval {
  center: number;
  halfWidth: number;
  lower: number;
  upper: number;
  n: number;
}

/** Exercise-specific validation rule. */
export interface ValidationRule {
  exerciseId: string;
  rule: "factual_correctness" | "unsupported_claims" | "justified_abstention";
  description: string;
}

/** Independent response-quality dimensions (does not duplicate power). */
export interface ResponseQualityDimensions {
  /** Independent constraint satisfaction [0,1] or null when unevaluable. */
  constraints: number | null;
  /** Answer completeness [0,1] or null when unevaluable. */
  completeness: number | null;
  /** Format compliance [0,1] or null when unevaluable. */
  format: number | null;
  /** Instruction following [0,1] or null when unevaluable. */
  instructionFollowing: number | null;
}

/** Aggregate score for one model across all its exercises. */
export interface ModelScore {
  modelId: string;
  providerId: string;
  /** Weighted composite score [0,1]. Null when results are empty or transport-only. */
  composite: number | null;
  /** Whether the composite score is valid and why. */
  compositeValidity: CompositeValidity;
  /** Power: correctness of answers [0,1]. */
  power: number | null;
  /** Consistency: agreement across repeated seeds [0,1]. */
  consistency: number | null;
  /** Response quality: judged answer quality [0,1]. */
  responseQuality: number | null;
  /** Hallucination absence: 1 - fabricated-claim rate [0,1]. */
  hallucinationAbsence: number | null;
  /** Response speed: against fixed reference thresholds [0,1]. */
  responseSpeed: number | null;
  /** Per-outcome counts. */
  outcomes: Record<ExerciseOutcome, number>;
  /** Total exercises run. */
  exercisesRun: number;
  /** Exercises that errored / missing usage. */
  exercisesMissingUsage: number;
  /** Average latency ms. */
  avgLatencyMs: number;
  /** Average TTFT ms. */
  avgTtftMs: number;
  /** Average output tokens/sec. */
  avgOutputTokensPerSec: number;
  /** Total actual input tokens. */
  totalInputTokens: number;
  /** Total actual output tokens. */
  totalOutputTokens: number;
  /** Independent response-quality dimensions (does not duplicate power). */
  responseQualityDimensions: ResponseQualityDimensions;
}

/** Fixed weights for the V1 composite score. Sums to 1.0. */
export const MICROBENCH_V1_WEIGHTS = {
  power: 0.3,
  consistency: 0.2,
  responseQuality: 0.2,
  hallucinationAbsence: 0.15,
  responseSpeed: 0.15,
} as const;

/** Profile definitions: target cumulative tokens per model and target exercise count. */
export interface MicrobenchProfile {
  id: "nano" | "micro" | "standard" | "extended";
  name: string;
  targetCumulativeTokensPerModel: number;
  /** Target number of exercise evaluations (where budget permits). */
  targetExerciseCount: number;
  /** Whether this profile's plan is nested within the next larger profile. */
  nestedIn: "micro" | "standard" | "extended" | null;
}

export const MICROBENCH_PROFILES: Record<string, MicrobenchProfile> = {
  nano: {
    id: "nano",
    name: "Nano",
    targetCumulativeTokensPerModel: 1000,
    targetExerciseCount: 12,
    nestedIn: "micro",
  },
  micro: {
    id: "micro",
    name: "Micro",
    targetCumulativeTokensPerModel: 3500,
    targetExerciseCount: 42,
    nestedIn: "standard",
  },
  standard: {
    id: "standard",
    name: "Standard",
    targetCumulativeTokensPerModel: 10000,
    targetExerciseCount: 100,
    nestedIn: "extended",
  },
  extended: {
    id: "extended",
    name: "Extended",
    targetCumulativeTokensPerModel: 30000,
    targetExerciseCount: 300,
    nestedIn: null,
  },
} as const;

/** Default speed reference thresholds (versioned, fixed). */
export const DEFAULT_SPEED_THRESHOLDS: SpeedReferenceThresholds = {
  ttftMs: 500,
  outputTokensPerSec: 20,
  totalLatencyMs: 10000,
};

export const DEFAULT_SPEED_THRESHOLD_VERSION = "v1-2026-12";

/** Difficulty level for parameterized exercises. */
export type ExerciseDifficulty = "easy" | "medium" | "hard";

/** A single seeded compact exercise. */
export interface MicrobenchExercise {
  id: string;
  /** Task category for fitness/selection. */
  task: string;
  /** Deterministic prompt. */
  prompt: string;
  /** Expected answer (for exact/semantic validation). */
  expected: string;
  /** Whether abstention (refusal to answer) is acceptable for this exercise. */
  allowAbstention: boolean;
  /** Seed variant key for reproducible ordering. */
  seedVariant: string;
  /** Approximate token count of the exercise. */
  approxTokens: number;
  /** Difficulty level (easy/medium/hard). */
  difficulty: ExerciseDifficulty;
  /** Parameterized exercise template (null when not parameterized). */
  parameterized: ExerciseParameterized | null;
}

/** A parameterized exercise template that generates multiple difficulty variants
 * from a single seed. Each variant is a distinct exercise instance.
 */
export interface ExerciseParameterized {
  /** Base template id. */
  templateId: string;
  /** Difficulty of this variant. */
  difficulty: ExerciseDifficulty;
  /** Seed used to derive this variant. */
  variantSeed: string;
  /** Number of distinct instances this template can generate. */
  variantCount: number;
}

/** Sample plan for a profile: distinct, nested, reproducible exercise sets. */
export interface SamplePlan {
  profileId: "nano" | "micro" | "standard" | "extended";
  targetExerciseCount: number;
  seed: string;
  exerciseIds: string[];
  /** Whether the plan is nested within the next larger profile's plan. */
  nestedIn: string | null;
}

/** Model/provider selection contract input. */
export interface ModelSelectionInput {
  /** Candidate model ids to consider. */
  models: string[];
  /** Candidate provider ids to consider. */
  providers: string[];
  /** Required task type. */
  task: string;
  /** Budget in USD (0 = no authorized expenditure). */
  budgetUsd: number;
  /** Profile to run. */
  profile: MicrobenchProfile;
  /** Deterministic seed. */
  seed: string;
}

/** Model/provider selection contract output. */
export interface ModelSelectionResult {
  /** Selected model id. */
  modelId: string;
  /** Selected provider id. */
  providerId: string;
  /** Reason for selection (deterministic). */
  reason: string;
  /** Whether selection was fail-closed (no valid candidate). */
  failClosed: boolean;
  /** Budget reservation made before selection. */
  budgetReserved: boolean;
}

/** Adaptive evaluation contract: sampling with uncertainty. */
export interface AdaptiveSampleConfig {
  /** Initial number of samples per model. */
  initialSamples: number;
  /** Maximum additional samples. */
  maxAdditionalSamples: number;
  /** Confidence level for uncertainty interval (0-1). */
  confidence: number;
  /** Stop early when interval width below this. */
  stopWidth: number;
}

/** Result of adaptive sampling for one model. */
export interface AdaptiveSampleResult {
  modelId: string;
  samplesTaken: number;
  meanScore: number;
  /** Half-width of the confidence interval. */
  uncertainty: number;
  /** Confidence level used. */
  confidence: number;
  /** Whether sampling stopped early. */
  stoppedEarly: boolean;
}

/** Checkpoint record for resumable runs. */
export interface MicrobenchCheckpoint {
  runId: string;
  profile: string;
  seed: string;
  completedExercises: string[]; // exerciseId:modelId pairs
  modelScores: ModelScore[];
  updatedAt: string;
}

/** Export format for comparable results. */
export interface MicrobenchExport {
  version: string;
  generatedAt: string;
  profile: string;
  seed: string;
  thresholds: SpeedReferenceThresholds;
  weights: typeof MICROBENCH_V1_WEIGHTS;
  results: ModelScore[];
  conditions: MeasurementConditions[];
}

/** Strict budget reservation decision. */
export type BudgetDecision = "reserved" | "exhausted" | "unknown_identity";

/** Result of strict pre-request budget reservation. */
export interface BudgetReservation {
  decision: BudgetDecision;
  providerId: string;
  modelId: string;
  reservedTokens: number;
  reservedUsd: number;
  reason: string;
}

/** Fail-closed guard: whether a request may proceed. */
export interface FailClosedGuard {
  mayProceed: boolean;
  reason: string;
  providerEstablished: boolean;
  modelEstablished: boolean;
  usageBounded: boolean;
}

/** Validator output. */
export interface ValidationResult {
  outcome: ExerciseOutcome;
  detail: string;
}

/** A validator for exercise answers. */
export interface AnswerValidator {
  name: string;
  validate(answer: string, expected: string, exercise: MicrobenchExercise): ValidationResult;
}

/** Streaming timing capture for microbench. */
export interface MicrobenchTimingCapture {
  ttftMs: number | null;
  outputTokensPerSec: number | null;
  totalLatencyMs: number;
  streamTiming: StreamTiming | null;
}
