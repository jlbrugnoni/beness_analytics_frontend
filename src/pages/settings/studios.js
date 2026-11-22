import {actualTime} from '@/components/clients/ContactHistory';
import {useEffect,useRef,useState} from 'react';
import Head from 'next/head';
import axios from 'axios';
import {Alert,Box,Button,Dialog,DialogActions,DialogContent,DialogTitle,FormControlLabel,LinearProgress,Paper,Stack,Switch,Typography} from '@mui/material';
import MainPage from '@/pages/mainPage';
import useAccess from '@/hooks/useAccess';
import useFetchToken from '@/components/useFetchUserId';
import useI18n from '@/hooks/useI18n';
export default function StudioWorkflowSettings() {
 const access=useAccess(),token=useFetchToken(),{t,language}=useI18n(),base=process.env.NEXT_PUBLIC_BACKEND_URL;
 const allowed=Boolean(access.capabilities?.can_manage_followup_settings),identity=JSON.stringify([token,access.user?.id,access.location_scope,allowed]);
 const [payload,setPayload]=useState(null),[epoch,setEpoch]=useState(0),[selection,setSelection]=useState(null),[saving,setSaving]=useState(false),[error,setError]=useState(null),[saved,setSaved]=useState(false);
 const alive=useRef(true);useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 const data=payload?.identity===identity?payload.data:null;
 useEffect(()=>{
  if(!allowed || !token)return;
  let valid=true;const controller=new AbortController();
  axios.get(`${base}/api/crm/workflow-settings/`,{headers:{Authorization:`Token ${token}`},signal:controller.signal})
   .then(response=>{if(valid)setPayload({identity,data:response.data});}).catch(err=>{if(valid && !axios.isCancel(err))setError(identity);});
  return ()=>{valid=false;controller.abort();};
 },[allowed,token,base,identity,epoch]);
 const reload=()=>{setError(null);setPayload(null);setSelection(null);setEpoch(n=>n+1);};
 const submit=async()=>{
  if(saving || !selection || selection.identity!==identity)return;
  setSaving(true);setSaved(false);
  try{await axios.post(`${base}/api/crm/workflow-settings/${selection.id}/`,selection.payload,{headers:{Authorization:`Token ${token}`},timeout:15000});if(alive.current){setSaved(true);reload();}}
  catch{if(alive.current){setError(identity);setSelection(null);setPayload(null);}}
  finally{if(alive.current)setSaving(false);}
 };
 return <MainPage><Head><title>{t('shared.workflow')} | Beness Analytics</title></Head><Box sx={{p:3,width:'100%',maxWidth:1100,boxSizing:'border-box'}}><Stack spacing={2}>
  <Typography variant="h4" component="h1">{t('shared.studios')} · {t('shared.workflow')}</Typography><Typography color="text.secondary">{t('shared.settingsHelp')}</Typography>
  {!allowed?<Alert severity="warning">{t('shared.noAccess')}</Alert>:<>
   {error===identity && <Alert severity="error" action={<Button onClick={reload}>{t('shared.reload')}</Button>}>{t('shared.failed')}</Alert>}
   {saved && <Alert severity="success">{t('shared.saved')}</Alert>}
   {!data && error!==identity && <LinearProgress />}
   {data?.studios.length===0 && <Typography>{t('board.noLocations')}</Typography>}
   {data?.studios.map(studio=><Paper key={studio.id} variant="outlined" sx={{p:2}}><Typography variant="h6">{studio.name}</Typography><Typography variant="caption" color="text.secondary">{studio.site}</Typography><Box><FormControlLabel label={t('shared.enabled')} control={<Switch checked={studio.shared_mode} disabled={saving || Boolean(selection)} onChange={(_,value)=>setSelection({id:studio.id,name:studio.name,identity,payload:{shared_mode:value,expected_revision:studio.revision,request_id:crypto.randomUUID()}})} />} /></Box><Typography variant="body2" color="text.secondary">{t(studio.shared_mode?'shared.help':'shared.assignmentHelp')}</Typography>{studio.last_change && <Typography variant="caption" color="text.secondary">{studio.last_change.by} · {actualTime(studio.last_change.at,undefined,language)}</Typography>}</Paper>)}
  </>}
 </Stack></Box><Dialog open={Boolean(selection && selection.identity===identity)} onClose={()=>{if(!saving)setSelection(null);}}><DialogTitle>{t('shared.confirm')}</DialogTitle><DialogContent><Typography fontWeight={600} sx={{mb:1}}>{selection?.name}</Typography><Typography fontWeight={600} sx={{mb:1}}>{t(selection?.payload.shared_mode?'shared.enableConfirm':'shared.disableConfirm')}</Typography><Typography>{t('shared.confirmHelp')}</Typography></DialogContent><DialogActions><Button disabled={saving} onClick={()=>setSelection(null)}>{t('shared.cancel')}</Button><Button variant="contained" disabled={saving} onClick={submit}>{t('shared.save')}</Button></DialogActions></Dialog></MainPage>;
}
