export const CLOSURE_OUTCOMES=['purchased_renewed','followup_completed','not_interested','unable_to_contact','created_by_mistake','do_not_contact'];
export function closureProblem(context,draft) {
    if(!context?.can_close || !context.outcomes.includes(draft.outcome))return 'outcomeRequired';
    if(draft.outcome==='purchased_renewed')return context.purchases.some(p=>String(p.id)===String(draft.purchase_id))?null:'evidenceRequired';
    return draft.note.trim()?null:'explanationRequired';
}
export function closePayload(revision,draft,requestId) {
    return {request_id:requestId,expected_revision:revision,outcome:draft.outcome,note:draft.note.trim(),purchase_id:draft.outcome==='purchased_renewed'?Number(draft.purchase_id):null};
}
export const closePendingKey=(actor,id)=>`crm-close-v1:${actor}:${id}`;
export function readClosePending(storage,key,caseId) {
    try {
        const v=JSON.parse(storage.getItem(key)),p=v?.payload;
        if(v?.case_id!==caseId || !p || Object.keys(p).sort().join()!=='expected_revision,note,outcome,purchase_id,request_id' || !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(p.request_id) || !Number.isSafeInteger(p.expected_revision) || p.expected_revision<1 || !CLOSURE_OUTCOMES.includes(p.outcome) || typeof p.note!=='string' || p.note.length>10000 || !(p.purchase_id===null || Number.isSafeInteger(p.purchase_id) && p.purchase_id>0))return null;
        return p;
    }catch{return null;}
}
