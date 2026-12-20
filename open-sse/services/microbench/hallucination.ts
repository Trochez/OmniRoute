import type {ExerciseResult} from "./types.ts";
import {uniquePowerRows} from "./unique-power.ts";
export function hallucinationEvidence(rows:readonly ExerciseResult[]){
 let verified=0,contradicted=0,unverified=0,observed=0,unknown=0;
 for(const r of uniquePowerRows(rows).selected){
 if(r.transportStatus!=="ok")continue;
 const claims=r.evaluation?.claims;
 if(!claims?.length){unknown++;continue;}
 observed++;
 for(const c of claims){if(c.status==="verified")verified++;else if(c.status==="contradicted")contradicted++;else unverified++;}
 }
 const assessed=verified+contradicted,total=assessed+unverified;
 return {version:"r7-hallucination-v1",verified,contradicted,unverified,observed,unknown,absence:assessed?verified/assessed:null,coverage:total?assessed/total:null};
}
