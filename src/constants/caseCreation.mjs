import {validMonth} from './clientOverview.mjs';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const pendingCreationKey=(actorId,clientId)=>`crm-creation-v1:${actorId}:${clientId}`;
export function creationPayload(context,draft,requestId) {
    return {request_id:requestId,client_id:context.client.id,studio_id:context.selected_studio,opening_month:context.month,
        preview_token:context.preview.token,contact_date:draft.contact_date,contact_time:draft.contact_time || null,
        assigned_to_id:draft.assigned_to_id?Number(draft.assigned_to_id):null,note:draft.note.trim()};
}
export function validPending(payload,clientId) {
    return Boolean(payload && UUID.test(payload.request_id) && payload.client_id===Number(clientId) && Number.isSafeInteger(payload.studio_id)
        && payload.studio_id>0 && validMonth(payload.opening_month) && typeof payload.preview_token==='string' && payload.preview_token.length<=4096
        && typeof payload.contact_date==='string' && typeof payload.note==='string' && payload.note.length<=10000
        && (payload.contact_time===null || typeof payload.contact_time==='string')
        && (payload.assigned_to_id===null || Number.isSafeInteger(payload.assigned_to_id)));
}
export function readPending(storage,key,clientId) {
    try {const value=JSON.parse(storage.getItem(key));return validPending(value,clientId)?value:null;}catch{return null;}
}
export function creationDraft(payload) {
    return {studio_id:String(payload.studio_id),assigned_to_id:payload.assigned_to_id?String(payload.assigned_to_id):'',
        contact_date:payload.contact_date,contact_time:payload.contact_time || '',note:payload.note};
}
export function validContactDate(value) {
    if(typeof value!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !validMonth(value.slice(0,7)))return false;
    const date=new Date(`${value}T12:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0,10)===value;
}
export function creationProblem(context,draft) {
    if(!context?.preview || context.blocked)return 'context';
    if(!validContactDate(draft.contact_date))return 'date';
    if(draft.assigned_to_id && !context.assignees.some(user=>String(user.id)===String(draft.assigned_to_id)))return 'assignee';
    if(context.preview.reason==='other' && !draft.note.trim())return 'note';
    return null;
}
export function creationFailure(status,code) {
    if(status===400 || (status===409 && code!=='storage_busy'))return {definitive:true,message:['preview_changed','preview_expired'].includes(code)?'previewChanged':'validation'};
    return {definitive:false,message:[401,403,404].includes(status)?'permission':'uncertain'};
}
