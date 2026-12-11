import {normalizeLocationFilters} from './locationScope.mjs';

export const CATEGORIES = ['retained_member','new_member','reactivated_member','not_renewed','retained_non_member',
    'new_non_member','abandoned_non_member','returning_other_non_member','trial','other'];
export const SEGMENTS = ['members','non_members','trials'];
export const ACTIVITIES = ['attending_paid','attending_unpaid','inactive','unknown'];
export const NON_MEMBER_STATES = ['retained_non_member','new_non_member','abandoned_non_member','returning_other_non_member'];
export const TRIAL_FILTERS = ['attended','not_converted','converted_member','converted_non_member','booked_not_attended','late_purchase'];
export const ORDER_FIELDS = ['client','category','last_attendance_date','latest_purchase_date','monthly_visits',
    'monthly_service_purchases','selected_month_spending','membership_days','lifetime_visits','lifetime_purchases','lifetime_spending'];
export const WARNING_KEYS = ['membership_source_outside_selected_scope','inconsistent_membership_snapshot_source',
    'membership_snapshot_missing_derived_from_scoped_purchases','snapshot_membership_differs_from_scoped_purchase_coverage',
    'snapshot_previous_month_differs_from_scoped_purchase_coverage','snapshot_membership_may_need_refresh',
    'tracked_coverage_below_monthly_member_threshold','attendance_pricing_option_unknown','invalid_purchase_validity_dates',
    'conflicting_trial_and_membership_flags','not_renewed_expiry_evidence_unavailable',
    'absence_is_recorded_evidence_not_confirmed_departure'];

export function validMonth(value) {
    return typeof value === 'string' && /^(19\d{2}|20\d{2}|2100)-(0[1-9]|1[0-2])$/.test(value);
}
export function moveMonth(value, amount) {
    const [year, month] = value.split('-').map(Number);
    const result = new Date(Date.UTC(year, month - 1 + amount, 1));
    return `${result.getUTCFullYear()}-${String(result.getUTCMonth()+1).padStart(2,'0')}`;
}
export function currentMonth(today = new Date()) {
    return `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}`;
}
export function lastCompletedMonth(today = new Date()) {
    return moveMonth(`${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}`, -1);
}
const choice = (value, values, fallback = 'all') => values.includes(value) ? value : fallback;
const minimum = value => /^\d{1,9}$/.test(String(value ?? '')) ? String(Number(value)) : '';
const integer = (value, fallback, max = Number.MAX_SAFE_INTEGER) => /^\d+$/.test(String(value)) && Number(value)>=1 && Number(value)<=max ? Number(value) : fallback;
export function parseOverviewQuery(query, access, fallbackMonth = currentMonth()) {
    const params = typeof query === 'string' ? Object.fromEntries(new URLSearchParams(query)) : query;
    const text = key => Array.isArray(params[key]) ? params[key][0] : params[key];
    let ordering = text('ordering') || 'client';
    if (ordering.replace(/^-/, '')==='selected_month_spending') ordering=ordering.replace('selected_month_spending','lifetime_spending');
    if (!ORDER_FIELDS.includes(ordering.replace(/^-/,'')) || (ordering.includes('spending') && !access?.capabilities?.can_view_money)) ordering = 'client';
    const state = {month: validMonth(text('month')) ? text('month') : fallbackMonth,
        site: text('site') || '', studio: text('studio') || '', search: String(text('search') || '').slice(0,200),
        segment: choice(text('segment'),SEGMENTS,'members'), category: choice(text('category'),CATEGORIES),
        activity: choice(text('activity'),ACTIVITIES), non_member_status: choice(text('non_member_status'),NON_MEMBER_STATES),
        trial: choice(text('trial'),TRIAL_FILTERS), ordering,
        min_lifetime_visits:minimum(text('min_lifetime_visits')),min_lifetime_purchases:minimum(text('min_lifetime_purchases')),
        page: integer(text('page'),1), page_size: integer(text('page_size'),25,100)};
    state.category=choice(state.category,['all',...categoryOptions(state.segment)]);
    const scoped = normalizeLocationFilters(state,access);
    return scoped === state ? state : {...scoped,page:1};
}
export function overviewQuery(state) {
    const query = {month:state.month};
    for(const key of ['site','studio','segment','category','activity','non_member_status','trial','search','min_lifetime_visits','min_lifetime_purchases'])
        if(state[key] && state[key] !== 'all') query[key] = String(state[key]);
    if(state.ordering !== 'client') query.ordering=state.ordering;
    if(state.page !== 1) query.page=String(state.page);
    if(state.page_size !== 25) query.page_size=String(state.page_size);
    return query;
}
export const overviewParams = state => new URLSearchParams(overviewQuery(state)).toString();
export const patchOverview = (state, patch) => ({...state,...patch,page: Object.hasOwn(patch,'page') ? patch.page : 1});
export const clearOverviewFilters = state => ({...state,segment:state.segment==='all'?'members':state.segment,category:'all',activity:'all',non_member_status:'all',trial:'all',search:'',min_lifetime_visits:'',min_lifetime_purchases:'',page:1});
export function locationOptions(access, apiOptions) {
    const studios = (access.effective_allowed_studios || []).map(s=>({id:s.id,name:s.name,site_id:s.site,site:s.site_name}));
    const sites = new Map((access.allowed_sites || []).map(s=>[String(s.id),s]));
    for(const studio of studios) if(!sites.has(String(studio.site_id))) sites.set(String(studio.site_id),{id:studio.site_id,name:studio.site});
    if(access.location_scope?.has_global_access) for(const site of apiOptions?.sites || []) sites.set(String(site.id),site);
    return {studios,sites:[...sites.values()]};
}
export function categoryColor(category) {
    if(['retained_member','retained_non_member'].includes(category)) return 'success';
    if(['new_member','new_non_member','reactivated_member'].includes(category)) return 'primary';
    if(['not_renewed','abandoned_non_member'].includes(category)) return 'warning';
    return 'default';
}
export function rowIndicators(row) {
    const result=[];
    const member=row.segments?.includes("members") || ["retained_member","new_member","reactivated_member","not_renewed"].includes(row.category);
    if(row.trial?.attended_count) result.push({key:'attendedTrial',color:'info'});
    if(!member && row.non_member?.status && row.non_member.status !== row.category) result.push({key:row.non_member.status,category:true,color:'default'});
    if(!member && row.non_member?.new_non_member_purchase_in_month && row.category !== 'new_non_member') result.push({key:'firstPurchase',color:'default'});
    if(!member && row.trial?.later_purchase_outside_30_days) result.push({key:'purchasedLater',color:'success'});
    return result;
}
export function displayDate(value, language='en') {
    if(!value) return '—';
    const date = new Date(`${value.slice(0,10)}T12:00:00Z`);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(language,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(date);
}
export const displayMonth = (value,language='en') => new Intl.DateTimeFormat(language,{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${value}-01T12:00:00Z`));
export function displayAmount(value,currency,language,permitted) {
    if(!permitted || value===null || value===undefined || !Number.isFinite(Number(value))) return '—';
    return new Intl.NumberFormat(language,currency ? {style:'currency',currency} : {minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(value));
}
export const fillText = (text, values) => text.replace(/\{(\w+)\}/g,(_,key)=>String(values[key] ?? ''));

export function categoryOptions(segment) {
    return segment==='members'?CATEGORIES.slice(0,4):segment==='non_members'?NON_MEMBER_STATES:segment==='trials'?['new_member','new_non_member','trial']:CATEGORIES;
}
export function categoryLabel(segment,category,t) {
    if(category==='all')return t('overview.short.all');
    if(segment==='trials')return t(category==='new_member'?'overview.category.new_member':category==='new_non_member'?'overview.trialNewBonus':'overview.category.trial');
    return t(`overview.nav.${({retained_member:'retained',retained_non_member:'retained',new_member:'new',new_non_member:'new',reactivated_member:'reactivated',not_renewed:'abandoned',abandoned_non_member:'abandoned',returning_other_non_member:'other'})[category] || 'other'}`);
}
