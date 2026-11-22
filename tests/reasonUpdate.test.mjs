import test from 'node:test';
import assert from 'node:assert/strict';
import {reasonUpdateKey,reasonUpdatePayload,readReasonUpdate} from '../src/constants/reasonUpdate.mjs';
import {reasonUpdateTranslations} from '../src/i18n/reasonUpdate.mjs';
const id='f9f5c086-ffaf-409d-b4ad-a7e1f328703f';
const context={case:{id:12,revision:5},reason_update:{target_reason:'not_renewed_inactive',source_version:'a'.repeat(64)}};
test('reason update submits the reviewed classification and source version, never the opening snapshot',()=>{
 const payload=reasonUpdatePayload(context,' Reviewed ',id);
 assert.deepEqual(payload,{request_id:id,expected_revision:5,target_reason:'not_renewed_inactive',source_version:'a'.repeat(64),note:'Reviewed'});
 assert.equal(payload.primary_reason,undefined);assert.equal(payload.opening_snapshot,undefined);
});
test('uncertain reason updates recover the original actor/case request without rebuilding a new intent',()=>{
 const payload=reasonUpdatePayload(context,'',id),key=reasonUpdateKey(8,12),storage={getItem:()=>JSON.stringify({case_id:12,payload})};
 assert.deepEqual(readReasonUpdate(storage,key,12),payload);assert.equal(readReasonUpdate(storage,key,13),null);
 assert.notEqual(key,reasonUpdateKey(9,12));assert.notEqual(key,reasonUpdateKey(8,13));
 for(const patch of [{source_version:'bad'},{expected_revision:0},{note:'x'.repeat(10001)},{primary_reason:'other'},{target_reason:'invalid'}])
  assert.equal(readReasonUpdate({getItem:()=>JSON.stringify({case_id:12,payload:{...payload,...patch}})},key,12),null);
});
test('reason update copy is available in English and Spanish',()=>{
 assert.deepEqual(Object.keys(reasonUpdateTranslations.en).sort(),Object.keys(reasonUpdateTranslations.es).sort());
 for(const lang of ['en','es'])for(const value of Object.values(reasonUpdateTranslations[lang]))assert.ok(value.trim());
});
