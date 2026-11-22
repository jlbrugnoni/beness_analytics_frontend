import test from 'node:test';
import assert from 'node:assert/strict';
import {resolutionSelection,resolutionDraft} from '../src/constants/caseResolution.mjs';
import {caseResolutionTranslations} from '../src/i18n/caseResolution.mjs';
const workspace=()=>({case:{status:'open',revision:7},resolution:{state:'supported',can_review_closure:true,suggested_purchase_id:42,evidence:[{id:42}]},closure:{can_close:true,outcomes:['purchased_renewed'],purchases:[{id:42}]}});
test('review selects evidence without changing the workspace or generating a save',()=>{
 const w=workspace(),original=structuredClone(w),selection=resolutionSelection(w);
 assert.deepEqual(selection,{purchaseId:42,revision:7});assert.deepEqual(resolutionDraft(w,selection),{outcome:'purchased_renewed',purchase_id:'42',note:''});assert.deepEqual(w,original);
});
test('review rejects stale evidence and changed revision',()=>{
 const w=workspace(),selection=resolutionSelection(w);w.case.revision++;assert.equal(resolutionDraft(w,selection),null);
 w.case.revision--;w.closure.purchases=[];assert.equal(resolutionDraft(w,selection),null);
});
test('readers, uncertain saves and restricted or unproven evidence cannot prefill',()=>{
 for(const modify of [w=>w.closure.can_close=false,w=>w.resolution.can_review_closure=false,w=>w.case.status='closed',w=>w.resolution.state='needs_review',w=>w.resolution.evidence=[],w=>w.resolution.suggested_purchase_id=null,w=>w.closure.outcomes=[]]){
  const w=workspace();modify(w);assert.equal(resolutionSelection(w),null);
 }
 assert.equal(resolutionSelection(workspace(),true),null);
});
test('all review explanations have English and Spanish business copy',()=>{
 assert.deepEqual(Object.keys(caseResolutionTranslations.en).sort(),Object.keys(caseResolutionTranslations.es).sort());
 for(const reason of ['qualifying_purchase','reference_incomplete','opening_unavailable','outreach_restricted','manual_objective','extra_classes_not_renewal','no_new_evidence','future_record','trial_only','conflicting_records','invalid_dates','future_start','expired_option','reference_date_not_later','recent_history_only'])assert.ok(caseResolutionTranslations.es[`resolution.reason.${reason}`]);
});
