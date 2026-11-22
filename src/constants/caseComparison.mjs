export const COMPARISON_STATES=['same_category','different_category','different_studios','opening_unavailable','current_unavailable'];
export const MEMBERSHIP_VALIDITY=['valid','expired','not_started','unknown','unavailable','invalid_dates','future_record','untracked_source'];
export function comparisonIndicators(comparison) {
    if(!comparison?.opening_available || !comparison.same_studio || !['same_category','different_category'].includes(comparison.state))return [];
    return ['membership_reference_changed','purchase_reference_changed'].filter(key=>comparison.changes?.[key]===true);
}
