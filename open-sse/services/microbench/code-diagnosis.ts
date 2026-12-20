import {parseCodeFunction} from "./code-structure.ts";
import {canonicalCodeOperation} from "./code-semantics.ts";
export type CodeDiagnosis="correct"|"invalid_reference"|"structure"|"name"|"unbound"|"operator"|"operands";
export function diagnoseCodeOperation(answer:string,reference:string):CodeDiagnosis {
 const ref=canonicalCodeOperation(reference);
 if(!ref)return "invalid_reference";
 const f=parseCodeFunction(answer);
 if(!f)return "structure";
 if(f.name!==ref.name)return "name";
 const actual=canonicalCodeOperation(answer);
 if(!actual)return "unbound";
 if(actual.operator!==ref.operator)return "operator";
 if(actual.operands.some((v,i)=>v!==ref.operands[i]))return "operands";
 return "correct";
}
