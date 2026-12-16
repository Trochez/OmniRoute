/**
 * OmniRoute MicroBench V1 — Barrel export.
 */

export {
  MICROBENCH_V1_WEIGHTS,
  MICROBENCH_PROFILES,
  DEFAULT_SPEED_THRESHOLDS,
  DEFAULT_SPEED_THRESHOLD_VERSION,
  type MicrobenchExercise,
  type MicrobenchProfile,
  type ModelSelectionInput,
  type ModelSelectionResult,
  type ModelScore,
  type ExerciseResult,
  type ExerciseOutcome,
  type MeasurementConditions,
  type SpeedReferenceThresholds,
  type ValidationResult,
  type AnswerValidator,
  type AdaptiveSampleConfig,
  type AdaptiveSampleResult,
  type MicrobenchCheckpoint,
  type MicrobenchExport,
  type BudgetReservation,
  type BudgetDecision,
  type FailClosedGuard,
  type MicrobenchTimingCapture,
} from "./types.ts";

export {
  MICROBENCH_EXERCISES,
  MICROBENCH_EXERCISE_CATALOG_VERSION,
  selectExercisesForProfile,
  getExerciseCatalogVersion,
  type MicrobenchExercise as ExerciseType,
} from "./exercises.ts";

export {
  ExactMatchValidator,
  ContainsValidator,
  RegexValidator,
  AbstentionValidator,
  FabricationValidator,
  TransportFailureValidator,
  MissingUsageValidator,
  validatorForExercise,
  validateAnswer,
  type AnswerValidator as ValidatorType,
} from "./validators.ts";

export {
  computeModelScore,
  rankModels,
  type ModelScore as ScoreType,
} from "./scoring.ts";

export {
  establishCandidate,
  selectModelProvider,
  validateSelectionInput,
  DEFAULT_KNOWN_MODELS,
  DEFAULT_KNOWN_PROVIDERS,
  type EstablishedCandidate,
  type ModelSelectionInput as SelectionInput,
  type ModelSelectionResult as SelectionResult,
} from "./selection.ts";

export {
  runAdaptiveSampling,
  runAdaptiveSamplingAll,
  adaptiveSummary,
  DEFAULT_ADAPTIVE_CONFIG,
  type AdaptiveSampleConfig as SampleConfig,
  type AdaptiveSampleResult as SampleResult,
} from "./adaptive.ts";

export {
  reserveBudget,
  buildFailClosedGuard,
  enforceFailClosed,
  DEFAULT_BUDGET_USD,
  type BudgetReservation as Reservation,
  type FailClosedGuard as Guard,
} from "./budget.ts";
