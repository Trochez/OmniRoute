import {parseCodeFunction} from "./code-structure.ts";
export const CODE_EQUIVALENCE_VERSION="r7-code-equivalence-v1";
export function matchesSumFunction(answer:string):boolean {
 const f=parseCodeFunction(answer);
 if(!f||f.form!=="function"||f.name!=="sum"||f.operator!=="+")return false;
 const [a,b]=f.parameters;
 return f.left===a&&f.right===b;
}
