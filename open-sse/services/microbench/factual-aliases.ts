import {normalizeFactualAnswer} from "./factual-normalization.ts";
import type {MicrobenchExercise} from "./types.ts";
export const FACTUAL_ALIAS_VERSION = "r7-factual-alias-v1";
const aliases: Readonly<Record<string, readonly string[]>> = Object.freeze({
 "mb-factual-001": ["Tokyo","Tokio","Tōkyō"],
 "mb-factual-002": ["William Shakespeare","Shakespeare","W. Shakespeare"],
 "mb-factual-003": ["Au"],
 "mb-factual-004": ["1989"],
 "mb-factual-005": ["Jupiter","Júpiter"],
 "mb-factual-006": ["Vatican City","Vatican City State","State of Vatican City","Ciudad del Vaticano"],
 "mb-factual-007": ["299792"],
 "mb-factual-008": ["Gold","Oro"],
});
export function matchesFactualAlias(answer: string, exercise: MicrobenchExercise): boolean {
 if (exercise.task !== "factual") return false;
 const sensitive = exercise.id === "mb-factual-003";
 const normalized = normalizeFactualAnswer(answer,sensitive);
 const expected = normalizeFactualAnswer(exercise.expected,sensitive);
 if (normalized === null || expected === null) return false;
 const list = Object.hasOwn(aliases,exercise.id) ? aliases[exercise.id] : undefined;
 if (!list || normalizeFactualAnswer(list[0],sensitive) !== expected) return normalized === expected;
 return list.some(alias => normalizeFactualAnswer(alias,sensitive) === normalized);
}
