import {followupSituation} from '@/constants/caseComparison.mjs';
import ReasonUpdate from './ReasonUpdate';
import AttendanceOutcome from '@/components/clients/AttendanceOutcome';
import PendingReplies from './PendingReplies';
import CaseReopen from './CaseReopen';
import SourceFreshness from './SourceFreshness';
import useSourceFreshness from '@/hooks/useSourceFreshness';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import PurchaseReview from './PurchaseReview';
import CaseResolution from './CaseResolution';
import CaseComparison from './CaseComparison';
import CaseClosure from './CaseClosure';
import CaseAssignment from './CaseAssignment';
import ContactRecordForm from './ContactRecordForm';
import ContactHistory,{actualTime} from './ContactHistory';
import {useEffect,useRef,useState} from 'react';
import axios from 'axios';
import {Accordion,AccordionDetails,AccordionSummary,Alert,Box,Button,Chip,Dialog,DialogActions,DialogContent,DialogTitle,LinearProgress,Paper,Stack,Tab,Tabs,Typography,useMediaQuery} from '@mui/material';
import {displayAmount,displayDate} from '@/constants/clientOverview.mjs';
import {caseScopeQuery,contactTime} from '@/constants/clientFollowup.mjs';
import {contactLinks} from '@/constants/contactWorkspace.mjs';
import {ContactRestriction} from './ClientFollowup';

function Fact({label,children}) {return <Box><Typography variant="caption" color="text.secondary">{label}</Typography><Typography component="div" sx={{overflowWrap:'anywhere'}}>{children || '—'}</Typography></Box>;}
function Evidence({workspace,t,language,history}) {
    const [tab,setTab]=useState(workspace.can_view_history?'contacts':'purchases'),data=workspace.current || {purchases:[],attendance:[],currency:null};
    return <Stack spacing={1.5}>

        <Typography variant="body2" color="text.secondary">{t('simple.historyScope')}</Typography>
        <Tabs value={tab} onChange={(_,value)=>setTab(value)} variant="scrollable" scrollButtons="auto" aria-label={t('comparison.evidenceTitle')}>
            {workspace.can_view_history && <Tab value="contacts" label={t('contact.history')} />}<Tab value="purchases" label={t('contact.purchases')} /><Tab value="attendance" label={t('contact.attendance')} />
        </Tabs>
        <Box sx={{minHeight:180}}>
            {tab==='contacts'?history:tab==='purchases'?<Stack spacing={1}>{data.purchases.length?data.purchases.map(item=><Paper variant="outlined" key={item.id} sx={{p:1.5}}>
                <Typography fontWeight={600}>{item.service}</Typography><Typography variant="body2">{displayDate(item.date,language)}</Typography>
                <Typography variant="caption" color="text.secondary">{t('overview.activation')}: {displayDate(item.activation_date,language)} · {t('overview.expiry')}: {displayDate(item.expiration_date,language)}</Typography>
                {workspace.can_view_money && <Typography variant="body2">{displayAmount(item.amount,data.currency,language,true)}</Typography>}
            </Paper>):<Typography color="text.secondary">{t('overview.noPurchase')}</Typography>}</Stack>:
                <Stack spacing={1}>{data.attendance.length?data.attendance.map(item=><Paper variant="outlined" key={item.id} sx={{p:1.5}}>
                    <Typography variant="body2">{displayDate(item.date,language)} · {item.time || '—'}</Typography><AttendanceOutcome outcome={item.outcome} t={t} /><Typography>{item.service || '—'}</Typography><Typography variant="caption" color="text.secondary">{item.studio}</Typography>
                </Paper>):<Typography color="text.secondary">{t('contact.noAttendance')}</Typography>}</Stack>}
        </Box>
    </Stack>;
}
export default function ReadOnlyCaseDialog({caseId,open,onClose,scope,context,token,base,t,language,actorId,onUpdated,onExited,capabilities={}}) {
    const [payload,setPayload]=useState(null),[error,setError]=useState(null),[retry,setRetry]=useState(0),[tab,setTab]=useState('situation'),[busy,setBusy]=useState(false);
    const [reasonPending,setReasonPending]=useState(false),[replyPending,setReplyPending]=useState(false),[closureReview,setClosureReview]=useState(null),[closurePending,setClosurePending]=useState(false),[contactPending,setContactPending]=useState(false),[reviewPending,setReviewPending]=useState(false),[assignmentPending,setAssignmentPending]=useState(false),[reopenPending,setReopenPending]=useState(false);
    const [recordOpen,setRecordOpen]=useState(false),[reviewOpen,setReviewOpen]=useState(false),[finishRequest,setFinishRequest]=useState(0),[comparisonOpen,setComparisonOpen]=useState(false),[assignmentOpen,setAssignmentOpen]=useState(false);
    const reasonDraftCache=useRef(null),replyDraftCache=useRef(null),body=useRef(null),reopenDraftCache=useRef(null),draftCache=useRef(null),closureDraftCache=useRef(null),reviewDraftCache=useRef(null),assignmentDraftCache=useRef(null),mobile=useMediaQuery('(max-width:599px)');
    const query=caseScopeQuery(scope),key=JSON.stringify([caseId,query,context,token]);
    const workspace=open && payload?.key===key?payload.data:null,data=workspace?.case;
    const situation=followupSituation(workspace);
    const freshness=useSourceFreshness({enabled:open,base,token,query,baseline:workspace?.freshness});
    const failure=open && error?.key===key?error.status:null;
    useEffect(()=>{reasonDraftCache.current=null;setReasonPending(false);replyDraftCache.current=null;setReplyPending(false);setTab('situation');setBusy(false);setReopenPending(false);reopenDraftCache.current=null;setClosureReview(null);setClosurePending(false);setContactPending(false);setReviewPending(false);setAssignmentPending(false);setRecordOpen(false);setReviewOpen(false);setFinishRequest(0);setComparisonOpen(false);setAssignmentOpen(false);draftCache.current=null;closureDraftCache.current=null;reviewDraftCache.current=null;assignmentDraftCache.current=null;},[open,key]);
    useEffect(()=>{
        if(!open || !caseId || !token)return;
        let active=true;const controller=new AbortController();setError(null);setPayload(null);
        axios.get(`${base}/api/crm/cases/${caseId}/contact-context/?${query}`,{headers:{Authorization:`Token ${token}`},signal:controller.signal})
            .then(response=>{if(active)setPayload({key,data:response.data});})
            .catch(err=>{if(active && !axios.isCancel(err))setError({key,status:err.response?.status || 500});});
        return ()=>{active=false;controller.abort();};
    },[open,caseId,token,base,query,key,retry]);
    useEffect(()=>{if(closurePending || reviewPending)setReviewOpen(true);if(contactPending)setRecordOpen(true);},[closurePending,reviewPending,contactPending]);
    const refresh=()=>{setClosureReview(null);setRetry(n=>n+1);};
    const updated=result=>{refresh();onUpdated?.(result);};
    const saved=result=>{draftCache.current=null;closureDraftCache.current=null;reviewDraftCache.current=null;setRecordOpen(false);setReviewOpen(false);setFinishRequest(0);updated(result);};
    const links=workspace?contactLinks(workspace.phone,workspace.email):{};
    const canAssign=!data?.shared_mode && data?.status!=='closed' && (capabilities?.can_assign_followup_cases || !data?.assigned_to && capabilities?.can_claim_followup_cases && capabilities?.can_contact_clients);
    const pending=reasonPending || replyPending || reopenPending || closurePending || contactPending || reviewPending || assignmentPending;
    const switchTab=value=>{setTab(value);if(body.current)body.current.scrollTop=0;};
    return <Dialog TransitionProps={{onExited}} open={open} onClose={()=>{if(!busy)onClose();}} fullWidth maxWidth="md" fullScreen={mobile} aria-labelledby="followup-summary-title">
        <DialogTitle id="followup-summary-title" sx={{overflowWrap:'anywhere'}}>{data?.client.name || t('crm.summaryTitle')}</DialogTitle>
        {workspace && <Tabs value={tab} onChange={(_,value)=>{if(!busy)switchTab(value);}} variant="fullWidth" aria-label={t('crm.summaryTitle')}>
            <Tab value="situation" label={t('simple.followup')} disabled={busy} /><Tab value="history" label={t('simple.history')} disabled={busy} />
        </Tabs>}
        <DialogContent dividers ref={body} sx={{minHeight:320}}>
            {failure?<Alert severity="error" action={<Button onClick={refresh}>{t('overview.retry')}</Button>}>{t([403,404].includes(failure)?'crm.notFound':'crm.loadError')}</Alert>:!workspace?<LinearProgress aria-label={t('crm.loading')} />:<>
                <SourceFreshness state={freshness} onUpdate={refresh} blocked={busy || pending} {...{t,language}} zone={workspace.timezone} />
                <Box hidden={tab!=='situation'}><Stack spacing={2}>
                    <ContactRestriction active={data.restriction_active} t={t} />
                    {workspace.closure_evidence?.needs_review && <Alert severity="warning">{t(`fresh.closure.${workspace.closure_evidence.state}`)}</Alert>}
                    {data.status==='closed' && <>
                        <Alert severity="success">{t('close.caseClosed')} {t(`crm.closure.${data.closure_outcome}`)}</Alert>
                        <Typography variant="body2">{t('done.closedAt')}: {actualTime(data.closed_at,workspace.timezone,language)} · {t('done.closedBy')}: {workspace.completion?.closed_by?.name || '—'}</Typography>
                        {workspace.completion?.note && <Fact label={t('done.note')}>{workspace.completion.note}</Fact>}
                    </>}
                        {capabilities.can_reopen_followup_cases && workspace.reopening && <CaseReopen key={`reopen:${key}:${retry}`} {...{workspace,actorId,query,token,base,t}} draftCache={reopenDraftCache} blocked={freshness.changed || reasonPending || replyPending} onPending={setReopenPending} onBusy={setBusy} onRefresh={refresh} onSaved={result=>{reopenDraftCache.current=null;saved(result);}} />}
                    {workspace.owner_eligible===false && <Alert severity="warning">{t('crm.assign.ownerIneligible')}</Alert>}
                    <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap"><Chip size="small" label={t(`crm.status.${data.status}`)} /><Typography variant="body2" color="text.secondary">{data.responsible_studio.name}{!data.shared_mode?` · ${data.assigned_to?.name || t('crm.unassigned')}`:''}</Typography></Stack>
                    <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:'1fr 1fr'},gap:2}}>
                        <Fact label={t('crm.reason')}>{data.followup_reason || data.primary_reason?t(`crm.reason.${data.followup_reason || data.primary_reason}`):t('simple.unavailable')}</Fact>
                        <Fact label={t(situation.label)}>{t(situation.value)}</Fact>
                        {data.status==='open' && <Fact label={t('crm.nextContact')}>{data.next_contact?`${displayDate(data.next_contact.date,language)}${contactTime(data.next_contact.time)?` · ${contactTime(data.next_contact.time)}`:''}`:t('crm.notScheduled')}</Fact>}
                        {workspace.current?.latest_attendance && <Fact label={t('simple.lastAttendance')}>{displayDate(workspace.current.latest_attendance,language)}</Fact>}
                        {workspace.phone && <Fact label={t('contact.phone')}>{workspace.phone}</Fact>}{workspace.email && <Fact label={t('contact.email')}>{workspace.email}</Fact>}
                    </Box>
                    {workspace.opening_note && <Typography variant="body2" sx={{whiteSpace:'pre-wrap'}}>{workspace.opening_note}</Typography>}
                    {data.status==='awaiting_confirmation' && <Alert severity={workspace.purchase_review?.due?'warning':'info'} action={<Button disabled={busy || contactPending || assignmentPending} onClick={()=>{setFinishRequest(0);setReviewOpen(true);}}>{t('simple.reviewPurchase')}</Button>}>{t('simple.paused')} {data.review_date && `${t('simple.reviewOn')} ${displayDate(data.review_date,language)}`}</Alert>}
                    {data.status==='open' && (workspace.resolution?.state==='supported' || workspace.resolution?.state==='needs_review' && workspace.resolution?.evidence?.length>0) && <Alert severity={workspace.resolution.state==='supported'?'info':'warning'} action={<Button disabled={busy || contactPending || assignmentPending} onClick={()=>{setFinishRequest(0);setReviewOpen(true);}}>{t('simple.reviewPurchase')}</Button>}>{t(workspace.resolution.state==='supported'?'resolution.state.supported':'fresh.purchaseReview')}</Alert>}
                    <ReasonUpdate key={`reason:${key}:${retry}`} {...{workspace,actorId,query,token,base,t}} draftCache={reasonDraftCache}
                        blocked={busy || contactPending || reviewPending || closurePending || assignmentPending || reopenPending || replyPending || freshness.changed}
                        onPending={setReasonPending} onBusy={setBusy} onRefresh={refresh} onSaved={saved} />
                    <PendingReplies key={`reply:${key}:${retry}`} {...{workspace,actorId,query,token,base,t,language}} draftCache={replyDraftCache}
                        blocked={busy || reasonPending || contactPending || reviewPending || closurePending || assignmentPending || reopenPending || freshness.changed}
                        onPending={setReplyPending} onBusy={setBusy} onRefresh={refresh} onSaved={saved} />
                    <Stack direction="row" gap={1} flexWrap="wrap">
                        {workspace.permissions.can_record && <Button variant="contained" disabled={busy || reasonPending || replyPending || reviewPending || closurePending || assignmentPending} onClick={()=>setRecordOpen(value=>!value)}>{t(recordOpen?'simple.hideForm':workspace.permissions.can_outbound?'contact.record':'simple.recordIncoming')}</Button>}
                        {links.tel && workspace.permissions.can_outbound && <Button component="a" href={links.tel}>{t('contact.call')}</Button>}
                        {links.whatsapp && workspace.permissions.can_outbound && <Button component="a" href={links.whatsapp} target="_blank" rel="noopener noreferrer">{t('contact.whatsapp')}</Button>}
                        {links.email && workspace.permissions.can_outbound && <Button component="a" href={links.email}>{t('contact.emailAction')}</Button>}
                        {workspace.closure.can_close && <Button disabled={busy || pending} onClick={()=>{setReviewOpen(true);setFinishRequest(n=>n+1);}}>{t('simple.finish')}</Button>}
                    </Stack>
                    <Box hidden={!recordOpen}><ContactRecordForm key={`record:${key}:${retry}`} {...{workspace,actorId,query,token,base,t,draftCache,language}} blocked={reasonPending || freshness.changed || assignmentPending || replyPending || reviewPending || closurePending || reopenPending} active={tab==='situation' && recordOpen} onPending={setContactPending} onBusy={setBusy} onRefresh={refresh} onSaved={saved} /></Box>
                    {canAssign && <Accordion expanded={assignmentOpen} onChange={(_,value)=>{if(!busy && !pending)setAssignmentOpen(value);}} disableGutters elevation={0}>
                        <AccordionSummary expandIcon={<ExpandMoreIcon />}><Typography variant="body2">{t('contact.assignment')}</Typography></AccordionSummary>
                        <AccordionDetails>{assignmentOpen && <CaseAssignment key={`assign:${key}:${retry}`} draftCache={assignmentDraftCache} blocked={freshness.changed || reasonPending || replyPending || contactPending || reviewPending || closurePending} onBusy={setBusy} onPending={setAssignmentPending} revision={data.revision} {...{caseId,actorId,query,token,base,t}} onRefresh={refresh} onUpdated={result=>{assignmentDraftCache.current=null;setAssignmentOpen(false);updated(result);}} />}</AccordionDetails>
                    </Accordion>}
                </Stack></Box>
                <Box hidden={tab!=='history'}><Stack spacing={2}>
                    <Evidence key={key} {...{workspace,t,language}} history={<ContactHistory key={key} {...{caseId,query,token,base,t,language}} zone={workspace.timezone} epoch={retry} active={tab==='history'} />} />
                    <Accordion expanded={comparisonOpen} onChange={(_,value)=>setComparisonOpen(value)} disableGutters elevation={0}>
                        <AccordionSummary expandIcon={<ExpandMoreIcon />}><Typography>{t('simple.details')}</Typography></AccordionSummary>
                        <AccordionDetails>{comparisonOpen && <CaseComparison {...{workspace,t,language}} />}</AccordionDetails>
                    </Accordion>
                </Stack></Box>
                <Dialog open={reviewOpen} keepMounted onClose={()=>{if(!busy){setReviewOpen(false);setFinishRequest(0);}}} fullWidth maxWidth="sm" fullScreen={mobile} aria-labelledby="purchase-review-title">
                    <DialogTitle id="purchase-review-title">{t(finishRequest?'simple.finish':'simple.reviewPurchase')}</DialogTitle>
                    <DialogContent dividers><Stack spacing={2}>
                        <SourceFreshness state={freshness} onUpdate={refresh} blocked={busy || pending} {...{t,language}} compact />
                        <Box hidden={Boolean(finishRequest)}><Stack spacing={2}><PurchaseReview key={`review:${key}:${retry}`} {...{workspace,actorId,query,token,base,t,language}} draftCache={reviewDraftCache} blocked={busy || reasonPending || replyPending || contactPending || closurePending || assignmentPending || freshness.changed} onPending={setReviewPending} onBusy={setBusy} onRefresh={refresh} onSaved={saved} />
                        <CaseResolution {...{workspace,t,language}} blocked={busy || pending || freshness.changed} onReview={selection=>setClosureReview({...selection,nonce:Date.now()})} />
                        </Stack></Box>
                        <CaseClosure key={`close:${key}:${retry}`} {...{workspace,actorId,query,token,base,t,language,finishRequest}} draftCache={closureDraftCache} blocked={reasonPending || replyPending || reviewPending || contactPending || assignmentPending || freshness.changed} reviewSelection={closureReview} onPending={setClosurePending} onBusy={setBusy} onRefresh={refresh} onSaved={saved} />
                    </Stack></DialogContent>
                    <DialogActions><Button disabled={busy} onClick={()=>{setReviewOpen(false);setFinishRequest(0);}}>{t('overview.close')}</Button></DialogActions>
                </Dialog>
            </>}
        </DialogContent>
        <DialogActions><Button onClick={onClose} disabled={busy}>{t('overview.close')}</Button></DialogActions>
    </Dialog>;
}
