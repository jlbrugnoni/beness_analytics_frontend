import {useEffect,useRef,useState} from 'react';
import axios from 'axios';
import {Alert,Button,Paper,Stack,TextField,Typography} from '@mui/material';
import {assignmentFailure} from '@/constants/caseAssignment.mjs';
import {readReasonUpdate,reasonUpdateKey,reasonUpdatePayload} from '@/constants/reasonUpdate.mjs';

export default function ReasonUpdate({workspace,actorId,query,token,base,t,onSaved,onRefresh,onBusy,onPending,blocked,draftCache}) {
    const review=workspace.reason_update,id=workspace.case.id,key=reasonUpdateKey(actorId,id),url=`${base}/api/crm/cases/${id}`;
    const [note,setNote]=useState(draftCache.current || ''),[intent,setIntent]=useState(null),[ready,setReady]=useState(false),[error,setError]=useState(null),[saving,setSaving]=useState(false),[stale,setStale]=useState(false);
    const alive=useRef(false),busy=useRef(false),done=useRef(false);
    const success=result=>{
        try{sessionStorage.removeItem(key);}catch{}
        if(!alive.current || done.current)return;
        done.current=true;busy.current=false;setSaving(false);setIntent(null);onPending(false);onBusy(false);draftCache.current=null;onSaved(result);
    };
    useEffect(()=>{
        alive.current=true;const pending=readReasonUpdate(sessionStorage,key,id);setIntent(pending);setReady(true);if(pending)setError('uncertain');
        return ()=>{alive.current=false;};
    },[key,id]);
    useEffect(()=>{onPending(Boolean(intent));},[intent,onPending]);
    useEffect(()=>{if(!intent && !done.current)draftCache.current=note;},[note,intent,draftCache]);
    useEffect(()=>{
        if(!ready)return;
        const pending=readReasonUpdate(sessionStorage,key,id);if(!pending)return;
        let valid=true;const controller=new AbortController();
        axios.get(`${url}/reason-update-requests/${pending.request_id}/?${query}`,{headers:{Authorization:`Token ${token}`},signal:controller.signal})
            .then(response=>{if(valid && response.status===200 && response.data.state==='reason_updated')success(response.data);}).catch(()=>{});
        return ()=>{valid=false;controller.abort();};
        // A recovered receipt confirms only the original actor-scoped update.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    },[ready,key,id,url,query,token]);
    const problem=review?.requires_note && !note.trim(),frozen=Boolean(intent) || saving || blocked;
    const save=async()=>{
        if(busy.current || !ready || !intent && (blocked || stale || !review?.eligible || !review.can_update || problem))return;
        const payload=intent || reasonUpdatePayload(workspace,note,crypto.randomUUID());
        try{sessionStorage.setItem(key,JSON.stringify({case_id:id,payload}));}catch{setError('storage');return;}
        busy.current=true;setSaving(true);setIntent(payload);onBusy(true);setError(null);
        try{const response=await axios.post(`${url}/reason-update/?${query}`,payload,{headers:{Authorization:`Token ${token}`},timeout:15000});success(response.data);}
        catch(err){
            if(!alive.current)return;
            const failure=assignmentFailure(err.response?.status,err.response?.data?.code);
            if(failure.definitive){try{sessionStorage.removeItem(key);}catch{}setIntent(null);setStale(true);}
            busy.current=false;setSaving(false);onBusy(false);setError(failure.message);
        }
    };
    if((!review?.eligible || !review.can_update) && !intent)return null;
    return <Paper variant="outlined" sx={{p:2}} component="form" onSubmit={event=>{event.preventDefault();save();}}><Stack spacing={1.5}>
        <Typography variant="body2">{t(`crm.reason.${intent?workspace.case.followup_reason || workspace.case.primary_reason:review.current_reason}`)} → {t(`crm.reason.${intent?.target_reason || review.target_reason}`)}</Typography>
        <Typography variant="caption" color="text.secondary">{t('reasonUpdate.help')}</Typography>
        {error && <Alert severity={['changed','uncertain'].includes(error)?'warning':'error'}>{t(['changed','uncertain','invalid'].includes(error)?`reasonUpdate.${error}`:`contact.${error}`)}</Alert>}
        {!intent && review.requires_note && <TextField required multiline minRows={2} label={t('contact.changeNote')} value={note} disabled={frozen} inputProps={{maxLength:10000}} onChange={event=>setNote(event.target.value)} />}
        <Stack direction="row" gap={1} flexWrap="wrap">
            <Button type="submit" variant="outlined" disabled={saving || !ready || !review?.can_update || !intent && (blocked || stale || Boolean(problem))}>{t(saving?'contact.saving':intent?'reasonUpdate.retry':'reasonUpdate.action')}</Button>
            {!frozen && <Button onClick={onRefresh}>{t('contact.refresh')}</Button>}
        </Stack>
    </Stack></Paper>;
}
