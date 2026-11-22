import test from 'node:test';
import assert from 'node:assert/strict';
import {assignmentAllowed,assignmentFailure,assignmentPayload,pendingAssignmentKey,readAssignment} from '../src/constants/caseAssignment.mjs';
import {caseAssignmentTranslations} from '../src/i18n/caseAssignment.mjs';
const uuid='f9f5c086-ffaf-409d-b4ad-a7e1f328703f';
test('claim and assignment have distinct whitelisted payloads and explicit unassignment',()=>{
 assert.deepEqual(assignmentPayload('claim',3,'77','ignored',uuid),{request_id:uuid,action:'claim',expected_revision:3});
 assert.deepEqual(assignmentPayload('assign',3,'unassigned',' note ',uuid),{request_id:uuid,action:'assign',expected_revision:3,assigned_to_id:null,note:'note'});
 assert.equal(assignmentPayload('assign',3,'77','',uuid).assigned_to_id,77);
});
test('eligible changed recipient required, including explicit unassignment',()=>{
 const context={can_assign:true,assigned_to:{id:7},assignees:[{id:7},{id:8}]};
 assert.equal(assignmentAllowed(context,'7'),false);assert.equal(assignmentAllowed(context,'8'),true);
 assert.equal(assignmentAllowed(context,''),false);assert.equal(assignmentAllowed(context,'9'),false);
 assert.equal(assignmentAllowed(context,'unassigned'),true);assert.equal(assignmentAllowed({...context,can_assign:false},'8'),false);
});
test('pending requests keep original revision and key and isolate actor and case',()=>{
 const payload=assignmentPayload('assign',3,'77',' note ',uuid),key=pendingAssignmentKey(8,42);
 const storage={getItem:k=>k===key?JSON.stringify({case_id:42,payload}):null};
 assert.deepEqual(readAssignment(storage,key,42),payload);assert.equal(readAssignment(storage,key,43),null);
 assert.notEqual(key,pendingAssignmentKey(9,42));assert.equal(readAssignment({getItem:()=>{throw Error();}},key,42),null);
 assert.equal(readAssignment({getItem:()=>JSON.stringify({case_id:42,payload:{...payload,actor:99}})},key,42),null);
});
test('only definitive rejection releases the pending request; busy, auth and network stay frozen',()=>{
 assert.deepEqual(assignmentFailure(409,'followup_conflict'),{definitive:true,message:'changed'});
 assert.equal(assignmentFailure(400).definitive,true);
 for(const status of [undefined,500,401,403,404])assert.equal(assignmentFailure(status).definitive,false);
 assert.equal(assignmentFailure(409,'storage_busy').definitive,false);
});
test('assignment English and Spanish translations match',()=>{
 assert.deepEqual(Object.keys(caseAssignmentTranslations.en).sort(),Object.keys(caseAssignmentTranslations.es).sort());
});
