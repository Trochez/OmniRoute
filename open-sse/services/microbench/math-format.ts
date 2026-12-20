import {canonicalDirectNumber,normalizeMathInput,validateArithmeticMathAnswer} from "./math-validator.ts";
import type {MicrobenchExercise} from "./types.ts";
/** Verify a closed addition explanation against the actual prompt, not just its final number. */
export function additionExplanation(answer:string,e:MicrobenchExercise):boolean {
 const p=/^Only the number: (\d+) \+ (\d+) = \?$/.exec(e.prompt);
 const t=normalizeMathInput(answer);
 if(!p||!t||e.task!=="math"||e.parameterized?.templateId!=="mb-param-math")return false;
 const [,a,b]=p,c=e.expected;
 if(!/^\d+$/.test(c)||!validateArithmeticMathAnswer(a+"+"+b,c))return false;
 const lines=t.split("\n").filter(Boolean);
 if(lines.pop()!=="\\boxed{"+c+"}")return false;
 const allowed=new Set([a+" + "+b+" = "+c,"The result of "+a+" + "+b+" is calculated by adding "+b+" to "+a+".","**Step-by-Step Explanation:**","1. Start with "+a+".","1. Start with the number "+a+".","2. Add "+b+" to it.","3. "+a+" + "+b+" equals "+c+".","4. Thus, "+a+" + "+b+" = "+c+".","**Answer:**","The final answer is "+c+", so the solution is:"]);
 if(b==="10"&&a.length===2&&c.length===2&&a[1]===c[1])allowed.add("3. Since adding 10 increases the tens digit by 1, "+a[0]+" tens become "+c[0]+" tens, keeping the ones digit unchanged ("+a[1]+").");
 return lines.length>0&&lines.every(l=>allowed.has(l))&&lines.some(l=>l===a+" + "+b+" = "+c||l==="3. "+a+" + "+b+" equals "+c+".");
}
export function numericFormat(answer:string,e:MicrobenchExercise){
 if(e.task!=="math"||!e.prompt.startsWith("Only the number:"))return undefined;
 const format=canonicalDirectNumber(answer)!==null?1:0;
 return {format,instructionFollowing:format};
}
