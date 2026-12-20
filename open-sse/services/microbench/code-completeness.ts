import {normalizeCodeAnswer} from "./code-normalization.ts";
import {diagnoseCodeOperation} from "./code-diagnosis.ts";
export type CodeCompleteness="complete"|"partial"|"invalid";
export function classifyCodeCompleteness(answer:string):CodeCompleteness {
 const normalized=normalizeCodeAnswer(answer);
 if(normalized===null||normalized.length>1024)return "invalid";
 if(diagnoseCodeOperation(normalized,"function sum(a,b){return a+b}")!=="structure")return "complete";
 const s=normalized.replace(/\s+/g," ");
 const id="[A-Za-z_$][A-Za-z0-9_$]{0,63}";
 const patterns=[
 new RegExp("^\\s*function\\s+"+id+"\\s*(?:\\(\\s*(?:"+id+"\\s*(?:,\\s*(?:"+id+"\\s*)?)?)?)?$"),
 new RegExp("^\\s*function\\s+"+id+"\\s*\\(\\s*(?:"+id+"(?:\\s*,\\s*"+id+")?)?\\s*\\)\\s*(?:\\{\\s*(?:return(?:[ \\t]+"+id+"(?:\\s*[+*/%-]\\s*(?:"+id+")?)?)?\\s*;?)?\\s*\\}?)?$"),
 new RegExp("^\\s*const\\s+"+id+"\\s*=\\s*\\(\\s*(?:"+id+"(?:\\s*,\\s*"+id+")?)?\\s*\\)\\s*=>\\s*(?:\\{\\s*(?:return\\s*)?\\}?|"+id+"\\s*[+*/%-]?\\s*)?$"),
 new RegExp("^\\s*(?:return[ \\t]+)?"+id+"\\s*[+*/%-]\\s*(?:"+id+")?\\s*;?\\s*$")
 ];
 return patterns.some(p=>p.test(s))?"partial":"invalid";
}
