import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const rows = [];
const cache = new Map();
let lock = false;
const sheet = {
  getLastRow: () => rows.length,
  appendRow: row => rows.push(Array.from(row)),
  setFrozenRows() {},
  getRange(r,c,n=1,m=1) {
    return {
      getValues: () => rows.slice(r-1,r-1+n).map(row=>row.slice(c-1,c-1+m)),
      getValue: () => rows[r-1][c-1],
      setFontWeight() {}, setNumberFormat() {},
      createTextFinder(id) { return { matchEntireCell(){return this}, matchCase(){return this},
        findNext(){const i=rows.findIndex((row,index)=>index>=r-1&&row[c-1]===id);return i<0?null:{getRow:()=>i+1}} }; }
    };
  }
};
const context = vm.createContext({
  Date, Utilities: { newBlob: s=>({getBytes:()=>Buffer.from(s)}), formatDate: d=>d.toISOString() },
  SpreadsheetApp: {openById:()=>({getSheetByName:n=>{assert.equal(n,'Исследование спроса');return sheet}}),flush(){}},
  PropertiesService:{getScriptProperties:()=>({getProperty:()=>null})},
  CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v)})},
  LockService:{getScriptLock:()=>({waitLock(){assert.equal(lock,false);lock=true},releaseLock(){lock=false}})},
  ContentService:{MimeType:{JSON:'json'},createTextOutput:s=>({setMimeType:()=>JSON.parse(s)})}
});
vm.runInContext(fs.readFileSync(new URL('../google-apps-script/demand-survey.gs',import.meta.url),'utf8'),context);
const record={ responseId:'mst-test-0001', elapsedMs:3000, website:'', practices:['Хатха-йога'], practicesCustom:'', needs:[], needsCustom:'', conditions:[], conditionsCustom:'', comment:'=1+1', source:'direct', surveyVersion:'v1.0' };
const send = change => context.doPost({postData:{contents:JSON.stringify({...record,...change})}});
test('save, native date, neutralize formula, independent identical replies',()=>{
  assert.equal(send({}).saved,true); assert.equal(rows.length,2);
  assert.ok(rows[1][1] instanceof Date); assert.equal(rows[1][5],"'=1+1");
  assert.equal(send({responseId:'mst-test-0002'}).saved,true);assert.equal(rows.length,3);
});
test('retry does not add rows even if request quota exhausted',()=>{
  for(const key of cache.keys()) if(key.startsWith('rl:'))cache.set(key,'25');
  assert.equal(send({}).duplicate,true); assert.equal(rows.length,3);
  assert.equal(send({responseId:'mst-test-0003'}).code,'RATE_LIMITED');
  cache.clear();
});
test('reject malformed / spurious records and wrong header',()=>{
  assert.equal(send({needs:[{}]}).code,'INVALID_SCHEMA');
  assert.equal(send({surveyVersion:'v999'}).code,'INVALID_SCHEMA');
  assert.equal(send({website:'spam'}).code,'SPAM_REJECTED');
  assert.equal(send({elapsedMs:'3000'}).code,'TOO_FAST');
  assert.equal(send({comment:'я'.repeat(5000)}).code,'INVALID_PAYLOAD_SIZE');
  const header=rows[0][0]; rows[0][0]='wrong';assert.equal(send({}).code,'HEADER_MISMATCH');rows[0][0]=header;
  assert.equal(rows.length,3);
});
test('removed row is not falsely confirmed by stale id cache',()=>{
  rows.splice(1,1);
  assert.equal(send({}).duplicate,false);assert.equal(rows.length,3);
});
