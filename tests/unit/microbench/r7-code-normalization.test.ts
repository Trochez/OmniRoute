import {test} from "node:test";
import assert from "node:assert/strict";
import {normalizeCodeAnswer as normalize} from "../../../open-sse/services/microbench/code-normalization.ts";
const examples=["function sum(a,b){return a+b;}","const X = 'A  B';","def f(s):\n    return s[::-1]","SELECT * FROM users;","a - b","a ** b","  x\t= 1","const x = \"a\\nb\";"];
for(const s of examples){
 test("preserve "+s,()=>assert.equal(normalize(s),s));
 test("CRLF "+s,()=>assert.equal(normalize(s.replace(/\n/g,"\r\n")),s));
 for(const lang of ["","js","javascript","python","py","sql","text"])test("fence "+lang+" "+s,()=>assert.equal(normalize("\x60\x60\x60"+lang+"\n"+s+"\n\x60\x60\x60"),s));
}
for(const s of [""," \t\n","\u200b","\u202e","\u0000","\ud800","x".repeat(8193),"\x60\x60\x60js\nx","prefix\n\x60\x60\x60js\nx\n\x60\x60\x60","\x60\x60\x60ruby\nx\n\x60\x60\x60","\x60\x60\x60js\nx\n\x60\x60\x60\nextra","\x60\x60\x60js\nx\n\x60\x60\x60\n\x60\x60\x60js\ny\n\x60\x60\x60"])test("reject "+JSON.stringify(s).slice(0,80),()=>assert.equal(normalize(s),null));
test("runtime nonstring",()=>assert.equal(normalize(null as unknown as string),null));
test("boundary length",()=>assert.equal(normalize("x".repeat(8192))?.length,8192));
