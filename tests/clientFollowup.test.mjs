import test from 'node:test';
import assert from 'node:assert/strict';
import {CASE_REASONS,CASE_STATES,caseScopeQuery,contactTime,readableCase} from '../src/constants/clientFollowup.mjs';
import {clientFollowupTranslations} from '../src/i18n/clientFollowup.mjs';

test('only current case-read permission and explicitly visible summaries expose a case',()=>{
    const entry={availability:'visible',case:{id:4,status:'open',assigned_to:{name:'Private name'}}};
    assert.equal(readableCase(entry,true).id,4);
    assert.equal(readableCase(entry,false),null);
    for(const availability of ['restricted','none','not_permitted',undefined]) assert.equal(readableCase({...entry,availability},true),null);
    assert.equal(readableCase({...entry,case:{id:4,status:'unknown'}},true),null);
    assert.equal(readableCase(undefined,true),null);
});
test('case detail query sends scope only and never the historic-month classification filter',()=>{
    assert.equal(caseScopeQuery({site:'2',studio:'20',month:'2026-10',category:'trial'}),'site=2&studio=20');
    assert.equal(caseScopeQuery({}),'');
});
test('optional contact time is displayed as local hours/minutes without date or timezone conversion',()=>{
    assert.equal(contactTime('10:30:00'),'10:30');assert.equal(contactTime('10:30'),'10:30');
    assert.equal(contactTime(null),null);assert.equal(contactTime('10:30+02:00'),null);
});
test('English and Spanish cover every case state and opening reason with matching keys',()=>{
    assert.deepEqual(Object.keys(clientFollowupTranslations.en).sort(),Object.keys(clientFollowupTranslations.es).sort());
    for(const language of ['en','es']) {
        for(const status of CASE_STATES) assert.ok(clientFollowupTranslations[language][`crm.status.${status}`]);
        for(const reason of CASE_REASONS) assert.ok(clientFollowupTranslations[language][`crm.reason.${reason}`]);
    }
});
