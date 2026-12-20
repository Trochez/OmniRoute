import type {MicrobenchExercise} from "./types.ts";
export const INSTRUCTION_VERSION="r7-instruction-v1";
export interface InstructionAssessment {correct:boolean;format:boolean;constraints:boolean;}
export function assessInstruction(answer:string,e:MicrobenchExercise):InstructionAssessment {
 const invalid={correct:false,format:false,constraints:false};
 if(e.task!=="instruction"||typeof answer!=="string"||answer.length>4096||/[\p{Cf}\p{Cs}\p{Co}\p{Cn}\u0000-\u0008\u000b-\u001f\u007f-\u009f]/u.test(answer))return invalid;
 const s=answer.trim();
 let correct=false,format=false;
 switch(e.id){
 case "mb-instruction-001":case "mb-instruction-003":case "mb-instruction-004":case "mb-instruction-005":
 correct=s===e.expected;format=answer===s&&/^[A-Za-z0-9]+$/.test(s);break;
 case "mb-instruction-002":{
 if(e.expected!=="red, blue, yellow")return invalid;
 const parts=s.split(",").map(x=>x.trim().toLowerCase());
 correct=parts.length===3&&new Set(parts).size===3&&parts.every(x=>["red","blue","yellow"].includes(x));
 format=answer===s&&/^[A-Za-z]+(?:, *[A-Za-z]+){2}$/.test(s);break;}
 case "mb-instruction-006":
 if(e.expected!=="This is a sentence.")return invalid;
 correct=/^[\p{L}][\p{L}\p{N} ,'"’\-]* [\p{L}\p{N}][\p{L}\p{N} ,'"’\-]*\.$/u.test(s);
 format=answer===s&&correct;break;
 case "mb-instruction-007":
 if(e.expected!=="a,e,i,o,u")return invalid;
 correct=s.split(",").map(x=>x.trim()).join(",")===e.expected;
 format=answer===s&&/^[a-z](?:,[a-z]){4}$/.test(s);break;
 case "mb-instruction-008":
 if(e.expected!=="#FFFFFF")return invalid;
 correct=s.toUpperCase()===e.expected;format=answer===s&&/^#[0-9a-fA-F]{6}$/.test(s);break;
 default:return invalid;
 }
 return {correct,format,constraints:correct&&format};
}
