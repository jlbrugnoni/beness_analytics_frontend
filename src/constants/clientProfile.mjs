import {normalizeLocationFilters} from './locationScope.mjs';
import {validMonth} from './clientOverview.mjs';
export const PROFILE_PERIODS=['month','last_3_months','last_6_months','last_12_months','lifetime'];
export function profileFilters(query,access,fallbackMonth) {
    const params=new URLSearchParams(query);
    return normalizeLocationFilters({period:PROFILE_PERIODS.includes(params.get('period'))?params.get('period'):'month',
        month:validMonth(params.get('month'))?params.get('month'):fallbackMonth,
        site:params.get('site') || '',studio:params.get('studio') || ''},access);
}
export function profileReturn(value) {
    if(typeof value!=='string' || value.startsWith('//') || /[\\\r\n]/.test(value)) return '/clients';
    const path=value.split('?')[0];
    return path==='/clients' || path==='/clients/directory' || path==='/dashboard/top-clients' ? value : '/clients';
}

export function membershipValidity(purchase,asOf) {
    if(!purchase || !/^\d{4}-\d{2}-\d{2}$/.test(asOf || ''))return 'unknown';
    const starts=purchase.activation_date || purchase.date,ends=purchase.expiration_date;
    if(starts && ends && starts>ends)return 'unknown';
    if(starts && starts>asOf || purchase.date && purchase.date>asOf)return 'upcoming';
    if(ends && ends<asOf)return 'expired';
    return starts && ends && starts<=asOf && asOf<=ends?'active':'unknown';
}
