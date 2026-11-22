import {normalizeLocationFilters} from './locationScope.mjs';
export const BOARD_COLUMNS=['overdue','today','upcoming','awaiting_confirmation'];
export const BOARD_QUEUES=[...BOARD_COLUMNS,'needs_review'];
export function parseBoardQuery(query,access) {
    const p=Object.fromEntries(new URLSearchParams(query));
    const ownership=['mine','unassigned','all'].includes(p.ownership) && (p.ownership!=='all' || access.capabilities?.can_view_other_cases)?p.ownership:'mine';
    const pages=Object.fromEntries(BOARD_QUEUES.map(column=>[column,/^[1-9]\d{0,5}$/.test(p[`page_${column}`] || '')?Number(p[`page_${column}`]):1]));
    const state={site:p.site || '',studio:p.studio || '',ownership,search:(p.search || '').trim().slice(0,200),
        employee:ownership==='all' && /^[1-9]\d{0,18}$/.test(p.employee || '')?p.employee:'',
        column:BOARD_QUEUES.includes(p.column)?p.column:'today',pages};
    const scoped=normalizeLocationFilters(state,access);
    return scoped===state && !(p.ownership==='all' && ownership!=='all')?state:{...scoped,employee:'',pages:Object.fromEntries(BOARD_QUEUES.map(column=>[column,1]))};
}
export function boardQuery(state) {
    const p={};
    for(const field of ['site','studio','search','employee'])if(state[field])p[field]=String(state[field]);
    if(state.ownership!=='mine')p.ownership=state.ownership;
    if(state.column!=='today')p.column=state.column;
    for(const column of BOARD_QUEUES)if(state.pages[column]>1)p[`page_${column}`]=String(state.pages[column]);
    return p;
}
export function patchBoard(state,patch) {
    const reset=['site','studio','ownership','search','employee'].some(field=>Object.hasOwn(patch,field) && patch[field]!==state[field]);
    return {...state,...patch,...(['site','studio','ownership','search'].some(field=>Object.hasOwn(patch,field) && patch[field]!==state[field])?{employee:''}:{}),pages:reset?Object.fromEntries(BOARD_QUEUES.map(column=>[column,1])):patch.pages || state.pages};
}
export function boardParams(view,column) {
    return new URLSearchParams({...(view.site?{site:view.site}:{}),...(view.studio?{studio:view.studio}:{}),
        ownership:view.ownership,column,...(view.ownership==='all' && view.employee?{employee:view.employee}:{}),...(view.search?{search:view.search}:{}),page:String(view.pages[column]),page_size:'12'}).toString();
}
export function boardDatesChanged(studios,now=new Date()) {
    return (studios || []).some(studio=>{
        try {
            const parts=new Intl.DateTimeFormat('en',{timeZone:studio.timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
            const values=Object.fromEntries(parts.map(part=>[part.type,part.value]));
            return `${values.year}-${values.month}-${values.day}`!==studio.today;
        }catch{return false;}
    });
}
