import test from 'node:test';
import assert from 'node:assert/strict';
import {visibleTotal,toggleSeries,permittedSections} from '../src/components/performance/model.mjs';
test('visible totals follow selected series, preserve missing evidence and signed values',()=>{
 const row={sales:{membership:'100.50',private:'-20.00',massage:null}};
 assert.equal(visibleTotal(row,['sales.membership','sales.private']),80.5);
 assert.equal(visibleTotal(row,['sales.private']),-20);
 assert.equal(visibleTotal(row,['sales.membership','sales.massage']),null);
 assert.equal(visibleTotal({sales:{private:0}},['sales.private']),0);
});
test('last visible series cannot be removed and restored series retain identity',()=>{
 assert.deepEqual(toggleSeries(['a'],'a'),['a']);
 assert.deepEqual(toggleSeries(['a','b'],'a'),['b']);
 assert.deepEqual(toggleSeries(['b'],'a'),['b','a']);
});
test('money alone never reveals sales; aggregate sections follow domain capabilities',()=>{
 assert.equal(permittedSections({can_view_money:true}).sales,false);
 assert.equal(permittedSections({can_view_money:true,can_view_revenue_dashboard:true}).sales,true);
 assert.equal(permittedSections({can_view_monthly_dashboard:true}).retention,false);
});

import {canOpenAnalyticsRoute} from '../src/constants/analyticsRoutes.mjs';
test('performance route requires monthly authority, not a different dashboard grant',()=>{
 assert.equal(canOpenAnalyticsRoute('/dashboard/studio-performance',{can_view_monthly_dashboard:true}),true);
 assert.equal(canOpenAnalyticsRoute('/dashboard/studio-performance',{can_view_revenue_dashboard:true}),false);
 assert.equal(canOpenAnalyticsRoute('/dashboard/studio-performance',{}),false);
});

import {chartLabel,charts,serviceKeys,metrics} from '../src/components/performance/model.mjs';
test('12-month money labels compact millions and thousands; other periods stay readable',()=>{
 assert.equal(chartLabel(2220750.98,{money:true,months:12}),'2.22M');
 assert.equal(chartLabel(35000,{money:true,months:12}),'35K');
 assert.equal(chartLabel(-2220750.98,{money:true,months:12}),'-2.22M');
 assert.equal(chartLabel(2220750.98,{money:true,months:6}),'2,220,751');
 assert.equal(chartLabel(null,{money:true,months:12}),'');
});
test('shared service selection maps to identical categories in units and amount',()=>{
 for(const config of charts.sales)assert.deepEqual(config.fields.map(k=>k.split('.')[1]),serviceKeys);
 assert.ok(charts.attendance.some(c=>c.fields.includes('attendance.group_attended')));
});

test('Spanish labels use the studio terminology',()=>{assert.equal(metrics['retention.inactive'][1],'Abandonados');assert.equal(metrics['attendance.no_shows'][1],'No-show');});

import {totalLabelSeries} from '../src/components/performance/model.mjs';
test('totals anchor to a real stack segment when later series are zero or hidden',()=>{
 const row={attendance:{group_no_shows:3,group_late_cancels:0}};
 assert.equal(totalLabelSeries(row,['attendance.group_no_shows','attendance.group_late_cancels']),'attendance.group_no_shows');
 assert.equal(totalLabelSeries(row,['attendance.group_late_cancels']),'attendance.group_late_cancels');
});
