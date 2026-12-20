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
  type SemanticStatus,
  type TransportStatus,
  type UsageStatus,
  type CompositeValidity,
  type MeasurementConditions,
  type SpeedReferenceThresholds,
  type SpeedNormalization,
  type WilsonInterval,
  type ValidationRule,
  type ResponseQualityDimensions,
  type BudgetLedger,
  type BudgetLedgerEntry,
  type CapabilityMetadata,
  type ExerciseDifficulty,
  type ExerciseParameterized,
  type SamplePlan,
  type ValidationResult,
  type AnswerValidator,
  type AdaptiveSampleConfig,
  type AdaptiveSampleResult,
  type MicrobenchCheckpoint,
  type MicrobenchExport,
  type BudgetReservation,
  type FailClosedGuard,
  type MicrobenchTimingCapture,
} from "./types.ts";

export {
  MICROBENCH_EXERCISES,
  MICROBENCH_EXERCISE_CATALOG_VERSION,
  PARAMETERIZED_EXERCISE_TEMPLATES,
  selectExercisesForProfile,
  buildSamplePlan,
  generateParameterizedExercises,
  getExerciseCatalogVersion,
} from "./exercises.ts";

export {
  CodeAnswerValidator,
  ExactMatchValidator,
  ContainsValidator,
  RegexValidator,
  AbstentionValidator,
  FabricationValidator,
  TransportFailureValidator,
  MissingUsageValidator,
  validatorForExercise,
  validateAnswer,
  applyValidationRule,
  EXERCISE_VALIDATION_RULES,
} from "./validators.ts";

export {
  computeModelScore,
  rankModels,
} from "./scoring.ts";

export {
  establishCandidate,
  selectModelProvider,
  validateSelectionInput,
  DEFAULT_KNOWN_MODELS,
  DEFAULT_KNOWN_PROVIDERS,
  type EstablishedCandidate,
} from "./selection.ts";

export {
  runAdaptiveSampling,
  runAdaptiveSamplingAll,
  adaptiveSummary,
  DEFAULT_ADAPTIVE_CONFIG,
} from "./adaptive.ts";

export {
  reserveBudget,
  buildFailClosedGuard,
  enforceFailClosed,
  createBudgetLedger,
  recordReservation,
  settleEntry,
  checkCumulativeBudget,
  DEFAULT_BUDGET_USD,
  checkCumulativeTokens,
  authorizeAndRecordReservation,
} from "./budget.ts";

export { semanticEvaluation, SEMANTIC_CONTRACT_VERSION, type SemanticEvaluation, type ClaimAssessment } from "./semantic.ts";
