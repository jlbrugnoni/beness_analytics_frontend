import test from 'node:test';
import assert from 'node:assert/strict';
import {effectiveStudios} from '../src/constants/locationScope.mjs';
const studios = [{id:1,site:10}, {id:2,site:10}, {id:3,site:20}, {id:4,site:20}];
test('whole site plus selected studio is a union', () => {
    assert.deepEqual(effectiveStudios({siteIds:[10], studioIds:[3], studios}).map(s=>s.id), [1,2,3]);
});
test('selected studio does not authorize siblings', () => {
    assert.deepEqual(effectiveStudios({studioIds:[1], studios}).map(s=>s.id), [1]);
});
test('future studios inherit only whole-site grants and overlapping grants do not duplicate', () => {
    assert.deepEqual(effectiveStudios({siteIds:[10], studioIds:[1], studios:[...studios, {id:5,site:10}]}).map(s=>s.id), [1,2,5]);
});
test('empty and revoked grants have empty preview; string selector IDs work', () => {
    assert.deepEqual(effectiveStudios({studios}), []);
    assert.deepEqual(effectiveStudios({siteIds:['10'], studioIds:['3'], studios}).map(s=>s.id), [1,2,3]);
});
