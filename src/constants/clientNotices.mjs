// Local snapshot builds intentionally retain diagnostics, including production-build QA.
export function showClientDiagnostics(mode=process.env.NODE_ENV, local=process.env.NEXT_PUBLIC_LOCAL_ENVIRONMENT) {
    return mode!=='production' || Boolean(local);
}
const DEVELOPMENT_WARNINGS=new Set(['membership_snapshot_missing_derived_from_scoped_purchases','tracked_coverage_below_monthly_member_threshold']);
export function visibleClientWarnings(warnings=[], diagnostics=showClientDiagnostics()) {
    return diagnostics ? warnings : warnings.filter(key=>!DEVELOPMENT_WARNINGS.has(key));
}
