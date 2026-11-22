import test from 'node:test';
import assert from 'node:assert/strict';
import {profileFilters,profileReturn} from '../src/constants/clientProfile.mjs';
const access={location_scope:{has_global_access:false},allowed_sites:[{id:1}],effective_allowed_studios:[{id:18,site:1}]};
test('profile validates month and period and normalizes revoked studio selection',()=>{
    assert.deepEqual(profileFilters('period=bad&month=2026-13&studio=20',access,'2026-10'),{period:'month',month:'2026-10',site:'1',studio:'18'});
    assert.equal(profileFilters('period=last_3_months&month=2026-09',access,'2026-10').period,'last_3_months');
});
test('return links only permit known local lists and retain exact filters',()=>{
    for(const value of ['https://example.com','//example.com','/clients/9','/clients-malicious','/clients\\evil',null]) assert.equal(profileReturn(value),'/clients');
    assert.equal(profileReturn('/clients?month=2026-10&category=not_renewed'),'/clients?month=2026-10&category=not_renewed');
    assert.equal(profileReturn('/clients/directory?studio=18'),'/clients/directory?studio=18');
    assert.equal(profileReturn('/dashboard/top-clients?month=2026-10'),'/dashboard/top-clients?month=2026-10');
});

test('current membership validity uses today, independently of the analysis month',async()=>{
    const {membershipValidity}=await import('../src/constants/clientProfile.mjs');
    const purchase={date:'2026-11-01',activation_date:'2026-11-01',expiration_date:'2026-11-21'};
    assert.equal(membershipValidity(purchase,'2026-11-21'),'active');
    assert.equal(membershipValidity(purchase,'2026-11-22'),'expired');
    assert.equal(membershipValidity(purchase,'2026-10-31'),'upcoming');
    assert.equal(membershipValidity({...purchase,expiration_date:null},'2026-11-21'),'unknown');
    assert.equal(membershipValidity({...purchase,expiration_date:'2026-10-01'},'2026-11-21'),'unknown');
});
