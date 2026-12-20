import {classifyAbstention} from "./abstention.ts";
import {instructionFormatEvidence} from "./instruction-format.ts";
import type {MicrobenchExercise,ValidationResult,ResponseQualityDimensions} from "./types.ts";
export function evaluateInstructionOrAbstention(answer:string,e:MicrobenchExercise):{validation:ValidationResult;quality?:Partial<ResponseQualityDimensions>;refused:boolean}|null {
 const abstention=classifyAbstention(answer,e);
 if(abstention==="justified")return {validation:{outcome:"abstention",detail:"justified refusal"},refused:true};
 if(abstention==="unjustified")return {validation:{outcome:"wrong",detail:"unjustified refusal"},refused:true};
 if(e.task==="abstention")return {validation:{outcome:"wrong",detail:"no justified refusal"},refused:false};
 if(e.task!=="instruction")return null;
 const evidence=instructionFormatEvidence(answer,e);
 if(!evidence)return {validation:{outcome:"wrong",detail:"unsupported instruction reference"},refused:false};
 return {validation:{outcome:evidence.correct?"correct":"wrong",detail:evidence.constraints?"instruction match":"instruction content or format mismatch"},quality:{format:evidence.format,constraints:evidence.constraints,instructionFollowing:evidence.instructionFollowing},refused:false};
}
