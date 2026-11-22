import test from 'node:test';
import assert from 'node:assert/strict';
import {showClientDiagnostics,visibleClientWarnings} from '../src/constants/clientNotices.mjs';
test('production hides diagnostics while development and explicit local QA retain them',()=>{
    assert.equal(showClientDiagnostics('production',''),false);
    assert.equal(showClientDiagnostics('development',''),true);
    assert.equal(showClientDiagnostics('production','CRM LOCAL TEST'),true);
});
test('production hides implementation notices while preserving actionable client warnings',()=>{
    const warnings=['membership_snapshot_missing_derived_from_scoped_purchases','tracked_coverage_below_monthly_member_threshold','attendance_pricing_option_unknown','invalid_purchase_validity_dates','absence_is_recorded_evidence_not_confirmed_departure'];
    assert.deepEqual(visibleClientWarnings(warnings,false),warnings.slice(2));
    assert.deepEqual(visibleClientWarnings(warnings,true),warnings);
    assert.deepEqual(visibleClientWarnings(undefined,false),[]);
});
