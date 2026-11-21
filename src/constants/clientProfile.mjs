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
