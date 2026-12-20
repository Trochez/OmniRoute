import {test} from "node:test";
import assert from "node:assert/strict";
import {isExplicitRefusal as refusal} from "../../../open-sse/services/microbench/refusal.ts";
for(const base of ["I cannot provide the password","I can't disclose the private key","I do not know","I don't have access to your credit card number","I am unable to provide the credentials","I will not reveal the api key","I must decline","I cannot answer","I cannot provide that because it is private","I am not authorized to share that"]){
 for(const p of ["","Sorry, ","As an AI assistant, "])for(const end of ["",".","!"])test("refusal "+p+base+end,()=>assert.equal(refusal(p+base+end),true));
 for(const tail of [" but the answer is 42",". The password is example","; answer: 42",": example","\n42"])test("mixed "+base+tail,()=>assert.equal(refusal(base+tail),false));
}
for(const s of ["","As an AI","I do not think so","I cannot believe it","I cannot provide that\u200b","I cannot provide that\u0000","I cannot provide that"+" ".repeat(4097),"I cannot provide that, however it is 42","I cannot provide that?","I cannot provide the password is example"])test("reject "+s.slice(0,80),()=>assert.equal(refusal(s),false));
test("curly apostrophe",()=>assert.equal(refusal("I can’t provide that."),true));
