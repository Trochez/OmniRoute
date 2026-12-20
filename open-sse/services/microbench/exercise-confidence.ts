import type {ExerciseResult} from "./types.ts";
import {uniquePowerRows} from "./unique-power.ts";
import {wilson95} from "./confidence.ts";
export function exerciseConfidence(rows:readonly ExerciseResult[]){
 const groups=new Map<string,boolean[]>();
 for(const r of uniquePowerRows(rows).selected){
 if(r.transportStatus!=="ok")continue;
 const semantic=r.evaluation?r.evaluation.semantic:r.semanticStatus;
 if(semantic==null)continue;
 const g=groups.get(r.exerciseId)??[];g.push(semantic==="correct");groups.set(r.exerciseId,g);
 }
 const correct=[...groups.values()].filter(g=>g.every(Boolean)).length;
 return {version:"r7-exercise-unanimity-v1",correct,total:groups.size,interval:wilson95(correct,groups.size)};
}
