import {test} from "node:test";
import assert from "node:assert/strict";
import {powerEvidence} from "../../../open-sse/services/microbench/power.ts";
import {semanticEvaluation} from "../../../open-sse/services/microbench/semantic.ts";
import type {ExerciseResult} from "../../../open-sse/services/microbench/types.ts";
for(const semantic of ["correct","wrong","abstention","fabricated",null] as const)for(const transport of ["ok","transport_failure"] as const)for(const usage of ["reported","missing"] as const)for(const allowAbstention of [true,false])for(const refused of [true,false]){
 test(JSON.stringify([semantic,transport,usage,allowAbstention,refused]),()=>{
 const evaluation=semanticEvaluation({semantic,transport,usage,allowAbstention,refused});
 const r={evaluation,semanticStatus:semantic??"wrong",transportStatus:transport,usageStatus:usage} as ExerciseResult;
 const p=powerEvidence([r]);const ok=transport==="ok"&&semantic!==null;
 assert.equal(p.evaluable,Number(ok));assert.equal(p.power,ok?Number(semantic==="correct"):null);
 assert.equal(p.transportFailures,Number(transport!=="ok"));assert.equal(p.unknown,Number(transport==="ok"&&semantic===null));
 assert.equal(p.missingUsage,Number(usage==="missing"));assert.equal(p.justified,Number(ok&&(semantic==="abstention"||refused)&&allowAbstention));assert.equal(p.unjustified,Number(ok&&(semantic==="abstention"||refused)&&!allowAbstention));
 });
}
test("empty and legacy abstention",()=>{assert.equal(powerEvidence([]).power,null);const p=powerEvidence([{semanticStatus:"abstention",transportStatus:"ok",usageStatus:"reported"} as ExerciseResult]);assert.equal(p.unknownAbstention,1);assert.equal(p.power,0);});
test("mixed denominator",()=>{const rows=["correct","correct","wrong","abstention","fabricated"].map(semanticStatus=>({semanticStatus,transportStatus:"ok",usageStatus:"missing"} as ExerciseResult));assert.equal(powerEvidence(rows).power,0.4);assert.equal(powerEvidence(rows).evaluable,5);});
