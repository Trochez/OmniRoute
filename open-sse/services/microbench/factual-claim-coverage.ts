import {assessContradictedAdditionalClaims} from "./factual-contradicted-claims.ts";
import {evaluateFactualExplanation} from "./factual-explanations.ts";
import type {MicrobenchExercise} from "./types.ts";
import type {ClaimAssessment} from "./semantic.ts";
export const FACTUAL_CLAIM_COVERAGE_VERSION="r7-factual-claim-coverage-v1";
export interface FactualClaimCoverage {
 claims:ClaimAssessment[]|null;
 verified:number;
 contradicted:number;
 unverified:number;
 coverage:number|null;
 hallucinationAbsence:number|null;
}
export function factualClaimCoverage(answer:string,exercise:MicrobenchExercise):FactualClaimCoverage {
 const parsed=evaluateFactualExplanation(answer,exercise);
 const claims=parsed.conclusion===null?null:assessContradictedAdditionalClaims(answer,exercise)??null;
 const verified=claims?.filter(c=>c.status==="verified").length??0;
 const contradicted=claims?.filter(c=>c.status==="contradicted").length??0;
 const unverified=claims?.filter(c=>c.status==="unverified").length??0;
 const total=verified+contradicted+unverified;
 const evaluated=verified+contradicted;
 return {claims,verified,contradicted,unverified,coverage:total?evaluated/total:null,hallucinationAbsence:evaluated?verified/evaluated:null};
}
