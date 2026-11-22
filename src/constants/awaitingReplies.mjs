import {CONTACT_OUTCOMES} from './contactWorkspace.mjs';
import {validContactDate} from './caseCreation.mjs';
export const replyPendingKey=(actor,id)=>`crm-reply-v1:${actor}:${id}`;
export function replyOutcomes(workspace) {
    return CONTACT_OUTCOMES.filter(value=>value!=='awaiting_reply'
        && !(value==='do_not_contact' && workspace.case.status==='closed')
        && !(value==='already_bought' && workspace.case.status==='open' && !workspace.permissions.can_review_purchase));
}
export function replyNextOptions(workspace,draft) {
    if(['already_bought','do_not_contact'].includes(draft.outcome))return [];
    return ['preserve',...(workspace.permissions.can_schedule?['schedule']:[])];
}
export function replyStep(workspace,draft) {
    return draft.outcome==='do_not_contact'?'restrict':draft.outcome==='already_bought' && workspace.case.status==='open'?'await_confirmation':draft.outcome==='already_bought'?'preserve':draft.next_step || 'preserve';
}
export function replyProblem(workspace,draft) {
    if(!workspace.permissions.can_resolve_reply)return 'permission';
    if(!replyOutcomes(workspace).includes(draft.outcome))return 'invalid';
    if(['other','do_not_contact','already_bought'].includes(draft.outcome) && !draft.response_notes.trim())return 'notesRequired';
    if(workspace.permissions.requires_change_note && !draft.change_note.trim())return 'changeRequired';
    if(draft.outcome==='already_bought' && workspace.case.status==='open' && !validContactDate(draft.review_date))return 'dateError';
    const step=replyStep(workspace,draft);
    if(!['already_bought','do_not_contact'].includes(draft.outcome) && !replyNextOptions(workspace,draft).includes(step))return 'permission';
    if(step==='schedule' && (!validContactDate(draft.contact_date) || draft.contact_time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.contact_time)))return 'dateError';
    return null;
}
export function replyPayload(workspace,activityId,draft,requestId) {
    const step=replyStep(workspace,draft);
    return {request_id:requestId,activity_id:activityId,expected_revision:workspace.case.revision,
        outcome:draft.outcome,response_notes:draft.response_notes.trim(),change_note:draft.change_note.trim(),next_step:step,
        contact_date:step==='schedule'?draft.contact_date:null,contact_time:step==='schedule'?(draft.contact_time || null):null,
        review_date:step==='await_confirmation'?draft.review_date:null,purchase_note:step==='await_confirmation'?draft.response_notes.trim():''};
}
export function readReplyPending(storage,key,caseId) {
    try {
        const v=JSON.parse(storage.getItem(key)),p=v?.payload;
        const legacy='activity_id,change_note,expected_revision,next_step,outcome,purchase_note,request_id,response_notes,review_date';
        const extended='activity_id,change_note,contact_date,contact_time,expected_revision,next_step,outcome,purchase_note,request_id,response_notes,review_date';
        if(v?.case_id!==caseId || !p || ![legacy,extended].includes(Object.keys(p).sort().join()))return null;
        if(!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(p.request_id) || !Number.isSafeInteger(p.activity_id) || p.activity_id<1 || !Number.isSafeInteger(p.expected_revision) || p.expected_revision<1)return null;
        if(!CONTACT_OUTCOMES.includes(p.outcome) || p.outcome==='awaiting_reply' || !['preserve','schedule','await_confirmation','restrict'].includes(p.next_step))return null;
        if(['response_notes','change_note','purchase_note'].some(field=>typeof p[field]!=='string' || p[field].length>10000))return null;
        if(p.review_date!==null && !validContactDate(p.review_date))return null;
        if(p.next_step==='schedule' && (!validContactDate(p.contact_date) || p.contact_time!==null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(p.contact_time)))return null;
        if(p.next_step!=='schedule' && (p.contact_date!=null || p.contact_time!=null))return null;
        return p;
    }catch{return null;}
}
