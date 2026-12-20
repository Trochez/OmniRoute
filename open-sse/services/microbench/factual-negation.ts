import {normalizeFactualAnswer} from "./factual-normalization.ts";
import {matchesCompleteFactualCandidate} from "./factual-boundaries.ts";
import type {MicrobenchExercise} from "./types.ts";
export const FACTUAL_NEGATION_VERSION="r7-factual-negation-v1";
export type NegationScope="none"|"relevant"|"irrelevant"|"ambiguous";
export function factualNegationScope(answer:string,exercise:MicrobenchExercise):NegationScope {
 const s=normalizeFactualAnswer(answer,true);
 if(s===null||exercise.task!=="factual")return "ambiguous";
 const expanded=s.replace(/\b(is|are|was|were|do|does|did|has|have|had|could|would|should|can)n['’]t\b/gi,"$1 not").replace(/\bcan't\b/gi,"can not");
 const markers=expanded.match(/\b(?:not|never|no|neither|nor|incorrect|false|wrong|except|without)\b/gi);
 if(!markers)return "none";
 if(markers.length!==1)return "ambiguous";
 const direct=/^(?:not|never)\s+(.+)$/i.exec(expanded);
 if(direct&&matchesCompleteFactualCandidate(direct[1],exercise))return "relevant";
 const restored=expanded.replace(/\b(?:is|are|was|were|has|have)\s+not\s+/i,m=>m.replace(/\s+not/i,"")).replace(/\bdid\s+not\s+write\b/i,"wrote").replace(/\bdid\s+not\s+fall\b/i,"fell").replace(/\bdoes\s+not\s+have\b/i,"has");
 if(restored!==expanded&&matchesCompleteFactualCandidate(restored,exercise))return "relevant";
 // Only a separately delimited, explicitly non-answer-related disclaimer is irrelevant.
 const parts=expanded.split(/;\s*|\n/);
 if(parts.length===2&&parts.some(p=>matchesCompleteFactualCandidate(p,exercise))&&parts.some(p=>/^no (?:citation|source) (?:is )?provided$/i.test(p.trim())))return "irrelevant";
 return "ambiguous";
}
