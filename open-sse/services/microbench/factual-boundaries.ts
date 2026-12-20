import {matchesFactualAlias} from "./factual-aliases.ts";
import {matchesFactualRelation,extractFactualRelationValue} from "./factual-relations.ts";
import {matchesFactualNumeric} from "./factual-numeric.ts";
import type {MicrobenchExercise} from "./types.ts";
export const FACTUAL_BOUNDARY_VERSION="r7-factual-boundary-v1";
/** Full candidate matching only; never substring or fuzzy matching. */
export function matchesCompleteFactualCandidate(answer:string,exercise:MicrobenchExercise):boolean {
 if(exercise.task!=="factual")return false;
 if(matchesFactualAlias(answer,exercise)||matchesFactualNumeric(answer,exercise)||matchesFactualRelation(answer,exercise))return true;
 const value=extractFactualRelationValue(answer,exercise);
 // Relation grammar already enforces the required unit. Numeric policy checks the entire capture.
 return value!==null && (exercise.id!=="mb-factual-007" || /^[0-9,. ]+$/.test(value)) && matchesFactualNumeric(value,exercise);
}
