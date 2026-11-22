export const reopenPendingKey=(actor,id)=>`crm-reopen-v1:${actor}:${id}`;
export function reopenProblem(context,draft) {
 if(!context?.can_reopen || !draft.note.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(draft.date))return true;
 if(context.owner_eligible===false && draft.employee==='keep')return true;
 return draft.employee!=='keep' && !context.can_assign;
}
export function reopenPayload(revision,draft,key) {
 return {request_id:key,expected_revision:revision,note:draft.note.trim(),contact_date:draft.date,contact_time:draft.time || null,...(draft.employee!=='keep'?{assigned_to_id:draft.employee==='unassigned'?null:Number(draft.employee)}:{})};
}
export function readReopenPending(storage,key,id) {
 try {
  const v=JSON.parse(storage.getItem(key)),p=v?.payload;
  if(v?.case_id!==id || !p || Object.keys(p).some(k=>!['request_id','expected_revision','note','contact_date','contact_time','assigned_to_id'].includes(k)) || !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(p.request_id) || !Number.isSafeInteger(p.expected_revision) || p.expected_revision<1 || typeof p.note!=='string' || !p.note.trim() || p.note.length>10000 || !/^\d{4}-\d{2}-\d{2}$/.test(p.contact_date) || !(p.contact_time===null || /^\d{2}:\d{2}(:\d{2})?$/.test(p.contact_time)) || Object.hasOwn(p,'assigned_to_id') && !(p.assigned_to_id===null || Number.isSafeInteger(p.assigned_to_id) && p.assigned_to_id>0))return null;
  return p;
 }catch{return null;}
}
