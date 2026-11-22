import {CASE_REASONS} from './clientFollowup.mjs';
export const reasonUpdateKey=(actor,id)=>`crm-reason-update-v1:${actor}:${id}`;
export function reasonUpdatePayload(workspace,note,id) {
    return {request_id:id,expected_revision:workspace.case.revision,target_reason:workspace.reason_update.target_reason,
        source_version:workspace.reason_update.source_version,note:note.trim()};
}
export function readReasonUpdate(storage,key,caseId) {
    try {
        const value=JSON.parse(storage.getItem(key)),p=value?.payload;
        if(value?.case_id!==caseId || !p || Object.keys(p).sort().join()!=='expected_revision,note,request_id,source_version,target_reason')return null;
        if(!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(p.request_id) || !Number.isSafeInteger(p.expected_revision) || p.expected_revision<1 || !/^[0-9a-f]{64}$/.test(p.source_version))return null;
        if(typeof p.note!=='string' || p.note.length>10000 || !CASE_REASONS.includes(p.target_reason))return null;
        return p;
    }catch{return null;}
}
