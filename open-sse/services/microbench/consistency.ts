import type {ExerciseResult} from "./types.ts";
import {comparableGroups} from "./comparable-groups.ts";
export const CONSISTENCY_VERSION="r7-consistency-v1";
export function consistencyEvidence(rows:readonly ExerciseResult[]){
 const {groups,...audit}=comparableGroups(rows);
 let evaluable=0,correct=0,insufficient=0;
 for(const group of groups.values()){
 if(group.length<2){insufficient++;continue;}
 evaluable++;
 if(group.every(r=>(r.evaluation?r.evaluation.semantic:r.semanticStatus)==="correct"))correct++;
 }
 return {...audit,version:CONSISTENCY_VERSION,evaluable,correct,insufficient,consistency:evaluable?correct/evaluable:null};
}
