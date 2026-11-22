import {useEffect,useRef,useState} from 'react';
import axios from 'axios';
import {Alert,Box,Button,MenuItem,Stack,TextField,Typography} from '@mui/material';
import {reopenPendingKey,reopenPayload,reopenProblem,readReopenPending} from '@/constants/caseReopen.mjs';
import {assignmentFailure} from '@/constants/caseAssignment.mjs';
export default function CaseReopen({workspace,actorId,query,token,base,t,onSaved,onRefresh,onBusy,onPending,blocked,draftCache}) {
 const id=workspace.case.id,key=reopenPendingKey(actorId,id),url=`${base}/api/crm/cases/${id}`,context=workspace.reopening;
 const [draft,setDraft]=useState(()=>draftCache?.current || {note:'',date:context.today,time:'',employee:'keep'}),[expanded,setExpanded]=useState(false),[intent,setIntent]=useState(null),[ready,setReady]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState(null),[stale,setStale]=useState(false);
 const alive=useRef(false),busy=useRef(false),done=useRef(false);
 const success=result=>{try{sessionStorage.removeItem(key);}catch{}if(!alive.current || done.current)return;done.current=true;busy.current=false;onBusy(false);setIntent(null);setSaving(false);onSaved(result);};
 useEffect(()=>{alive.current=true;const pending=readReopenPending(sessionStorage,key,id);setIntent(pending);setReady(true);if(pending){setExpanded(true);setError('uncertain');}return ()=>{alive.current=false;};},[id,key]);
 useEffect(()=>{
  if(!ready)return;
  const pending=readReopenPending(sessionStorage,key,id);if(!pending)return;
  let valid=true;const controller=new AbortController();
  axios.get(`${url}/reopen-requests/${pending.request_id}/?${query}`,{headers:{Authorization:`Token ${token}`},signal:controller.signal}).then(response=>{if(valid && response.status===200 && response.data.state==='reopened')success(response.data);}).catch(()=>{});
  return ()=>{valid=false;controller.abort();};
  // Recover only an intent restored when opening the case.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[ready,key,id,url,query,token]);
 useEffect(()=>{onPending(Boolean(intent));},[intent,onPending]);
 useEffect(()=>{if(draftCache && !intent && !done.current)draftCache.current=draft;},[draft,draftCache,intent]);
 const save=async()=>{
  if(busy.current || !ready || (!intent && (blocked || stale || reopenProblem(context,draft))))return;
  const payload=intent || reopenPayload(workspace.case.revision,draft,crypto.randomUUID());
  try{sessionStorage.setItem(key,JSON.stringify({case_id:id,payload}));}catch{setError('storage');return;}
  busy.current=true;onBusy(true);setSaving(true);setIntent(payload);setError(null);
  try{const response=await axios.post(`${url}/reopen/?${query}`,payload,{headers:{Authorization:`Token ${token}`},timeout:15000});success(response.data);}
  catch(err){if(!alive.current)return;const failure=assignmentFailure(err.response?.status,err.response?.data?.code);if(failure.definitive){try{sessionStorage.removeItem(key);}catch{}setIntent(null);setStale(true);}setError(failure.message);setSaving(false);busy.current=false;onBusy(false);}
 };
 if(!context.can_reopen && !intent)return workspace.case.status==='closed' && context.blocked_reason?<Alert severity="info">{t(`done.${context.blocked_reason}`)}</Alert>:null;
 return <Stack spacing={2}>
  {!expanded?<Box><Button variant="outlined" onClick={()=>setExpanded(true)}>{t('done.reopen')}</Button></Box>:<Box component="form" onSubmit={e=>{e.preventDefault();save();}}><Stack spacing={2}>
   <Typography variant="body2">{t('done.help')}</Typography>
   {error && <Alert severity="warning">{t(`close.${error}`)}</Alert>}
   {context.owner_eligible===false && <Alert severity="warning">{t('done.ownerHelp')}</Alert>}
   {!intent?<>
    <TextField label={t('done.reason')} required multiline minRows={2} value={draft.note} disabled={saving || blocked} onChange={e=>setDraft({...draft,note:e.target.value})} inputProps={{maxLength:10000}} />
    <Stack direction={{xs:'column',sm:'row'}} gap={2}><TextField type="date" label={t('done.date')} required value={draft.date} disabled={saving || blocked} onChange={e=>setDraft({...draft,date:e.target.value})} InputLabelProps={{shrink:true}} /><TextField type="time" label={t('done.time')} value={draft.time} disabled={saving || blocked} onChange={e=>setDraft({...draft,time:e.target.value})} InputLabelProps={{shrink:true}} /></Stack>
    {context.can_assign && <TextField select label={t('done.owner')} value={draft.employee} disabled={saving || blocked} onChange={e=>setDraft({...draft,employee:e.target.value})}><MenuItem value="keep" disabled={context.owner_eligible===false}>{t('done.keep')}</MenuItem><MenuItem value="unassigned">{t('crm.unassigned')}</MenuItem>{context.assignees.map(user=><MenuItem key={user.id} value={String(user.id)}>{user.name}</MenuItem>)}</TextField>}
   </>:<Typography>{intent.note} · {intent.contact_date}</Typography>}
   <Stack direction="row" gap={1}><Button type="submit" variant="contained" disabled={saving || (!intent && (blocked || stale || reopenProblem(context,draft)))}>{t(saving?'contact.saving':intent?'close.retry':'done.reopen')}</Button>{!intent && <Button disabled={saving} onClick={onRefresh}>{t('close.refresh')}</Button>}</Stack>
  </Stack></Box>}
 </Stack>;
}
