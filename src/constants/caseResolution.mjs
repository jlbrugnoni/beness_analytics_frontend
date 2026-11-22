// A preview can only populate a currently authorized, current-revision form.
export function resolutionSelection(workspace,blocked=false) {
    const resolution=workspace?.resolution,closure=workspace?.closure;
    if(blocked || workspace?.case?.status==='closed' || resolution?.state!=='supported' || !resolution.can_review_closure || !closure?.can_close || !closure.outcomes.includes('purchased_renewed'))return null;
    const id=resolution.suggested_purchase_id;
    if(!Number.isInteger(id) || !resolution.evidence.some(item=>item.id===id) || !closure.purchases.some(item=>item.id===id))return null;
    return {purchaseId:id,revision:workspace.case.revision};
}
export function resolutionDraft(workspace,selection) {
    const current=resolutionSelection(workspace);
    if(!current || current.purchaseId!==selection?.purchaseId || current.revision!==selection?.revision)return null;
    return {outcome:'purchased_renewed',purchase_id:String(current.purchaseId),note:''};
}
