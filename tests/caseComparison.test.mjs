import test from 'node:test';
import assert from 'node:assert/strict';
import {COMPARISON_STATES,MEMBERSHIP_VALIDITY,comparisonIndicators} from '../src/constants/caseComparison.mjs';
import {caseComparisonTranslations} from '../src/i18n/caseComparison.mjs';
test('changed evidence references are shown only for a comparable visible opening studio',()=>{
 const data={opening_available:true,same_studio:true,state:'same_category',changes:{membership_reference_changed:true,purchase_reference_changed:false}};
 assert.deepEqual(comparisonIndicators(data),['membership_reference_changed']);
 for(const state of ['different_studios','opening_unavailable','current_unavailable'])assert.deepEqual(comparisonIndicators({...data,state}),[]);
 assert.deepEqual(comparisonIndicators({...data,opening_available:false}),[]);
 assert.deepEqual(comparisonIndicators({...data,same_studio:false}),[]);
});
test('unknown legacy evidence does not become a change claim',()=>{
 assert.deepEqual(comparisonIndicators({opening_available:true,same_studio:true,state:'different_category',changes:{membership_reference_changed:null,purchase_reference_changed:null}}),[]);
 assert.deepEqual(comparisonIndicators(null),[]);
});
test('comparison states, validity labels and language keys are complete',()=>{
 assert.deepEqual(Object.keys(caseComparisonTranslations.en).sort(),Object.keys(caseComparisonTranslations.es).sort());
 for(const lang of ['en','es'])for(const key of [...COMPARISON_STATES,...MEMBERSHIP_VALIDITY])assert.ok(caseComparisonTranslations[lang][`comparison.${key}`]);
});
