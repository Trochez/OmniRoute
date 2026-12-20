import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createBudgetLedger, settleEntry, authorizeAndRecordReservation,
  checkCumulativeTokens, reserveBudget, selectModelProvider,
  MICROBENCH_PROFILES, DEFAULT_KNOWN_MODELS, DEFAULT_KNOWN_PROVIDERS,
  type BudgetReservation, type BudgetLedger, type CapabilityMetadata,
} from "../../../open-sse/services/microbench/index.ts";

const r: BudgetReservation = { decision: "reserved", providerId: "test-provider", modelId: "test-model", reservedTokens: 100, reservedUsd: 0.125, reason: "offline fixture" };
const auth = (ledger: BudgetLedger, id: string, reservation = r) => authorizeAndRecordReservation(ledger, id, reservation, 1, 1000);
function settled(tokens: number, usd: number) {
  const ledger = createBudgetLedger(); auth(ledger, "r1");
  assert.equal(settleEntry(ledger, "r1", tokens, usd), true); return ledger;
}
function blocked(ledger: BudgetLedger, reservation = r) {
  const before = JSON.stringify(ledger);
  assert.throws(() => auth(ledger, "r2", reservation), /Reservation overrun detected/i);
  assert.equal(JSON.stringify(ledger), before);
}
test("R1-06B1 01 normal authorization", () => {
  const l = createBudgetLedger(); assert.equal(auth(l, "r1").requestId, "r1");
  assert.equal(l.entries.length, 1); assert.equal(l.totalReservedTokens, 100); assert.equal(l.totalReservedUsd, 0.125);
});
test("R1-06B1 02 token overrun", () => blocked(settled(101, 0.125)));
test("R1-06B1 03 monetary overrun", () => blocked(settled(100, 0.25)));
test("R1-06B1 04 combined overrun", () => blocked(settled(101, 0.25)));
test("R1-06B1 05 exact usage", () => { const l=settled(100,0.125); auth(l,"r2"); assert.equal(l.entries.length,2); });
test("R1-06B1 06 below reservation", () => { const l=settled(50,0.0625); auth(l,"r2"); assert.equal(l.entries.length,2); });
test("R1-06B1 07 pending reservations", () => { const l=createBudgetLedger(); auth(l,"r1"); auth(l,"r2"); assert.equal(l.entries.length,2); assert.equal(l.totalReservedTokens,200); assert.equal(l.totalReservedUsd,0.25); });
test("R1-06B1 08 cross-provider block", () => blocked(settled(101,0.125), {...r,providerId:"another-provider",modelId:"another-model"}));
test("R1-06B1 09 actual overrun retained", () => { const l=settled(150,0.25); blocked(l); assert.equal(l.totalActualTokens,150); assert.equal(l.totalActualUsd,0.25); assert.equal(l.entries[0].actualTokens,150); assert.equal(l.entries[0].actualUsd,0.25); assert.equal(l.entries[0].settled,true); assert.equal(l.entries.length,1); });

const pricing = {inputUsdPer1M:0.15, outputUsdPer1M:0.6};
const reserve = (budget: number, p?: typeof pricing) => reserveBudget("openai","gpt-4o-mini",MICROBENCH_PROFILES.nano,DEFAULT_KNOWN_PROVIDERS,DEFAULT_KNOWN_MODELS,budget,p);
test("R1-06B3 unknown pricing fails closed", () => { const x=reserve(100); assert.equal(x.decision,"exhausted"); assert.match(x.reason,/unknown pricing/i); });
test("R1-06B3 invalid pricing fails closed", () => { for (const n of [-1,NaN,Infinity]) { assert.equal(reserve(100,{...pricing,inputUsdPer1M:n}).decision,"exhausted"); assert.equal(reserve(100,{...pricing,outputUsdPer1M:n}).decision,"exhausted"); } });
test("R1-06B3 explicit price cost and insufficient budget", () => { const x=reserve(100,pricing); assert.equal(x.decision,"reserved"); assert.ok(x.reservedUsd>0); assert.equal(reserve(x.reservedUsd/2,pricing).decision,"exhausted"); assert.equal(reserve(x.reservedUsd,pricing).decision,"reserved"); });
test("R1-06B3 cumulative token budget blocks without mutation", () => { const l=createBudgetLedger(); auth(l,"r1"); const before=JSON.stringify(l); assert.equal(checkCumulativeTokens(l,r.providerId,r.modelId,150,100).ok,false); assert.throws(()=>authorizeAndRecordReservation(l,"r2",r,1,150)); assert.equal(JSON.stringify(l),before); });
test("R1-06B3 cumulative USD budget blocks without mutation", () => { const l=createBudgetLedger(); auth(l,"r1"); const before=JSON.stringify(l); assert.throws(()=>authorizeAndRecordReservation(l,"r2",r,0.2,1000)); assert.equal(JSON.stringify(l),before); });
test("R1-06B3 reservation cannot authorize a different identity", () => {
  const capability: CapabilityMetadata = {providerId:"openai",modelId:"gpt-4o-mini",supportsStreaming:true,supportsToolUse:true,maxOutputTokens:4096,knownPricing:true,pricePer1MInputTokensUsd:0.15,pricePer1MOutputTokensUsd:0.6};
  const input = {models:["gpt-4o-mini"],providers:["openai"],task:"math" as const,profile:MICROBENCH_PROFILES.nano,budgetUsd:100,seed:"fixture"};
  const registry = new Map([["openai::gpt-4o-mini",capability]]);
  const valid = reserve(100,pricing); assert.equal(valid.decision,"reserved");
  const choose = (reservation: BudgetReservation) => selectModelProvider(input,DEFAULT_KNOWN_MODELS,DEFAULT_KNOWN_PROVIDERS,registry,reservation);
  assert.equal(choose(valid).budgetReserved,true);
  assert.equal(choose({...valid,modelId:"gpt-4o"}).budgetReserved,false);
  assert.equal(choose({...valid,providerId:"anthropic"}).budgetReserved,false);
});
