import type {ExerciseResult} from "./types.ts";
export function uniquePowerRows(rows:readonly ExerciseResult[]){
 const seen=new Map<string,ExerciseResult[]>();
 const legacy:ExerciseResult[]=[];let duplicates=0,conflicts=0;
 for(const r of rows){const id=r.requestIdentity;if(!id||id.version!=="r7-request-v1"||!id.runId||!id.ledgerKey){legacy.push(r);continue;}const key=JSON.stringify([id.runId,id.ledgerKey]);const group=seen.get(key)??[];group.push(r);seen.set(key,group);}
 const selected=[...legacy];
 for(const group of seen.values()){duplicates+=group.length-1;if(group.some(r=>JSON.stringify(r)!==JSON.stringify(group[0]))){conflicts++;continue;}selected.push(group[0]);}
 return {selected,duplicates,conflicts,unidentified:legacy.length};
}
