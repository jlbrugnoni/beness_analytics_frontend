import test from 'node:test';
import assert from 'node:assert/strict';
import {analyticsRoutes, canOpenAnalyticsRoute} from '../src/constants/analyticsRoutes.mjs';
import {capabilityCategories} from '../src/constants/capabilityCatalog.mjs';
test('every analytics route denies absent grants, including direct profile links', () => {
    for(const path of Object.keys(analyticsRoutes)) assert.equal(canOpenAnalyticsRoute(path,{}),false,path);
    assert.equal(canOpenAnalyticsRoute('/clients/42?studio=1',{}),false);
});
test('dashboard hub and cards are independent', () => {
    const access={can_view_occupancy_dashboard:true};
    assert.equal(canOpenAnalyticsRoute('/dashboard',access),true);
    assert.equal(canOpenAnalyticsRoute('/dashboard/occupancy',access),true);
    for(const path of ['/dashboard/monthly','/dashboard/weekly','/dashboard/revenue','/dashboard/retention','/dashboard/conversion','/clients'])
        assert.equal(canOpenAnalyticsRoute(path,access),false,path);
});
test('client dashboard, profile and rankings do not imply each other', () => {
    assert.equal(canOpenAnalyticsRoute('/clients',{can_view_client_dashboard:true}),true);
    assert.equal(canOpenAnalyticsRoute('/clients/42',{can_view_client_dashboard:true}),false);
    assert.equal(canOpenAnalyticsRoute('/clients/42',{can_view_client_profiles:true}),true);
    assert.equal(canOpenAnalyticsRoute('/dashboard/top-clients',{can_view_client_dashboard:true}),false);
});
test('retention overview and client follow-up list use separate detail boundaries', () => {
    const caps={can_view_retention_dashboard:true};
    assert.equal(canOpenAnalyticsRoute('/dashboard/retention',caps),true);
    assert.equal(canOpenAnalyticsRoute('/retention',caps),false);
    assert.equal(canOpenAnalyticsRoute('/retention',{...caps,can_view_client_profiles:true}),true);
});
test('each declared route capability exists in the editable catalog', () => {
    const known=Object.values(capabilityCategories).flat();
    for(const r of Object.values(analyticsRoutes))for(const n of [r.capability,...(r.anyCapabilities||[]),...(r.allCapabilities||[])].filter(Boolean))assert.ok(known.includes(n),n);
});
