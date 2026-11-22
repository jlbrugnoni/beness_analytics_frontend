import CaseResolution from './CaseResolution';
import CaseComparison from './CaseComparison';
import CaseClosure from './CaseClosure';
import CaseAssignment from './CaseAssignment';
import ContactRecordForm from './ContactRecordForm';
import ContactHistory,{actualTime} from './ContactHistory';
import {useEffect,useRef,useState} from 'react';
import axios from 'axios';
import {Alert,Box,Button,Chip,Dialog,DialogActions,DialogContent,DialogTitle,LinearProgress,Paper,Stack,Tab,Tabs,Typography,useMediaQuery} from '@mui/material';
import {displayAmount,displayDate} from '@/constants/clientOverview.mjs';
import {caseScopeQuery,contactTime} from '@/constants/clientFollowup.mjs';
import {contactLinks} from '@/constants/contactWorkspace.mjs';
import {ContactRestriction} from './ClientFollowup';

function Fact({label,children}) {return <Box><Typography variant="caption" color="text.secondary">{label}</Typography><Typography component="div" sx={{overflowWrap:'anywhere'}}>{children || '—'}</Typography></Box>;}
function Evidence({workspace,t,language}) {
    const [tab,setTab]=useState('purchases'),data=workspace.current;
    if(!data)return null;
    return <Stack spacing={1.5}>
        <Typography variant="h6">{t('comparison.evidenceTitle')}</Typography>
        <Typography variant="body2" color="text.secondary">{t('comparison.evidenceScope')}</Typography>
        <Tabs value={tab} onChange={(_,value)=>setTab(value)} variant="scrollable" scrollButtons="auto" aria-label={t('comparison.evidenceTitle')}>
            <Tab value="purchases" label={t('contact.purchases')} /><Tab value="attendance" label={t('contact.attendance')} />
        </Tabs>
        <Box sx={{minHeight:180}}>
            {tab==='purchases'?<Stack spacing={1}>{data.purchases.length?data.purchases.map(item=><Paper variant="outlined" key={item.id} sx={{p:1.5}}>
                <Typography fontWeight={600}>{item.service}</Typography><Typography variant="body2">{displayDate(item.date,language)}</Typography>
                <Typography variant="caption" color="text.secondary">{t('overview.activation')}: {displayDate(item.activation_date,language)} · {t('overview.expiry')}: {displayDate(item.expiration_date,language)}</Typography>
                {workspace.can_view_money && <Typography variant="body2">{displayAmount(item.amount,data.currency,language,true)}</Typography>}
            </Paper>):<Typography color="text.secondary">{t('overview.noPurchase')}</Typography>}</Stack>:
                <Stack spacing={1}>{data.attendance.length?data.attendance.map(item=><Paper variant="outlined" key={item.id} sx={{p:1.5}}>
                    <Typography variant="body2">{displayDate(item.date,language)} · {item.time || '—'}</Typography><Typography>{item.service || '—'}</Typography><Typography variant="caption" color="text.secondary">{item.studio}</Typography>
                </Paper>):<Typography color="text.secondary">{t('contact.noAttendance')}</Typography>}</Stack>}
        </Box>
    </Stack>;
}
export default function ReadOnlyCaseDialog({caseId,open,onClose,scope,context,token,base,t,language,actorId,onUpdated}) {
    const [payload,setPayload]=useState(null),[error,setError]=useState(null),[retry,setRetry]=useState(0),[tab,setTab]=useState('situation'),[busy,setBusy]=useState(false);
    const [closureReview,setClosureReview]=useState(null),[closurePending,setClosurePending]=useState(false),[contactPending,setContactPending]=useState(false);
    const body=useRef(null),draftCache=useRef(null),mobile=useMediaQuery('(max-width:599px)');
    const query=caseScopeQuery(scope),key=JSON.stringify([caseId,query,context,token]);
    const workspace=open && payload?.key===key?payload.data:null,data=workspace?.case;
    const failure=open && error?.key===key?error.status:null;
    useEffect(()=>{setTab('situation');setBusy(false);setClosureReview(null);setClosurePending(false);setContactPending(false);draftCache.current=null;},[open,key]);
    useEffect(()=>{
        if(!open || !caseId || !token)return;
        let active=true;const controller=new AbortController();setError(null);setPayload(null);
        axios.get(`${base}/api/crm/cases/${caseId}/contact-context/?${query}`,{headers:{Authorization:`Token ${token}`},signal:controller.signal})
            .then(response=>{if(active)setPayload({key,data:response.data});})
            .catch(err=>{if(active && !axios.isCancel(err))setError({key,status:err.response?.status || 500});});
        return ()=>{active=false;controller.abort();};
    },[open,caseId,token,base,query,key,retry]);
    const refresh=()=>{setClosureReview(null);setRetry(n=>n+1);};
    const updated=result=>{refresh();onUpdated?.(result);};
    const links=workspace?contactLinks(workspace.phone,workspace.email):{};
    const switchTab=value=>{setTab(value);if(body.current)body.current.scrollTop=0;};
    return <Dialog open={open} onClose={()=>{if(!busy)onClose();}} fullWidth maxWidth="md" fullScreen={mobile} aria-labelledby="followup-summary-title">
        <DialogTitle id="followup-summary-title" sx={{overflowWrap:'anywhere'}}>{t('crm.summaryTitle')}{data?` · ${data.client.name}`:''}</DialogTitle>
        {workspace && <Tabs value={tab} onChange={(_,value)=>{if(!busy)switchTab(value);}} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile aria-label={t('crm.summaryTitle')}>
            <Tab value="situation" label={t('contact.situation')} disabled={busy} /><Tab value="record" label={t('contact.record')} disabled={busy || !workspace.permissions.can_record} />
            <Tab value="history" label={t('contact.history')} disabled={busy || !workspace.can_view_history} /><Tab value="assignment" label={t('contact.assignment')} disabled={busy} />
        </Tabs>}
        <DialogContent dividers ref={body} sx={{minHeight:320}}>
            {failure?<Alert severity="error" action={<Button onClick={refresh}>{t('overview.retry')}</Button>}>{t([403,404].includes(failure)?'crm.notFound':'crm.loadError')}</Alert>:!workspace?<LinearProgress aria-label={t('crm.loading')} />:<Stack spacing={2}>
                <ContactRestriction active={data.restriction_active} t={t} />
                {data.status==='closed' && <Alert severity="success">{t('close.caseClosed')} {t(`crm.closure.${data.closure_outcome}`)}</Alert>}
                {workspace.owner_eligible===false && <Alert severity="warning">{t('crm.assign.ownerIneligible')}</Alert>}
                <Box hidden={tab!=='situation'}><Stack spacing={2}>
                    <Box><Chip label={t(`crm.status.${data.status}`)} color={data.status==='restricted_review'?'warning':'default'} /></Box>
                    <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:'1fr 1fr'},gap:2}}>
                        <Fact label={t('crm.owner')}>{data.assigned_to?.name || t('crm.unassigned')}</Fact><Fact label={t('crm.studio')}>{data.responsible_studio.name}</Fact>
                        <Fact label={t('contact.phone')}>{workspace.phone}</Fact><Fact label={t('contact.email')}>{workspace.email}</Fact>
                        {data.status==='open' && <Fact label={t('crm.nextContact')}>{data.next_contact?`${displayDate(data.next_contact.date,language)}${contactTime(data.next_contact.time)?` · ${contactTime(data.next_contact.time)}`:''}`:t('crm.notScheduled')}</Fact>}
                        {data.closure_outcome && <Fact label={t('crm.closure')}>{t(`crm.closure.${data.closure_outcome}`)}</Fact>}
                        {data.closed_at && <Fact label={t('close.closedAt')}>{actualTime(data.closed_at,workspace.timezone,language)}</Fact>}
                        {data.review_date && <Fact label={t('crm.reviewDate')}>{displayDate(data.review_date,language)}</Fact>}
                    </Box>
                    {workspace.opening_note && <Fact label={t('contact.openingNote')}>{workspace.opening_note}</Fact>}
                    {(links.tel || links.whatsapp || links.email) && <Box>
                    <Stack direction="row" gap={1} flexWrap="wrap">
                        {links.tel && <Button component="a" href={workspace.permissions.can_outbound?links.tel:undefined} disabled={!workspace.permissions.can_outbound}>{t('contact.call')}</Button>}
                        {links.whatsapp && <Button component="a" href={workspace.permissions.can_outbound?links.whatsapp:undefined} target="_blank" rel="noopener noreferrer" disabled={!workspace.permissions.can_outbound}>{t('contact.whatsapp')}</Button>}
                        {links.email && <Button component="a" href={workspace.permissions.can_outbound?links.email:undefined} disabled={!workspace.permissions.can_outbound}>{t('contact.emailAction')}</Button>}
                    </Stack>
                    <Typography variant="caption" color="text.secondary">{t('contact.shortcutHelp')}</Typography>
                    </Box>}
                    <CaseResolution {...{workspace,t,language}} blocked={busy || closurePending || contactPending} onReview={selection=>setClosureReview({...selection,nonce:Date.now()})} />
                    <CaseComparison {...{workspace,t,language}} />
                    <CaseClosure key={`${key}:${retry}`} {...{workspace,actorId,query,token,base,t,language}} reviewSelection={closureReview} onPending={setClosurePending} onBusy={setBusy} onRefresh={refresh} onSaved={result=>{draftCache.current=null;setTab('situation');updated(result);}} />
                    <Evidence key={key} {...{workspace,t,language}} />
                </Stack></Box>
                <Box hidden={tab!=='record'}><ContactRecordForm key={`${key}:${retry}`} {...{workspace,actorId,query,token,base,t,draftCache,language}} active={tab==='record'} onPending={setContactPending} onBusy={setBusy} onRefresh={refresh} onSaved={result=>{draftCache.current=null;setTab('history');updated(result);}} /></Box>
                <Box hidden={tab!=='history'}>{workspace.can_view_history?<ContactHistory key={key} {...{caseId,query,token,base,t,language}} zone={workspace.timezone} epoch={retry} active={tab==='history'} />:<Alert severity="info">{t('contact.noHistoryPermission')}</Alert>}</Box>
                <Box hidden={tab!=='assignment'}><CaseAssignment key={`${key}:${retry}`} revision={data.revision} {...{caseId,actorId,query,token,base,t}} onRefresh={refresh} onUpdated={updated} /></Box>
            </Stack>}
        </DialogContent>
        <DialogActions><Button onClick={onClose} disabled={busy}>{t('overview.close')}</Button></DialogActions>
    </Dialog>;
}
