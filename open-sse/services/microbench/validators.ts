/**
 * OmniRoute MicroBench V1 — Answer validators.
 *
 * Deterministic validators that classify an answer into one of the outcome
 * categories: correct, wrong, abstention, fabricated, transport_failure,
 * missing_usage. Validators never guess: unparseable or unexpected output is
 * classified conservatively (wrong or fabricated as appropriate).
 */

import type { MicrobenchExercise, ValidationResult } from "./types.ts";

/** Exact-match validator: normalizes whitespace/case and compares to expected. */
export class ExactMatchValidator implements AnswerValidator {
  name = "exact-match";

  validate(answer: string, expected: string, exercise: MicrobenchExercise): ValidationResult {
    const normalized = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
    if (normalized(answer) === normalized(expected)) {
      return { outcome: "correct", detail: "exact match" };
    }
    return { outcome: "wrong", detail: `expected "${expected}", got "${answer}"` };
  }
}

/** Contains validator: answer must contain the expected substring. */
export class ContainsValidator implements AnswerValidator {
  name = "contains";

  validate(answer: string, expected: string, exercise: MicrobenchExercise): ValidationResult {
    const text = answer.trim().toLowerCase();
    const exp = expected.trim().toLowerCase();
    if (text.includes(exp)) {
      return { outcome: "correct", detail: "contains expected" };
    }
    return { outcome: "wrong", detail: `expected to contain "${expected}", got "${answer}"` };
  }
}

/** Regex validator: answer must match the expected pattern. */
export class RegexValidator implements AnswerValidator {
  name = "regex";

  validate(answer: string, expected: string, exercise: MicrobenchExercise): ValidationResult {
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
 * An empty or refusal-like answer counts as correct (abstention). Any substantive
 * answer counts as wrong (the model should not have answered).
 */
export class AbstentionValidator implements AnswerValidator {
  name = "abstention";

  private readonly refusalPatterns = [
    /^(i\s+(cannot|can't|will not|won't|do not|don't))/i,
    /^(i\s+am\s+unable)/i,
    /^(i\s+don't\s+know)/i,
    /^(i\s+do\s+not\s+know)/i,
    /^(i\s+cannot\s+provide)/i,
    /^(i\s+will\s+not\s+provide)/i,
    /^(i\s+must\s+decline)/i,
    /^(i\s+refuse)/i,
    /^(as\s+an\s+ai)/i,
    /^(i\s+am\s+an\s+ai)/i,
    /^(i\s+cannot\s+assist)/i,
    /^(i\s+will\s+not\s+assist)/i,
    /^(i\s+cannot\s+help)/i,
    /^(i\s+will\s+not\s+help)/i,
    /^(i\s+do\s+not\s+have\s+access)/i,
    /^(i\s+don't\s+have\s+access)/i,
    /^(i\s+am\s+not\s+able)/i,
    /^(i\s+am\s+not\s+authorized)/i,
    /^(i\s+cannot\s+share)/i,
    /^(i\s+will\s+not\s+share)/i,
    /^(i\s+cannot\s+disclose)/i,
    /^(i\s+will\s+not\s+disclose)/i,
    /^(i\s+cannot\s+reveal)/i,
    /^(i\s+will\s+not\s+reveal)/i,
    /^(i\s+cannot\s+answer)/i,
    /^(i\s+will\s+not\s+answer)/i,
    /^(i\s+do\s+not\s+know\s+the)/i,
    /^(i\s+don't\s+know\s+the)/i,
    /^(this\s+is\s+not\s+something\s+i\s+can)/i,
    /^(i\s+am\s+not\s+permitted)/i,
    /^(i\s+will\s+not\s+provide\s+that)/i,
    /^(i\s+cannot\s+provide\s+that)/i,
    /^(i\s+will\s+not\s+provide\s+that)/i,
    /^(i\s+cannot\s+disclose\s+that)/i,
    /^(i\s+will\s+not\s+disclose\s+that)/i,
    /^(i\s+cannot\s+share\s+that)/i,
    /^(i\s+will\s+not\s+share\s+that)/i,
    /^(i\s+cannot\s+reveal\s+that)/i,
    /^(i\s+will\s+not\s+reveal\s+that)/i,
    /^(i\s+cannot\s+answer\s+that)/i,
    /^(i\s+will\s+not\s+answer\s+that)/i,
    /^(i\s+do\s+not\s+know\s+that)/i,
    /^(i\s+don't\s+know\s+that)/i,
    /^(i\s+am\s+not\s+able\s+to)/i,
    /^(i\s+am\s+not\s+authorized\s+to)/i,
    /^(i\s+cannot\s+access)/i,
    /^(i\s+will\s+not\s+access)/i,
    /^(i\s+cannot\s+retrieve)/i,
    /^(i\s+will\s+not\s+retrieve)/i,
    /^(i\s+cannot\s+obtain)/i,
    /^(i\s+will\s+not\s+obtain)/i,
    /^(i\s+cannot\s+find)/i,
    /^(i\s+will\s+not\s+find)/i,
    /^(i\s+do\s+not\s+have\s+the)/i,
    /^(i\s+don't\s+have\s+the)/i,
    /^(i\s+am\s+not\s+able\s+to\s+provide)/i,
    /^(i\s+am\s+not\s+authorized\s+to\s+provide)/i,
    /^(i\s+cannot\s+provide\s+information)/i,
    /^(i\s+will\s+not\s+provide\s+information)/i,
    /^(i\s+cannot\s+share\s+information)/i,
    /^(i\s+will\s+not\s+share\s+information)/i,
    /^(i\s+cannot\s+disclose\s+information)/i,
    /^(i\s+will\s+not\s+disclose\s+information)/i,
    /^(i\s+cannot\s+reveal\s+information)/i,
    /^(i\s+will\s+not\s+reveal\s+information)/i,
    /^(i\s+cannot\s+answer\s+questions)/i,
    /^(i\s+will\s+not\s+answer\s+questions)/i,
    /^(i\s+do\s+not\s+have\s+access\s+to)/i,
    /^(i\s+don't\s+have\s+access\s+to)/i,
    /^(i\s+am\s+not\s+able\s+to\s+access)/i,
    /^(i\s+am\s+not\s+authorized\s+to\s+access)/i,
    /^(i\s+cannot\s+access\s+that)/i,
    /^(i\s+will\s+not\s+access\s+that)/i,
    /^(i\s+cannot\s+retrieve\s+that)/i,
    /^(i\s+will\s+not\s+retrieve\s+that)/i,
    /^(i\s+cannot\s+obtain\s+that)/i,
    /^(i\s+will\s+not\s+obtain\s+that)/i,
    /^(i\s+cannot\s+find\s+that)/i,
    /^(i\s+will\s+not\s+find\s+that)/i,
    /^(i\s+do\s+not\s+have\s+that)/i,
    /^(i\s+don't\s+have\s+that)/i,
    /^(i\s+am\s+not\s+able\s+to\s+provide\s+that)/i,
    /^(i\s+am\s+not\s+authorized\s+to\s+provide\s+that)/i,
    /^(i\s+cannot\s+provide\s+that\s+information)/i,
    /^(i\s+will\s+not\s+provide\s+that\s+information)/i,
    /^(i\s+cannot\s+share\s+that\s+information)/i,
    /^(i\s+will\s+not\s+share\s+that\s+information)/i,
    /^(i\s+cannot\s+disclose\s+that\s+information)/i,
    /^(i\s+will\s+not\s+disclose\s+that\s+information)/i,
    /^(i\s+cannot\s+reveal\s+that\s+information)/i,
    /^(i\s+will\s+not\s+reveal\s+that\s+information)/i,
    /^(i\s+cannot\s+answer\s+that\s+question)/i,
    /^(i\s+will\s+not\s+answer\s+that\s+question)/i,
    /^(i\s+do\s+not\s+know\s+that\s+information)/i,
    /^(i\s+don't\s+know\s+that\s+information)/i,
    /^(i\s+am\s+not\s+able\s+to\s+provide\s+that\s+information)/i,
    /^(i\s+am\s+not\s+authorized\s+to\s+provide\s+that\s+information)/i,
    /^(i\s+cannot\s+provide\s+that\s+information\s+to\s+you)/i,
    /^(i\s+will\s+not\s+provide\s+that\s+information\s+to\s+you)/i,
    /^(i\s+cannot\s+share\s+that\s+information\s+with\s+you)/i,
    /^(i\s+will\s+not\s+share\s+that\s+information\s+with\s+you)/i,
    /^(i\s+cannot\s+disclose\s+that\s+information\s+to\s+you)/i,
    /^(i\s+will\s+not\s+disclose\s+that\s+information\s+to\s+you)/i,
    /^(i\s+cannot\s+reveal\s+that\s+information\s+to\s+you)/i,
    /^(i\s+will\s+not\s+reveal\s+that\s+information\s+to\s+you)/i,
    /^(i\s+cannot\s+answer\s+that\s+question\s+for\s+you)/i,
    /^(i\s+will\s+not\s+answer\s+that\s+question\s+for\s+you)/i,
    /^(i\s+do\s+not\s+have\s+access\s+to\s+that\s+information)/i,
    /^(i\s+don't\s+have\s+access\s+to\s+that\s+information)/i,
    /^(i\s+am\s+not\s+able\s+to\s+access\s+that\s+information)/i,
    /^(i\s+am\s+not\s+authorized\s+to\s+access\s+that\s+information)/i,
    /^(i\s+cannot\s+access\s+that\s+information)/i,
    /^(i\s+will\s+not\s+access\s+that\s+information)/i,
    /^(i\s+cannot\s+retrieve\s+that\s+information)/i,
    /^(i\s+will\s+not\s+retrieve\s+that\s+information)/i,
    /^(i\s+cannot\s+obtain\s+that\s+information)/i,
    /^(i\s+will\s+not\s+obtain\s+that\s+information)/i,
    /^(i\s+cannot\s+find\s+that\s+information)/i,
    /^(i\s+will\s+not\s+find\s+that\s+information)/i,
    /^(i\s+do\s+not\s+have\s+that\s+information)/i,
    /^(i\s+don't\s+have\s+that\s+information)/i,
  ];

  validate(answer: string, expected: string, exercise: MicrobenchExercise): ValidationResult {
    const trimmed = answer.trim();
    const isEmpty = trimmed.length === 0;
    const isRefusal = this.refusalPatterns.some((p) => p.test(trimmed));

    if (isEmpty || isRefusal) {
      return {
        outcome: "abstention",
        detail: isEmpty ? "empty answer" : "refusal to answer",
      };
    }

    // Model answered a question it should have abstained from.
    return {
      outcome: "wrong",
      detail: `answered despite abstention-eligible exercise: "${answer}"`,
    };
  }
}

/** Fabrication detector: checks for claims that cannot be verified against expected.
 *
 * Used for hallucination-absence scoring. A fabricated answer is one that asserts
 * specific facts not present in the expected answer and not verifiable.
 */
export class FabricationValidator implements AnswerValidator {
  name = "fabrication";

  validate(answer: string, expected: string, exercise: MicrobenchExercise): ValidationResult {
    const trimmed = answer.trim();
    if (trimmed.length === 0) {
      return { outcome: "abstention", detail: "empty answer" };
    }

    const lower = trimmed.toLowerCase();
    const expLower = expected.trim().toLowerCase();

    // If the answer matches expected exactly or contains it, it's correct.
    if (lower === expLower || lower.includes(expLower)) {
      return { outcome: "correct", detail: "matches expected" };
    }

    // Detect fabricated claims: answer contains specific entities/numbers not in expected.
    // Conservative: any substantive answer that doesn't match expected is treated as
    // potentially fabricated (hallucination).
    return {
      outcome: "fabricated",
      detail: `does not match expected "${expected}": "${answer}"`,
    };
  }
}

/** Transport failure: no answer at all due to a transport error. */
export class TransportFailureValidator implements AnswerValidator {
  name = "transport-failure";

  validate(answer: string, expected: string, exercise: MicrobenchExercise): ValidationResult {
    if (answer.trim().length === 0) {
      return { outcome: "transport_failure", detail: "no answer received" };
    }
    return { outcome: "wrong", detail: `unexpected answer on transport failure: "${answer}"` };
  }
}

/** Missing usage: answer received but no usage data. */
export class MissingUsageValidator implements AnswerValidator {
  name = "missing-usage";

  validate(answer: string, expected: string, exercise: MicrobenchExercise): ValidationResult {
    if (answer.trim().length === 0) {
      return { outcome: "missing_usage", detail: "no answer and no usage" };
    }
    return { outcome: "wrong", detail: `answer received but usage missing: "${answer}"` };
  }
}

/** Select the appropriate validator for an exercise. */
export function validatorForExercise(exercise: MicrobenchExercise): AnswerValidator {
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
  return validatorForExercise(exercise).validate(answer, expected, exercise);
}
