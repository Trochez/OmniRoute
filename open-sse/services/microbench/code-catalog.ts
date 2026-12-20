import {normalizeCodeAnswer} from "./code-normalization.ts";
import {diagnoseCodeOperation} from "./code-diagnosis.ts";
import type {MicrobenchExercise} from "./types.ts";
export function matchesCatalogCode(answer:string,exercise:MicrobenchExercise):boolean {
 const s=normalizeCodeAnswer(answer)?.trim();
 if(!s||s.length>1024||exercise.task!=="code")return false;
 switch(exercise.id){
 case "mb-code-001":return diagnoseCodeOperation(s,exercise.expected)==="correct";
 case "mb-code-002":return exercise.expected==="8"&&s==="8";
 case "mb-code-003":return exercise.expected==="SELECT * FROM users;"&&/^select\s+\*\s+from\s+users\s*;?$/i.test(s);
 case "mb-code-004":return exercise.expected==="const name = value;"&&/^const[ \t]+[A-Za-z_$][\w$]*[ \t]*=[ \t]*(?:value|[0-9]+|true|false|null)[ \t]*;?$/.test(s)&&!/^const[ \t]+(?:const|let|var|return|class|function|if|else|await|yield|new|this|super|import|export|default|true|false|null|eval|arguments|for|while|switch|case|break|continue|throw|try|catch|finally|with|debugger|do|enum|implements|interface|package|private|protected|public|static|delete|typeof|void|in|instanceof)\b/.test(s);
 case "mb-code-005":return exercise.expected==="O(log n)"&&/^O\(\s*log\s+n\s*\)$/.test(s);
 case "mb-code-006":return exercise.expected==="def is_palindrome(s): return s == s[::-1]"&&/^def[ \t]+is_palindrome\([ \t]*([A-Za-z_][A-Za-z0-9_]*)[ \t]*\):(?:[ \t]+|\n[ \t]+)return[ \t]+\1[ \t]*==[ \t]*\1\[[ \t]*:[ \t]*:[ \t]*-1[ \t]*\]$/.test(s)&&!/^def[ \t]+is_palindrome\([ \t]*(?:False|None|True|and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)\b/.test(s);
 case "mb-code-007":return exercise.expected==="object"&&s==="object";
 case "mb-code-008":return exercise.expected==="SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees);"&&/^select\s+max\s*\(\s*salary\s*\)\s+from\s+employees\s+where\s+salary\s*<\s*\(\s*select\s+max\s*\(\s*salary\s*\)\s+from\s+employees\s*\)\s*;?$/i.test(s);
 default:return false;
 }
}
