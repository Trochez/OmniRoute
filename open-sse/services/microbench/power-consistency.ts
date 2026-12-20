import {abstentionEvidence} from "./abstention-rate.ts";
import {uniquePowerRows} from "./unique-power.ts";
import type {ExerciseResult,MicrobenchExercise} from "./types.ts";
import {answerableEvidence} from "./answerable.ts";
import {consistencyEvidence} from "./consistency.ts";
export const METRIC_EVIDENCE_VERSION="r7-pc-v3";
export function powerConsistencyEvidence(modelId:string,providerId:string,rows:readonly ExerciseResult[],catalog:readonly MicrobenchExercise[]){
 const selected=rows.filter(r=>r.modelId===modelId&&r.providerId===providerId);
 const {selected:unique,...identityAudit}=uniquePowerRows(selected);
 return {abstention:abstentionEvidence(selected,catalog),identityAudit,version:METRIC_EVIDENCE_VERSION,excludedOtherTargets:rows.length-selected.length,answerable:answerableEvidence(unique,catalog),consistency:consistencyEvidence(selected)};
}
