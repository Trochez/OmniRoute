import {normalizeFactualAnswer} from "./factual-normalization.ts";
import {matchesCompleteFactualCandidate} from "./factual-boundaries.ts";
import {extractFactualRelationValue} from "./factual-relations.ts";
import {factualNegationScope} from "./factual-negation.ts";
import type {MicrobenchExercise} from "./types.ts";
export const FACTUAL_CONTRADICTION_VERSION="r7-factual-contradiction-v1";
export type FactualContradiction="contradicted"|"compatible"|"unverified";
const alternatives:Readonly<Record<string,RegExp>>={
 "mb-factual-001":/^(?:kyoto|osaka|beijing|seoul)$/i,
 "mb-factual-002":/^(?:christopher marlowe|charles dickens|jane austen)$/i,
 "mb-factual-003":/^(?:Ag|Fe|Cu|Pb|Hg)$/,
 "mb-factual-004":/^\d{4}$/,
 "mb-factual-005":/^(?:saturn|earth|mars|neptune|uranus|venus|mercury)$/i,
 "mb-factual-006":/^(?:monaco|italy|san marino|nauru)$/i,
 "mb-factual-007":/^[+-]?\d+(?:\.\d+)?$/,
 "mb-factual-008":/^(?:silver|copper|iron|platinum|mercury)$/i
};
export function factualContradiction(answer:string,exercise:MicrobenchExercise):FactualContradiction {
 const s=normalizeFactualAnswer(answer,true);
 if(s===null||exercise.task!=="factual")return "unverified";
 if(matchesCompleteFactualCandidate(s,exercise))return "compatible";
 const parts=s.split(/(?:\n|;\s*|\.\s+(?!Shakespeare\b))/i).filter(Boolean);
 let unknown=false;
 for(const part of parts){
  const p=part.replace(/^(?:final answer|answer|conclusion)\s*:\s*/i,"");
  if(matchesCompleteFactualCandidate(p,exercise))continue;
  if(factualNegationScope(p,exercise)==="relevant")return "contradicted";
  const candidate=extractFactualRelationValue(p,exercise)??p;
  const rule=Object.hasOwn(alternatives,exercise.id)?alternatives[exercise.id]:undefined;
  if(rule?.test(candidate)&&!matchesCompleteFactualCandidate(candidate,exercise))return "contradicted";
  unknown=true;
 }
 return unknown?"unverified":"compatible";
}
