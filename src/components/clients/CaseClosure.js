import {resolutionDraft} from '@/constants/caseResolution.mjs';
import {useEffect,useRef,useState} from 'react';
import axios from 'axios';
import {Accordion,AccordionDetails,AccordionSummary,Alert,Box,Button,MenuItem,Stack,TextField,Typography} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {displayDate} from '@/constants/clientOverview.mjs';
import {closePayload,closePendingKey,closureProblem,readClosePending} from '@/constants/caseClosure.mjs';
import {assignmentFailure} from '@/constants/caseAssignment.mjs';

export function ClosureFields({context,draft,onChange,t,language,disabled=false,onlyPurchase=false}) {
    const options=context.outcomes.filter(outcome=>!onlyPurchase || outcome==='purchased_renewed');
    const selected=context.purchases.find(p=>String(p.id)===String(draft.purchase_id));
    return <Stack spacing={2}>
        <TextField select required label={t('crm.closure')} value={options.includes(draft.outcome)?draft.outcome:''} disabled={disabled} onChange={e=>onChange({...draft,outcome:e.target.value,purchase_id:''})}>
            <MenuItem value="" disabled>{t('close.choose')}</MenuItem>
            {options.map(outcome=><MenuItem key={outcome} value={outcome} disabled={outcome==='purchased_renewed' && !context.purchases.length}>{t(`crm.closure.${outcome}`)}</MenuItem>)}
        </TextField>
        {!context.purchases.length && <Alert severity="info">{t('close.noEvidence')}</Alert>}
        {draft.outcome==='purchased_renewed' && <>
            <Alert severity="info">{t(context.purchases.length?'close.evidenceHelp':'close.noEvidence')}</Alert>
            <TextField select required label={t('close.purchase')} value={draft.purchase_id} disabled={disabled} onChange={e=>onChange({...draft,purchase_id:e.target.value})}>
                {context.purchases.map(p=><MenuItem key={p.id} value={String(p.id)} sx={{whiteSpace:'normal'}}>{p.service} · {displayDate(p.date,language)} · {p.studio}</MenuItem>)}
            </TextField>
            {selected && <Typography variant="body2" color="text.secondary">{t('overview.activation')}: {displayDate(selected.activation_date,language)} · {t('overview.expiry')}: {displayDate(selected.expiration_date,language)}</Typography>}
        </>}
        <TextField multiline minRows={2} required={draft.outcome!=='purchased_renewed'} label={t('close.note')} value={draft.note} disabled={disabled} onChange={e=>onChange({...draft,note:e.target.value})} inputProps={{maxLength:10000}} />
    </Stack>;
}
export default function CaseClosure({workspace,actorId,query,token,base,t,language,onSaved,onRefresh,onBusy,onPending,reviewSelection,blocked=false,finishRequest=0,draftCache}) {
    const id=workspace.case.id,key=closePendingKey(actorId,id),url=`${base}/api/crm/cases/${id}`;
    const [draft,setDraft]=useState(()=>draftCache?.current || {outcome:'',note:'',purchase_id:''}),[expanded,setExpanded]=useState(false),[intent,setIntent]=useState(null),[ready,setReady]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState(null),[stale,setStale]=useState(false);
    const panel=useRef(null);
    const alive=useRef(false),done=useRef(false),busy=useRef(false);
    const success=result=>{
        try{sessionStorage.removeItem(key);}catch{}
        if(!alive.current || done.current)return;
        done.current=true;busy.current=false;onBusy(false);setSaving(false);setIntent(null);onSaved(result);
    };
    useEffect(()=>{
        alive.current=true;const pending=readClosePending(sessionStorage,key,id);setIntent(pending);setReady(true);if(pending){setExpanded(true);setError('uncertain');}
        return ()=>{alive.current=false;};
    },[key,id]);
    useEffect(()=>{
        if(!ready)return;
        const pending=readClosePending(sessionStorage,key,id);if(!pending)return;
        let valid=true;const controller=new AbortController();
        axios.get(`${url}/close-requests/${pending.request_id}/?${query}`,{headers:{Authorization:`Token ${token}`},signal:controller.signal})
            .then(response=>{if(valid && response.status===200 && response.data.state==='closed')success(response.data);}).catch(()=>{});
        return ()=>{valid=false;controller.abort();};
        // Recover only the original closure restored when opening this case.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    },[ready,key,id,url,query,token]);
    useEffect(()=>{onPending?.(Boolean(intent));},[intent,onPending]);
    useEffect(()=>{
        if(!ready || intent || saving || stale || blocked)return;
        const suggested=resolutionDraft(workspace,reviewSelection);
        if(!suggested)return;
        setDraft(suggested);setExpanded(true);
        const frame=requestAnimationFrame(()=>panel.current?.scrollIntoView({block:'start',behavior:'auto'}));
        return ()=>cancelAnimationFrame(frame);
    },[reviewSelection,workspace,ready,intent,saving,stale,blocked]);
    useEffect(()=>{if(finishRequest && ready && !intent)setExpanded(true);},[finishRequest,ready,intent]);
    useEffect(()=>{if(draftCache && !intent && !done.current)draftCache.current=draft;},[draft,draftCache,intent]);
    const save=async()=>{
        if(busy.current || !ready || (!intent && (blocked || stale || closureProblem(workspace.closure,draft))))return;
        const payload=intent || closePayload(workspace.case.revision,draft,crypto.randomUUID());
        try{sessionStorage.setItem(key,JSON.stringify({case_id:id,payload}));}catch{setError('storage');return;}
        busy.current=true;onBusy(true);setSaving(true);setIntent(payload);setError(null);
        try{const response=await axios.post(`${url}/close/?${query}`,payload,{headers:{Authorization:`Token ${token}`},timeout:15000});success(response.data);}
        catch(err){
            if(!alive.current)return;
            const failure=assignmentFailure(err.response?.status,err.response?.data?.code);
            if(failure.definitive){try{sessionStorage.removeItem(key);}catch{}setIntent(null);setStale(true);}
            setError(failure.message);busy.current=false;setSaving(false);onBusy(false);
        }
    };
    if(!workspace.closure.can_close && !intent)return null;
    return <Accordion ref={panel} expanded={expanded} onChange={(_,value)=>{if(!saving)setExpanded(value);}} disableGutters elevation={0} sx={{border:'1px solid',borderColor:'divider'}}>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}><Typography>{t('close.title')}</Typography></AccordionSummary>
        <AccordionDetails><Box component="form" onSubmit={e=>{e.preventDefault();save();}}><Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">{t('close.help')}</Typography>
            {error && <Alert severity={['changed','uncertain'].includes(error)?'warning':'error'}>{t(`close.${error}`)}</Alert>}
            {intent?<Typography>{t(`crm.closure.${intent.outcome}`)} · {intent.note}</Typography>:<ClosureFields context={workspace.closure} {...{draft,t,language}} onChange={setDraft} disabled={saving || blocked} />}
            <Stack direction="row" gap={1} flexWrap="wrap"><Button type="submit" variant="contained" color="warning" disabled={saving || (!intent && (blocked || stale || Boolean(closureProblem(workspace.closure,draft))))}>{t(saving?'contact.saving':intent?'close.retry':'close.save')}</Button>
                {!intent && !saving && <Button onClick={onRefresh}>{t('close.refresh')}</Button>}
            </Stack>
        </Stack></Box></AccordionDetails>
    </Accordion>;
}
