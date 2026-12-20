import {parseCodeFunction} from "./code-structure.ts";
export const CODE_SEMANTICS_VERSION="r7-code-semantics-v1";
export interface CodeOperation {name:string;arity:2;operator:string;operands:[number,number];}
export function canonicalCodeOperation(answer:string):CodeOperation|null {
 const f=parseCodeFunction(answer);
 if(!f)return null;
 const left=f.parameters.indexOf(f.left),right=f.parameters.indexOf(f.right);
 if(left<0||right<0)return null;
 return {name:f.name,arity:2,operator:f.operator,operands:[left,right]};
}
export function equivalentCodeOperations(answer:string,reference:string):boolean {
 const a=canonicalCodeOperation(answer),b=canonicalCodeOperation(reference);
 return a!==null&&b!==null&&a.name===b.name&&a.arity===b.arity&&a.operator===b.operator&&a.operands[0]===b.operands[0]&&a.operands[1]===b.operands[1];
}
