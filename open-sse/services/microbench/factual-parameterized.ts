import type {MicrobenchExercise} from "./types.ts";
export const PARAM_FACTUAL_VERSION="r7-param-factual-v1";
export function deriveParameterizedFactual(exercise:MicrobenchExercise):string|null {
 const p=exercise.parameterized;
 if(exercise.task!=="factual"||p?.templateId!=="mb-param-factual"||p.difficulty!==exercise.difficulty)return null;
 const m=/^Record A=(\d{1,3}), B=(\d{1,2}), C=(\d{1,3})\. Return only (the value of B|the value of C|the sum of A and C)\.$/.exec(exercise.prompt);
 if(!m)return null;
 const a=Number(m[1]),b=Number(m[2]),c=Number(m[3]);
 if(a<10||a>96||b<2||b>18||c!==a+b)return null;
 const rule=p.difficulty==="easy"?["the value of B",b]:p.difficulty==="medium"?["the value of C",c]:p.difficulty==="hard"?["the sum of A and C",a+c]:null;
 return rule&&m[4]===rule[0]?String(rule[1]):null;
}
export function matchesParameterizedFactual(answer:string,exercise:MicrobenchExercise):boolean {
 const expected=deriveParameterizedFactual(exercise);
 return expected!==null&&exercise.expected===expected&&typeof answer==="string"&&answer.trim()===expected;
}
