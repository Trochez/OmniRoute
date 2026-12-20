import type {ExerciseResult} from "./types.ts";
export const POWER_VERSION="r7-power-v1";
export function powerEvidence(results:readonly ExerciseResult[]){
 let correct=0,evaluable=0,transportFailures=0,unknown=0,justified=0,unjustified=0,unknownAbstention=0,missingUsage=0;
 for(const r of results){
 if(r.usageStatus==="missing")missingUsage++;
 if(r.transportStatus!=="ok"){transportFailures++;continue;}
 const semantic=r.evaluation?r.evaluation.semantic:r.semanticStatus;
 if(semantic===null){unknown++;continue;}
 evaluable++;
 if(semantic==="correct")correct++;
 if(r.evaluation?.abstention==="justified")justified++;
 else if(r.evaluation?.abstention==="unjustified")unjustified++;
 else if(semantic==="abstention")unknownAbstention++;
 }
 return {version:POWER_VERSION,total:results.length,correct,evaluable,transportFailures,unknown,justified,unjustified,unknownAbstention,missingUsage,power:evaluable?correct/evaluable:null};
}
