import {useEffect,useRef,useState} from 'react';
import axios from 'axios';
import {Alert,Box,Button,LinearProgress,MenuItem,Stack,TextField,Typography} from '@mui/material';
import {assignmentAllowed,assignmentFailure,assignmentPayload,pendingAssignmentKey,readAssignment} from '@/constants/caseAssignment.mjs';

export default function CaseAssignment({caseId,actorId,revision,query,token,base,t,onUpdated,onRefresh,draftCache,onBusy,onPending,blocked=false}) {
    const [data,setData]=useState(null),[error,setError]=useState(null),[retry,setRetry]=useState(0);
    const [employee,setEmployee]=useState(draftCache?.current?.employee || ''),[note,setNote]=useState(draftCache?.current?.note || ''),[intent,setIntent]=useState(null),[saving,setSaving]=useState(false),[initialized,setInitialized]=useState(false),[stale,setStale]=useState(false);
    const busy=useRef(false),alive=useRef(false),finished=useRef(false);
    const storageKey=pendingAssignmentKey(actorId,caseId),url=`${base}/api/crm/cases/${caseId}`;
    const headers={Authorization:`Token ${token}`};
    useEffect(()=>{
        alive.current=true;
        const pending=readAssignment(sessionStorage,storageKey,caseId);
        setIntent(pending);setInitialized(true);if(pending)setError('uncertain');
        return ()=>{alive.current=false;};
    },[storageKey,caseId]);
    const success=result=>{
        try {sessionStorage.removeItem(storageKey);}catch{}
        if(!alive.current || finished.current)return;
        finished.current=true;busy.current=false;onBusy?.(false);setIntent(null);setSaving(false);onUpdated(result);
    };
    useEffect(()=>{
        if(!initialized)return;
        let valid=true;const controller=new AbortController();setData(null);
        axios.get(`${url}/assignment-context/?${query}`,{headers:{Authorization:`Token ${token}`},signal:controller.signal})
            .then(response=>{if(valid){setData(response.data);if(response.data.revision!==revision){setStale(true);setError('changed');}const remembered=draftCache?.current?.employee;
                setEmployee(remembered && (remembered==='unassigned' || response.data.assignees.some(u=>String(u.id)===remembered))?remembered:response.data.assigned_to && response.data.assignees.some(u=>u.id===response.data.assigned_to.id)?String(response.data.assigned_to.id):response.data.assigned_to?'':'unassigned');}})
            .catch(err=>{if(valid && !axios.isCancel(err))setError([401,403,404].includes(err.response?.status)?'permission':'loadError');});
        return ()=>{valid=false;controller.abort();};
    },[initialized,url,query,token,retry,revision,draftCache]);
    useEffect(()=>{
        if(!initialized)return;
        const pending=readAssignment(sessionStorage,storageKey,caseId);
        if(!pending)return;
        let valid=true;const controller=new AbortController();
        axios.get(`${url}/assignment-requests/${pending.request_id}/?${query}`,{headers:{Authorization:`Token ${token}`},signal:controller.signal})
            .then(response=>{if(valid && response.status===200 && response.data.state==='updated')success(response.data);}).catch(()=>{});
        return ()=>{valid=false;controller.abort();};
        // Recovery checks only an intent restored when this dialog opens.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    },[initialized,url,query,token,storageKey,caseId]);
    const refresh=()=>{setStale(false);setError(null);setRetry(n=>n+1);onRefresh();};
    useEffect(()=>{onPending?.(Boolean(intent));},[intent,onPending]);
    const save=async action=>{
        if(busy.current || (!intent && (blocked || stale || !data || (action==='claim'?!data.can_claim:!assignmentAllowed(data,employee)))))return;
        const payload=intent || assignmentPayload(action,data.revision,employee,note,crypto.randomUUID());
        try {sessionStorage.setItem(storageKey,JSON.stringify({case_id:caseId,payload}));}catch {setError('storage');return;}
        busy.current=true;onBusy?.(true);setIntent(payload);setSaving(true);setError(null);
        try {
            const response=await axios.post(`${url}/assignment/?${query}`,payload,{headers,timeout:15000});success(response.data);
        }catch(err) {
            if(!alive.current)return;
            const failure=assignmentFailure(err.response?.status,err.response?.data?.code);
            if(failure.definitive){try {sessionStorage.removeItem(storageKey);}catch{}setIntent(null);setStale(true);}
            setError(failure.message);setSaving(false);busy.current=false;onBusy?.(false);
        }
    };
    useEffect(()=>{if(draftCache && !intent && !finished.current)draftCache.current={employee,note};},[employee,note,draftCache,intent]);
    const frozen=Boolean(intent) || saving || blocked;
    return <Stack spacing={1.5}>
        {data?.owner_eligible===false && <Alert severity="warning">{t('crm.assign.ownerIneligible')}</Alert>}
        {error && <Alert severity={['uncertain','changed','invalid'].includes(error)?'warning':'error'}>{t(`crm.assign.${error}`)}</Alert>}
        {!data && !error && <LinearProgress aria-label={t('crm.loading')} />}
        {(data?.can_assign || data?.can_claim || intent) && <>
            <Typography variant="subtitle2">{t('crm.assign.title')}</Typography>
            {data?.can_claim && !intent && <Box><Button variant="outlined" onClick={()=>save('claim')} disabled={saving || stale || blocked}>{t('crm.assign.claim')}</Button></Box>}
            {data?.can_assign && !intent && <>
                <TextField select size="small" fullWidth label={t('crm.assign.employee')} value={employee} disabled={frozen} onChange={e=>setEmployee(e.target.value)}>
                    <MenuItem value="" disabled>{t('crm.assign.choose')}</MenuItem><MenuItem value="unassigned">{t('crm.unassigned')}</MenuItem>
                    {data.assignees.map(user=><MenuItem key={user.id} value={String(user.id)}>{user.name}</MenuItem>)}
                </TextField>
                <TextField multiline minRows={2} label={t('crm.assign.note')} value={note} disabled={frozen} onChange={e=>setNote(e.target.value)} inputProps={{maxLength:10000}} />
                <Box><Button variant="contained" disabled={frozen || stale || !assignmentAllowed(data,employee)} onClick={()=>save('assign')}>{t('crm.assign.save')}</Button></Box>
            </>}
            {intent && <Box><Button variant="contained" disabled={saving} onClick={()=>save(intent.action)}>{t(saving?'crm.assign.saving':'crm.assign.retry')}</Button></Box>}
            <Typography variant="caption" color="text.secondary">{t('crm.assign.help')}</Typography>
        </>}
        {!frozen && (error || data?.can_assign || data?.can_claim) && <Box><Button onClick={refresh}>{t('crm.assign.refresh')}</Button></Box>}
    </Stack>;
}
