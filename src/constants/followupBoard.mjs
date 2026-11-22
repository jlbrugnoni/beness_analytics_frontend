import {CASE_REASONS} from './clientFollowup.mjs';
import {normalizeLocationFilters} from './locationScope.mjs';
export const BOARD_COLUMNS=['overdue','today','upcoming','awaiting_confirmation'];
export const BOARD_QUEUES=[...BOARD_COLUMNS,'needs_review'];
export function parseBoardQuery(query,access) {
    const p=Object.fromEntries(new URLSearchParams(query));
    const ownership=['mine','unassigned','all','shared'].includes(p.ownership) && (p.ownership!=='all' || access.capabilities?.can_view_other_cases)?p.ownership:'mine';
    const pages=Object.fromEntries(BOARD_QUEUES.map(column=>[column,/^[1-9]\d{0,5}$/.test(p[`page_${column}`] || '')?Number(p[`page_${column}`]):1]));
    const state={status_changed:p.status_changed==='1',reason:[...CASE_REASONS,'unavailable'].includes(p.reason)?p.reason:'',mode:p.mode==='completed'?'completed':'active',outcome:p.outcome || '',closed_from:p.closed_from || '',closed_to:p.closed_to || '',completed_page:/^[1-9]\d{0,5}$/.test(p.completed_page || '')?Number(p.completed_page):1,site:p.site || '',studio:p.studio || '',ownership,search:(p.search || '').trim().slice(0,200),
        employee:ownership==='all' && /^[1-9]\d{0,18}$/.test(p.employee || '')?p.employee:'',
        column:BOARD_QUEUES.includes(p.column)?p.column:'today',pages};
    const scoped=normalizeLocationFilters(state,access);
    return scoped===state && !(p.ownership==='all' && ownership!=='all')?state:{...scoped,employee:'',pages:Object.fromEntries(BOARD_QUEUES.map(column=>[column,1]))};
}
export function boardQuery(state) {
    const p={};
    if(state.mode!=='completed' && state.status_changed)p.status_changed='1';
    if(state.mode==='completed'){p.mode='completed';for(const field of ['outcome','closed_from','closed_to'])if(state[field])p[field]=state[field];if(state.completed_page>1)p.completed_page=String(state.completed_page);}
    for(const field of ['site','studio','search','employee','reason'])if(state[field])p[field]=String(state[field]);
    if(state.ownership!=='mine')p.ownership=state.ownership;
    if(state.column!=='today')p.column=state.column;
    for(const column of BOARD_QUEUES)if(state.pages[column]>1)p[`page_${column}`]=String(state.pages[column]);
    return p;
}
export function patchBoard(state,patch) {
    const reset=['site','studio','ownership','search','employee','reason','status_changed'].some(field=>Object.hasOwn(patch,field) && patch[field]!==state[field]);
    return {...state,...patch,...(['mode','outcome','closed_from','closed_to','site','studio','ownership','search','employee','reason','status_changed'].some(field=>Object.hasOwn(patch,field) && patch[field]!==state[field])?{completed_page:1}:{}),...(['site','studio','ownership','search'].some(field=>Object.hasOwn(patch,field) && patch[field]!==state[field])?{employee:''}:{}),pages:reset?Object.fromEntries(BOARD_QUEUES.map(column=>[column,1])):patch.pages || state.pages};
}
export function boardParams(view,column) {
    return new URLSearchParams({...(view.site?{site:view.site}:{}),...(view.studio?{studio:view.studio}:{}),
        ownership:view.ownership,column,...(view.status_changed?{status_changed:'1'}:{}),...(view.reason?{reason:view.reason}:{}),...(view.ownership==='all' && view.employee?{employee:view.employee}:{}),...(view.search?{search:view.search}:{}),page:String(view.pages[column]),page_size:'12'}).toString();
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

export function completedParams(view) {return new URLSearchParams({...Object.fromEntries(['site','studio','search','outcome','closed_from','closed_to','reason'].filter(key=>view[key]).map(key=>[key,view[key]])),ownership:view.ownership,...(view.ownership==='all' && view.employee?{employee:view.employee}:{}),page:String(view.completed_page || 1),page_size:'25'}).toString();}
