import CaseAssignment from './CaseAssignment';
import {useEffect,useState} from 'react';
import axios from 'axios';
import {Alert,Box,Button,Chip,Dialog,DialogActions,DialogContent,DialogTitle,LinearProgress,Stack,Typography,useMediaQuery} from '@mui/material';
import {displayDate,displayMonth} from '@/constants/clientOverview.mjs';
import {caseScopeQuery,contactTime} from '@/constants/clientFollowup.mjs';
import {ContactRestriction} from './ClientFollowup';

function Fact({label,children}) {
    return <Box><Typography variant="caption" color="text.secondary">{label}</Typography><Typography sx={{overflowWrap:'anywhere'}}>{children}</Typography></Box>;
}
export default function ReadOnlyCaseDialog({caseId,open,onClose,scope,context,token,base,t,language,actorId,onUpdated}) {
    const [payload,setPayload]=useState(null),[error,setError]=useState(null),[retry,setRetry]=useState(0);
    const mobile=useMediaQuery('(max-width:599px)');
    const query=caseScopeQuery(scope),key=JSON.stringify([caseId,query,context,token]);
    const data=open && payload?.key===key?payload.data:null;
    const failure=open && error?.key===key?error.status:null;
    useEffect(()=>{
        if(!open || !caseId || !token)return;
        let active=true;const controller=new AbortController();setError(null);setPayload(null);
        axios.get(`${base}/api/crm/cases/${caseId}/?${query}`,{headers:{Authorization:`Token ${token}`},signal:controller.signal})
            .then(response=>{if(active)setPayload({key,data:response.data});})
            .catch(err=>{if(active && !axios.isCancel(err))setError({key,status:err.response?.status || 500});});
        return ()=>{active=false;controller.abort();};
    },[open,caseId,token,base,query,key,retry]);
    return <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" fullScreen={mobile} aria-labelledby="followup-summary-title">
        <DialogTitle id="followup-summary-title" sx={{overflowWrap:'anywhere'}}>{t('crm.summaryTitle')}{data?` · ${data.client.name}`:''}</DialogTitle>
        <DialogContent dividers>
            {failure?<Alert severity="error" action={<Button onClick={()=>setRetry(n=>n+1)}>{t('overview.retry')}</Button>}>{t([403,404].includes(failure)?'crm.notFound':'crm.loadError')}</Alert>:!data?<LinearProgress aria-label={t('crm.loading')} />:
                <Stack spacing={2}>

                    <ContactRestriction active={data.restriction_active} t={t} />
                    <Box><Chip label={t(`crm.status.${data.status}`)} color={data.status==='restricted_review'?'warning':'default'} /></Box>
                    <Fact label={t('crm.owner')}>{data.assigned_to?.name || t('crm.unassigned')}</Fact>
                    <Fact label={t('crm.studio')}>{data.responsible_studio.name}</Fact>
                    {data.status==='open' && <Fact label={t('crm.nextContact')}>{data.next_contact?`${displayDate(data.next_contact.date,language)}${contactTime(data.next_contact.time)?` · ${contactTime(data.next_contact.time)}`:''}`:t('crm.notScheduled')}</Fact>}
                    {data.review_date && <Fact label={t('crm.reviewDate')}>{displayDate(data.review_date,language)}</Fact>}
                    {data.opening_context_available?<>
                        <Fact label={t('crm.reason')}>{t(`crm.reason.${data.primary_reason}`)}</Fact>
                        <Fact label={t('crm.openingMonth')}>{displayMonth(data.opening_month,language)}</Fact>
                    </>:<Typography variant="body2" color="text.secondary">{t('crm.contextHidden')}</Typography>}
                    {data.closure_outcome && <Fact label={t('crm.closure')}>{t(`crm.closure.${data.closure_outcome}`)}</Fact>}
                    <Typography variant="caption" color="text.secondary">{t('crm.currentHelp')}</Typography>
                    <CaseAssignment key={key} revision={data.revision} {...{caseId,actorId,query,token,base,t}} onRefresh={()=>setRetry(n=>n+1)} onUpdated={result=>{setRetry(n=>n+1);onUpdated?.(result);}} />
                </Stack>}
        </DialogContent>
        <DialogActions><Button onClick={onClose}>{t('overview.close')}</Button></DialogActions>
    </Dialog>;
}
