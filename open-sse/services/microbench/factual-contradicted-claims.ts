import {normalizeFactualAnswer} from "./factual-normalization.ts";
import {isVerifiedFactualClaim,assessVerifiedAdditionalClaims} from "./factual-verified-claims.ts";
import {factualContradiction} from "./factual-contradiction.ts";
import type {MicrobenchExercise} from "./types.ts";
import type {ClaimAssessment} from "./semantic.ts";
export const FACTUAL_CONTRADICTED_CLAIMS_VERSION="r7-factual-contradicted-claims-v1";
const refs:Readonly<Record<string,readonly [string,RegExp]>>={
 "mb-factual-001":["Tokyo",/^Tokyo is (?:not (?:a city in Japan|in Japan)|in China)$/i],
 "mb-factual-002":["William Shakespeare",/^William Shakespeare was not (?:an English playwright|a playwright)$/i],
 "mb-factual-003":["Au",/^Gold has atomic number (?!0*79$)\d+$/i],
 "mb-factual-004":["1989",/^The Berlin Wall fell on (?:10 November 1989|November 10,? 1989|1989-11-10)$/i],
 "mb-factual-005":["Jupiter",/^Jupiter is (?:not a gas giant|a terrestrial planet)$/i],
 "mb-factual-006":["Vatican City",/^Vatican City is (?:not located (?:in|within) Rome|located in Paris)$/i],
 "mb-factual-007":["299792",/^The speed of light in vacuum is (?!0*299792458 m\/s$)\d+ m\/s$/],
 "mb-factual-008":["Gold",/^The chemical symbol for gold is (?:Ag|Fe|Cu|Pb|Hg)$/]
};
export function isContradictedFactualClaim(text:string,exercise:MicrobenchExercise):boolean {
 if(exercise.task!=="factual")return false;
 const s=normalizeFactualAnswer(text,true);
 if(s===null||s.includes("\n")||isVerifiedFactualClaim(s,exercise))return false;
 const ref=Object.hasOwn(refs,exercise.id)?refs[exercise.id]:undefined;
 if(!ref||exercise.expected!==ref[0])return false;
 return ref[1].test(s)||factualContradiction(s,exercise)==="contradicted";
}
export function assessContradictedAdditionalClaims(answer:string,exercise:MicrobenchExercise):ClaimAssessment[]|undefined {
 return assessVerifiedAdditionalClaims(answer,exercise)?.map(c=>c.status==="unverified"&&isContradictedFactualClaim(c.text,exercise)?{...c,status:"contradicted"}:c);
}
