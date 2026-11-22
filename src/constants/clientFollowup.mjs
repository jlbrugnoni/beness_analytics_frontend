export const CASE_STATES=['open','awaiting_confirmation','restricted_review','closed'];
export const CASE_REASONS=['trial','not_renewed_attending_paid','not_renewed_attending_unpaid','not_renewed_inactive',
    'not_renewed_unknown','new_non_member','retained_non_member','abandoned_non_member','returning_other_non_member',
    'new_member','retained_member','reactivated_member','other'];
export function readableCase(info,canRead) {
    return canRead && info?.availability==='visible' && info.case?.id && CASE_STATES.includes(info.case.status)?info.case:null;
}
export function caseScopeQuery(view) {
    return new URLSearchParams({...(view.site?{site:String(view.site)}:{}),...(view.studio?{studio:String(view.studio)}:{})}).toString();
}
export function contactTime(value) {
    return typeof value==='string' && /^\d{2}:\d{2}(?::\d{2})?$/.test(value)?value.slice(0,5):null;
}
