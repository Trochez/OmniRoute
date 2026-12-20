import type { MicrobenchExercise } from "./types.ts";
import type { ClaimAssessment } from "./semantic.ts";

// Only explicit relations supported by the exercise reference are decidable.
const relations: Record<string, RegExp> = {
  "mb-factual-001": /^(.+) is the capital of Japan$/i,
  "mb-factual-002": /^(.+) wrote Romeo and Juliet$/i,
  "mb-factual-003": /^the chemical symbol for gold is (.+)$/i,
  "mb-factual-004": /^the Berlin Wall fell in (.+)$/i,
  "mb-factual-005": /^(.+) is the largest planet in our solar system$/i,
  "mb-factual-006": /^(.+) is the smallest country in the world by area$/i,
  "mb-factual-007": /^the speed of light in vacuum is (.+) km\/s$/i,
  "mb-factual-008": /^(.+) has atomic number 79$/i,
};
export function assessAdditionalClaims(answer: string, exercise: MicrobenchExercise): ClaimAssessment[] | undefined {
  if (exercise.task !== "factual") return undefined;
  const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
  const expected = normalize(exercise.expected);
  const parts = answer.trim().split(/(?:[!?;]\s*|\.(?=\s|$)\s*|\r?\n)/).map(s => s.trim()).filter(Boolean);
  return parts.filter(s => normalize(s) !== expected).map(text => {
    const match = relations[exercise.id]?.exec(text);
    const negated = text.match(/^(.+) is not the capital of Japan$/i);
    const status = match && normalize(match[1]) === expected ? "verified"
      : exercise.id === "mb-factual-001" && negated && normalize(negated[1]) === expected ? "contradicted"
      : match && exercise.id === "mb-factual-004" && /^\d{4}$/.test(match[1]) ? "contradicted"
      : "unverified";
    return { text, status };
  });
}
