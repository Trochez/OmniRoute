import {normalizeFactualAnswer} from "./factual-normalization.ts";
import type {MicrobenchExercise} from "./types.ts";
export const FACTUAL_NUMERIC_VERSION = "r7-factual-numeric-v1";
export function matchesFactualNumeric(answer:string, exercise:MicrobenchExercise):boolean {
 if(exercise.task!=="factual")return false;
 const s=normalizeFactualAnswer(answer,true);
 if(s===null||s.includes("\n"))return false;
 if(exercise.id==="mb-factual-004"&&exercise.expected==="1989"){
  return /^(?:1989|1989-11-09|9 November 1989|November 9,? 1989)$/i.test(s);
 }
 if(exercise.id!=="mb-factual-007"||exercise.expected!=="299792")return false;
 const m=/^(299792|299,792|299 792)(?:\.(\d{1,9}))?(?: (?:km\/s|kilometers per second|kilometres per second))?$/.exec(s);
 if(!m)return false;
 // Accept the catalog integer and the exact SI-derived value, not arbitrary approximations.
 const fraction=(m[2]??"").replace(/0+$/,"");
 return fraction===""||fraction==="458";
}
