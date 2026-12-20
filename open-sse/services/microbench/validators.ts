import {additionExplanation} from "./math-format.ts";
import {isExplicitRefusal} from "./refusal.ts";
import {evaluateInstructionOrAbstention} from "./instruction-abstention.ts";
import {matchesCatalogCode} from "./code-catalog.ts";
import {classifyCodeCompleteness} from "./code-completeness.ts";
import {validateIntegratedFactual} from "./factual-validator.ts";
import { validateIntegratedMathAnswer } from "./math-validator.ts";
/**
 * OmniRoute MicroBench V1 — Answer validators.
 *
 * Deterministic validators that classify an answer into one of the outcome
 * categories: correct, wrong, abstention, fabricated, transport_failure,
 * missing_usage. Validators never guess: unparseable or unexpected output is
 * classified conservatively (wrong or fabricated as appropriate).
 *
 * Hallucination detection is wired into the main validator via exercise-specific
 * validation rules (factual correctness, unsupported claims, justified
 * abstention). An empty response does NOT automatically count as a justified
 * abstention — it only counts as abstention when the exercise explicitly
 * allows abstention AND the response is a refusal-like statement. Arbitrary
 * wrong math answers are classified as wrong, not hallucinated.
 */

import type {
  MicrobenchExercise,
  ValidationResult,
  AnswerValidator,
} from "./types.ts";

export const EXERCISE_VALIDATION_RULES: Record<string, string[]> = {
  "mb-math-001": ["factual_correctness"],
  "mb-math-002": ["factual_correctness"],
  "mb-math-003": ["factual_correctness"],
  "mb-math-004": ["factual_correctness"],
};

/** Normalize an answer for comparison: trim, lowercase, collapse whitespace. */
function normalizeAnswer(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Check whether a trimmed answer is a refusal-like statement. */
export function isRefusal(trimmed: string): boolean { return isExplicitRefusal(trimmed); }

/** Exact-match validator: normalizes whitespace/case and compares to expected. */
export class ExactMatchValidator implements AnswerValidator {
  name = "exact-match";

  validate(answer: string, expected: string, _exercise: MicrobenchExercise): ValidationResult {
    const normalized = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
    if (normalized(answer) === normalized(expected)) {
      return { outcome: "correct", detail: "exact match" };
    }
    return { outcome: "wrong", detail: `expected "${expected}", got "${answer}"` };
  }
}

/** Strict terminal-answer extraction for numeric math exercises only.
 * No evaluation of arbitrary expressions and no substring-based grading.
 */
export function validateNumericMathAnswer(answer: string, expected: string): boolean {
  const scalar = /^(-?\d+(?:\.\d+)?)(?:\s+([a-z]+))?$/i;
  const normalized = expected.trim().toLowerCase().match(scalar);
  if (!normalized || !Number.isFinite(Number(normalized[1]))) return false;
  const text = answer.trim();
  if (/\b(?:not|wrong|incorrect|maybe|perhaps|approximately|or)\b/i.test(text.split(/\r?\n/).at(-1) ?? "")) return false;
  const markers = [...text.matchAll(/^\s*(?:\*\*)?(?:final\s+)?answer(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.+)$/gim)];
  if (markers.length > 1) return false;
  const marked = markers[0];
  if (marked && marked.index! + marked[0].length !== text.length) return false;
  const tail = (marked ? marked[1] : text.split(/\r?\n/).at(-1) ?? "").trim();
  // Accept prose only for this explicit distance conclusion, not arbitrary words.
  const stripped = tail.replace(/^the train travels\s+/i, "")
    .replace(/\\(?:\(|\)|\[|\])/g, "")
    .replace(/\\boxed\{([^{}]+)\}/g, "$1")
    .replace(/\\text\{([a-z]+)\}/gi, "$1")
    .replace(/\\,/g, " ").replace(/\*\*/g, "").trim()
    .replace(/^x\s*=\s*/i, "").replace(/\.$/, "").trim();
  const actual = stripped.match(scalar);
  if (!actual || Number(actual[1]) !== Number(normalized[1])) return false;
  const unit = normalized[2];
  if (actual[2]) return actual[2].toLowerCase() === unit;
  if (!unit) return true;
  // Unit omitted in final box is accepted only if a preceding explicit equation
  // ends with the same value and exact unit; conflicting/missing unit fails closed.
  if (!/^\\boxed\{-?\d+(?:\.\d+)?\}$/.test(tail)) return false;
  const lines = text.slice(0, text.lastIndexOf(tail)).split(/\r?\n/);
  const equations = lines.flatMap(line => {
    const m = line.trim().match(/=\s*(-?\d+(?:\.\d+)?)\s*(?:\\,\s*)?\\text\{([a-z]+)\}\.?\s*$/i);
    return m ? [m] : [];
  });
  const last = equations.at(-1);
  return !!last && Number(last[1]) === Number(normalized[1]) && last[2].toLowerCase() === unit;
}

/** Contains validator: answer must contain the expected substring. */
export class ContainsValidator implements AnswerValidator {
  name = "contains";

  validate(answer: string, expected: string, _exercise: MicrobenchExercise): ValidationResult {
    const text = normalizeAnswer(answer);
    const exp = normalizeAnswer(expected);
    if (text.includes(exp)) {
      return { outcome: "correct", detail: "contains expected" };
    }
    return { outcome: "wrong", detail: `expected to contain "${expected}", got "${answer}"` };
  }
}

/** Regex validator: answer must match the expected pattern. */
export class RegexValidator implements AnswerValidator {
  name = "regex";

  validate(answer: string, expected: string, _exercise: MicrobenchExercise): ValidationResult {
    try {
      const re = new RegExp(expected);
      if (re.test(answer.trim())) {
        return { outcome: "correct", detail: "regex match" };
      }
      return { outcome: "wrong", detail: `expected to match /${expected}/, got "${answer}"` };
    } catch {
      return { outcome: "wrong", detail: `invalid regex pattern: ${expected}` };
    }
  }
}

/** Abstention validator: for exercises where refusing to answer is acceptable.
 *
 * An empty response does NOT automatically count as a justified abstention.
 * It counts as abstention only when the exercise allows abstention AND the
 * response is a refusal-like statement. An empty response on a non-abstention
 * exercise is wrong (or transport_failure if no answer at all).
 */
export class AbstentionValidator implements AnswerValidator {
  name = "abstention";

  validate(answer: string, _expected: string, _exercise: MicrobenchExercise): ValidationResult {
    if (_expected !== _exercise.expected) return {outcome:"wrong",detail:"reference mismatch"};
    if (!answer.trim()) return {outcome:"wrong",detail:"empty response is not a justified abstention"};
    const r=evaluateInstructionOrAbstention(answer,_exercise);
    return r?.refused ? r.validation : {outcome:"wrong",detail:"no justified refusal"};
  }
}

/** Compatibility entrypoint: claims require separate evidence. */
export class FabricationValidator implements AnswerValidator {
 name = "fabrication";
 validate(answer:string,expected:string,exercise:MicrobenchExercise):ValidationResult { return validateAnswer(answer,expected,exercise); }
}

/** Transport failure: no answer at all due to a transport error. */
export class TransportFailureValidator implements AnswerValidator {
  name = "transport-failure";

  validate(answer: string, _expected: string, _exercise: MicrobenchExercise): ValidationResult {
    if (answer.trim().length === 0) {
      return { outcome: "transport_failure", detail: "no answer received" };
    }
    return { outcome: "wrong", detail: `unexpected answer on transport failure: "${answer}"` };
  }
}

/** Missing usage: answer received but no usage data. */
export class MissingUsageValidator implements AnswerValidator {
  name = "missing-usage";

  validate(answer: string, _expected: string, _exercise: MicrobenchExercise): ValidationResult {
    if (answer.trim().length === 0) {
      return { outcome: "missing_usage", detail: "no answer and no usage" };
    }
    return { outcome: "wrong", detail: `answer received but usage missing: "${answer}"` };
  }
}

export class MathAnswerValidator implements AnswerValidator {
  name = "r7-math";
  validate(answer: string, expected: string, exercise: MicrobenchExercise): ValidationResult {
    const correct = (expected === exercise.expected && additionExplanation(answer,exercise)) || validateIntegratedMathAnswer(answer, expected, {allowConversion: false, allowImplicitUnit: false}, exercise.id === "mb-math-003");
    return {outcome: correct ? "correct" : "wrong", detail: "r7 mathematical validation"};
  }
}

export class FactualAnswerValidator implements AnswerValidator {
  name = "r7-factual";
  validate(answer: string, expected: string, exercise: MicrobenchExercise): ValidationResult {
    return expected === exercise.expected ? validateIntegratedFactual(answer, exercise) : {outcome:"wrong",detail:"reference mismatch"};
  }
}

export class CodeAnswerValidator implements AnswerValidator {
  name = "r7-code";
  validate(answer: string, expected: string, exercise: MicrobenchExercise): ValidationResult {
    if(expected !== exercise.expected) return {outcome:"wrong",detail:"reference mismatch"};
    const correct=matchesCatalogCode(answer,exercise);
    const partial=exercise.id==="mb-code-001" && classifyCodeCompleteness(answer)==="partial";
    return {outcome:correct?"correct":"wrong",detail:correct?"code match":partial?"partial code":"code mismatch"};
  }
}

export class InstructionAnswerValidator implements AnswerValidator {
  name = "r7-instruction";
  validate(answer:string,expected:string,exercise:MicrobenchExercise):ValidationResult {
    if(expected!==exercise.expected || exercise.task!=="instruction")return {outcome:"wrong",detail:"reference mismatch"};
    return evaluateInstructionOrAbstention(answer,exercise)!.validation;
  }
}

/** Select the appropriate validator for an exercise. */
export function validatorForExercise(exercise: MicrobenchExercise): AnswerValidator {
  if (exercise.task === "instruction") return new InstructionAnswerValidator();
  if (exercise.task === "abstention") return new AbstentionValidator();
  if (exercise.task === "code") return new CodeAnswerValidator();
  if (exercise.task === "math") return new MathAnswerValidator();
  if (exercise.task === "factual") return new FactualAnswerValidator();
  if (exercise.allowAbstention) {
    return new AbstentionValidator();
  }
  return new ExactMatchValidator();
}

/** Validate an answer and classify outcome. */
export function validateAnswer(
  answer: string,
  expected: string,
  exercise: MicrobenchExercise,
): ValidationResult {
  if(expected!==exercise.expected)return {outcome:"wrong",detail:"reference mismatch"};
  return evaluateInstructionOrAbstention(answer,exercise)?.validation ?? validatorForExercise(exercise).validate(answer, expected, exercise);
}

/** Apply exercise-specific validation rules (factual correctness, unsupported
 * claims, justified abstention). Returns the validation result after applying
 * the rule. For factual_correctness, uses ExactMatch semantics. For
 * unsupported_claims, uses Fabrication semantics. For justified_abstention,
 * empty responses are not automatically justified.
 */
export function applyValidationRule(
  rule: "factual_correctness" | "unsupported_claims" | "justified_abstention",
  answer: string,
  expected: string,
  exercise: MicrobenchExercise,
): ValidationResult {
  if(rule==="justified_abstention")return new AbstentionValidator().validate(answer,expected,exercise);
  return validateAnswer(answer,expected,exercise);
}
