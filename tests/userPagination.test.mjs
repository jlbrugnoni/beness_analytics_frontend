import test from 'node:test';
import assert from 'node:assert/strict';
import {userPageIndex,userPageRows} from '../src/constants/userPagination.mjs';
import {evaluateCapabilities} from '../src/constants/capabilityCatalog.mjs';
test('27 users display 15 then 12 without overlaps',()=>{
 const users=Array.from({length:27},(_,i)=>i);
 assert.equal(userPageRows(users,0,15).length,15);
 assert.deepEqual(userPageRows(users,1,15),users.slice(15));
 assert.equal(userPageIndex(1,15,15),0);
 assert.equal(userPageIndex(1,0,15),0);
 assert.equal(userPageRows(users,0,50).length,27);
});
test('section visibility grants are independent',()=>{
 for(const flag of ['can_view_schedule','can_view_data','can_view_manual']) {
  const result=evaluateCapabilities({[flag]:true}).capabilities;
  assert.equal(result[flag],true);
  for(const other of ['can_view_schedule','can_view_data','can_view_manual'].filter(n=>n!==flag))assert.equal(result[other],false);
 }
});
