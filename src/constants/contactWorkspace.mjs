import {validContactDate} from './caseCreation.mjs';
export const CONTACT_CHANNELS=['call','whatsapp','sms','email','in_person','other'];
export const CONTACT_OUTCOMES=['contacted','no_answer','interested','not_interested','already_bought','wrong_contact','do_not_contact','other'];
export const contactPendingKey=(actor,id)=>`crm-contact-v1:${actor}:${id}`;
export function localInput(value=new Date()) {
    const d=new Date(value);if(Number.isNaN(d.getTime()))return '';
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}T${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}
export function shiftDay(day,amount=1) {const d=new Date(`${day}T12:00:00Z`);d.setUTCDate(d.getUTCDate()+amount);return d.toISOString().slice(0,10);}
export function contactStep(context,draft) {
    if(draft.outcome==='do_not_contact')return draft.direction==='inbound' && context.case.restriction_active?'preserve':'restrict';
    if(draft.outcome==='already_bought')return context.permissions.can_review_purchase?'await_confirmation':'preserve';
    if(context.case.status!=='open' || context.case.restriction_active)return 'preserve';
    return context.permissions.can_preserve && (!context.permissions.can_schedule || draft.next_step==='preserve')?'preserve':'schedule';
}
export function contactProblem(context,draft) {
    if(!context.permissions.can_record || (draft.direction==='outbound' && !context.permissions.can_outbound))return 'permission';
    const actual=new Date(draft.actual);
    if(!draft.actual || Number.isNaN(actual.getTime()) || actual.getTime()>Date.now())return 'timeError';
    if(!CONTACT_CHANNELS.includes(draft.channel) || !CONTACT_OUTCOMES.includes(draft.outcome))return 'invalid';
    if(['other','do_not_contact','already_bought'].includes(draft.outcome) && !draft.notes.trim())return 'notesRequired';
    const step=contactStep(context,draft);
    if(step==='schedule' && !validContactDate(draft.contact_date))return 'dateError';
    if(step==='await_confirmation' && !validContactDate(draft.review_date))return 'dateError';
    if(['schedule','await_confirmation'].includes(step) && context.permissions.requires_change_note && !draft.change_note.trim())return 'changeRequired';
    return null;
}
export function contactPayload(context,draft,id) {
    const step=contactStep(context,draft);
    return {request_id:id,expected_revision:context.case.revision,channel:draft.channel,direction:draft.direction,outcome:draft.outcome,
        next_step:step,activity_id:draft.direction==='outbound' && draft.mode==='planned' && step!=='preserve'?context.planned_activity_id:null,
        occurred_at:new Date(draft.actual).toISOString(),notes:draft.notes.trim(),
        contact_date:step==='schedule'?draft.contact_date:null,contact_time:step==='schedule'?(draft.contact_time || null):null,
        review_date:step==='await_confirmation'?draft.review_date:null,purchase_note:step==='await_confirmation'?draft.notes.trim():'',
        change_note:['schedule','await_confirmation'].includes(step)?draft.change_note.trim():''};
}
export function readContactPending(storage,key,caseId) {
    try {
        const v=JSON.parse(storage.getItem(key)),p=v?.payload;
        const keys=['request_id','expected_revision','channel','direction','outcome','next_step','activity_id','occurred_at','notes','contact_date','contact_time','review_date','purchase_note','change_note'];
        if(v?.case_id!==caseId || !p || Object.keys(p).sort().join()!==keys.sort().join() || !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(p.request_id) || !Number.isSafeInteger(p.expected_revision) || p.expected_revision<1)return null;
        if(!CONTACT_CHANNELS.includes(p.channel) || !CONTACT_OUTCOMES.includes(p.outcome) || !['inbound','outbound'].includes(p.direction) || !['schedule','preserve','await_confirmation','restrict'].includes(p.next_step))return null;
        if(['notes','purchase_note','change_note'].some(field=>typeof p[field]!=='string' || p[field].length>10000) || Number.isNaN(Date.parse(p.occurred_at)))return null;
        return p;
    }catch{return null;}
}
export function contactLinks(phone,email) {
    const raw=String(phone || '').trim(),digits=raw.replace(/[\s().-]/g,'');
    const tel=/^\+?\d{7,15}$/.test(digits)?`tel:${digits}`:null;
    const international=digits.startsWith('00')?digits.slice(2):digits.startsWith('+')?digits.slice(1):null;
    return {tel,whatsapp:international && /^\d{8,15}$/.test(international)?`https://wa.me/${international}`:null,
        email:typeof email==='string' && /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(email)?`mailto:${encodeURIComponent(email)}`:null};
}
