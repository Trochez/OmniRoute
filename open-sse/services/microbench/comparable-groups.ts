import type {ExerciseResult} from "./types.ts";
export const GROUP_VERSION="r7-groups-v1";
export function comparableGroups(rows:readonly ExerciseResult[]){
 const identities=new Map<string,ExerciseResult[]>();
 let unidentified=0,duplicates=0,conflicts=0,ineligible=0;
 for(const r of rows){
 const id=r.requestIdentity;
 if(!id||id.version!=="r7-request-v1"||!id.runId||!id.ledgerKey){unidentified++;continue;}
 const key=JSON.stringify([id.runId,id.ledgerKey]);
 const list=identities.get(key)??[];list.push(r);identities.set(key,list);
 }
 const groups=new Map<string,ExerciseResult[]>();
 for(const list of identities.values()){
 const r=list[0];
 if(list.length>1){duplicates+=list.length-1;if(list.some(x=>JSON.stringify(x)!==JSON.stringify(r))){conflicts++;continue;}}
 if(!r.comparisonKey||r.transportStatus!=="ok"||(r.evaluation?r.evaluation.semantic:r.semanticStatus)===null){ineligible++;continue;}
 const key=JSON.stringify([r.providerId,r.modelId,r.exerciseId,r.comparisonKey]);
 const group=groups.get(key)??[];group.push(r);groups.set(key,group);
 }
 return {version:GROUP_VERSION,groups,unidentified,duplicates,conflicts,ineligible};
}
