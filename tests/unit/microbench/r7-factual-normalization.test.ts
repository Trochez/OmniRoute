import {test} from "node:test";
import assert from "node:assert/strict";
import {normalizeFactualAnswer as norm} from "../../../open-sse/services/microbench/factual-normalization.ts";
const positives = [[" Tokyo ","tokyo"],["TOKYO","tokyo"],["**Tokyo**","tokyo"],["__Tokyo__","tokyo"],["\x60Tokyo\x60","tokyo"],["Tokyo.","tokyo"],["William\u00a0 Shakespeare","william shakespeare"],["Cafe\u0301","café"],["O’Connor","o'connor"],["  Vatican\tCity  ","vatican city"],["“Tokyo”",'"tokyo"'],["299,792","299,792"],["-1989","-1989"],["299792 km/s","299792 km/s"],["not Tokyo","not tokyo"],["Tokyo or Kyoto","tokyo or kyoto"],["Tokyo\r\nKyoto","tokyo\nkyoto"],["Tokyo?","tokyo?"],["Au","au"],["A.U.","a.u"]];
for(const [input,expected] of positives) test("factual normalization "+JSON.stringify(input),()=>assert.equal(norm(input),expected));
for(const input of ["","   ","To\u200bkyo","To\u202ekyo","To\u0000kyo","To\u001bkyo","To\u0085kyo","\ud800","\ue000","x".repeat(4097),"To\u2066kyo","To\ufeffkyo"]) test("factual invalid "+JSON.stringify(input.slice(0,30)),()=>assert.equal(norm(input),null));
for(const [a,b] of [["Tokyo","Not Tokyo"],["Tokyo","Tokyoto"],["Tokyo","Tokyo or Kyoto"],["Au","A.u"],["299792","299.792"],["1989","-1989"],["Tokyo","Ｔｏｋｙｏ"],["Tokyo","Tоkyo"],["Tokyo","Tokyo\nKyoto"],["Tokyo","Tokyo?"]]) test("factual distinction "+a+" / "+b,()=>assert.notEqual(norm(a),norm(b)));
test("chemical symbol case preserved",()=>{assert.equal(norm("**Au**",true),"Au");assert.notEqual(norm("AU",true),norm("Au",true));});
