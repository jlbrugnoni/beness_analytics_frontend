import {categoryOptions} from '../src/constants/clientOverview.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {CATEGORIES,TRIAL_FILTERS,NON_MEMBER_STATES,ORDER_FIELDS,WARNING_KEYS,parseOverviewQuery,overviewQuery,overviewParams,
    patchOverview,clearOverviewFilters,moveMonth,lastCompletedMonth,validMonth,rowIndicators,displayDate,displayAmount,locationOptions} from '../src/constants/clientOverview.mjs';
import {clientOverviewTranslations as translations} from '../src/i18n/clientOverview.mjs';
import {canOpenAnalyticsRoute} from '../src/constants/analyticsRoutes.mjs';
const access={user:{id:1},capabilities:{can_view_client_dashboard:true},location_scope:{has_global_access:false,selected_studio_ids:[20],explicit_site_ids:[]},
    allowed_sites:[{id:2,name:'Spain'}],effective_allowed_studios:[{id:20,name:'Estepona',site:2,site_name:'Spain'}]};
test('default month is last completed month across a year boundary',()=>{
    assert.equal(lastCompletedMonth(new Date(2026,0,14)),'2025-12');
    assert.equal(moveMonth('2026-01',-1),'2025-12');
    assert.equal(moveMonth('2026-12',1),'2027-01');
    assert.equal(validMonth('2026-13'),false); assert.equal(validMonth('2026-1'),false);
    assert.equal(validMonth('2101-01'),false);
});
test('single assigned studio is auto-selected and stale locations reset pagination',()=>{
    const state=parseOverviewQuery('site=1&studio=17&page=4',access,'2026-10');
    assert.equal(state.site,'2'); assert.equal(state.studio,'20'); assert.equal(state.page,1);
});
test('all filters, sorting and pagination survive a URL round trip with spaced search',()=>{
    const global={...access,location_scope:{has_global_access:true},capabilities:{can_view_money:true}};
    const state=parseOverviewQuery('month=2026-09&site=2&segment=members&category=not_renewed&activity=unknown&trial=attended&non_member_status=retained_non_member&search=Ana%20Client&ordering=-monthly_visits&page=2&page_size=50',global,'2026-10');
    assert.deepEqual(parseOverviewQuery(overviewParams(state),global,'2026-10'),state);
    assert.equal(new URLSearchParams('search=Ana%20Client').toString(),'search=Ana+Client');
    assert.equal(overviewQuery(state).page,'2');
});
test('invalid values and hidden monetary ordering cannot be sent to the API',()=>{
    const state=parseOverviewQuery('month=bad&category=bad&activity=bad&page=-1&page_size=1000&ordering=-selected_month_spending',access,'2026-10');
    assert.equal(state.month,'2026-10');assert.equal(state.category,'all');assert.equal(state.activity,'all');
    assert.equal(state.page,1);assert.equal(state.page_size,25);assert.equal(state.ordering,'client');
});
test('filter/sort changes return to first page while paging preserves filters',()=>{
    const state={...parseOverviewQuery('',access,'2026-10'),page:3,category:'not_renewed',search:'Ana'};
    assert.equal(patchOverview(state,{ordering:'-monthly_visits'}).page,1);
    const page=patchOverview(state,{page:4});assert.equal(page.page,4);assert.equal(page.category,'not_renewed');assert.equal(page.search,'Ana');
});
test('clear filters preserves the month and permitted locations',()=>{
    const state={...parseOverviewQuery('',access,'2026-10'),category:'not_renewed',segment:'members',search:'Ana',page:5};
    const clean=clearOverviewFilters(state);assert.equal(clean.month,'2026-10');assert.equal(clean.studio,'20');
    assert.equal(clean.category,'all');assert.equal(clean.segment,'members');assert.equal(clean.search,'');assert.equal(clean.page,1);
});
test('stale API options never add locations to a restricted account',()=>{
    const options=locationOptions(access,{sites:[{id:1,name:'Other country'}],studios:[{id:17,site_id:1,name:'Hidden'}]});
    assert.deepEqual(options.sites.map(s=>s.id),[2]);assert.deepEqual(options.studios.map(s=>s.id),[20]);
});
test('primary membership suppresses competing pack labels and keeps trial attendance',()=>{
    const indicators=rowIndicators({category:'retained_member',non_member:{status:'retained_non_member',new_non_member_purchase_in_month:true},trial:{attended_count:1,later_purchase_outside_30_days:true}});
    assert.deepEqual(indicators.map(i=>i.key),['attendedTrial']);
});
test('amounts respect current permissions and null amounts never become zero',()=>{
    assert.equal(displayAmount(123,'EUR','en',false),'—');
    assert.equal(displayAmount(null,'EUR','en',true),'—');
    assert.notEqual(displayAmount(0,'EUR','es',true),'—');
    assert.ok(displayAmount(25,'DOP','en',true).includes('25'));
});
test('date-only display preserves its calendar day and handles absence',()=>{
    assert.ok(displayDate('2026-10-01','en').includes('1'));
    assert.equal(displayDate(null),'—');assert.equal(displayDate('invalid'),'—');
});
test('legacy directory has its own dashboard gate, not the profile gate',()=>{
    assert.equal(canOpenAnalyticsRoute('/clients/directory',{can_view_client_dashboard:true}),true);
    assert.equal(canOpenAnalyticsRoute('/clients/directory',{can_view_client_profiles:true}),false);
    assert.equal(canOpenAnalyticsRoute('/clients/42',{can_view_client_dashboard:true}),false);
});
test('English/Spanish cover all category, warning, trial and ordering keys',()=>{
    assert.deepEqual(Object.keys(translations.en).sort(),Object.keys(translations.es).sort());
    for(const language of ['en','es']) for(const [prefix,values]of [['category',CATEGORIES],['warning',WARNING_KEYS],['trialFilter',TRIAL_FILTERS],['sort',ORDER_FIELDS]])
        for(const value of values)assert.ok(translations[language][`overview.${prefix}.${value}`],`${language}:${prefix}.${value}`);
});
const backend=['../../beness-analytics-backend/analytics/client_overview.py','../../backend/analytics/client_overview.py']
    .map(path=>fileURLToPath(new URL(path,import.meta.url))).find(path=>fs.existsSync(path));
test('UI catalog agrees with the approved backend contract when sibling repo is available',{skip:!backend},()=>{
    const source=String.raw`import ast,json,sys
m=ast.parse(open(sys.argv[1]).read());out={}
for n in m.body:
 if isinstance(n,ast.Assign):
  for name in n.targets:
   if isinstance(name,ast.Name) and name.id in ('CATEGORIES','TRIAL_FILTERS','NON_MEMBER_STATES','ORDER_FIELDS'):out[name.id]=ast.literal_eval(n.value)
warnings=[]
for n in ast.walk(m):
 if isinstance(n,ast.Call) and isinstance(n.func,ast.Attribute) and isinstance(n.func.value,ast.Name) and n.func.value.id=='warnings' and n.func.attr=='append' and n.args and isinstance(n.args[0],ast.Constant):warnings.append(n.args[0].value)
out['WARNINGS']=sorted(set(warnings));print(json.dumps(out))`;
    const values=JSON.parse(execFileSync('python3',['-c',source,backend],{encoding:'utf8'}));
    assert.deepEqual(values.CATEGORIES,CATEGORIES);assert.deepEqual(values.TRIAL_FILTERS,TRIAL_FILTERS);
    assert.deepEqual(values.NON_MEMBER_STATES,NON_MEMBER_STATES);assert.deepEqual(values.ORDER_FIELDS,ORDER_FIELDS);
    assert.deepEqual(values.WARNINGS,[...WARNING_KEYS].sort());
});

test('category bar uses the requested categories for each tab',()=>{
    assert.deepEqual(categoryOptions('members'),['retained_member','new_member','reactivated_member','not_renewed']);
    assert.equal(categoryOptions('non_members').length,4);
    assert.deepEqual(categoryOptions('trials',{new_member:2,trial:0},'trial'),['new_member','new_non_member','trial']);
    assert.equal(categoryOptions('members',{},'trial').includes('trial'),false);
});

test('trial conversion does not add a redundant membership-purchased badge',()=>{
    const indicators=rowIndicators({category:'trial',segments:['members','trials'],trial:{attended_count:1,converted_to_member_within_30_days:true}});
    assert.equal(indicators.some(item=>item.key==='trialMembershipPurchased'),false);
    assert.ok(translations.en['overview.indicator.trialMembershipPurchased']);
    assert.ok(translations.es['overview.indicator.trialMembershipPurchased']);
});

test('Clients defaults to current-month memberships and clear preserves the selected group',async()=>{
 const {currentMonth,SEGMENTS,categoryLabel}=await import('../src/constants/clientOverview.mjs');
 assert.equal(currentMonth(new Date(2026,0,1)),'2026-01');
 assert.deepEqual(SEGMENTS,['members','non_members','trials']);
 assert.equal(parseOverviewQuery('',access,'2026-11').segment,'members');
 assert.equal(parseOverviewQuery('segment=all',access,'2026-11').segment,'members');
 const bonus=parseOverviewQuery('segment=non_members',access,'2026-11');
 assert.equal(clearOverviewFilters(bonus).segment,'non_members');
 assert.equal(categoryLabel('members','all',key=>key),'overview.short.all');
 assert.equal(categoryLabel('members','not_renewed',key=>key),'overview.nav.abandoned');
 assert.equal(categoryLabel('trials','new_non_member',key=>key),'overview.trialNewBonus');

});


test('lifetime minimums and ordering survive scope-aware URLs and pagination',()=>{
 const state=parseOverviewQuery('month=2026-10&studio=20&min_lifetime_visits=0004&min_lifetime_purchases=2&ordering=-lifetime_visits&page=3',access,'2026-11');
 assert.equal(state.min_lifetime_visits,'4');assert.equal(state.min_lifetime_purchases,'2');
 assert.deepEqual(parseOverviewQuery(overviewParams(state),access,'2026-11'),state);
 assert.equal(patchOverview(state,{min_lifetime_purchases:'3'}).page,1);
 const cleared=clearOverviewFilters(state);
 assert.equal(cleared.min_lifetime_visits,'');assert.equal(cleared.min_lifetime_purchases,'');
 assert.equal(cleared.studio,state.studio);assert.equal(cleared.month,state.month);
});
test('lifetime minimums reject negative decimal scientific and excessive values',()=>{
 for(const value of ['-1','1.5','1e2','1000000000','bad']) {
  const state=parseOverviewQuery(`min_lifetime_visits=${value}&min_lifetime_purchases=${value}`,access,'2026-11');
  assert.equal(state.min_lifetime_visits,'');assert.equal(state.min_lifetime_purchases,'');
 }
 const zero=parseOverviewQuery('min_lifetime_visits=0',access,'2026-11');
 assert.equal(new URLSearchParams(overviewParams(zero)).get('min_lifetime_visits'),'0');
});
test('legacy monthly spending URLs become lifetime spending only for permitted users',()=>{
 const allowed={...access,capabilities:{can_view_money:true}};
 assert.equal(parseOverviewQuery('ordering=-selected_month_spending',allowed,'2026-11').ordering,'-lifetime_spending');
 assert.equal(parseOverviewQuery('ordering=-lifetime_spending',access,'2026-11').ordering,'client');
 assert.equal(parseOverviewQuery('ordering=-selected_month_spending',access,'2026-11').ordering,'client');
});
test('all new client activity and trial explanation labels are translated',()=>{
 for(const language of ['en','es']) for(const key of ['lifetimeAttendance','lifetimePurchases','lifetimeSpending','min_lifetime_visits','min_lifetime_purchases','lifetimeHelp','monthlyHelp','followupSituation','trialPending','trialPendingHelp','trialPurchaseHelp'])
  assert.ok(translations[language][`improvements.${key}`]);
});
