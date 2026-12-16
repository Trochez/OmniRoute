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
  | "correct"
  | "wrong"
  | "abstention"
  | "fabricated"
  | "transport_failure"
  | "missing_usage";

/** Result of running one exercise against one model. */
export interface ExerciseResult {
  exerciseId: string;
  modelId: string;
  providerId: string;
  outcome: ExerciseOutcome;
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

/** Aggregate score for one model across all its exercises. */
export interface ModelScore {
  modelId: string;
  providerId: string;
  /** Weighted composite score [0,1]. */
  composite: number;
  /** Power: correctness of answers [0,1]. */
  power: number;
  /** Consistency: agreement across repeated seeds [0,1]. */
  consistency: number;
  /** Response quality: judged answer quality [0,1]. */
  responseQuality: number;
  /** Hallucination absence: 1 - fabricated-claim rate [0,1]. */
  hallucinationAbsence: number;
  /** Response speed: against fixed reference thresholds [0,1]. */
  responseSpeed: number;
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
}

/** Fixed weights for the V1 composite score. Sums to 1.0. */
export const MICROBENCH_V1_WEIGHTS = {
  power: 0.30,
  consistency: 0.20,
  responseQuality: 0.20,
  hallucinationAbsence: 0.15,
  responseSpeed: 0.15,
} as const;

/** Profile definitions: target cumulative tokens per model. */
export interface MicrobenchProfile {
  id: "nano" | "micro" | "standard" | "extended";
  name: string;
  targetCumulativeTokensPerModel: number;
}

export const MICROBENCH_PROFILES: Record<string, MicrobenchProfile> = {
  nano: { id: "nano", name: "Nano", targetCumulativeTokensPerModel: 1000 },
  micro: { id: "micro", name: "Micro", targetCumulativeTokensPerModel: 3500 },
  standard: { id: "standard", name: "Standard", targetCumulativeTokensPerModel: 10000 },
  extended: { id: "extended", name: "Extended", targetCumulativeTokensPerModel: 30000 },
} as const;

/** Default speed reference thresholds (versioned, fixed). */
export const DEFAULT_SPEED_THRESHOLDS: SpeedReferenceThresholds = {
  ttftMs: 500,
  outputTokensPerSec: 20,
  totalLatencyMs: 10000,
};

export const DEFAULT_SPEED_THRESHOLD_VERSION = "v1-2026-12";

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
}

/** Model/provider selection contract input. */
export interface ModelSelectionInput {
  /** Candidate model ids to consider. */
  models: string[];
  /** Candidate provider ids to consider. */
  providers: string[];
  /** Required task type. */
  task: string;
  /** Budget in USD (0 = unbounded but still reserved). */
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
