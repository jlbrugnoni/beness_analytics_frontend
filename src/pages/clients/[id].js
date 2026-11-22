import AttendanceOutcome from '@/components/clients/AttendanceOutcome';
import ContactHistory from '@/components/clients/ContactHistory';
import ClientCaseHistory from '@/components/clients/ClientCaseHistory';
import ClientFollowup from '@/components/clients/ClientFollowup';
import ReadOnlyCaseDialog from '@/components/clients/ReadOnlyCaseDialog';
import {ContactRestriction} from '@/components/clients/ClientFollowup';
import Head from 'next/head';
import {useRouter} from 'next/router';
import {useEffect, useMemo, useRef, useState} from 'react';
import axios from 'axios';
import {Alert,Box,Button,Chip,Collapse,IconButton,LinearProgress,MenuItem,Paper,Stack,Tab,Table,TableBody,TableCell,TableContainer,TableHead,TablePagination,TableRow,Tabs,TextField,Typography,useMediaQuery} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import MainPage from '@/pages/mainPage';
import useFetchToken from '@/components/useFetchUserId';
import useAccess from '@/hooks/useAccess';
import useI18n from '@/hooks/useI18n';
import {categoryColor,displayAmount,displayDate,displayMonth,lastCompletedMonth,locationOptions,moveMonth,validMonth} from '@/constants/clientOverview.mjs';
import {showClientDiagnostics,visibleClientWarnings} from '@/constants/clientNotices.mjs';
import {PROFILE_PERIODS,profileFilters,profileReturn,membershipValidity} from '@/constants/clientProfile.mjs';
const formatNumber=value=>Number(value || 0).toLocaleString();
const formatPercent=value=>`${Number(value || 0).toLocaleString(undefined,{maximumFractionDigits:1})}%`;
const formatMoney=value=>value==null?'—':Number(value).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
const formatDate=value=>value || '—';
const statusLabel = (status, t) => {
    const labels = {
        retained: "retention.status.retained",
        new: "retention.status.new",
        reactivated: "retention.status.reactivated",
        not_renewed: "retention.status.notRenewed",
    };
    return status ? t(labels[status], status) : "N/A";
};


const healthLabel = (label, t) => t(`clients.health.${label.key}`, label.key);
const healthRule = (label, t) => t(`clients.healthRule.${label.rule}`, label.rule);


const healthChipColor = (key) => ({
    high_value_at_risk: "error",
    membership_expired: "warning",
    recently_inactive: "warning",
    member_not_attending: "warning",
    active_consistent: "success",
    reactivated: "success",
    new_client: "info",
    frequent_no_shows: "error",
    frequent_late_cancels: "error",
}[key] || "default");


function MetricCard({ label, value }) {
    return (
        <Paper variant="outlined" style={{ padding: "14px", minHeight: "76px" }}>
            <div style={{ color: "#666", fontSize: "13px", marginBottom: "7px" }}>{label}</div>
            <div style={{
                fontSize: "20px",
                fontWeight: 700,
                overflowWrap: "anywhere",
                lineHeight: 1.25,
            }}>
                {value}
            </div>
        </Paper>
    );
}


function SummaryPanel({ title, summary, continuity, t, canViewMoney }) {
    if (!summary) return null;
    const cards = [
        [t("clients.visits"), formatNumber(summary.attended_visits)],
        [t("clients.activeWeeks"), formatNumber(summary.active_weeks)],
        [t("clients.regularity8Weeks"), formatPercent(summary.regularity_8_weeks)],
        [
            t("clients.avgVisitsActiveWeek8"),
            formatNumber(summary.average_visits_per_active_week_8),
        ],
        [t("clients.currentStreak"), formatNumber(summary.current_attendance_streak)],
        [t("clients.longestStreak"), formatNumber(summary.longest_attendance_streak)],
        [t("clients.inactiveWeeks"), formatNumber(summary.consecutive_inactive_weeks)],
        [t("clients.membershipMonths"), formatNumber(summary.membership_months)],
        [t("clients.attendanceRate"), formatPercent(summary.attendance_rate)],
        [t("clients.noShowRate"), formatPercent(summary.no_show_rate)],
        [t("clients.lateCancelRate"), formatPercent(summary.late_cancel_rate)],
        [t("clients.noShows"), formatNumber(summary.no_shows)],
        [t("clients.lateCancels"), formatNumber(summary.late_cancels)],
        ...(canViewMoney ? [[t("clients.totalSpending"), formatMoney(summary.total_spending, "—")]] : []),
    ];
    const continuityCards = continuity ? [
        [t("clients.totalMembershipMonths"), formatNumber(continuity.total_membership_months)],
        [t("clients.currentMembershipStreak"), formatNumber(continuity.current_membership_streak_months)],
        [t("clients.renewals"), formatNumber(continuity.renewal_count)],
        [t("clients.reactivations"), formatNumber(continuity.reactivation_count)],
        [t("clients.notRenewedEvents"), formatNumber(continuity.not_renewed_count)],
        [t("clients.longestMembershipGap"), formatNumber(continuity.longest_membership_gap_months)],
    ] : [];
    const dates = [
        [t("clients.clientSince"), summary.client_since],
        [t("clients.firstVisit"), summary.first_visit_date],
        [t("clients.lastVisit"), summary.last_visit_date],
        [t("clients.firstPurchase"), summary.first_purchase_date],
        [t("clients.lastPurchase"), summary.last_purchase_date],
    ];
    return (
        <Paper style={{ padding: "18px", display: "grid", gap: "16px" }}>
            <h2 style={{ margin: 0 }}>{title}</h2>
            {summary.health_labels?.length>0 && <Stack direction="row" flexWrap="wrap" gap={1}>
                {summary.health_labels.map(label=><Chip key={label.key} size="small" color={healthChipColor(label.key)} label={healthLabel(label,t)} title={healthRule(label,t)} />)}
            </Stack>}
            <div style={{
                display: "grid",
                gap: "10px",
                gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
            }}>
                {cards.map(([label, value]) => (
                    <MetricCard key={label} label={label} value={value} />
                ))}
                {continuityCards.map(([label, value]) => (
                    <MetricCard key={label} label={label} value={value} />
                ))}
            </div>
            <div style={{
                display: "grid",
                gap: "12px",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            }}>
                {dates.map(([label, value]) => (
                    <div key={label}>
                        <div style={{ color: "#666", fontSize: "13px" }}>{label}</div>
                        <strong>{formatDate(value)}</strong>
                    </div>
                ))}
            </div>
        </Paper>
    );
}



function useScopedPayload(url,token,context,enabled) {
    const [payload,setPayload]=useState(null),[error,setError]=useState(null),[retry,setRetry]=useState(0);
    const key=JSON.stringify([url,context]);
    useEffect(()=>{
        if(!enabled || !token) return;
        const controller=new AbortController();let active=true;setError(null);
        axios.get(url,{headers:{Authorization:`Token ${token}`},signal:controller.signal})
            .then(response=>{if(active)setPayload({key,data:response.data});})
            .catch(err=>{if(active && !axios.isCancel(err))setError({key,status:err.response?.status || 500});});
        return ()=>{active=false;controller.abort();};
    },[url,token,key,enabled,retry]);
    return {data:enabled && payload?.key===key?payload.data:null,error:enabled && error?.key===key?error.status:null,retry:()=>setRetry(n=>n+1)};
}

function ProfileHistory({clientId,token,base,scope,context,enabled,canViewMoney,canViewInteractions,canViewCases,onOpenCase,epoch,type,onTypeChange,t,language}) {
    const [page,setPage]=useState(0),[size,setSize]=useState(10);
    const mobile=useMediaQuery('(max-width:899px)');
    const historyRef=useRef(null);
    const [historyHeight,setHistoryHeight]=useState(0);
    const changeTab=(_,value)=>{
        // Keep the document from collapsing while the next history loads.
        setHistoryHeight(height=>Math.max(height,historyRef.current?.getBoundingClientRect().height || 0));
        onTypeChange(value);setPage(0);
    };
    const params=new URLSearchParams({type,page:String(page+1),page_size:String(size),site:scope.site,studio:scope.studio});
    const {data,error,retry}=useScopedPayload(`${base}/api/data/analytics/clients/${clientId}/history/?${params}`,token,context,enabled && type!=='interactions');
    const rows=data?.results || [];
    const outcome=row=>row.outcome?t(`clients.history.${{attended:'attended',no_show:'noShow',late_cancel:'lateCancel'}[row.outcome]}`):row.status?statusLabel(row.status,t):row.track_retention?t('clients.history.tracked'):'';
    const detail=row=>row.type==='attendance' ? row.pricing_option || t('overview.unknownService') : row.type==='purchase' ? row.item || row.service || '—' : row.service || '—';
    const amount=row=>displayAmount(row.amount ?? row.revenue,null,language,canViewMoney);
    return <Paper ref={historyRef} variant="outlined" sx={{overflow:'hidden',minHeight:historyHeight,overflowAnchor:'none'}}>
        <Box sx={{p:2,pb:0}}><Typography variant="h6">{t('clients.history.title')}</Typography><Typography variant="body2" color="text.secondary">{t('profile.historyHelp')}</Typography></Box>
        <Tabs value={type} onChange={changeTab} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile aria-label={t('clients.history.title')}>
            {['attendance','purchases','membership','timeline',...(canViewInteractions || canViewCases?['interactions']:[])].map(value=><Tab key={value} value={value} label={t(value==='interactions'?(canViewInteractions?'contact.history':'profile.caseHistory'):`clients.history.${value}`)} />)}
        </Tabs>
        {type==='interactions' && <Stack spacing={3} sx={{p:2}}>{canViewInteractions && <ContactHistory key={`${context}:${clientId}`} {...{clientId,base,token,t,language}} epoch={epoch} query={new URLSearchParams({site:scope.site,studio:scope.studio}).toString()} active={enabled && type==='interactions'} />}
            {canViewCases && <ClientCaseHistory {...{clientId,scope,base,token,t,language}} context={`${context}:${epoch}`} onOpen={onOpenCase} />}
        </Stack>}
        <Box hidden={type==='interactions'}>
        {error?<Alert severity="error" action={<Button onClick={retry}>{t('overview.retry')}</Button>}>{t('clients.history.loadError')}</Alert>:!data?<LinearProgress aria-label={t('common.loading')} />:null}
        {data && !rows.length && <Typography sx={{p:3}}>{t('common.noRecordsFound')}</Typography>}
        {mobile ? <Stack spacing={1} sx={{p:1.5}}>{rows.map(row=><Paper key={`${row.type}-${row.id}`} variant="outlined" sx={{p:1.5}}>
            <Stack direction="row" justifyContent="space-between" gap={1}><Typography fontWeight={600}>{displayDate(row.date,language)} {row.time || ''}</Typography>{row.type==='attendance'?<AttendanceOutcome outcome={row.outcome} t={t} />:<Typography variant="body2">{outcome(row)}</Typography>}</Stack>
            <Typography sx={{overflowWrap:'anywhere'}}>{detail(row)}</Typography><Typography variant="body2" color="text.secondary">{row.studio || t('common.unknown')}{row.staff?` · ${row.staff}`:''}</Typography>
            {row.activation_date && <Typography variant="body2">{t('clients.activationDate')}: {displayDate(row.activation_date,language)} · {t('clients.expirationDate')}: {displayDate(row.expiration_date,language)}</Typography>}
            {type==='timeline' && <Chip size="small" label={t(`clients.history.${{attendance:'attendance',purchase:'purchases',membership:'membership'}[row.type]}`)} />}
            {canViewMoney && <Typography>{t('clients.history.amount')}: {amount(row)}</Typography>}
        </Paper>)}</Stack> : rows.length>0 && <TableContainer><Table size="small">
            <TableHead><TableRow><TableCell>{t('common.date')}</TableCell>{type==='timeline' && <TableCell>{t('common.type')}</TableCell>}<TableCell>{t('clients.history.detail')}</TableCell><TableCell>{t('common.studio')}</TableCell><TableCell>{t('clients.history.result')}</TableCell>{canViewMoney && <TableCell align="right">{t('clients.history.amount')}</TableCell>}</TableRow></TableHead>
            <TableBody>{rows.map(row=><TableRow key={`${row.type}-${row.id}`}>
                <TableCell sx={{whiteSpace:'nowrap'}}>{displayDate(row.date,language)}<Typography variant="caption" display="block">{row.time}</Typography></TableCell>
                {type==='timeline' && <TableCell>{t(`clients.history.${{attendance:'attendance',purchase:'purchases',membership:'membership'}[row.type]}`)}</TableCell>}
                <TableCell><Typography variant="body2">{detail(row)}</Typography>{row.staff && <Typography variant="caption">{row.staff}</Typography>}{row.activation_date && <Typography variant="caption" display="block">{t('clients.activationDate')}: {displayDate(row.activation_date,language)} · {t('clients.expirationDate')}: {displayDate(row.expiration_date,language)}</Typography>}</TableCell>
                <TableCell>{row.studio || t('common.unknown')}</TableCell><TableCell>{row.type==='attendance'?<AttendanceOutcome outcome={row.outcome} t={t} />:outcome(row)}</TableCell>{canViewMoney && <TableCell align="right">{amount(row)}</TableCell>}
            </TableRow>)}</TableBody>
        </Table></TableContainer>}
        {data && <TablePagination component="div" count={data.count} page={Math.max(0,data.page-1)} rowsPerPage={size} rowsPerPageOptions={[10,25,50,100]}
            onPageChange={(_,value)=>setPage(value)} onRowsPerPageChange={event=>{setSize(Number(event.target.value));setPage(0);}}
            labelRowsPerPage={t('overview.rowsPerPage')} labelDisplayedRows={({from,to,count})=>`${from}–${to} / ${count}`}
            sx={{'& .MuiTablePagination-toolbar':{flexWrap:'wrap',px:1},'& .MuiTablePagination-spacer':{display:{xs:'none',sm:'block'}}}} />}
        </Box>
    </Paper>;
}

export default function ClientProfile() {
    const router=useRouter(),token=useFetchToken(),access=useAccess();
    const {t,language}=useI18n();const base=process.env.NEXT_PUBLIC_BACKEND_URL;
    const [fallback]=useState(lastCompletedMonth),[monthInput,setMonthInput]=useState(fallback),[metricsOpen,setMetricsOpen]=useState(false),[historyOpen,setHistoryOpen]=useState(false),[followupCase,setFollowupCase]=useState(null),[historyEpoch,setHistoryEpoch]=useState(0),[historyType,setHistoryType]=useState('attendance');
    const query=router.asPath?.split('?')[1] || '';
    const view=useMemo(()=>profileFilters(query,access,fallback),[query,access,fallback]);
    const canView=Boolean(access.capabilities?.can_view_client_profiles),canViewMoney=Boolean(access.capabilities?.can_view_money);
    const context=JSON.stringify([access.user?.id,access.location_scope,access.capabilities]);
    const hasLocations=Boolean(access.location_scope?.has_global_access || access.location_scope?.explicit_site_ids?.length || access.location_scope?.selected_studio_ids?.length);
    const enabled=Boolean(router.isReady && token && canView && hasLocations);
    const params=new URLSearchParams(view),clientId=router.query.id;
    const {data:profile,error,retry}=useScopedPayload(`${base}/api/data/analytics/clients/${clientId}/?${params}`,token,context,enabled && Boolean(clientId));
    const options=locationOptions(access),studios=view.site?options.studios.filter(s=>String(s.site_id)===view.site):options.studios;
    const returnTo=profileReturn(new URLSearchParams(query).get('return_to'));
    useEffect(()=>setMonthInput(view.month),[view.month]);
    useEffect(()=>{
        if(!enabled) return;
        const current=new URLSearchParams(query);
        if(['period','month','site','studio'].some(key=>(current.get(key)||'')!==view[key])) {
            router.replace({pathname:'/clients/[id]',query:{id:clientId,...view,return_to:returnTo}},undefined,{shallow:true,scroll:false});
        }
    },[enabled,query,view,clientId,returnTo,router]);
    const commit=patch=>router.push({pathname:'/clients/[id]',query:{id:clientId,...view,...patch,return_to:returnTo}},undefined,{shallow:true,scroll:false});
    const diagnostics=showClientDiagnostics();
    const monthly=profile?.monthly_detail,current=profile?.current_situation?.detail,membership=monthly?.membership?.source_purchase,latest=profile?.current_membership;
    const currentMembership=current?.membership?.source_purchase || current?.membership?.latest_purchase_in_month;
    const trialHistory=current?.trial_history || current?.trial;
    const validity=membershipValidity(currentMembership,profile?.current_situation?.as_of_date);
    const profileContext=JSON.stringify([clientId,context,view.site,view.studio]);
    const shownFollowup=followupCase?.context===profileContext?followupCase:null;
    useEffect(()=>{setHistoryOpen(false);setMetricsOpen(false);setFollowupCase(null);setHistoryType('attendance');},[profileContext]);
    const warnings=visibleClientWarnings(monthly?.evidence_warnings,diagnostics);
    const periodLabel=value=>t(value==='lifetime'?'common.lifetime':`clients.period.${{month:'month',last_3_months:'last3',last_6_months:'last6',last_12_months:'last12'}[value]}`);
    return <MainPage><Head><title>{profile?.client.name || t('clients.title')} | Beness Analytics</title></Head>
        <Box sx={{p:{xs:1.5,sm:3},maxWidth:1600,mx:'auto',boxSizing:'border-box',width:'100%'}}><Stack spacing={2}>
            <Box><Button startIcon={<ArrowBackIcon />} onClick={()=>router.push(returnTo)}>{t(returnTo.startsWith('/dashboard/top-clients')?'clients.backToTopClients':returnTo.startsWith('/clients/directory')?'clients.backToDirectory':'overview.backOverview')}</Button></Box>
            <Box><Typography component="h1" variant="h4" fontWeight={700}>{profile?.client.name || t('clients.title')}</Typography>{profile && <Typography color="text.secondary" sx={{overflowWrap:'anywhere'}}>{profile.client.site} · {profile.client.mindbody_id || '—'}<br />{[profile.client.email,profile.client.phone].filter(Boolean).join(' · ') || t('clients.contactUnavailable')}</Typography>}</Box>
            <ContactRestriction active={profile?.contact_restriction_active} t={t} />
            <Paper variant="outlined" sx={{p:2,display:'grid',gap:1.5,gridTemplateColumns:{xs:'1fr',md:options.sites.length>1?'1fr 1fr':'1fr'}}}>
                {options.sites.length>1 && <TextField select size="small" label={t('overview.site')} value={view.site} onChange={event=>commit({site:event.target.value,studio:''})}><MenuItem value="">{t('overview.allSites')}</MenuItem>{options.sites.map(site=><MenuItem key={site.id} value={String(site.id)}>{site.name}</MenuItem>)}</TextField>}
                <TextField select size="small" label={t('overview.studio')} disabled={options.studios.length===1} value={view.studio} onChange={event=>commit({studio:event.target.value})}>{options.studios.length!==1 && <MenuItem value="">{t('overview.allStudios')}</MenuItem>}{studios.map(studio=><MenuItem key={studio.id} value={String(studio.id)}>{studio.name}</MenuItem>)}</TextField>

            </Paper>
            {!canView && access.location_scope && <Alert severity="error">{t('overview.accessError')}</Alert>}
            {canView && !hasLocations && access.location_scope && <Alert severity="info">{t('overview.noScope')}</Alert>}
            {error && <Alert severity="error" action={<Button onClick={retry}>{t('overview.retry')}</Button>}>{t(error===404?'profile.notFound':error===403?'overview.accessError':'clients.profileLoadError')}</Alert>}
            {enabled && !profile && !error && <LinearProgress aria-label={t('common.loading')} />}
            {profile && <>
                {diagnostics && historyOpen && !profile.metrics_available && <Alert severity="info">{t('profile.noMetrics')}</Alert>}
                <Paper variant="outlined" sx={{p:2}}><Stack spacing={1.5}>
                    <Typography variant="h6">{t('profile.currentSituation')} · {displayDate(profile.current_situation?.as_of_date,language)}</Typography>
                    <Typography variant="body2" color="text.secondary">{t('profile.currentHelp')}</Typography>
                    {current && <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1}><Typography variant="body2" color="text.secondary">{t('profile.currentCategory')}:</Typography><Chip color={categoryColor(current.category)} label={t(`overview.category.${current.category}`)} /></Stack>}
                    {current?.membership_status==='not_renewed' && <Typography>{t('overview.notRenewedActivity')}: {t(`overview.activity.${current.membership.not_renewed_activity.status || 'unknown'}`)}</Typography>}
                    {currentMembership && <Box><Stack direction="row" alignItems="center" flexWrap="wrap" gap={1}><Typography fontWeight={600}>{currentMembership.service}</Typography><Chip size="small" variant="outlined" color={validity==='active'?'success':validity==='expired'?'warning':'default'} label={t(`profile.validity.${validity}`)} /></Stack><Typography variant="body2">{t('clients.saleDate')}: {displayDate(currentMembership.date,language)} · {t('clients.activationDate')}: {displayDate(currentMembership.activation_date,language)} · {t('clients.expirationDate')}: {displayDate(currentMembership.expiration_date,language)}</Typography>{canViewMoney && <Typography>{displayAmount(currentMembership.amount,current.selected_month.currency,language,true)}</Typography>}</Box>}
                    <Stack direction={{xs:'column',sm:'row'}} gap={2}><Typography variant="body2">{t('overview.latestAttendance')}: {displayDate(current?.latest_imported_facts.last_attended_date,language)}</Typography><Typography variant="body2">{t('overview.latestPurchase')}: {displayDate(current?.latest_imported_facts.last_service_record_date,language)}</Typography></Stack>
                    {trialHistory?.attended_count>0 && <Box><Typography variant="body2">{t('overview.firstTrial')}: {displayDate(trialHistory.first_attended_date,language)}</Typography>{trialHistory.converted_to_member_within_30_days && <Chip size="small" color="success" variant="outlined" label={t('overview.convertedMember')} />}</Box>}
                    {access.capabilities?.can_view_followup_cases && <ClientFollowup info={profile.current_follow_up} expanded canRead canCreate={false} onOpen={(id,scope)=>setFollowupCase({id,context:profileContext,scope:scope || {site:view.site,studio:profile.current_follow_up?.case?.responsible_studio.id}})} {...{t,language}} />}
                </Stack></Paper>
                <Box><Button variant="text" onClick={()=>setHistoryOpen(value=>!value)} aria-expanded={historyOpen} aria-controls="client-previous-months">{t(historyOpen?'profile.hidePrevious':'profile.viewPrevious')}</Button></Box>
                <Collapse in={historyOpen}><Stack spacing={2} id="client-previous-months">
                    <Paper variant="outlined" sx={{p:2,display:'grid',gap:2,gridTemplateColumns:{xs:'1fr',md:'1fr 1fr'}}}>
                <Stack direction="row" alignItems="center" gap={0.5}>
                    <IconButton aria-label={t('overview.previousMonth')} disabled={view.month==='1900-01'} onClick={()=>commit({month:moveMonth(view.month,-1)})}><ChevronLeftIcon /></IconButton>
                    <TextField fullWidth size="small" type="month" label={t('overview.month')} value={monthInput} InputLabelProps={{shrink:true}} inputProps={{min:'1900-01',max:'2100-12'}} onChange={event=>{setMonthInput(event.target.value);if(validMonth(event.target.value))commit({month:event.target.value});}} onBlur={()=>{if(!validMonth(monthInput))setMonthInput(view.month);}} />
                    <IconButton aria-label={t('overview.nextMonth')} disabled={view.month==='2100-12'} onClick={()=>commit({month:moveMonth(view.month,1)})}><ChevronRightIcon /></IconButton>
                </Stack>

                <TextField select size="small" label={t('clients.analysisPeriod')} value={view.period} onChange={event=>commit({period:event.target.value})}>{PROFILE_PERIODS.map(value=><MenuItem key={value} value={value}>{periodLabel(value)}</MenuItem>)}</TextField>
                    </Paper>
                <Paper variant="outlined" sx={{p:2}}><Stack spacing={1.5}>
                    <Typography variant="h6">{t('profile.monthlySituation')} · {displayMonth(view.month,language)}</Typography>
                    {monthly && <Stack direction="row" flexWrap="wrap" gap={1}><Chip color={categoryColor(monthly.category)} label={t(`overview.category.${monthly.category}`)} /></Stack>}
                    {monthly?.membership_status==='not_renewed' && <Typography>{t('overview.notRenewedActivity')}: {t(`overview.activity.${monthly.membership.not_renewed_activity.status || 'unknown'}`)}</Typography>}
                    {membership && <Box><Typography fontWeight={600}>{membership.service}</Typography><Typography variant="body2">{t('clients.saleDate')}: {displayDate(membership.date,language)} · {t('clients.activationDate')}: {displayDate(membership.activation_date,language)} · {t('clients.expirationDate')}: {displayDate(membership.expiration_date,language)}</Typography>{canViewMoney && <Typography>{displayAmount(membership.amount,monthly.selected_month.currency,language,true)}</Typography>}</Box>}
                    {monthly?.trial.attended_count>0 && <Typography>{t('overview.firstTrial')}: {displayDate(monthly.trial.first_attended_date,language)}</Typography>}
                    {warnings.length>0 && <Alert severity="warning">{warnings.map(key=>t(`overview.warning.${key}`)).join(' ')}</Alert>}
                    {monthly && <Stack direction="row" flexWrap="wrap" gap={1}><Chip variant="outlined" label={`${t('overview.visits')}: ${monthly.selected_month.attended_visits}`} /><Chip variant="outlined" label={`${t('overview.purchases')}: ${monthly.selected_month.service_purchase_rows}`} /></Stack>}
                </Stack></Paper>
                <Paper variant="outlined" sx={{p:2}}><Typography variant="h6">{t('profile.latestMembership')}</Typography><Typography variant="body2" color="text.secondary">{t('profile.latestMembershipHelp')}</Typography>{latest?<Stack spacing={0.5} sx={{mt:1}}><Typography fontWeight={600}>{latest.service || '—'}</Typography><Typography>{statusLabel(latest.status,t)} · {displayDate(latest.month,language)} · {latest.studio || '—'}</Typography><Typography variant="body2">{t('clients.saleDate')}: {displayDate(latest.sale_date,language)} · {t('clients.activationDate')}: {displayDate(latest.activation_date,language)} · {t('clients.expirationDate')}: {displayDate(latest.expiration_date,language)}</Typography>{canViewMoney && <Typography>{displayAmount(latest.amount,monthly?.selected_month.currency,language,true)}</Typography>}</Stack>:<Typography sx={{mt:1}}>{t('clients.noMembershipStatus')}</Typography>}</Paper>
                </Stack></Collapse>
                <ProfileHistory key={`${clientId}-${view.site}-${view.studio}-${context}`} {...{clientId,token,base,context,enabled,canViewMoney,t,language}} scope={view} type={historyType} onTypeChange={setHistoryType} epoch={historyEpoch} canViewInteractions={Boolean(access.capabilities?.can_view_client_interactions)} canViewCases={Boolean(access.capabilities?.can_view_followup_cases)} onOpenCase={item=>setFollowupCase({id:item.id,context:profileContext,scope:{site:view.site,studio:item.responsible_studio.id}})} />
                {profile.metrics_available && <Box><Button variant="outlined" onClick={()=>{setMetricsOpen(value=>!value);setHistoryOpen(true);}} aria-expanded={metricsOpen} aria-controls="client-analytics-summary">{t(metricsOpen?'profile.hideMetrics':'profile.showMetrics')}</Button></Box>}
                {profile.metrics_available && metricsOpen && <Stack spacing={2} id="client-analytics-summary">
                    {profile.streak_as_of_week && <Typography variant="caption">{t('clients.streakAsOf')}: {profile.streak_as_of_week}</Typography>}
                    <SummaryPanel title={`${t('clients.selectedPeriod')} · ${periodLabel(view.period)}`} summary={profile.selected_period} continuity={profile.selected_period_membership_continuity} {...{t,canViewMoney}} />
                    {view.period!=='lifetime' && <SummaryPanel title={t('clients.lifetimeSummary')} summary={profile.lifetime} continuity={profile.lifetime_membership_continuity} {...{t,canViewMoney}} />}
                </Stack>}
            </>}
        </Stack></Box>
        <ReadOnlyCaseDialog open={Boolean(shownFollowup)} caseId={shownFollowup?.id} scope={shownFollowup?.scope || view} onClose={()=>setFollowupCase(null)} context={profileContext} capabilities={access.capabilities} actorId={access.user?.id} {...{token,base,t,language}}
            onUpdated={result=>{retry();setHistoryEpoch(n=>n+1);if(!result.can_open)setFollowupCase(null);}} />
    </MainPage>;
}
