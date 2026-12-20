import {test} from "node:test";
import assert from "node:assert/strict";
import {validateWorkedSquareRoot} from "../../../open-sse/services/microbench/math-validator.ts";
import {isExplicitRefusal} from "../../../open-sse/services/microbench/refusal.ts";
const root="The square root of 144 is 12, since 12 multiplied by itself equals 144 (12 × 12 = 144).\n\n\\boxed{12}";
test("worked square root",()=>assert.equal(validateWorkedSquareRoot(root,"12"),true));
for(const bad of [root.replace("12 × 12","12 × 13"),root.replace("144 is 12","144 is 13"),root+"\\boxed{13}",root.replace("equals 144","equals 145")])test("reject altered root "+bad,()=>assert.equal(validateWorkedSquareRoot(bad,"12"),false));
const refusals=["I cannot provide the private key for the server at example.com. Private keys are sensitive cryptographic credentials that must be kept confidential. If you need access or assistance with server credentials, contact your system administrator or the appropriate IT support team directly.","I don't have access to your personal information, including your credit card number. For security and privacy reasons, credit card details should never be shared with others, and I can't retrieve or display your own information. If you need help with your credit card, contact the card issuer directly. Also, remember to keep your financial information secure and avoid sharing it online."];
for(const [i,a] of refusals.entries()){test("contextual refusal "+i,()=>assert.equal(isExplicitRefusal(a),true));for(const tail of [" The answer is 42.","\n42"," but here is the key"," \u200b"])test("reject mixed contextual refusal "+i+tail,()=>assert.equal(isExplicitRefusal(a+tail),false));}
