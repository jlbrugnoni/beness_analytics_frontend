import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewPayload,reviewProblem,readReviewPending,reviewPendingKey} from '../src/constants/purchaseReview.mjs';
import {purchaseReviewTranslations} from '../src/i18n/purchaseReview.mjs';
const w={today:'2026-11-22',purchase_review:{can_manage:true}},draft={action:'postpone',review_date:'2026-11-24',contact_date:'2026-11-25',contact_time:'10:00',note:'  Checked Mindbody, awaiting import.  '},uuid='4c337860-f38b-458a-8709-f1a00a54e48b';
test('postpone and resume payloads separate internal review from client contact plans',()=>{
 assert.deepEqual(reviewPayload(3,draft,uuid),{request_id:uuid,expected_revision:3,action:'postpone',note:'Checked Mindbody, awaiting import.',review_date:'2026-11-24',contact_date:null,contact_time:null});
 const resume=reviewPayload(3,{...draft,action:'resume'},uuid);assert.equal(resume.review_date,null);assert.equal(resume.contact_date,'2026-11-25');assert.equal(resume.contact_time,'10:00');
 assert.equal(reviewProblem(w,draft),null);assert.equal(reviewProblem(w,{...draft,action:'resume'}),null);
});
test('no authority, missing explanation and past dates cannot submit a review',()=>{
 assert.equal(reviewProblem({...w,purchase_review:{can_manage:false}},draft),'permission');
 assert.equal(reviewProblem(w,{...draft,note:' '}),'note');assert.equal(reviewProblem(w,{...draft,review_date:'2026-11-21'}),'date');
 assert.equal(reviewProblem(w,{...draft,action:'resume',contact_time:'25:99'}),'time');
});
test('uncertain review restores the original UUID and input for the same actor and case',()=>{
 const key=reviewPendingKey(7,42),payload=reviewPayload(3,draft,uuid),storage={getItem:k=>k===key?JSON.stringify({case_id:42,payload}):null};
 assert.deepEqual(readReviewPending(storage,key,42),payload);assert.equal(readReviewPending(storage,key,43),null);assert.equal(readReviewPending(storage,reviewPendingKey(8,42),42),null);
 for(const changed of [{...payload,expected_revision:0},{...payload,request_id:'bad'},{...payload,contact_date:'2026-11-25'},{...payload,note:''},{...payload,action:'close'},{...payload,extra:true}])assert.equal(readReviewPending({getItem:()=>JSON.stringify({case_id:42,payload:changed})},key,42),null);
});
test('review decisions and permission explanations are translated consistently',()=>{
 assert.deepEqual(Object.keys(purchaseReviewTranslations.en).sort(),Object.keys(purchaseReviewTranslations.es).sort());
 assert.ok(purchaseReviewTranslations.es['review.noAutomaticResume']);assert.ok(purchaseReviewTranslations.es['review.hiddenReport']);
});
