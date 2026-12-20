import {normalizeCodeAnswer} from "./code-normalization.ts";
export const CODE_STRUCTURE_VERSION="r7-code-structure-v1";
export interface CodeFunctionStructure {name:string;parameters:string[];left:string;operator:string;right:string;form:"function"|"arrow";}
export function parseCodeFunction(input:string):CodeFunctionStructure|null {
 const s=normalizeCodeAnswer(input);
 if(s===null||s.length>1024)return null;
 const id="[A-Za-z_$][A-Za-z0-9_$]{0,63}";
 const reserved=new Set(["return","function","const","let","var","if","else","class","new","this","super","await","yield","import","export","default","delete","typeof","void","in","instanceof","true","false","null","undefined","eval","arguments","for","while","switch","case","break","continue","throw","try","catch","finally","with","debugger","do","enum","implements","interface","package","private","protected","public","static"]);
 const params="("+id+")\\s*,\\s*("+id+")";
 const expr="("+id+")\\s*(\\+|-|\\*|/|%)\\s*("+id+")";
 const patterns=[new RegExp("^\\s*function\\s+("+id+")\\s*\\(\\s*"+params+"\\s*\\)\\s*\\{\\s*return[ \\t]+"+expr+"\\s*;?\\s*\\}\\s*;?\\s*$"),new RegExp("^\\s*const\\s+("+id+")\\s*=\\s*\\(\\s*"+params+"\\s*\\)\\s*=>\\s*"+expr+"\\s*;?\\s*$"),new RegExp("^\\s*const\\s+("+id+")\\s*=\\s*\\(\\s*"+params+"\\s*\\)\\s*=>\\s*\\{\\s*return[ \\t]+"+expr+"\\s*;?\\s*\\}\\s*;?\\s*$")];
 for(const [i,p] of patterns.entries()){
  const m=p.exec(s);if(!m)continue;
  const [,name,a,b,left,operator,right]=m;
  if([name,a,b,left,right].some(x=>reserved.has(x))||a===b)return null;
  return {name,parameters:[a,b],left,operator,right,form:i===0?"function":"arrow"};
 }
 return null;
}
