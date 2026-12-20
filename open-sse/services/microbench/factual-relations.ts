import {normalizeFactualAnswer} from "./factual-normalization.ts";
import {matchesFactualAlias} from "./factual-aliases.ts";
import type {MicrobenchExercise} from "./types.ts";
export const FACTUAL_RELATION_VERSION = "r7-factual-relation-v1";
const rules: Readonly<Record<string, readonly RegExp[]>> = {
 "mb-factual-001": [/^(.+) is the capital of japan$/i,/^the capital of japan is (.+)$/i,/^japan's capital is (.+)$/i],
 "mb-factual-002": [/^(.+) wrote romeo and juliet$/i,/^romeo and juliet was written by (.+)$/i,/^the author of romeo and juliet is (.+)$/i],
 "mb-factual-003": [/^the chemical symbol for gold is (.+)$/i,/^(.+) is the chemical symbol for gold$/i,/^gold's chemical symbol is (.+)$/i],
 "mb-factual-004": [/^the berlin wall fell in (.+)$/i,/^(.+) is the year the berlin wall fell$/i],
 "mb-factual-005": [/^(.+) is the largest planet in (?:our|the) solar system$/i,/^the largest planet in (?:our|the) solar system is (.+)$/i],
 "mb-factual-006": [/^(.+) is the smallest country in the world by area$/i,/^the smallest country in the world by area is (.+)$/i],
 "mb-factual-007": [/^the speed of light in vacuum is (.+) km\/s$/i,/^(.+) km\/s is the speed of light in vacuum$/i],
 "mb-factual-008": [/^(.+) has atomic number 79$/i,/^the element with atomic number 79 is (.+)$/i,/^atomic number 79 corresponds to (.+)$/i],
};
export function extractFactualRelationValue(answer: string, exercise: MicrobenchExercise): string | null {
 if (exercise.task !== "factual" || !Object.hasOwn(rules,exercise.id)) return null;
 const value=normalizeFactualAnswer(answer,true);
 if (value===null || value.includes("\n")) return null;
 for (const rule of rules[exercise.id]) {
  const match=rule.exec(value);
  if (match) return match[1];
 }
 return null;
}
export function matchesFactualRelation(answer: string, exercise: MicrobenchExercise): boolean {
 const value=extractFactualRelationValue(answer,exercise);
 return value!==null && matchesFactualAlias(value,exercise);
}
