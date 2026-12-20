import {parseCodeFunction} from "./code-structure.ts";
export const CODE_ARROW_VERSION="r7-code-arrow-v1";
export function matchesSumArrow(answer:string):boolean {
 const f=parseCodeFunction(answer);
 return !!f&&f.form==="arrow"&&f.name==="sum"&&f.operator==="+"&&f.left===f.parameters[0]&&f.right===f.parameters[1];
}
