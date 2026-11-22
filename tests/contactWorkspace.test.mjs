import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultContactNext,CONTACT_CHANNELS,CONTACT_OUTCOMES,contactLinks,contactPayload,contactPendingKey,contactProblem,contactStep,localInput,readContactPending} from '../src/constants/contactWorkspace.mjs';
import {contactWorkspaceTranslations} from '../src/i18n/contactWorkspace.mjs';
const context={case:{id:12,revision:3,status:'open',restriction_active:false},planned_activity_id:7,permissions:{can_record:true,can_outbound:true,can_schedule:true,can_preserve:false,can_review_purchase:true,requires_change_note:false}};
const draft={channel:'call',direction:'outbound',mode:'planned',outcome:'no_answer',actual:'2020-11-21T11:00',notes:' No answer ',contact_date:'2026-11-22',contact_time:'',review_date:'2026-11-24',change_note:'',next_step:'schedule'};
const id='f9f5c086-ffaf-409d-b4ad-a7e1f328703f';
test('scheduled and incoming contacts have different activity references and normalized actual time',()=>{
 const p=contactPayload(context,draft,id);assert.equal(p.activity_id,7);assert.equal(p.notes,'No answer');assert.equal(p.contact_time,null);assert.equal(p.occurred_at,new Date(draft.actual).toISOString());
 assert.equal(contactPayload(context,{...draft,direction:'inbound'},id).activity_id,null);
 assert.equal(localInput(new Date(draft.actual)),draft.actual);
});
test('purchase reports and optouts cannot create another scheduled outbound contact',()=>{
 assert.equal(contactStep(context,{...draft,outcome:'already_bought',next_step:'await_confirmation'}),'await_confirmation');
 assert.equal(contactStep(context,{...draft,outcome:'do_not_contact'}),'restrict');
 const p=contactPayload(context,{...draft,outcome:'do_not_contact'},id);assert.equal(p.contact_date,null);
 const paused={...context,case:{...context.case,status:'restricted_review',restriction_active:true},permissions:{...context.permissions,can_schedule:false,can_preserve:true,can_review_purchase:false}};
 assert.equal(contactStep(paused,{...draft,direction:'inbound',outcome:'do_not_contact'}),'preserve');
});
test('coverage keeps next work without pretending to complete a planned contact',()=>{
 const coverage={...context,permissions:{...context.permissions,can_schedule:false,can_preserve:true,requires_change_note:true}};
 assert.equal(contactStep(coverage,{...draft,next_step:'preserve'}),'preserve');assert.equal(contactPayload(coverage,{...draft,next_step:'preserve'},id).activity_id,null);
 assert.equal(contactProblem(coverage,{...draft,next_step:'preserve'}),null);
});
test('required details and colleague scheduling reasons are validated',()=>{
 assert.equal(contactProblem(context,draft),null);
 assert.equal(contactProblem(context,{...draft,outcome:'other',notes:''}),'notesRequired');
 assert.equal(contactProblem(context,{...draft,actual:'2999-01-01T00:00'}),'timeError');
 assert.equal(contactProblem(context,{...draft,contact_date:'2026-02-31'}),'dateError');
 assert.equal(contactProblem({...context,permissions:{...context.permissions,requires_change_note:true}},draft),'changeRequired');
});
test('recovery keeps original actor/case request and rejects modified payloads',()=>{
 const p=contactPayload(context,draft,id),key=contactPendingKey(8,12),storage={getItem:k=>k===key?JSON.stringify({case_id:12,payload:p}):null};
 assert.deepEqual(readContactPending(storage,key,12),p);assert.equal(readContactPending(storage,key,13),null);assert.notEqual(key,contactPendingKey(9,12));
 assert.equal(readContactPending({getItem:()=>JSON.stringify({case_id:12,payload:{...p,actor:1}})},key,12),null);
});
test('contact links reject unsafe values and WhatsApp needs an international number',()=>{
 assert.deepEqual(contactLinks('+34 600-123-456','client@example.test'),{tel:'tel:+34600123456',whatsapp:'https://wa.me/34600123456',email:'mailto:client%40example.test'});
 assert.equal(contactLinks('600123456','bad\r\n@example.test').whatsapp,null);
 assert.equal(contactLinks('javascript:alert(1)','javascript:evil').tel,null);
 assert.equal(contactLinks(null,'bad\r\n@example.test').email,null);
});
test('contact translations cover all channels and outcomes in English and Spanish',()=>{
 assert.deepEqual(Object.keys(contactWorkspaceTranslations.en).sort(),Object.keys(contactWorkspaceTranslations.es).sort());
 for(const lang of ['en','es'])for(const name of CONTACT_CHANNELS)assert.ok(contactWorkspaceTranslations[lang][`contact.channel.${name}`]);
 for(const lang of ['en','es'])for(const name of CONTACT_OUTCOMES)assert.ok(contactWorkspaceTranslations[lang][`contact.outcome.${name}`]);
});

test('simple form defaults to follow-up or purchase review without selecting closure',()=>{
 assert.equal(defaultContactNext(context,{...draft,next_step:''}).next_step,'schedule');
 assert.equal(defaultContactNext(context,{...draft,next_step:'',outcome:'interested'}).next_step,'schedule');
 assert.equal(defaultContactNext(context,{...draft,next_step:'',outcome:'already_bought'}).next_step,'await_confirmation');
 const coverage={...context,permissions:{...context.permissions,can_schedule:false,can_review_purchase:false,can_preserve:true}};
 assert.equal(defaultContactNext(coverage,{...draft,next_step:''}).next_step,'preserve');
 const closeOnly={...coverage,permissions:{...coverage.permissions,can_preserve:false},closure:{can_close:true,purchases:[{id:1}]}};
 assert.equal(defaultContactNext(closeOnly,{...draft,next_step:''}).next_step,'');
 assert.equal(defaultContactNext(context,{...draft,next_step:'preserve'}).next_step,'preserve');
});
