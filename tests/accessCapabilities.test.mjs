import test from 'node:test';
import assert from 'node:assert/strict';
import {capabilityCategories, capabilityRequirements, evaluateCapabilities, previewUserAccess} from '../src/constants/capabilityCatalog.mjs';
const read = {can_view_client_profiles: true, can_view_followup_cases: true, can_view_client_interactions: true};
test('contact is blocked and explains missing read grants', () => {
    const result = evaluateCapabilities({can_contact_clients: true});
    assert.equal(result.capabilities.can_contact_clients, false);
    assert.deepEqual(result.blocked_capabilities.can_contact_clients.all_of, ['can_view_followup_cases', 'can_view_client_interactions']);
});
test('direct plus selected groups satisfy prerequisites and inherited permission survives direct off', () => {
    const group = {id: 1, name: 'Readers', capabilities: {...read, can_contact_clients: true}};
    const result = previewUserAccess({}, [group]);
    assert.equal(result.capabilities.can_contact_clients, true);
    assert.deepEqual(result.capability_sources.can_contact_clients, ['group:Readers']);
    assert.equal(previewUserAccess({can_contact_clients: true}, []).capabilities.can_contact_clients, false);
});
test('group membership preview updates without saving', () => {
    assert.equal(previewUserAccess({can_contact_clients: true}, [{name: 'Read', capabilities: read}]).capabilities.can_contact_clients, true);
    assert.equal(previewUserAccess({can_contact_clients: true}, []).capabilities.can_contact_clients, false);
});
test('Admin legacy shortcut excludes new capabilities and finance', () => {
    const result = previewUserAccess({}, [{name: 'Admin', capabilities: {}}]);
    assert.equal(result.capabilities.can_manage_users, true);
    assert.equal(result.capabilities.can_contact_clients, false);
    assert.equal(result.capabilities.can_view_finance, false);
});
test('inactive superuser has no effective grants', () => {
    assert.ok(Object.values(previewUserAccess({}, [], {superuser: true}).capabilities).every(Boolean));
    assert.ok(Object.values(previewUserAccess({}, [], {superuser: true, active: false}).capabilities).every(v => !v));
});
test('restriction closure requires ordinary closure but contact is independent', () => {
    const grants = {...read, can_close_do_not_contact_cases: true};
    assert.equal(evaluateCapabilities(grants).capabilities.can_close_do_not_contact_cases, false);
    const result = evaluateCapabilities({...grants, can_close_other_followup_cases: true});
    assert.equal(result.capabilities.can_close_do_not_contact_cases, true);
    assert.equal(result.capabilities.can_contact_clients, false);
});
test('explicit categories contain each visible permission once and requirements resolve', () => {
    const names = Object.values(capabilityCategories).flat();
    assert.equal(names.length, new Set(names).size);
    for (const [name, requirements] of Object.entries(capabilityRequirements)) {
        assert.ok(names.includes(name));
        for (const n of [...requirements.all_of, ...requirements.any_of]) assert.ok(names.includes(n));
    }
    assert.ok(Object.values(evaluateCapabilities(Object.fromEntries(names.map(n => [n, true]))).capabilities).every(Boolean));
});
test('reason update permission is explicit and independent of contact and scheduling', () => {
    assert.ok(capabilityCategories.followup.includes('can_update_followup_reason'));
    const granted = evaluateCapabilities({...read, can_update_followup_reason: true}).capabilities;
    assert.equal(granted.can_update_followup_reason, true);
    assert.equal(granted.can_contact_clients, false);
    assert.equal(granted.can_manage_other_case_activities, false);
    assert.equal(evaluateCapabilities({can_update_followup_reason: true}).capabilities.can_update_followup_reason, false);
    assert.equal(evaluateCapabilities({...read, can_contact_clients: true, can_view_other_cases: true, can_manage_other_case_activities: true}).capabilities.can_update_followup_reason, false);
});
