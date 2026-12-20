import type {ExerciseResult,MicrobenchExercise} from "./types.ts";
import {uniquePowerRows} from "./unique-power.ts";
export function abstentionEvidence(rows:readonly ExerciseResult[],catalog:readonly MicrobenchExercise[]){
 const eligibility=new Map<string,boolean|null>();
 for(const e of catalog){const old=eligibility.get(e.id);eligibility.set(e.id,old===undefined||old===e.allowAbstention?e.allowAbstention:null);}
 let eligible=0,justified=0,unknown=0,transportFailures=0;
 for(const r of uniquePowerRows(rows).selected){
 if(r.transportStatus!=="ok"){transportFailures++;continue;}
 if(eligibility.get(r.exerciseId)!==true)continue;
 if(!r.evaluation||r.evaluation.semantic===null||r.evaluation.abstention===null){unknown++;continue;}
 eligible++;if(r.evaluation.abstention==="justified")justified++;
 }
 return {version:"r7-abstention-rate-v1",eligible,justified,unknown,transportFailures,rate:eligible?justified/eligible:null};
}
