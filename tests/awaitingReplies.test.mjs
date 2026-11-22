import test from 'node:test';
import assert from 'node:assert/strict';
import {replyNextOptions,replyStep,replyOutcomes,replyPayload,replyPendingKey,replyProblem,readReplyPending} from '../src/constants/awaitingReplies.mjs';
import {canAwaitReply,contactOutcomeOptions,defaultContactNext,contactPayload,contactProblem} from '../src/constants/contactWorkspace.mjs';
import {awaitingRepliesTranslations} from '../src/i18n/awaitingReplies.mjs';
const context={case:{id:12,revision:3,status:'open'},permissions:{can_record:true,can_outbound:true,can_schedule:true,can_preserve:false,can_review_purchase:true,can_resolve_reply:true,requires_change_note:false},planned_activity_id:4};
const requestId='f9f5c086-ffaf-409d-b4ad-a7e1f328703f';
const sent={channel:'whatsapp',direction:'outbound',outcome:'awaiting_reply',actual:'2020-11-21T11:00',mode:'planned',notes:'Message sent',change_note:'',next_step:'schedule',contact_date:'',review_date:''};
const reply={outcome:'interested',response_notes:' Will renew ',change_note:'',review_date:''};
test('awaiting reply is only offered for outgoing asynchronous messages',()=>{
 for(const channel of ['whatsapp','email','sms'])assert.equal(canAwaitReply({...sent,channel}),true);
 for(const channel of ['call','in_person','other'])assert.equal(contactOutcomeOptions({...sent,channel}).includes('awaiting_reply'),false);
 assert.equal(contactOutcomeOptions({...sent,direction:'inbound'}).includes('awaiting_reply'),false);
});
test('awaiting reply requires no new date and cannot consume the planned activity',()=>{
 const draft=defaultContactNext(context,sent),payload=contactPayload(context,draft,requestId);
 assert.equal(draft.next_step,'preserve');assert.equal(contactProblem(context,draft),null);
 assert.equal(payload.activity_id,null);assert.equal(payload.contact_date,null);assert.equal(payload.review_date,null);
 assert.equal(payload.next_step,'preserve');
});
test('colleague pending message requires and retains the coverage explanation',()=>{
 const coverage={...context,permissions:{...context.permissions,requires_change_note:true}};
 assert.equal(contactProblem(coverage,sent),'changeRequired');
 const draft={...sent,change_note:'Shift coverage'};
 assert.equal(contactProblem(coverage,draft),null);assert.equal(contactPayload(coverage,draft,requestId).change_note,'Shift coverage');
});
test('normal response completes the selected original message without new contact dates',()=>{
 assert.equal(replyProblem(context,reply),null);
 const payload=replyPayload(context,29,reply,requestId);
 assert.equal(payload.activity_id,29);assert.equal(payload.expected_revision,3);
 assert.equal(payload.response_notes,'Will renew');assert.equal(payload.next_step,'preserve');assert.equal(payload.review_date,null);
 assert.equal(replyOutcomes(context).includes('awaiting_reply'),false);
});
test('optout and purchase responses preserve existing workflow rules',()=>{
 assert.equal(replyPayload(context,29,{...reply,outcome:'do_not_contact'},requestId).next_step,'restrict');
 assert.equal(replyProblem(context,{...reply,outcome:'already_bought'}),'dateError');
 const payload=replyPayload(context,29,{...reply,outcome:'already_bought',review_date:'2026-11-25'},requestId);
 assert.equal(payload.next_step,'await_confirmation');assert.equal(payload.purchase_note,'Will renew');
 const coverage={...context,permissions:{...context.permissions,can_review_purchase:false}};
 assert.equal(replyOutcomes(coverage).includes('already_bought'),false);
 const closed={...context,case:{...context.case,status:'closed'}};
 assert.equal(replyOutcomes(closed).includes('do_not_contact'),false);
 assert.equal(replyPayload(closed,29,{...reply,outcome:'already_bought'},requestId).next_step,'preserve');
});
test('response permissions, explanations and required notes are validated',()=>{
 assert.equal(replyProblem({...context,permissions:{can_resolve_reply:false}},reply),'permission');
 assert.equal(replyProblem({...context,permissions:{...context.permissions,requires_change_note:true}},reply),'changeRequired');
 assert.equal(replyProblem(context,{...reply,outcome:'other',response_notes:''}),'notesRequired');
 assert.equal(replyProblem(context,{...reply,outcome:'awaiting_reply'}),'invalid');
});
test('response recovery is actor/case scoped and retains the original request and revision',()=>{
 const key=replyPendingKey(8,12),payload=replyPayload(context,29,reply,requestId);
 const stored={getItem:()=>JSON.stringify({case_id:12,payload})};
 assert.deepEqual(readReplyPending(stored,key,12),payload);assert.equal(readReplyPending(stored,key,13),null);
 assert.notEqual(key,replyPendingKey(9,12));assert.notEqual(key,replyPendingKey(8,13));
 for(const patch of [{actor:8},{activity_id:0},{outcome:'awaiting_reply'},{next_step:'close'},{response_notes:'x'.repeat(10001)}])
  assert.equal(readReplyPending({getItem:()=>JSON.stringify({case_id:12,payload:{...payload,...patch}})},key,12),null);
});
test('awaiting reply UI translations match in English and Spanish',()=>{
 assert.deepEqual(Object.keys(awaitingRepliesTranslations.en).sort(),Object.keys(awaitingRepliesTranslations.es).sort());
 for(const lang of ['en','es'])for(const value of Object.values(awaitingRepliesTranslations[lang]))assert.ok(value.trim());
});

test('response keeps existing next action by default and schedules only when explicitly selected',()=>{
 assert.equal(replyStep(context,reply),'preserve');
 assert.deepEqual(replyNextOptions(context,reply),['preserve','schedule']);
 const scheduled={...reply,next_step:'schedule',contact_date:'2026-11-27',contact_time:'14:30'};
 assert.equal(replyProblem(context,scheduled),null);
 const payload=replyPayload(context,29,scheduled,requestId);
 assert.equal(payload.next_step,'schedule');assert.equal(payload.contact_date,'2026-11-27');assert.equal(payload.contact_time,'14:30');
 const preserved=replyPayload(context,29,{...scheduled,next_step:'preserve'},requestId);
 assert.equal(preserved.contact_date,null);assert.equal(preserved.contact_time,null);
 assert.equal(replyPayload(context,29,{...scheduled,contact_time:''},requestId).contact_time,null);
});
test('response scheduling respects permissions and validates date and optional time',()=>{
 const scheduled={...reply,next_step:'schedule',contact_date:'2026-11-27',contact_time:''};
 const coverage={...context,permissions:{...context.permissions,can_schedule:false}};
 assert.deepEqual(replyNextOptions(coverage,reply),['preserve']);assert.equal(replyProblem(coverage,scheduled),'permission');
 assert.equal(replyProblem(context,{...scheduled,contact_date:''}),'dateError');
 assert.equal(replyProblem(context,{...scheduled,contact_time:'25:00'}),'dateError');
 assert.equal(replyStep(context,{...scheduled,outcome:'do_not_contact'}),'restrict');
 assert.equal(replyStep(context,{...scheduled,outcome:'already_bought'}),'await_confirmation');
});
test('response recovery retains explicit schedule and accepts older pending payloads',()=>{
 const key=replyPendingKey(8,12),scheduled={...reply,next_step:'schedule',contact_date:'2026-11-27',contact_time:'14:30'};
 const payload=replyPayload(context,29,scheduled,requestId),stored=value=>({getItem:()=>JSON.stringify({case_id:12,payload:value})});
 assert.deepEqual(readReplyPending(stored(payload),key,12),payload);
 assert.equal(readReplyPending(stored({...payload,contact_date:null}),key,12),null);
 const legacy=replyPayload(context,29,reply,requestId);delete legacy.contact_date;delete legacy.contact_time;
 assert.deepEqual(readReplyPending(stored(legacy),key,12),legacy);
});
