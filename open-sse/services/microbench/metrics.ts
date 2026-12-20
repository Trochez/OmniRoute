import type {ExerciseResult,MicrobenchExercise} from "./types.ts";
import {powerConsistencyEvidence} from "./power-consistency.ts";
import {qualityEvidence} from "./quality.ts";
import {hallucinationEvidence} from "./hallucination.ts";
import {speedEvidence} from "./speed.ts";
import {globalEvidence} from "./global.ts";
export function metricEvidence(modelId:string,providerId:string,rows:readonly ExerciseResult[],catalog:readonly MicrobenchExercise[]){
 const selected=rows.filter(r=>r.modelId===modelId&&r.providerId===providerId);
 const pc=powerConsistencyEvidence(modelId,providerId,selected,catalog);
 const quality=qualityEvidence(selected),hallucination=hallucinationEvidence(selected),speed=speedEvidence(selected);
 const global=globalEvidence({power:pc.answerable.power.power,consistency:null,quality:quality.quality,hallucination:hallucination.absence,speed:speed.speed});
 return {version:"r7-metrics-v1",pc,quality,hallucination,speed,global,consistencyEligibility:"provider_independence_unverified" as const};
}
