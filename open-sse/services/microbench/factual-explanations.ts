import {normalizeFactualAnswer} from "./factual-normalization.ts";
import {matchesCompleteFactualCandidate} from "./factual-boundaries.ts";
import type {MicrobenchExercise} from "./types.ts";
export const FACTUAL_EXPLANATION_VERSION = "r7-factual-explanation-v1";
export interface FactualExplanation {
 conclusion: string | null;
 additional: string[];
 correct: boolean;
}
export function evaluateFactualExplanation(answer: string, exercise: MicrobenchExercise): FactualExplanation {
 const invalid = {conclusion:null,additional:[],correct:false};
 if (exercise.task !== "factual" || normalizeFactualAnswer(answer,true)===null) return invalid;
 const parts=answer.trim().split(/(?:\r?\n|;\s*|\.\s+(?!Shakespeare\b))/i).map(x=>x.trim()).filter(Boolean);
 const matches=(s:string)=>matchesCompleteFactualCandidate(s,exercise);
 const candidates=parts.map(part=>{
  const normalized=normalizeFactualAnswer(part,true);
  if(normalized===null)return {part,value:null,explicit:false};
  const marker=/^(?:final answer|answer|conclusion|therefore|thus)\s*[:,]\s*(.+)$/i.exec(normalized);
  return {part,value:marker?marker[1]:normalized,explicit:!!marker};
 });
 const explicit=candidates.filter(c=>c.explicit);
 if(explicit.length>1)return invalid;
 const chosen=explicit[0]??candidates.find(c=>c.value!==null&&matches(c.value));
 if(!chosen||chosen.value===null||!matches(chosen.value))return invalid;
 const additional=candidates.filter(c=>c!==chosen).map(c=>c.part);
 // Only independently matching restatements are accepted at this stage.
 // Unverified additional claims are retained for later claim assessment.
 return {conclusion:chosen.value,additional,correct:additional.every(matches)};
}
