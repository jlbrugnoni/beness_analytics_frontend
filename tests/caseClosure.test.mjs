import test from 'node:test';
import assert from 'node:assert/strict';
import {CLOSURE_OUTCOMES,closePayload,closePendingKey,closureProblem,readClosePending} from '../src/constants/caseClosure.mjs';
import {contactPayload,contactPendingKey,contactProblem,contactStep,nextContactOptions,readContactPending} from '../src/constants/contactWorkspace.mjs';
import {caseClosureTranslations} from '../src/i18n/caseClosure.mjs';
const id='f9f5c086-ffaf-409d-b4ad-a7e1f328703f';
const closure={can_close:true,outcomes:CLOSURE_OUTCOMES.filter(v=>v!=='do_not_contact'),purchases:[{id:42}]};
const context={case:{id:12,revision:3,status:'open',restriction_active:false},planned_activity_id:7,closure,permissions:{can_record:true,can_outbound:true,can_schedule:true,can_preserve:false,can_review_purchase:true}};
const draft={channel:'call',direction:'outbound',mode:'planned',actual:'2020-11-21T11:00',outcome:'contacted',notes:' Note ',next_step:'',contact_date:'2026-11-22',contact_time:'',review_date:'2026-11-24',purchase_note:'',change_note:'',closure_outcome:'',closure_note:'',purchase_id:''};
test('ordinary contacts require a deliberate next step and expose only permitted choices',()=>{
 assert.deepEqual(nextContactOptions(context,draft),['schedule','await_confirmation','close']);
 assert.equal(contactStep(context,draft),'');assert.equal(contactProblem(context,draft),'nextRequired');
 const limited={...context,closure:{can_close:false},permissions:{...context.permissions,can_schedule:false,can_review_purchase:false,can_preserve:true}};
 assert.deepEqual(nextContactOptions(limited,draft),['preserve']);
});
test('closure explanations and qualifying imported evidence cannot substitute for each other',()=>{
 assert.equal(closureProblem(closure,{outcome:'not_interested',note:'',purchase_id:''}),'explanationRequired');
 assert.equal(closureProblem(closure,{outcome:'purchased_renewed',note:'Reported',purchase_id:''}),'evidenceRequired');
 assert.equal(closureProblem(closure,{outcome:'purchased_renewed',note:'',purchase_id:'42'}),null);
 assert.equal(closureProblem(closure,{outcome:'do_not_contact',note:'Stop',purchase_id:''}),'outcomeRequired');
});
test('a reported purchase cannot silently schedule or close without evidence',()=>{
 const report={...draft,outcome:'already_bought',notes:'Client reported purchase'};
 assert.deepEqual(nextContactOptions(context,report),['await_confirmation','close']);
 assert.equal(contactProblem(context,{...report,next_step:'close',closure_outcome:'purchased_renewed'}),'evidenceRequired');
 assert.equal(contactProblem(context,{...report,next_step:'close',closure_outcome:'purchased_renewed',purchase_id:'42'}),null);
});
test('combined saves contain closure fields only for the close path and preserve actual actor intent',()=>{
 const p=contactPayload(context,{...draft,next_step:'close',closure_outcome:'not_interested',closure_note:' Client declines '},id);
 assert.equal(p.closure_note,'Client declines');assert.equal(p.contact_date,null);assert.equal(p.activity_id,7);
 assert.equal(contactPayload(context,{...draft,next_step:'schedule',closure_outcome:'not_interested'},id).closure_outcome,null);
 assert.equal(contactProblem(context,{...draft,next_step:'await_confirmation'}),'purchaseRequired');
});
test('standalone closure payload excludes contact details and retries keep original revision',()=>{
 const p=closePayload(3,{outcome:'not_interested',note:' Explained ',purchase_id:'42'},id),key=closePendingKey(8,12);
 assert.deepEqual(p,{request_id:id,expected_revision:3,outcome:'not_interested',note:'Explained',purchase_id:null});
 const storage={getItem:k=>k===key?JSON.stringify({case_id:12,payload:p}):null};
 assert.deepEqual(readClosePending(storage,key,12),p);assert.equal(readClosePending(storage,key,13),null);assert.notEqual(key,closePendingKey(9,12));
});
test('legacy unconfirmed contact intents remain recoverable with their original UUID',()=>{
 const p=contactPayload(context,{...draft,next_step:'schedule'},id);delete p.closure_outcome;delete p.closure_note;delete p.purchase_id;
 const key=contactPendingKey(8,12),storage={getItem:()=>JSON.stringify({case_id:12,payload:p})};
 assert.deepEqual(readContactPending(storage,key,12),p);
});
test('closure English and Spanish keys remain aligned',()=>{
 assert.deepEqual(Object.keys(caseClosureTranslations.en).sort(),Object.keys(caseClosureTranslations.es).sort());
});
