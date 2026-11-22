import {useEffect,useRef,useState} from 'react';
import axios from 'axios';
import {Alert,Box,Button,Dialog,DialogActions,DialogContent,DialogTitle,LinearProgress,MenuItem,Paper,Stack,TextField,Typography,useMediaQuery} from '@mui/material';
import {displayAmount,displayDate,displayMonth} from '@/constants/clientOverview.mjs';
import {creationDraft,creationFailure,creationPayload,creationProblem,pendingCreationKey,readPending} from '@/constants/caseCreation.mjs';

const emptyDraft=studio=>({studio_id:String(studio || ''),assigned_to_id:'',contact_date:'',contact_time:'',note:''});

export default function CreateCaseDialog({selection,open,onClose,onCreated,onExisting,actorId,canCreate,canViewMoney,context,token,base,t,language}) {
    const mobile=useMediaQuery('(max-width:599px)');
    const [draft,setDraft]=useState(emptyDraft('')),[intent,setIntent]=useState(null),[initialized,setInitialized]=useState(null);
    const [payload,setPayload]=useState(null),[error,setError]=useState(null),[contextRetry,setContextRetry]=useState(0),[saving,setSaving]=useState(false),[recovering,setRecovering]=useState(false),[requiresRefresh,setRequiresRefresh]=useState(false);
    const identity=JSON.stringify([actorId,selection?.clientId,selection?.version,context]);
    const active=useRef(null),busy=useRef(false),resolved=useRef(null);
    const storageKey=pendingCreationKey(actorId,selection?.clientId);
    const month=intent?.opening_month || selection?.month;
    const studio=intent?.studio_id || draft.studio_id;
    const params=new URLSearchParams({month:month || '',site:String(selection?.site || ''),...(studio?{studio:String(studio)}:{})});
    const query=params.toString(),loadKey=JSON.stringify([identity,query,contextRetry]);
    const data=open && initialized===identity && payload?.key===loadKey?payload.data:null;
    const preview=data?.preview;
    const frozen=Boolean(intent) || saving;
    const invalid=creationProblem(data,draft);

    useEffect(()=>{
        active.current=open?identity:null;
        if(open && selection && actorId) {
            const pending=readPending(sessionStorage,storageKey,selection.clientId);
            setDraft(pending?creationDraft(pending):emptyDraft(selection.studio));setIntent(pending);
            setRecovering(Boolean(pending));setRequiresRefresh(false);resolved.current=null;
            setPayload(null);setError(pending?'recovery':null);setSaving(false);busy.current=false;setInitialized(identity);
        }
        return ()=>{active.current=null;};
    },[open,identity,storageKey,actorId,selection]);

    const success=(result,key,requestStorage)=>{
        try {sessionStorage.removeItem(requestStorage);}catch{}
        if(active.current===key && resolved.current!==key) {resolved.current=key;setIntent(null);setSaving(false);busy.current=false;onCreated(result);}
    };

    useEffect(()=>{
        if(!open || initialized!==identity || !intent || !token || !canCreate || !recovering)return;
        const controller=new AbortController();let valid=true;
        axios.get(`${base}/api/crm/creation-requests/${intent.request_id}/`,{headers:{Authorization:`Token ${token}`},signal:controller.signal})
            .then(response=>{if(valid && response.status===200 && response.data.state==='created')success(response.data,identity,storageKey);})
            .catch(()=>{});
        return ()=>{valid=false;controller.abort();};
        // Successful acknowledgements use only the current opening's callback.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    },[open,initialized,identity,intent,token,base,canCreate,storageKey,recovering]);

    useEffect(()=>{
        if(!open || initialized!==identity || !token || !canCreate)return;
        let valid=true;const controller=new AbortController();setPayload(null);
        axios.get(`${base}/api/crm/clients/${selection.clientId}/creation-context/?${query}`,{
            headers:{Authorization:`Token ${token}`},signal:controller.signal})
            .then(response=>{if(valid){setPayload({key:loadKey,data:response.data});setDraft(current=>({...current,studio_id:current.studio_id || String(response.data.selected_studio || ''),contact_date:current.contact_date || response.data.preview?.today || ''}));}})
            .catch(err=>{if(valid && !axios.isCancel(err))setError([403,404].includes(err.response?.status)?'permission':'loadError');});
        return ()=>{valid=false;controller.abort();};
    },[open,initialized,identity,token,base,canCreate,query,loadKey,selection?.clientId]);

    const change=(field,value)=>{
        if(field==='studio_id'){setRequiresRefresh(false);setError(null);}
        setDraft(current=>({...current,[field]:value,...(field==='studio_id'?{assigned_to_id:''}:{})}));
    };
    const refresh=()=>{setRequiresRefresh(false);setError(null);setContextRetry(n=>n+1);};
    const save=async()=>{
        if(busy.current || !canCreate || (!intent && (invalid || requiresRefresh)))return;
        const action=intent || creationPayload(data,draft,crypto.randomUUID());
        const key=identity,requestStorage=storageKey;
        try {sessionStorage.setItem(requestStorage,JSON.stringify(action));}
        catch {setError('storage');return;}
        busy.current=true;setRecovering(false);setIntent(action);setSaving(true);setError(null);
        try {
            const response=await axios.post(`${base}/api/crm/cases/`,action,{headers:{Authorization:`Token ${token}`},timeout:15000});
            success(response.data,key,requestStorage);
        } catch(err) {
            if(active.current!==key)return;
            const status=err.response?.status,code=err.response?.data?.code;
            const failure=creationFailure(status,code);
            if(failure.definitive) {
                sessionStorage.removeItem(requestStorage);setIntent(null);setRequiresRefresh(true);
                setError(failure.message);
                if(code==='active_case_exists')setContextRetry(n=>n+1);
            } else setError(failure.message);
        } finally {
            if(active.current===key){setSaving(false);busy.current=false;}
        }
    };
    useEffect(()=>{if(data?.shared_mode && !intent && draft.assigned_to_id)setDraft(value=>({...value,assigned_to_id:''}));},[data?.shared_mode,intent,draft.assigned_to_id]);
    const selectedAssignee=draft.assigned_to_id && data?.assignees.some(user=>String(user.id)===draft.assigned_to_id);
    const latest=preview?.latest_purchase;
    return <Dialog open={open} onClose={()=>{if(!saving)onClose();}} fullWidth maxWidth="md" fullScreen={mobile} aria-labelledby="create-case-title">
        <DialogTitle id="create-case-title" sx={{overflowWrap:'anywhere'}}>{t('crm.create.title')} · {selection?.clientName}</DialogTitle>
        <DialogContent dividers><Box component="form" id="create-followup-form" onSubmit={event=>{event.preventDefault();save();}}><Stack spacing={2}>
            {(!canCreate || error) && <Alert severity={['uncertain','recovery'].includes(error)?'warning':'error'}>{t(`crm.create.${!canCreate?'permission':error}`)}</Alert>}
            {!data && canCreate && <LinearProgress aria-label={t('crm.loading')} />}
            {data?.blocked && <Alert severity="warning">{t(`crm.create.block.${data.blocked}`)}</Alert>}
            {data?.existing_follow_up?.availability==='visible' && <Button disabled={saving} onClick={()=>onExisting(data.existing_follow_up.case,data.client.site_id)}>{t('crm.openCase')}</Button>}
            <TextField select fullWidth size="small" label={t('crm.create.studio')} value={String(studio || data?.selected_studio || '')}
                disabled={frozen || !data || data.studios.length===1} onChange={event=>change('studio_id',event.target.value)}>
                <MenuItem value="">{t('crm.create.chooseStudio')}</MenuItem>
                {data?.studios.map(item=><MenuItem value={String(item.id)} key={item.id}>{item.name}</MenuItem>)}
            </TextField>
            {preview && <>
                <Paper variant="outlined" sx={{p:2}}><Stack spacing={1}>
                    <Typography fontWeight={600}>{t('crm.create.reference')} · {displayMonth(month,language)}</Typography>
                    <Typography>{t(`crm.reason.${preview.reason}`)}</Typography>
                    {preview.historical && <Typography variant="body2" color="text.secondary">{t('crm.create.historical')}</Typography>}
                </Stack></Paper>
                <Paper variant="outlined" sx={{p:2}}><Stack spacing={1}>
                    <Typography fontWeight={600}>{t('crm.create.latest')}</Typography>
                    <Typography variant="body2">{t('overview.latestAttendance')}: {displayDate(preview.latest_attendance,language)}</Typography>
                    {latest?<Box><Typography sx={{overflowWrap:'anywhere'}}>{latest.service} · {displayDate(latest.date,language)}</Typography>
                        {canViewMoney && data.can_view_money && <Typography>{displayAmount(latest.amount,preview.currency,language,true)}</Typography>}</Box>:<Typography variant="body2">{t('crm.create.noPurchase')}</Typography>}
                    <Typography variant="caption" color="text.secondary">{t('crm.create.latestHelp')}</Typography>
                </Stack></Paper>
                {preview.newer_purchase && <Alert severity="info">{t('crm.create.newerPurchase')}</Alert>}
            </>}
            {data && !data.shared_mode && (data.assignees.length>0 || draft.assigned_to_id)?<TextField select size="small" fullWidth label={t('crm.create.assignee')} value={draft.assigned_to_id}
                disabled={frozen} onChange={event=>change('assigned_to_id',event.target.value)} error={Boolean(draft.assigned_to_id && !selectedAssignee)}>
                <MenuItem value="">{t('crm.unassigned')}</MenuItem>
                {draft.assigned_to_id && !selectedAssignee && <MenuItem value={draft.assigned_to_id} disabled>{t('crm.create.ineligible')}</MenuItem>}
                {data.assignees.map(user=><MenuItem value={String(user.id)} key={user.id}>{user.name}</MenuItem>)}
            </TextField>:<Typography variant="body2" color="text.secondary">{t(data?.shared_mode?'shared.sharedCase':'crm.create.unassignedHelp')}</Typography>}
            <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:'1fr 1fr'},gap:2}}>
                <TextField type="date" size="small" required label={t('crm.create.date')} value={draft.contact_date} disabled={frozen}
                    onChange={event=>change('contact_date',event.target.value)} InputLabelProps={{shrink:true}} inputProps={{min:'1900-01-01',max:'2100-12-31'}} />
                <TextField type="time" size="small" label={t('crm.create.time')} value={draft.contact_time} disabled={frozen}
                    onChange={event=>change('contact_time',event.target.value)} InputLabelProps={{shrink:true}} />
            </Box>
            <TextField multiline minRows={2} label={t(preview?.reason==='other'?'crm.create.noteOther':'crm.create.note')} value={draft.note}
                required={preview?.reason==='other'} disabled={frozen} onChange={event=>change('note',event.target.value)} inputProps={{maxLength:10000}} />
            {!frozen && <Box><Button onClick={refresh} disabled={!canCreate}>{t('crm.create.refresh')}</Button></Box>}
        </Stack></Box></DialogContent>
        <DialogActions sx={{p:2}}><Button onClick={onClose} disabled={saving}>{t('overview.close')}</Button>
            <Button variant="contained" type="submit" form="create-followup-form" disabled={saving || !canCreate || (!intent && (Boolean(invalid) || requiresRefresh))}>{t(saving?'crm.create.saving':intent?'crm.create.retry':'crm.create.save')}</Button>
        </DialogActions>
    </Dialog>;
}
