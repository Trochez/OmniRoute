import type {ClaimAssessment} from "./semantic.ts";
import type {SemanticStatus} from "./types.ts";
export const CLAIM_OUTCOME_VERSION="r7-claim-outcome-v1";
export function classifyClaimOutcome(base:Exclude<SemanticStatus,"fabricated">,claims:readonly ClaimAssessment[]|null){
 const verified=claims?.filter(c=>c.status==="verified").length??0;
 const contradicted=claims?.filter(c=>c.status==="contradicted").length??0;
 const unverified=claims?.filter(c=>c.status==="unverified").length??0;
 return {semantic:base,claimStatus:contradicted>0?"contradicted":unverified>0?"unverified":verified>0?"verified":null,verified,contradicted,unverified,absence:verified+contradicted>0?verified/(verified+contradicted):null};
}
