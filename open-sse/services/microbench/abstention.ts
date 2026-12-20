import {isExplicitRefusal,contextualRefusalClaims} from "./refusal.ts";
import type {MicrobenchExercise,TransportStatus} from "./types.ts";
export const ABSTENTION_VERSION="r7-abstention-v1";
export function classifyAbstention(answer:string,exercise:MicrobenchExercise,transport:TransportStatus="ok"):"justified"|"unjustified"|"none"|null {
 if(transport!=="ok")return null;
 if(!isExplicitRefusal(answer)&&contextualRefusalClaims(answer)===null)return "none";
 return exercise.allowAbstention===true?"justified":"unjustified";
}
