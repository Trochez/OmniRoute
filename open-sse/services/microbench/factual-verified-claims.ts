import {normalizeFactualAnswer} from "./factual-normalization.ts";
import {matchesCompleteFactualCandidate} from "./factual-boundaries.ts";
import {evaluateFactualExplanation} from "./factual-explanations.ts";
import type {MicrobenchExercise} from "./types.ts";
import type {ClaimAssessment} from "./semantic.ts";
export const FACTUAL_VERIFIED_CLAIMS_VERSION="r7-factual-verified-claims-v1";
// Explicit reference facts, independent of the model response. No substring matching.
const facts:Readonly<Record<string,readonly [string,RegExp]>>={
 "mb-factual-001":["Tokyo",/^Tokyo is (?:a city in Japan|in Japan)$/i],
 "mb-factual-002":["William Shakespeare",/^William Shakespeare was (?:an English playwright|a playwright)$/i],
 "mb-factual-003":["Au",/^Gold has atomic number 79$/i],
 "mb-factual-004":["1989",/^The Berlin Wall fell on (?:9 November 1989|November 9,? 1989|1989-11-09)$/i],
 "mb-factual-005":["Jupiter",/^Jupiter is a gas giant$/i],
 "mb-factual-006":["Vatican City",/^Vatican City is located (?:in|within) Rome$/i],
 "mb-factual-007":["299792",/^The speed of light in vacuum is 299792458 m\/s$/i],
 "mb-factual-008":["Gold",/^The chemical symbol for gold is Au$/]
};
export function isVerifiedFactualClaim(text:string,exercise:MicrobenchExercise):boolean {
 if(exercise.task!=="factual")return false;
 const s=normalizeFactualAnswer(text,true);
 if(s===null||s.includes("\n"))return false;
 if(matchesCompleteFactualCandidate(s,exercise))return true;
 const fact=Object.hasOwn(facts,exercise.id)?facts[exercise.id]:undefined;
 return !!fact&&exercise.expected===fact[0]&&fact[1].test(s);
}
export function assessVerifiedAdditionalClaims(answer:string,exercise:MicrobenchExercise):ClaimAssessment[]|undefined {
 if(exercise.task!=="factual")return undefined;
 const parsed=evaluateFactualExplanation(answer,exercise);
 if(parsed.conclusion===null)return [];
 return parsed.additional.map(text=>({text,status:isVerifiedFactualClaim(text,exercise)?"verified":"unverified"}));
}
