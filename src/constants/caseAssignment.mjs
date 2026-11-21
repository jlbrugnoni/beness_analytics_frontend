const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const pendingAssignmentKey=(actor,caseId)=>`crm-assignment-v1:${actor}:${caseId}`;
export function assignmentPayload(action,revision,employee,note,requestId) {
    return {request_id:requestId,action,expected_revision:revision,...(action==='assign'?{assigned_to_id:employee==='unassigned'?null:Number(employee),note:note.trim()}:{})};
}
export function readAssignment(storage,key,caseId) {
    try {
        const stored=JSON.parse(storage.getItem(key)),p=stored?.payload;
        if(stored?.case_id!==caseId || !p || !UUID.test(p.request_id) || !['claim','assign'].includes(p.action) || !Number.isSafeInteger(p.expected_revision) || p.expected_revision<1)return null;
        if(p.action==='claim' && Object.keys(p).sort().join(',')!=='action,expected_revision,request_id')return null;
        if(p.action==='assign' && (Object.keys(p).sort().join(',')!=='action,assigned_to_id,expected_revision,note,request_id' ||
            !(p.assigned_to_id===null || (Number.isSafeInteger(p.assigned_to_id) && p.assigned_to_id>0)) || typeof p.note!=='string' || p.note.length>10000))return null;
        return p;
    }catch{return null;}
}
export function assignmentFailure(status,code) {
    return status===400?{definitive:true,message:'invalid'}:status===409 && code!=='storage_busy'?{definitive:true,message:'changed'}:
        {definitive:false,message:[401,403,404].includes(status)?'permission':'uncertain'};
}
export function assignmentAllowed(context,employee) {
    return Boolean(context?.can_assign && (employee==='unassigned' || context.assignees.some(user=>String(user.id)===employee)) &&
        employee!==(context.assigned_to?String(context.assigned_to.id):'unassigned'));
}
