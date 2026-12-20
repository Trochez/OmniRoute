import {matchesCompleteFactualCandidate} from "./factual-boundaries.ts";
import {matchesParameterizedFactual} from "./factual-parameterized.ts";
import {factualClaimCoverage} from "./factual-claim-coverage.ts";
import {factualContradiction} from "./factual-contradiction.ts";
import type {MicrobenchExercise,ValidationResult} from "./types.ts";
export function validateIntegratedFactual(answer:string,exercise:MicrobenchExercise):ValidationResult {
 if(exercise.parameterized?.templateId==="mb-param-factual")return {outcome:matchesParameterizedFactual(answer,exercise)?"correct":"wrong",detail:"parameterized factual validation"};
 if(matchesCompleteFactualCandidate(answer,exercise))return {outcome:"correct",detail:"complete factual match"};
 const evidence=factualClaimCoverage(answer,exercise);
 if(evidence.contradicted>0||factualContradiction(answer,exercise)==="contradicted")return {outcome:"wrong",detail:"contradicted factual answer"};
 return {outcome:evidence.claims!==null?"correct":"wrong",detail:"factual conclusion validation"};
}
