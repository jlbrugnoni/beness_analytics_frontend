import test from 'node:test';
import assert from 'node:assert/strict';
import {appendQueuePage,readQueuePages} from '../src/constants/infiniteQueue.mjs';
const page=(n,ids,more=true)=>({page:n,results:ids.map(id=>({id})),has_next:more,count:40,page_size:12});
test('append deduplicates cases moved across page boundaries and updates their data',()=>{
 const next=page(2,[2,3],false);next.results[0].status='updated';
 const result=appendQueuePage(page(1,[1,2]),next);
 assert.deepEqual(result.results,[{id:1},{id:2,status:'updated'},{id:3}]);
 assert.equal(result.has_next,false);assert.equal(result.page,2);
});
test('refresh rebuilds the loaded range and stops when cases shrink to fewer pages',async()=>{
 const calls=[];
 const result=await readQueuePages(async n=>{calls.push(n);return page(n,n===1?[4,5]:[5,6],n<2);},4);
 assert.deepEqual(calls,[1,2]);assert.deepEqual(result.results.map(row=>row.id),[4,5,6]);
 assert.equal(result.has_next,false);assert.equal(result.page,2);
});
test('refresh keeps next-page information from the last loaded page',async()=>{
 const result=await readQueuePages(async n=>page(n,[n]),3);
 assert.equal(result.page,3);assert.equal(result.has_next,true);
});
test('a failed refresh rejects the entire replacement, avoiding partial list publication',async()=>{
 await assert.rejects(readQueuePages(async n=>{if(n===2)throw Error('offline');return page(1,[1]);},3),/offline/);
});
