import test from 'node:test';
import assert from 'node:assert/strict';
import {BOARD_COLUMNS,BOARD_QUEUES,boardDatesChanged,boardParams,boardQuery,parseBoardQuery,patchBoard} from '../src/constants/followupBoard.mjs';
import {followupBoardTranslations} from '../src/i18n/followupBoard.mjs';
import {canOpenAnalyticsRoute} from '../src/constants/analyticsRoutes.mjs';
const access={capabilities:{can_view_followup_cases:true},location_scope:{has_global_access:false},allowed_sites:[{id:2}],effective_allowed_studios:[{id:20,site:2},{id:21,site:2}]};
test('board defaults to mine and today and removes unsupported monthly filters',()=>{
 const view=parseBoardQuery('month=2026-10&ownership=all&column=bad',access);
 assert.equal(view.ownership,'mine');assert.equal(view.column,'today');assert.deepEqual(boardQuery(view),{});
 assert.equal(parseBoardQuery('ownership=all',{...access,capabilities:{can_view_other_cases:true}}).ownership,'all');
});
test('studio normalization cannot preserve revoked or sibling filters and single studio is automatic',()=>{
 const view=parseBoardQuery('site=1&studio=19&page_today=4',access);
 assert.equal(view.site,'');assert.equal(view.studio,'');assert.equal(view.pages.today,1);
 const single=parseBoardQuery('',{...access,effective_allowed_studios:[{id:20,site:2}]});
 assert.equal(single.studio,'20');assert.equal(single.site,'2');
});
test('each column has an independent page and ownership/search/studio changes reset all pages',()=>{
 const view=parseBoardQuery('page_today=2&page_overdue=3&column=overdue',access);
 const next=patchBoard(view,{pages:{...view.pages,today:4}});
 assert.equal(next.pages.today,4);assert.equal(next.pages.overdue,3);
 assert.equal(patchBoard(next,{column:'upcoming'}).pages.today,4);
 assert.ok(Object.values(patchBoard(next,{search:'Client'}).pages).every(page=>page===1));
 assert.equal(parseBoardQuery('page_today=99999999',access).pages.today,1);
});
test('API parameters contain only a single queue page and permitted read filters',()=>{
 const view=parseBoardQuery('site=2&studio=20&ownership=unassigned&search=Example&page_upcoming=2&column=needs_review',access);
 const params=Object.fromEntries(new URLSearchParams(boardParams(view,'upcoming')));
 assert.deepEqual(params,{site:'2',studio:'20',ownership:'unassigned',column:'upcoming',search:'Example',page:'2',page_size:'12'});
 assert.deepEqual(parseBoardQuery(new URLSearchParams(boardQuery(view)).toString(),access),view);
 assert.equal(BOARD_COLUMNS.length,4);assert.ok(BOARD_QUEUES.includes('needs_review'));
});
test('day refresh follows each IANA timezone rather than browser calendar date',()=>{
 const studios=[{timezone:'Europe/Madrid',today:'2026-11-21'},{timezone:'America/Santo_Domingo',today:'2026-11-20'}];
 assert.equal(boardDatesChanged(studios,new Date('2026-11-21T00:30:00Z')),false);
 assert.equal(boardDatesChanged(studios,new Date('2026-11-21T04:30:00Z')),true);
 assert.equal(boardDatesChanged([{timezone:'Europe/Madrid',today:'2026-10-25'}],new Date('2026-10-24T22:30:00Z')),false);
});
test('board navigation uses case read permission independently from clients dashboard and contact',()=>{
 assert.equal(canOpenAnalyticsRoute('/follow-ups',{}),false);
 assert.equal(canOpenAnalyticsRoute('/follow-ups?ownership=mine',{can_view_client_dashboard:true}),false);
 assert.equal(canOpenAnalyticsRoute('/follow-ups',{can_view_followup_cases:true}),true);
 assert.equal(canOpenAnalyticsRoute('/clients',{can_view_followup_cases:true}),false);
});
test('English and Spanish cover queues and operational review reasons',()=>{
 assert.deepEqual(Object.keys(followupBoardTranslations.en).sort(),Object.keys(followupBoardTranslations.es).sort());
 for(const lang of ['en','es'])for(const key of [...BOARD_QUEUES,'mine','unassigned','all','contact_restricted','missing_plan','confirmation_due'])assert.ok(followupBoardTranslations[lang][`board.${key}`]);
});

test('employee filtering is limited to All cases and resets when scope or ownership changes',()=>{
 const manager={...access,capabilities:{can_view_other_cases:true}};
 const view=parseBoardQuery('site=2&studio=20&ownership=all&employee=42&page_today=3',manager);
 assert.equal(view.employee,'42');assert.equal(new URLSearchParams(boardParams(view,'today')).get('employee'),'42');
 assert.equal(parseBoardQuery('ownership=all&employee=42',access).employee,'');
 assert.equal(patchBoard(view,{ownership:'mine'}).employee,'');assert.equal(patchBoard(view,{studio:'21'}).employee,'');
 const filtered=patchBoard(view,{employee:'43'});assert.equal(filtered.employee,'43');assert.equal(filtered.pages.today,1);
 assert.equal(parseBoardQuery('ownership=all&employee=not-an-id',manager).employee,'');
});

test('completed view keeps independent pagination and resets it when filters change',()=>{
 const view=parseBoardQuery('mode=completed&completed_page=3&ownership=all&employee=12&outcome=not_interested&closed_from=2026-11-01',{...access,capabilities:{...access.capabilities,can_view_other_cases:true}});
 assert.equal(view.mode,'completed');assert.equal(view.completed_page,3);
 assert.equal(boardQuery(view).completed_page,'3');
 assert.equal(patchBoard(view,{outcome:'followup_completed'}).completed_page,1);
 assert.equal(patchBoard(view,{mode:'active'}).completed_page,1);
 assert.equal(boardQuery({...view,mode:'active'}).closed_from,undefined);
});

test('reason filters survive URLs and reset active and completed pagination',()=>{
 const view=parseBoardQuery('mode=completed&reason=not_renewed_attending_unpaid&page_today=3&completed_page=4',access);
 assert.equal(view.reason,'not_renewed_attending_unpaid');
 assert.equal(new URLSearchParams(boardParams(view,'today')).get('reason'),view.reason);
 assert.equal(boardQuery(view).reason,view.reason);
 const changed=patchBoard(view,{reason:'trial'});
 assert.equal(changed.pages.today,1);assert.equal(changed.completed_page,1);
 assert.equal(parseBoardQuery('reason=invalid',access).reason,'');
 assert.equal(parseBoardQuery('reason=unavailable',access).reason,'unavailable');
 assert.deepEqual(parseBoardQuery(new URLSearchParams(boardQuery(view)).toString(),access),view);
});

test('status-changed filter composes with reason and scope and resets loaded pages',()=>{
 const view=parseBoardQuery('status_changed=1&reason=trial&studio=20&page_today=3',access);
 assert.equal(view.status_changed,true);
 assert.equal(boardQuery(view).status_changed,'1');
 assert.equal(new URLSearchParams(boardParams(view,'today')).get('status_changed'),'1');
 assert.equal(new URLSearchParams(boardParams(view,'today')).get('reason'),'trial');
 const cleared=patchBoard(view,{status_changed:false});
 assert.ok(Object.values(cleared.pages).every(page=>page===1));
 assert.equal(boardQuery(cleared).status_changed,undefined);
 assert.equal(parseBoardQuery('status_changed=yes',access).status_changed,false);
 const completed={...view,mode:'completed'};
 assert.equal(boardQuery(completed).status_changed,undefined);
});
