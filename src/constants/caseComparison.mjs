export const COMPARISON_STATES=['same_category','different_category','different_studios','opening_unavailable','current_unavailable'];
export const MEMBERSHIP_VALIDITY=['valid','expired','not_started','unknown','unavailable','invalid_dates','future_record','untracked_source'];
export function comparisonIndicators(comparison) {
    if(!comparison?.opening_available || !comparison.same_studio || !['same_category','different_category'].includes(comparison.state))return [];
    return ['membership_reference_changed','purchase_reference_changed'].filter(key=>comparison.changes?.[key]===true);
}

// The compact case panel describes follow-up relevance, not just a monthly cohort.
export function followupSituation(workspace) {
 const latest=workspace?.comparison?.latest;
 if(latest?.reason_context==='trial_pending_purchase')return {label:'improvements.followupSituation',value:'improvements.trialPending'};
 if(['trial_purchase','last_meaningful_status'].includes(latest?.reason_context))return {label:'improvements.followupSituation',value:`crm.reason.${latest.reason}`};
 return {label:'simple.current',value:workspace?.current?`overview.category.${workspace.current.category}`:'simple.unavailable'};
}
