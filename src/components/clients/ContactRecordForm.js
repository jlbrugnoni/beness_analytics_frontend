import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {useEffect,useRef,useState} from 'react';
import axios from 'axios';
import {Accordion,AccordionDetails,AccordionSummary,Alert,Box,Button,MenuItem,Stack,TextField,Typography} from '@mui/material';
import {defaultContactNext,CONTACT_CHANNELS,contactOutcomeOptions,canAwaitReply,contactPayload,contactPendingKey,contactProblem,contactStep,nextContactOptions,localInput,readContactPending,shiftDay} from '@/constants/contactWorkspace.mjs';
import {ClosureFields} from './CaseClosure';
import {assignmentFailure} from '@/constants/caseAssignment.mjs';

export default function ContactRecordForm({workspace,actorId,query,token,base,t,onSaved,onRefresh,onBusy,active,draftCache,language,onPending,blocked=false}) {
    const id=workspace.case.id,permissions=workspace.permissions,key=contactPendingKey(actorId,id);
    const [storedDraft,setDraft]=useState(()=>draftCache.current || ({channel:'call',direction:permissions.can_outbound?'outbound':'inbound',mode:workspace.planned_activity_id?'planned':'unscheduled',
        actual:localInput(),outcome:'contacted',notes:'',contact_date:shiftDay(workspace.today),contact_time:'',review_date:shiftDay(workspace.today,2),change_note:'',next_step:'',closure_outcome:'',closure_note:'',purchase_id:'',purchase_note:''}));
    const draft=defaultContactNext(workspace,storedDraft);
    const [intent,setIntent]=useState(null),[ready,setReady]=useState(false),[error,setError]=useState(null),[saving,setSaving]=useState(false),[stale,setStale]=useState(false);
    const alive=useRef(false),busy=useRef(false),done=useRef(false),shown=useRef(Boolean(draftCache.current));
    useEffect(()=>{if(active && !shown.current){shown.current=true;setDraft(current=>({...current,actual:localInput()}));}},[active]);
    useEffect(()=>{if(shown.current && !done.current)draftCache.current=draft;},[draft,draftCache,active]);
    const url=`${base}/api/crm/cases/${id}`;
    const success=result=>{
        try {sessionStorage.removeItem(key);}catch{}
        if(!alive.current || done.current)return;
        done.current=true;busy.current=false;onBusy(false);setSaving(false);setIntent(null);onSaved(result);
    };
    useEffect(()=>{
        alive.current=true;const pending=readContactPending(sessionStorage,key,id);setIntent(pending);setReady(true);if(pending)setError('uncertain');
        return ()=>{alive.current=false;};
    },[key,id]);
    useEffect(()=>{
        if(!ready)return;
        const pending=readContactPending(sessionStorage,key,id);if(!pending)return;
        let valid=true;const controller=new AbortController();
        axios.get(`${url}/contact-requests/${pending.request_id}/?${query}`,{headers:{Authorization:`Token ${token}`},signal:controller.signal})
            .then(response=>{if(valid && response.status===200 && response.data.state==='recorded')success(response.data);}).catch(()=>{});
        return ()=>{valid=false;controller.abort();};
        // Recovery acknowledges only the original intent restored on opening.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    },[ready,key,id,url,query,token]);
    useEffect(()=>{onPending?.(Boolean(intent));},[intent,onPending]);
    const problem=contactProblem(workspace,draft),step=contactStep(workspace,draft),frozen=Boolean(intent) || saving || blocked;
    const change=(field,value)=>setDraft(current=>{
        const next={...current,[field]:value,...(['channel','outcome','direction'].includes(field)?{next_step:'',closure_outcome:'',closure_note:'',purchase_id:'',purchase_note:''}:{})};
        if(next.outcome==='awaiting_reply' && !canAwaitReply(next))next.outcome='contacted';
        return next;
    });
    const save=async()=>{
        if(busy.current || !ready || (!intent && (blocked || problem || stale)))return;
        const payload=intent || contactPayload(workspace,draft,crypto.randomUUID());
        try {sessionStorage.setItem(key,JSON.stringify({case_id:id,payload}));}catch{setError('storage');return;}
        busy.current=true;onBusy(true);setSaving(true);setIntent(payload);setError(null);
        try {
            const response=await axios.post(`${url}/contacts/?${query}`,payload,{headers:{Authorization:`Token ${token}`},timeout:15000});success(response.data);
        }catch(err) {
            if(!alive.current)return;
            const failure=assignmentFailure(err.response?.status,err.response?.data?.code);
            if(failure.definitive){try{sessionStorage.removeItem(key);}catch{}setIntent(null);setStale(true);}
            setError(failure.message);setSaving(false);busy.current=false;onBusy(false);
        }
    };
    if(!permissions.can_record && !intent)return <Alert severity="info">{t('contact.noContactPermission')}</Alert>;
    return <Box component="form" onSubmit={e=>{e.preventDefault();save();}}><Stack spacing={2}>
        {error && <Alert severity={['uncertain','changed'].includes(error)?'warning':'error'}>{t(`contact.${error}`)}</Alert>}
        {intent && <Alert severity="info"><Typography>{t(`contact.channel.${intent.channel}`)} · {t(`contact.outcome.${intent.outcome}`)} · {intent.occurred_at}</Typography><Typography sx={{whiteSpace:'pre-wrap'}}>{intent.notes}</Typography></Alert>}
        {!intent && <>
            <TextField select size="small" label={t('contact.channel')} value={draft.channel} disabled={frozen} onChange={e=>change('channel',e.target.value)}>{CONTACT_CHANNELS.map(value=><MenuItem key={value} value={value}>{t(`contact.channel.${value}`)}</MenuItem>)}</TextField>
            <TextField select size="small" label={t('contact.outcome')} value={draft.outcome} disabled={frozen} onChange={e=>change('outcome',e.target.value)}>{contactOutcomeOptions(draft).map(value=><MenuItem key={value} value={value}>{t(`contact.outcome.${value}`)}</MenuItem>)}</TextField>
            <TextField multiline minRows={3} label={t('contact.notes')} value={draft.notes} required={['other','do_not_contact','already_bought'].includes(draft.outcome)} disabled={frozen} onChange={e=>change('notes',e.target.value)} inputProps={{maxLength:10000}} />
            {!['do_not_contact','already_bought','awaiting_reply'].includes(draft.outcome) && <TextField select required label={t('contact.next')} value={nextContactOptions(workspace,draft).includes(draft.next_step)?draft.next_step:''} disabled={frozen} onChange={e=>change('next_step',e.target.value)}>
                <MenuItem value="" disabled>{t('contact.chooseNext')}</MenuItem>
                {nextContactOptions(workspace,draft).map(value=><MenuItem key={value} value={value}>{t(`contact.${value}`)}</MenuItem>)}
            </TextField>}
            {step==='close' && <><Alert severity="warning">{t('close.afterContact')}</Alert><ClosureFields context={workspace.closure} draft={{outcome:draft.closure_outcome || '',note:draft.closure_note || '',purchase_id:draft.purchase_id || ''}}
                t={t} language={language} disabled={frozen} onlyPurchase={draft.outcome==='already_bought'} onChange={value=>setDraft(current=>({...current,closure_outcome:value.outcome,closure_note:value.note,purchase_id:value.purchase_id}))} /></>}
            {step==='schedule' && <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:'1fr 1fr'},gap:2}}>
                <TextField type="date" required label={t('contact.nextDate')} value={draft.contact_date} disabled={frozen} onChange={e=>change('contact_date',e.target.value)} InputLabelProps={{shrink:true}} />
                <TextField type="time" label={t('contact.nextTime')} value={draft.contact_time} disabled={frozen} onChange={e=>change('contact_time',e.target.value)} InputLabelProps={{shrink:true}} />
            </Box>}
            {step==='await_confirmation' && <>{draft.outcome!=='already_bought' && <TextField required multiline minRows={2} label={t('close.purchaseDetails')} value={draft.purchase_note || ''} disabled={frozen} onChange={e=>change('purchase_note',e.target.value)} inputProps={{maxLength:10000}} />}<Alert severity="info">{t(draft.outcome==='already_bought'?'contact.purchaseHelp':'close.reviewHelp')}</Alert><TextField type="date" required label={t('contact.reviewDate')} value={draft.review_date} disabled={frozen} onChange={e=>change('review_date',e.target.value)} InputLabelProps={{shrink:true}} /></>}
            {step==='restrict' && <Alert severity="warning">{t('contact.restrictHelp')}</Alert>}
            {draft.outcome==='awaiting_reply' && <Typography variant="body2" color="text.secondary">{t('reply.sentHelp')}</Typography>}
            {step==='preserve' && draft.outcome!=='awaiting_reply' && <Alert severity="info">{t('contact.preserveHelp')}</Alert>}
            {permissions.requires_change_note && (['schedule','await_confirmation'].includes(step) || draft.outcome==='awaiting_reply') && <TextField required label={t('contact.changeNote')} value={draft.change_note} disabled={frozen} onChange={e=>change('change_note',e.target.value)} inputProps={{maxLength:10000}} />}
            <Accordion disableGutters elevation={0}><AccordionSummary expandIcon={<ExpandMoreIcon />}><Typography variant="body2">{t('simple.moreContact')}</Typography></AccordionSummary><AccordionDetails><Stack spacing={2}>
            <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:'1fr 1fr'},gap:2}}>
                <TextField select size="small" label={t('contact.direction')} value={draft.direction} disabled={frozen} onChange={e=>change('direction',e.target.value)}>
                    <MenuItem value="outbound" disabled={!permissions.can_outbound}>{t('contact.outbound')}</MenuItem><MenuItem value="inbound">{t('contact.inbound')}</MenuItem>
                </TextField>
            </Box>
            {draft.direction==='outbound' && workspace.planned_activity_id && permissions.can_schedule && step!=='preserve' && <TextField select size="small" label={t('contact.mode')} value={draft.mode} disabled={frozen} onChange={e=>change('mode',e.target.value)}>
                <MenuItem value="planned">{t('contact.planned')}</MenuItem><MenuItem value="unscheduled">{t('contact.unscheduled')}</MenuItem>
            </TextField>}
            <TextField type="datetime-local" required label={t('contact.actual')} value={draft.actual} disabled={frozen} onChange={e=>change('actual',e.target.value)} InputLabelProps={{shrink:true}} helperText={t('contact.deviceTime')} />
            </Stack></AccordionDetails></Accordion>
            {problem && problem!=='permission' && <Typography variant="caption" color="text.secondary">{t(`contact.${problem}`)}</Typography>}
        </>}
        <Stack direction="row" gap={1} flexWrap="wrap"><Button type="submit" variant="contained" disabled={saving || !permissions.can_record || (!intent && (blocked || Boolean(problem) || stale))}>{t(saving?'contact.saving':intent?'contact.retry':'contact.save')}</Button>
            {!frozen && <Button onClick={onRefresh}>{t('contact.refresh')}</Button>}
        </Stack>
    </Stack></Box>;
}
