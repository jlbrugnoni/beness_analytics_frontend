import {useEffect,useRef,useState} from 'react';
import axios from 'axios';
import {Accordion,AccordionDetails,AccordionSummary,Alert,Box,Button,Paper,Stack,TextField,Typography} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {displayDate} from '@/constants/clientOverview.mjs';
import {actualTime} from './ContactHistory';
import {assignmentFailure} from '@/constants/caseAssignment.mjs';
import {readReviewPending,reviewPayload,reviewPendingKey,reviewProblem} from '@/constants/purchaseReview.mjs';

export default function PurchaseReview({workspace,actorId,query,token,base,t,language,onSaved,onRefresh,onBusy,onPending,blocked,draftCache}) {
    const review=workspace.purchase_review,id=workspace.case.id,key=reviewPendingKey(actorId,id),url=`${base}/api/crm/cases/${id}`;
    const [actionOpen,setActionOpen]=useState(Boolean(draftCache?.current?.actionOpen));
    const [draft,setDraft]=useState(()=>draftCache?.current?.draft || {action:'postpone',note:'',review_date:review?.review_date>=workspace.today?review.review_date:workspace.today,contact_date:workspace.today,contact_time:''});
    const [intent,setIntent]=useState(null),[ready,setReady]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState(null),[stale,setStale]=useState(false);
    const alive=useRef(false),busy=useRef(false),done=useRef(false);
    const success=result=>{
        try{sessionStorage.removeItem(key);}catch{}
        if(!alive.current || done.current)return;
        done.current=true;busy.current=false;setSaving(false);setIntent(null);onBusy(false);onSaved(result);
    };
    useEffect(()=>{
        alive.current=true;const pending=readReviewPending(sessionStorage,key,id);setIntent(pending);setReady(true);if(pending){setError('uncertain');setActionOpen(true);}
        return ()=>{alive.current=false;};
    },[key,id]);
    useEffect(()=>{onPending(Boolean(intent));},[intent,onPending]);
    useEffect(()=>{
        if(!ready)return;
        const pending=readReviewPending(sessionStorage,key,id);if(!pending)return;
        let valid=true;const controller=new AbortController();
        axios.get(`${url}/purchase-review-requests/${pending.request_id}/?${query}`,{headers:{Authorization:`Token ${token}`},signal:controller.signal})
            .then(response=>{if(valid && response.status===200 && response.data.state==='reviewed')success(response.data);}).catch(()=>{});
        return ()=>{valid=false;controller.abort();};
        // A restored intent only acknowledges the original submitted review.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    },[ready,key,id,url,query,token]);
    useEffect(()=>{if(draftCache && !intent && !done.current)draftCache.current={draft,actionOpen};},[draft,actionOpen,draftCache,intent]);
    const save=async()=>{
        if(busy.current || !ready || !intent && (blocked || stale || reviewProblem(workspace,draft)))return;
        const payload=intent || reviewPayload(workspace.case.revision,draft,crypto.randomUUID());
        try{sessionStorage.setItem(key,JSON.stringify({case_id:id,payload}));}catch{setError('storage');return;}
        busy.current=true;setIntent(payload);setSaving(true);onBusy(true);setError(null);
        try{const response=await axios.post(`${url}/purchase-review/?${query}`,payload,{headers:{Authorization:`Token ${token}`},timeout:15000});success(response.data);}
        catch(err){
            if(!alive.current)return;
            const failure=assignmentFailure(err.response?.status,err.response?.data?.code);
            if(failure.definitive){try{sessionStorage.removeItem(key);}catch{}setIntent(null);setStale(true);}
            busy.current=false;setSaving(false);onBusy(false);setError(failure.message);
        }
    };
    if(!review?.awaiting_confirmation && !intent)return null;
    const frozen=Boolean(intent) || saving || blocked;
    return <Paper variant="outlined" sx={{p:2}}><Stack spacing={2}>
        <Typography variant="h6">{t('review.title')}</Typography>
        <Typography variant="body2">{t('simple.paused')}</Typography>
        <Typography variant="body2">{t('crm.reviewDate')}: {displayDate(review.review_date,language)}</Typography>
        <Accordion disableGutters elevation={0}><AccordionSummary expandIcon={<ExpandMoreIcon />}><Typography variant="body2">{t('simple.reportDetails')}</Typography></AccordionSummary><AccordionDetails>
        {review.report?<Box sx={{overflowWrap:'anywhere'}}>
            <Typography variant="body2">{t('review.reportedBy')}: {review.report.reported_by.name} · {actualTime(review.report.reported_at,workspace.timezone,language)}</Typography>
            <Typography variant="body2" color="text.secondary">{review.report.studio.name}</Typography>
            <Typography sx={{whiteSpace:'pre-wrap'}}>{review.report.note}</Typography>
        </Box>:<Typography variant="body2" color="text.secondary">{t('review.hiddenReport')}</Typography>}
        </AccordionDetails></Accordion>

        {error && <Alert severity={['changed','uncertain'].includes(error)?'warning':'error'}>{t(`close.${error}`)}</Alert>}
        {review.can_manage && !intent && <Stack direction="row" gap={1} flexWrap="wrap"><Button disabled={frozen} onClick={()=>{setDraft({...draft,action:'postpone'});setActionOpen(true);}}>{t('simple.changeReview')}</Button><Button disabled={frozen} onClick={()=>{setDraft({...draft,action:'resume'});setActionOpen(true);}}>{t('review.action.resume')}</Button></Stack>}
        {(review.can_manage || intent) && actionOpen && <Box component="form" onSubmit={e=>{e.preventDefault();save();}}><Stack spacing={2}>
            {intent?<Typography>{t(`review.action.${intent.action}`)} · {intent.review_date || intent.contact_date} · {intent.note}</Typography>:<>
                <Typography fontWeight={600}>{t(`review.action.${draft.action}`)}</Typography>
                <TextField type="date" required label={t(draft.action==='postpone'?'review.nextReview':'crm.nextContact')} value={draft.action==='postpone'?draft.review_date:draft.contact_date} disabled={frozen} InputLabelProps={{shrink:true}} inputProps={{min:workspace.today}} onChange={e=>setDraft({...draft,[draft.action==='postpone'?'review_date':'contact_date']:e.target.value})} />
                {draft.action==='resume' && <><TextField type="time" label={t('review.contactTime')} value={draft.contact_time} disabled={frozen} InputLabelProps={{shrink:true}} onChange={e=>setDraft({...draft,contact_time:e.target.value})} /><Alert severity="warning">{t('review.resumeHelp')}</Alert></>}
                <TextField multiline minRows={2} required label={t('review.explanation')} value={draft.note} disabled={frozen} onChange={e=>setDraft({...draft,note:e.target.value})} inputProps={{maxLength:10000}} />
            </>}
            <Stack direction="row" gap={1} flexWrap="wrap">
                <Button type="submit" variant="contained" disabled={saving || !ready || !intent && (blocked || stale || Boolean(reviewProblem(workspace,draft)))}>{t(saving?'contact.saving':intent?'review.retry':'review.save')}</Button>
                {!intent && !saving && <Button onClick={onRefresh} disabled={blocked}>{t('close.refresh')}</Button>}
            </Stack>
        </Stack></Box>}
    </Stack></Paper>;
}
