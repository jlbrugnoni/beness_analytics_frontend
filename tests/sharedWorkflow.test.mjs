import test from 'node:test';
import assert from 'node:assert/strict';
import {sharedWorkflowTranslations} from '../src/i18n/sharedWorkflow.mjs';
import {capabilityCategories,evaluateCapabilities} from '../src/constants/capabilityCatalog.mjs';
import {parseBoardQuery,boardQuery,boardParams} from '../src/constants/followupBoard.mjs';
import {canOpenAnalyticsRoute} from '../src/constants/analyticsRoutes.mjs';
import {creationProblem} from '../src/constants/caseCreation.mjs';
test('shared queue URL does not require individual colleague-case permission',()=>{
 const access={capabilities:{can_view_followup_cases:true},location_scope:{has_global_access:true}};
 const view=parseBoardQuery('ownership=shared&studio=20',access);
 assert.equal(view.ownership,'shared');assert.equal(boardQuery(view).ownership,'shared');
 assert.equal(new URLSearchParams(boardParams(view,'today')).get('ownership'),'shared');
 assert.equal(parseBoardQuery('ownership=all',access).ownership,'mine');
});
test('workflow-setting capability and bilingual UI remain available independently',()=>{
 assert.ok(capabilityCategories.followup.includes('can_manage_followup_settings'));
 assert.deepEqual(Object.keys(sharedWorkflowTranslations.en).sort(),Object.keys(sharedWorkflowTranslations.es).sort());
 for(const value of Object.values(sharedWorkflowTranslations.es))assert.ok(value);
});
test('shared creation needs no assignee but still validates the date and explanation',()=>{
 const context={shared_mode:true,preview:{reason:'trial'},blocked:null,assignees:[]};
 const draft={assigned_to_id:'',contact_date:'2026-11-25',note:''};
 assert.equal(creationProblem(context,draft),null);
 assert.equal(creationProblem(context,{...draft,assigned_to_id:'21'}),'assignee');
 assert.equal(creationProblem(context,{...draft,contact_date:''}),'date');
});
