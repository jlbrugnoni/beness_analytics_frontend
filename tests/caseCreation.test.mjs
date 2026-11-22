import test from 'node:test';
import assert from 'node:assert/strict';
import {creationDraft,creationFailure,creationPayload,creationProblem,pendingCreationKey,readPending,validContactDate} from '../src/constants/caseCreation.mjs';
import {caseCreationTranslations} from '../src/i18n/caseCreation.mjs';
const id='f9f5c086-ffaf-409d-b4ad-a7e1f328703f';
const context={client:{id:42},selected_studio:20,month:'2026-10',preview:{token:'signed',reason:'trial'},assignees:[{id:7}]};
const draft={studio_id:'20',assigned_to_id:'7',contact_date:'2026-11-22',contact_time:'10:30',note:' Example '};
test('creation payload contains only accepted fields with local dates and stable UUID',()=>{
    assert.deepEqual(creationPayload(context,draft,id),{request_id:id,client_id:42,studio_id:20,opening_month:'2026-10',preview_token:'signed',
        contact_date:'2026-11-22',contact_time:'10:30',assigned_to_id:7,note:'Example'});
    assert.equal(creationPayload(context,{...draft,assigned_to_id:'',contact_time:''},id).assigned_to_id,null);
});
test('unconfirmed payload can be restored without changing its request identifier or employee',()=>{
    const payload=creationPayload(context,draft,id),key=pendingCreationKey(7,42);
    const storage={getItem:value=>value===key?JSON.stringify(payload):null};
    assert.deepEqual(readPending(storage,key,42),payload);
    assert.deepEqual(creationDraft(payload),{...draft,note:'Example'});
    assert.notEqual(pendingCreationKey(8,42),key);
    assert.equal(readPending(storage,key,43),null);
});
test('invalid or inaccessible session storage does not fabricate a new intent',()=>{
    assert.equal(readPending({getItem:()=>'{bad'},'key',42),null);
    assert.equal(readPending({getItem:()=>{throw Error('blocked');}},'key',42),null);
});
test('save requires an actual date, eligible assignee, current preview and Other explanation',()=>{
    assert.equal(creationProblem(context,draft),null);
    assert.equal(creationProblem(context,{...draft,assigned_to_id:'99'}),'assignee');
    assert.equal(creationProblem(context,{...draft,contact_date:'2026-02-30'}),'date');
    assert.equal(creationProblem({...context,preview:{reason:'other'}},{...draft,note:'  '}),'note');
    assert.equal(creationProblem({...context,blocked:'contact_restricted'},draft),'context');
    assert.equal(validContactDate('2000-02-29'),true);assert.equal(validContactDate('1900-02-29'),false);
});
test('uncertain and authorization failures retain the exact pending intent',()=>{
    for(const status of [undefined,500,502,503,401,403,404])assert.equal(creationFailure(status).definitive,false);
    assert.equal(creationFailure(409,'storage_busy').definitive,false);
    assert.equal(creationFailure(409,'preview_changed').message,'previewChanged');
    assert.equal(creationFailure(400).definitive,true);
});
test('creation interface has matching English and Spanish strings',()=>{
    assert.deepEqual(Object.keys(caseCreationTranslations.en).sort(),Object.keys(caseCreationTranslations.es).sort());
});
