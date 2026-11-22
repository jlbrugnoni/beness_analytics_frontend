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

test('single-studio users get an automatic studio and parent selection', async () => {
    const {normalizeLocationFilters}=await import('../src/constants/locationScope.mjs');
    const access={location_scope:{has_global_access:false},allowed_sites:[{id:10}],effective_allowed_studios:[{id:1,site:10}]};
    assert.deepEqual(normalizeLocationFilters({site:'',studio:'',month:'2026-10'},access),{site:'10',studio:'1',month:'2026-10'});
    assert.deepEqual(normalizeLocationFilters({site:'999',studio:'999'},access),{site:'10',studio:'1'});
});
test('revoked saved filters are cleared, global preferences retained', async () => {
    const {normalizeLocationFilters}=await import('../src/constants/locationScope.mjs');
    const access={location_scope:{has_global_access:false},allowed_sites:[{id:10}],effective_allowed_studios:[{id:1,site:10},{id:2,site:10}]};
    assert.deepEqual(normalizeLocationFilters({site:'20',studio:'3'},access),{site:'',studio:''});
    const filters={site:'20',studio:'3'};
    assert.equal(normalizeLocationFilters(filters,{location_scope:{has_global_access:true}}),filters);
});
