import {useEffect,useRef,useState} from 'react';
import axios from 'axios';
import {Alert,Box,Button,Chip,MenuItem,Paper,Stack,TextField,Typography} from '@mui/material';
import {actualTime} from './ContactHistory';
import {assignmentFailure} from '@/constants/caseAssignment.mjs';
import {replyNextOptions,replyOutcomes,replyPayload,replyStep,replyPendingKey,replyProblem,readReplyPending} from '@/constants/awaitingReplies.mjs';
import {shiftDay} from '@/constants/contactWorkspace.mjs';

export default function PendingReplies({workspace,actorId,query,token,base,t,language,onSaved,onRefresh,onBusy,onPending,blocked,draftCache}) {
    const id=workspace.case.id,key=replyPendingKey(actorId,id),url=`${base}/api/crm/cases/${id}`;
    const [selectedId,setSelected]=useState(draftCache.current?.selectedId || null);
    const [draft,setDraft]=useState(()=>({outcome:'contacted',response_notes:'',change_note:'',contact_date:workspace.case.next_contact?.date || workspace.today,contact_time:workspace.case.next_contact?.time || '',review_date:shiftDay(workspace.today,2),...draftCache.current?.draft,next_step:workspace.permissions.can_schedule?(draftCache.current?.draft?.next_step || 'preserve'):'preserve'}));
    const [intent,setIntent]=useState(null),[ready,setReady]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState(null),[stale,setStale]=useState(false);
    const alive=useRef(false),busy=useRef(false),done=useRef(false);
    const selected=workspace.pending_replies?.find(item=>item.id===selectedId);
    const success=result=>{
        try{sessionStorage.removeItem(key);}catch{}
        if(!alive.current || done.current)return;
        done.current=true;busy.current=false;setSaving(false);setIntent(null);onPending(false);onBusy(false);draftCache.current=null;onSaved(result);
    };
    useEffect(()=>{
        alive.current=true;const pending=readReplyPending(sessionStorage,key,id);setIntent(pending);setReady(true);if(pending)setError('uncertain');
        return ()=>{alive.current=false;};
    },[key,id]);
    useEffect(()=>{onPending(Boolean(intent));},[intent,onPending]);
    useEffect(()=>{if(!intent && !done.current)draftCache.current={selectedId,draft};},[selectedId,draft,draftCache,intent]);
    useEffect(()=>{
        if(!ready)return;
        const pending=readReplyPending(sessionStorage,key,id);if(!pending)return;
        let valid=true;const controller=new AbortController();
        axios.get(`${url}/reply-requests/${pending.request_id}/?${query}`,{headers:{Authorization:`Token ${token}`},signal:controller.signal})
            .then(response=>{if(valid && response.status===200 && response.data.state==='reply_completed')success(response.data);}).catch(()=>{});
        return ()=>{valid=false;controller.abort();};
        // Recover only the original actor-scoped response request, never infer success from history.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    },[ready,key,id,url,query,token]);
    const save=async()=>{
        if(busy.current || !ready || !intent && (blocked || stale || !selected?.can_resolve || replyProblem(workspace,draft)))return;
        const payload=intent || replyPayload(workspace,selected.id,draft,crypto.randomUUID());
        try{sessionStorage.setItem(key,JSON.stringify({case_id:id,payload}));}catch{setError('storage');return;}
        busy.current=true;setSaving(true);setIntent(payload);onBusy(true);setError(null);
        try{const response=await axios.post(`${url}/replies/?${query}`,payload,{headers:{Authorization:`Token ${token}`},timeout:15000});success(response.data);}
        catch(err){
            if(!alive.current)return;
            const failure=assignmentFailure(err.response?.status,err.response?.data?.code);
            if(failure.definitive){try{sessionStorage.removeItem(key);}catch{}setIntent(null);setStale(true);}
            busy.current=false;setSaving(false);onBusy(false);setError(failure.message);
        }
    };
    if(!workspace.pending_replies?.length && !intent)return null;
    const frozen=Boolean(intent) || saving || blocked;
    const change=(field,value)=>setDraft(current=>({...current,[field]:value,...(field==='outcome'?{next_step:'preserve'}:{})}));
    return <Paper variant="outlined" sx={{p:2,borderColor:'warning.main'}}><Stack spacing={1.5}>
        <Box><Chip size="small" color="warning" label={t('reply.title')} /><Typography variant="body2" color="text.secondary" sx={{mt:1}}>{t('reply.help')}</Typography></Box>
        {(workspace.pending_replies || []).map(item=><Box key={item.id}>
            <Typography fontWeight={600}>{t(`contact.channel.${item.channel}`)} · {item.actor.name}</Typography>
            <Typography variant="caption" color="text.secondary">{actualTime(item.occurred_at,item.timezone,language)} · {item.studio.name}</Typography>
            {item.notes && <Typography variant="body2" sx={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',mt:0.5}}>{item.notes}</Typography>}
            {item.can_resolve && <Button size="small" disabled={frozen} onClick={()=>{setSelected(item.id);setError(null);}}>{t('reply.record')}</Button>}
        </Box>)}
        {error && <Alert severity={['changed','uncertain'].includes(error)?'warning':'error'}>{t(`contact.${error}`)}</Alert>}
        {(selected || intent) && <Box component="form" onSubmit={event=>{event.preventDefault();save();}}><Stack spacing={2}>
            {intent?<Typography sx={{whiteSpace:'pre-wrap'}}>{t(`contact.outcome.${intent.outcome}`)} · {intent.response_notes}{intent.next_step==='schedule'?` · ${intent.contact_date}${intent.contact_time?` ${intent.contact_time}`:''}`:''}</Typography>:<>
                <Typography fontWeight={600}>{t('reply.record')} · {t(`contact.channel.${selected.channel}`)}</Typography>
                <TextField select required label={t('reply.result')} value={draft.outcome} disabled={frozen} onChange={event=>change('outcome',event.target.value)}>
                    {replyOutcomes(workspace).map(value=><MenuItem key={value} value={value}>{t(`contact.outcome.${value}`)}</MenuItem>)}
                </TextField>
                <TextField multiline minRows={2} label={t('reply.note')} required={['other','do_not_contact','already_bought'].includes(draft.outcome)} value={draft.response_notes} disabled={frozen} onChange={event=>change('response_notes',event.target.value)} inputProps={{maxLength:10000}} />
                {replyNextOptions(workspace,draft).length>1 && <TextField select label={t('contact.next')} value={draft.next_step || 'preserve'} disabled={frozen} onChange={event=>change('next_step',event.target.value)}>
                    {replyNextOptions(workspace,draft).map(value=><MenuItem key={value} value={value}>{t(`reply.next.${value}`)}</MenuItem>)}
                </TextField>}
                {replyStep(workspace,draft)==='schedule' && <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:'1fr 1fr'},gap:2}}>
                    <TextField type="date" required label={t('contact.nextDate')} value={draft.contact_date || ''} disabled={frozen} onChange={event=>change('contact_date',event.target.value)} InputLabelProps={{shrink:true}} />
                    <TextField type="time" label={t('contact.nextTime')} value={draft.contact_time || ''} disabled={frozen} onChange={event=>change('contact_time',event.target.value)} InputLabelProps={{shrink:true}} />
                </Box>}
                {workspace.permissions.requires_change_note && <TextField required label={t('contact.changeNote')} value={draft.change_note} disabled={frozen} onChange={event=>change('change_note',event.target.value)} inputProps={{maxLength:10000}} />}
                {draft.outcome==='already_bought' && workspace.case.status==='open' && <TextField type="date" required label={t('contact.reviewDate')} value={draft.review_date} disabled={frozen} onChange={event=>change('review_date',event.target.value)} InputLabelProps={{shrink:true}} helperText={t('contact.purchaseHelp')} />}
                {draft.outcome==='do_not_contact' && <Alert severity="warning">{t('contact.restrictHelp')}</Alert>}
                {replyProblem(workspace,draft) && <Typography variant="caption" color="text.secondary">{t(`contact.${replyProblem(workspace,draft)}`)}</Typography>}
            </>}
            <Stack direction="row" gap={1} flexWrap="wrap">
                <Button type="submit" variant="contained" disabled={saving || !ready || !workspace.permissions.can_resolve_reply || !intent && (blocked || stale || !selected?.can_resolve || Boolean(replyProblem(workspace,draft)))}>{t(saving?'contact.saving':intent?'contact.retry':'reply.complete')}</Button>
                {!intent && !saving && <Button onClick={()=>setSelected(null)}>{t('overview.close')}</Button>}
                {!frozen && <Button onClick={onRefresh}>{t('contact.refresh')}</Button>}
            </Stack>
        </Stack></Box>}
    </Stack></Paper>;
}
