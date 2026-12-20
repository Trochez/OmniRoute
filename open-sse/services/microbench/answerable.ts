import type {ExerciseResult,MicrobenchExercise} from "./types.ts";
import {powerEvidence} from "./power.ts";
export const ANSWERABLE_VERSION="r7-answerable-v1";
export function answerableEvidence(results:readonly ExerciseResult[],exercises:readonly MicrobenchExercise[]){
 const eligibility=new Map<string,boolean|null>();
 for(const e of exercises){const old=eligibility.get(e.id);eligibility.set(e.id,old===undefined||old===e.allowAbstention?e.allowAbstention:null);}
 let answerable=0,correct=0,abstentionEligible=0,unknownEligibility=0;
 for(const r of results){
 if(r.transportStatus!=="ok")continue;
 const semantic=r.evaluation?r.evaluation.semantic:r.semanticStatus;
 if(semantic===null)continue;
 const allowed=eligibility.get(r.exerciseId);
 if(allowed===false){answerable++;if(semantic==="correct")correct++;}
 else if(allowed===true)abstentionEligible++;
 else unknownEligibility++;
 }
 return {version:ANSWERABLE_VERSION,power:powerEvidence(results),answerable,correct,abstentionEligible,unknownEligibility,accuracy:answerable?correct/answerable:null};
}
