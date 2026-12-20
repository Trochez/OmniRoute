import {assessInstruction} from "./instruction-validator.ts";
import type {MicrobenchExercise} from "./types.ts";
export const INSTRUCTION_FORMAT_VERSION="r7-instruction-format-v1";
const references:Readonly<Record<string,string>>=Object.freeze({"mb-instruction-001":"ACKNOWLEDGED","mb-instruction-002":"red, blue, yellow","mb-instruction-003":"yes","mb-instruction-004":"tsetimno","mb-instruction-005":"42","mb-instruction-006":"This is a sentence.","mb-instruction-007":"a,e,i,o,u","mb-instruction-008":"#FFFFFF"});
export function instructionFormatEvidence(answer:string,e:MicrobenchExercise){
 if(e.task!=="instruction"||!Object.hasOwn(references,e.id)||references[e.id]!==e.expected)return null;
 const a=assessInstruction(answer,e);
 return {correct:a.correct,format:Number(a.format),constraints:Number(a.constraints),instructionFollowing:Number(a.constraints)};
}
