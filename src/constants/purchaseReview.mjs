const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY=/^\d{4}-\d{2}-\d{2}$/;
export const reviewPendingKey=(actor,id)=>`crm-purchase-review-v1:${actor}:${id}`;
export function reviewProblem(workspace,draft) {
    if(!workspace?.purchase_review?.can_manage || !['postpone','resume'].includes(draft.action))return 'permission';
    const date=draft.action==='postpone'?draft.review_date:draft.contact_date;
    if(!DAY.test(date || '') || date<workspace.today)return 'date';
    if(typeof draft.note!=='string' || !draft.note.trim() || draft.note.length>10000)return 'note';
    if(draft.action==='resume' && draft.contact_time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.contact_time))return 'time';
    return null;
}
export function reviewPayload(revision,draft,requestId) {
    return {request_id:requestId,expected_revision:revision,action:draft.action,note:draft.note.trim(),
        review_date:draft.action==='postpone'?draft.review_date:null,
        contact_date:draft.action==='resume'?draft.contact_date:null,
        contact_time:draft.action==='resume' && draft.contact_time?draft.contact_time:null};
}
export function readReviewPending(storage,key,id) {
    try {
        const saved=JSON.parse(storage.getItem(key)),p=saved?.payload;
        if(saved?.case_id!==id || !p || Object.keys(p).sort().join(',')!=='action,contact_date,contact_time,expected_revision,note,request_id,review_date' || !UUID.test(p.request_id) || !Number.isSafeInteger(p.expected_revision) || p.expected_revision<1)return null;
        const workspace={today:'1900-01-01',purchase_review:{can_manage:true}};
        if(reviewProblem(workspace,p))return null;
        if(p.action==='postpone' && (p.contact_date!==null || p.contact_time!==null) || p.action==='resume' && p.review_date!==null)return null;
        return p;
    }catch{return null;}
}
