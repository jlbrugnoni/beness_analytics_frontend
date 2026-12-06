import {useCallback,useEffect,useMemo,useState} from 'react';
import {useRouter} from 'next/router';

const key='beness.finance.selection.v1';
export const currentFinanceMonth=()=>{const now=new Date();return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;};
export const validFinanceMonth=value=>typeof value==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(value)&&Number(value.slice(0,4))>=2&&Number(value.slice(0,4))<=9998;
export function readFinanceSelection(){
 if(typeof window==='undefined')return {};
 try{return JSON.parse(sessionStorage.getItem(key)||'{}');}catch{return {};}
}
function store(value){try{sessionStorage.setItem(key,JSON.stringify(value));}catch{/* URL navigation still works if storage is unavailable. */}}
export function financeHref(path,company,month){
 const params=new URLSearchParams();if(company)params.set('company',String(company));if(validFinanceMonth(month))params.set('month',month);
 return `${path}${params.size?`?${params}`:''}`;
}

export default function useFinanceSelection(companies,{enabled=true,selectFirst=false}={}){
 const router=useRouter(),ids=companies.map(c=>String(c.id)).sort().join(',');
 const allowed=useMemo(()=>new Set(ids?ids.split(','):[]),[ids]);
 const [selection,setSelection]=useState(()=>({company:'',month:currentFinanceMonth()}));
 useEffect(()=>{
  if(!enabled){setSelection(old=>old.company?{...old,company:''}:old);return;}
  if(!router.isReady||!ids)return;
  const saved=readFinanceSelection(),queryCompany=typeof router.query.company==='string'?router.query.company:null;
  const company=queryCompany!==null?(allowed.has(queryCompany)?queryCompany:''):(allowed.has(String(saved.company))?String(saved.company):selectFirst?String(ids.split(',')[0]):'');
  const month=validFinanceMonth(router.query.month)?router.query.month:validFinanceMonth(saved.month)?saved.month:currentFinanceMonth();
  const next={company,month};setSelection(old=>old.company===company&&old.month===month?old:next);store(next);
 },[enabled,router.isReady,router.query.company,router.query.month,allowed,ids,selectFirst]);
 const update=useCallback(patch=>{
  const next={...selection,...patch};
  if(!enabled){setSelection(next);return;}
  if(next.company&&!allowed.has(next.company))return;
  if(!validFinanceMonth(next.month))return;
  setSelection(next);store(next);
  if(router.isReady){const query={...router.query,month:next.month};if(next.company)query.company=next.company;else delete query.company;
   router.replace({pathname:router.pathname,query},undefined,{shallow:true,scroll:false}).catch(()=>{});
  }
 },[selection,enabled,allowed,router]);
 return {company:selection.company,month:selection.month,setCompany:value=>update({company:String(value)}),setMonth:value=>update({month:value})};
}
