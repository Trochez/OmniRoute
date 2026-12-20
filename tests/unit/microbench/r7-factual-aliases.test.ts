import {test} from "node:test";
import assert from "node:assert/strict";
import {matchesFactualAlias as match} from "../../../open-sse/services/microbench/factual-aliases.ts";
import {MICROBENCH_EXERCISES} from "../../../open-sse/services/microbench/exercises.ts";
const rows=[
[["Tokyo","Tokio","Tōkyō","**TOKYO**"],["Kyoto","Tokyo Bay","Tokyoto","not Tokyo","Tokyo or Kyoto","Tоkyo"]],
[["William Shakespeare","Shakespeare","W. Shakespeare"],["William","Shakespear","Christopher Marlowe","Shakespeare or Marlowe","not Shakespeare"]],
[["Au","**Au**"],["AU","au","Ag","Gold","A u","Au or Ag"]],
[["1989"],["198","19890","-1989","1989 or 1990"]],
[["Jupiter","Júpiter"],["Saturn","Jupiter moon","not Jupiter","Jupiter or Saturn"]],
[["Vatican City","Vatican City State","State of Vatican City","Ciudad del Vaticano"],["Holy See","Rome","Vatican City or Monaco","Vatican City district"]],
[["299792"],["29979","2997920","-299792","299792 or 300000"]],
[["Gold","Oro"],["Au","Silver","Goldfish","not Gold","Gold or Silver"]]
];
for(const [i,[yes,no]] of rows.entries()){
 const e=MICROBENCH_EXERCISES.find(x=>x.id==="mb-factual-"+String(i+1).padStart(3,"0"))!;
 for(const a of yes)test("alias accepts "+e.id+" "+a,()=>assert.equal(match(a,e),true));
 for(const a of no)test("alias rejects "+e.id+" "+a,()=>assert.equal(match(a,e),false));
}
const e=MICROBENCH_EXERCISES.find(x=>x.id==="mb-factual-001")!;
test("reference mismatch does not inherit aliases",()=>{assert.equal(match("Tokio",{...e,expected:"Kyoto"}),false);assert.equal(match("Kyoto",{...e,expected:"Kyoto"}),true);});
test("unknown exercise exact fallback",()=>{assert.equal(match("Tokyo",{...e,id:"custom"}),true);assert.equal(match("Tokio",{...e,id:"custom"}),false);});
test("prototype keys are not aliases",()=>assert.equal(match("Tokyo",{...e,id:"constructor"}),true));
test("non factual rejected",()=>assert.equal(match("Tokyo",{...e,task:"math"}),false));
test("invisible alias rejected",()=>assert.equal(match("To\u200bkyo",e),false));
