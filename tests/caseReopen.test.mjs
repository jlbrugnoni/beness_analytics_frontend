import test from 'node:test';
import assert from 'node:assert/strict';
import {reopenPayload,reopenProblem,readReopenPending,reopenPendingKey} from '../src/constants/caseReopen.mjs';
import {completedParams} from '../src/constants/followupBoard.mjs';
import {completedCasesTranslations} from '../src/i18n/completedCases.mjs';
const key='17c92cd0-b60f-4e86-964a-18dccfe15b96';
const draft={note:' Resume discussion ',date:'2026-11-23',time:'',employee:'keep'};
test('reopening retains owner by omission and requires explicit ineligible-owner handling',()=>{
 const context={can_reopen:true,can_assign:true,owner_eligible:true};
 assert.equal(reopenProblem(context,draft),false);
 assert.equal(reopenProblem({...context,owner_eligible:false},draft),true);
 assert.equal(reopenProblem({...context,owner_eligible:false},{...draft,employee:'unassigned'}),false);
 assert.equal(reopenProblem({...context,can_assign:false},{...draft,employee:'unassigned'}),true);
 assert.equal(reopenProblem(context,{...draft,note:' '}),true);
 assert.equal(Object.hasOwn(reopenPayload(3,draft,key),'assigned_to_id'),false);
 assert.equal(reopenPayload(3,{...draft,employee:'unassigned'},key).assigned_to_id,null);
});
test('uncertain reopening restores exact intent only for the same case',()=>{
 const p=reopenPayload(3,draft,key),storage={getItem:()=>JSON.stringify({case_id:7,payload:p})};
 assert.deepEqual(readReopenPending(storage,reopenPendingKey(2,7),7),p);
 assert.equal(readReopenPending(storage,'x',8),null);
 assert.equal(readReopenPending({getItem:()=>JSON.stringify({case_id:7,payload:{...p,note:''}})},'x',7),null);
});
test('completed parameters omit active queue filters and all labels are bilingual',()=>{
 const params=new URLSearchParams(completedParams({ownership:'mine',employee:'7',completed_page:2,closed_to:'2026-11-22'}));
 assert.equal(params.has('column'),false);assert.equal(params.has('employee'),false);assert.equal(params.get('page'),'2');
 assert.deepEqual(Object.keys(completedCasesTranslations.en).sort(),Object.keys(completedCasesTranslations.es).sort());
});
