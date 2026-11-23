import ResponsiveDisclosure from "@/components/ResponsiveDisclosure";
import CompletedCases from '@/components/followups/CompletedCases';
import SourceFreshness from '@/components/clients/SourceFreshness';
import useSourceFreshness from '@/hooks/useSourceFreshness';
import {caseScopeQuery} from '@/constants/clientFollowup.mjs';
import Head from 'next/head';
import Link from 'next/link';
import {useRouter} from 'next/router';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {Alert,Box,Button,Chip,IconButton,InputAdornment,MenuItem,Paper,Snackbar,Stack,Tab,Tabs,TextField,Typography,useMediaQuery} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
import MainPage from '@/pages/mainPage';
import useAccess from '@/hooks/useAccess';
import useFetchToken from '@/components/useFetchUserId';
import useI18n from '@/hooks/useI18n';
import useBoardQueue from '@/hooks/useBoardQueue';
import useInfiniteBoardQueue from '@/hooks/useInfiniteBoardQueue';
import {BoardQueue,LoadedBoardQueue} from '@/components/followups/BoardQueue';
import ReadOnlyCaseDialog from '@/components/clients/ReadOnlyCaseDialog';
import {BOARD_COLUMNS,completedParams,boardDatesChanged,boardParams,boardQuery,parseBoardQuery,patchBoard} from '@/constants/followupBoard.mjs';
import {displayDate,fillText,locationOptions} from '@/constants/clientOverview.mjs';

export default function FollowupBoard() {
    const router=useRouter(),access=useAccess(),token=useFetchToken(),{t,language}=useI18n();
    const base=process.env.NEXT_PUBLIC_BACKEND_URL,narrow=useMediaQuery('(max-width:899px)');
    const canRead=Boolean(access.capabilities?.can_view_followup_cases),canAll=Boolean(access.capabilities?.can_view_other_cases);
    const query=router.asPath?.split('?')[1] || '';
    const view=useMemo(()=>parseBoardQuery(query,access),[query,access]);
    const [search,setSearch]=useState(view.search),[epoch,setEpoch]=useState(0),[selection,setSelection]=useState(null),[notice,setNotice]=useState(null),[workflowCache,setWorkflowCache]=useState(null),[reasonCache,setReasonCache]=useState(null),[changeCache,setChangeCache]=useState(null);
    const openings=useRef(0),scrollPosition=useRef(null);
    const ready=Boolean(router.isReady && token && access.location_scope && canRead);
    const options=locationOptions(access),hasLocations=Boolean(access.location_scope?.has_global_access || options.studios.length);
    const filterIdentity=JSON.stringify([access.user?.id,token,access.capabilities,access.location_scope,view.site,view.studio,view.ownership,view.search,view.employee,view.mode]);
    const identity=JSON.stringify([filterIdentity,view.reason,view.status_changed]),reasonKey=JSON.stringify([filterIdentity,view.outcome,view.closed_from,view.closed_to,view.status_changed]),changeKey=JSON.stringify([filterIdentity,view.reason]);
    const active=useInfiniteBoardQueue({enabled:ready && hasLocations && view.mode==='active',base,token,identity,params:boardParams(view,view.column),epoch});
    const completed=useBoardQueue({enabled:ready && hasLocations && view.mode==='completed',base,token,identity,params:completedParams(view),epoch,endpoint:'completed'});
    const main=view.mode==='completed'?completed:active;
    const workflowKey=JSON.stringify([token,access.user?.id,access.location_scope,view.site,view.studio]);
    const data=main.data,workflow=data?.workflow || (workflowCache?.key===workflowKey?workflowCache.value:null),shared=Boolean(workflow?.all_shared || !workflow && view.ownership==='shared'),hasShared=Boolean(workflow?.shared_studio_ids?.length || shared),review=view.column==='needs_review';
    const reasons=data?.reason_summary || (reasonCache?.key===reasonKey?reasonCache.value:null);
    const changedCount=data?.status_changed?.count ?? (changeCache?.key===changeKey?changeCache.value:null);
    const selected=ready && hasLocations && selection?.identity===identity?selection:null;
    const refresh=useCallback(()=>setEpoch(value=>value+1),[]);
    const commit=patch=>router.push({pathname:'/follow-ups',query:boardQuery(patchBoard(view,patch))},undefined,{shallow:true,scroll:false});
    const onOpen=(caseId,trigger)=>{
        const mainElement=document.querySelector('main');
        const queue=trigger?.closest('[data-followup-scroll]');
        scrollPosition.current={identity,items:[mainElement,queue].filter(Boolean).map(element=>({element,top:element.scrollTop}))};
        setSelection({id:caseId,identity,version:++openings.current});
    };
    const restoreScroll=()=>{
        const saved=scrollPosition.current;
        if(saved?.identity===identity)requestAnimationFrame(()=>saved.items.forEach(({element,top})=>{if(element.isConnected)element.scrollTop=top;}));
    };
    const closeCase=()=>{setSelection(null);restoreScroll();};

    useEffect(()=>setSearch(view.search),[view.search]);
    useEffect(()=>{if(data?.status_changed)setChangeCache({key:changeKey,value:data.status_changed.count});},[data,changeKey]);
    useEffect(()=>{if(data?.reason_summary)setReasonCache({key:reasonKey,value:data.reason_summary});},[data,reasonKey]);
    useEffect(()=>{if(data?.workflow)setWorkflowCache({key:workflowKey,value:data.workflow});},[data,workflowKey]);
    useEffect(()=>{
        if(!data?.workflow)return;
        const ownership=data.workflow.all_shared?'shared':view.ownership==='shared'?'mine':view.ownership;
        if(ownership!==view.ownership || data.workflow.shared_studio_ids.length && view.employee)
            router.replace({pathname:'/follow-ups',query:boardQuery(patchBoard(view,{ownership,employee:''}))},undefined,{shallow:true,scroll:false});
    },[data,view,router]);
    useEffect(()=>{
        if(!ready)return;
        const canonical=boardQuery(view);
        if(new URLSearchParams(query).toString()!==new URLSearchParams(canonical).toString())router.replace({pathname:'/follow-ups',query:canonical},undefined,{shallow:true,scroll:false});
    },[ready,query,router,view]);
    useEffect(()=>{
        if(!ready || !hasLocations)return;
        const focus=()=>{if(document.visibilityState==='visible' && !selected)refresh();};
        window.addEventListener('focus',focus);document.addEventListener('visibilitychange',focus);
        return ()=>{window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',focus);};
    },[ready,hasLocations,refresh,selected]);
    useEffect(()=>{
        if(!data?.scope)return;
        const timer=setInterval(()=>{if(document.visibilityState==='visible' && !selected && boardDatesChanged(data.scope.studios))refresh();},60000);
        return ()=>clearInterval(timer);
    },[data,refresh,selected]);
    const freshness=useSourceFreshness({enabled:ready,base,token,query:caseScopeQuery(view),baseline:data?.freshness});
    useEffect(()=>{if(freshness.changed && !selected)refresh();},[freshness.changed,selected,refresh]);
    const counts=Object.fromEntries((data?.columns || []).map(column=>[column.key,column.count]));
    const columnProps=column=>({column,onOpen,onRetry:refresh,t,language,paused:Boolean(selected)});
    const currentQueue=<BoardQueue {...columnProps(view.column)} state={main} />;
    return <MainPage>
        <Head><title>{t('board.title')} | Beness Analytics</title></Head>
        <Box sx={{p:{xs:1.5,sm:3},minWidth:0,width:'100%',boxSizing:'border-box'}}><Stack spacing={{xs:1,sm:2}} sx={{minWidth:0}}>
            <Stack direction={{xs:'column',sm:'row'}} justifyContent="space-between" alignItems={{xs:'flex-start',sm:'center'}} gap={1}>
                <Box><Typography component="h1" variant="h4">{t('board.title')}</Typography><Typography color="text.secondary">{t('board.subtitle')}</Typography></Box>
                {access.capabilities?.can_view_client_dashboard && <Button component={Link} href="/clients" variant="outlined" size="small">{t('board.clients')}</Button>}
            </Stack>
            <Tabs value={view.mode} onChange={(_,mode)=>commit({mode})} aria-label={t('board.title')}><Tab value="active" label={t('done.active')} /><Tab value="completed" label={t('done.completed')} /></Tabs>
            <SourceFreshness state={freshness} onUpdate={refresh} {...{t,language}} />
            {!canRead?<Alert severity="warning">{t('board.noAccess')}</Alert>:!hasLocations && access.location_scope?<Alert severity="info">{t('board.noLocations')}</Alert>:<>
                <ResponsiveDisclosure label={`${t("responsive.filters")} · ${(options.studios.find(studio=>String(studio.id)===String(view.studio))?.name || t("board.studio")).replace("Beness Pilates - ","")}`}><Paper variant="outlined" sx={{overflow:'hidden'}}>
                    <Tabs value={shared?'shared':view.ownership==='shared'?'mine':view.ownership} onChange={(_,ownership)=>commit({ownership})} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile aria-label={t('board.ownership')}>
                        {(shared?['shared']:['mine','unassigned',...(canAll?['all']:[])]).map(ownership=><Tab key={ownership} value={ownership} label={t(ownership==='shared'?'shared.queue':ownership==='mine' && hasShared?'shared.mixed':`board.${ownership}`)} />)}
                    </Tabs>
                    <Box component="form" onSubmit={event=>{event.preventDefault();commit({search:search.trim()});}} sx={{p:2,borderTop:'1px solid',borderColor:'divider'}}>
                        <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:options.sites.length>1?'repeat(2,minmax(0,1fr))':'1fr',lg:options.sites.length>1?'1fr 1fr 2fr auto':'1fr 2fr auto'},gap:1.5,alignItems:'start'}}>
                            {options.sites.length>1 && <TextField select fullWidth size="small" label={t('overview.site')} value={view.site} onChange={e=>commit({site:e.target.value,studio:''})}>
                                <MenuItem value="">{t('overview.allSites')}</MenuItem>{options.sites.map(site=><MenuItem key={site.id} value={String(site.id)}>{site.name}</MenuItem>)}
                            </TextField>}
                            <TextField select fullWidth size="small" label={t('overview.studio')} value={view.studio} disabled={options.studios.length===1} onChange={e=>commit({studio:e.target.value})}>
                                {options.studios.length!==1 && <MenuItem value="">{t('overview.allStudios')}</MenuItem>}
                                {options.studios.filter(studio=>!view.site || String(studio.site_id)===String(view.site)).map(studio=><MenuItem key={studio.id} value={String(studio.id)}>{studio.name}</MenuItem>)}
                            </TextField>
                            {canAll && !hasShared && view.ownership==='all' && <TextField select fullWidth size="small" label={t('ops.employee')} SelectProps={{displayEmpty:true}} InputLabelProps={{shrink:true}} value={view.employee || ''} onChange={e=>commit({employee:e.target.value})}>
                                <MenuItem value="">{t('ops.allEmployees')}</MenuItem>
                                {(data?.employees || []).map(user=><MenuItem key={user.id} value={String(user.id)}>{user.name}{!user.active?` · ${t('ops.inactive')}`:''}</MenuItem>)}
                                {view.employee && !data?.employees?.some(user=>String(user.id)===view.employee) && <MenuItem value={view.employee}>{t('ops.selectedEmployee')}</MenuItem>}
                            </TextField>}
                            <Stack direction="row" gap={1} sx={{minWidth:0}}>
                                <TextField fullWidth size="small" label={t('board.search')} placeholder={t('board.searchHint')} value={search} onChange={e=>setSearch(e.target.value)} inputProps={{maxLength:200}}
                                    InputProps={{endAdornment:search?<InputAdornment position="end"><IconButton size="small" aria-label={t('board.clearSearch')} onClick={()=>{setSearch('');commit({search:''});}}><CloseIcon fontSize="small" /></IconButton></InputAdornment>:undefined}} />
                                <Button type="submit" variant="contained" aria-label={t('board.search')} sx={{minWidth:44}}><SearchIcon /></Button>
                            </Stack>
                            {view.mode==='completed' && <>
                                {['closed_from','closed_to'].map(field=><TextField key={field} type="date" size="small" label={t(field==='closed_from'?'done.from':'done.to')} value={view[field]} InputLabelProps={{shrink:true}} onChange={e=>commit({[field]:e.target.value})} />)}
                            </>}
                            <Stack direction="row" gap={1}>
                                <Button startIcon={<RefreshIcon />} onClick={refresh}>{t('board.refresh')}</Button>
                                <Button onClick={()=>commit({site:'',studio:'',search:'',ownership:view.ownership,employee:'',reason:'',status_changed:false,outcome:'',closed_from:'',closed_to:''})}>{t('board.clear')}</Button>
                            </Stack>
                        </Box>
                    </Box>
                </Paper></ResponsiveDisclosure>
                <ResponsiveDisclosure label={`${t("board.reasons")} · ${view.reason?t(`crm.reason.${view.reason}`):t("board.allReasons")}`}><Stack direction="row" gap={1} flexWrap="wrap" role="group" aria-label={t('board.reasons')}>
                    <Button size="small" variant={!view.reason?'contained':'outlined'} aria-pressed={!view.reason} onClick={()=>commit({reason:''})}>
                        {t('board.allReasons')} · {reasons?.total ?? '—'}
                    </Button>
                    {(reasons?.reasons || []).filter(item=>item.count>0 || item.key===view.reason).map(item=><Button key={item.key} size="small"
                        variant={view.reason===item.key?'contained':'outlined'} aria-pressed={view.reason===item.key} sx={{textTransform:'none'}}
                        onClick={()=>commit({reason:view.reason===item.key?'':item.key})}>
                        {t(item.key==='unavailable'?'board.hiddenReason':`crm.reason.${item.key}`)} · {item.count}
                    </Button>)}
                </Stack></ResponsiveDisclosure>
                {view.mode==='completed'?<CompletedCases outcome={view.outcome} onOutcome={outcome=>commit({outcome})} state={main} onOpen={onOpen} onPage={page=>commit({completed_page:page})} onRetry={refresh} {...{t,language}} />:<>
                <ResponsiveDisclosure label={t("ops.currentFilters")}><Box><Typography variant="caption" color="text.secondary">{t('ops.currentFilters')}</Typography>
                    <Box sx={{display:'grid',gridTemplateColumns:{xs:'repeat(2,minmax(0,1fr))',sm:`repeat(${shared?3:4},minmax(0,1fr))`},gap:1}}>
                        {['overdue','today','needs_review',...(!shared?['unassigned']:[])].map(key=><Paper key={key} variant="outlined" sx={{p:1.5}}><Typography variant="body2" color="text.secondary">{t(`ops.${key}`)}</Typography><Typography variant="h5">{data?.summary?.[key] ?? '—'}</Typography></Paper>)}
                    </Box>
                <Typography variant="caption" color="text.secondary">{t('board.scope')}</Typography></Box></ResponsiveDisclosure>
                <Stack direction={{xs:'column',sm:'row'}} justifyContent="space-between" alignItems={{xs:'flex-start',sm:'center'}} gap={1}>
                    <Typography variant="body2" color="text.secondary" role="status">{data?fillText(t(data.active_total===1?'board.totalOne':'board.total'),{count:data.active_total}):t(main.error?'board.countUnavailable':'board.loading')}</Typography>
                    <Stack direction="row" gap={1} flexWrap="wrap">
                        <Button variant={view.status_changed?'contained':'outlined'} color="warning" onClick={()=>commit({status_changed:!view.status_changed})} aria-pressed={view.status_changed}>
                            {t('board.statusChanged')} · {changedCount ?? '—'}
                        </Button>
                    <Button variant={review?'contained':'outlined'} color="warning" onClick={()=>commit({column:review?'today':'needs_review'})} aria-pressed={review}>
                        {t(review?'board.back':'board.needs_review')}{!review?` · ${data?.needs_review.count ?? '—'}`:''}
                    </Button>
                    </Stack>
                </Stack>
                {data?.active_total===0 && view.ownership==='mine' && <Alert severity="info">{t(canAll?'ops.emptyMineAll':'board.emptyMine')}</Alert>}
                {review?<><Alert severity="info">{t('board.reviewHelp')}</Alert>{currentQueue}</>:<>
                    {narrow && <Tabs value={view.column} onChange={(_,column)=>commit({column})} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile aria-label={t('board.columns')} sx={{position:{xs:'sticky',md:'static'},top:0,zIndex:3,bgcolor:'background.paper',borderBottom:'1px solid',borderColor:'divider'}}>
                        {BOARD_COLUMNS.map(column=><Tab key={column} value={column} label={`${t(`board.${column}`)} · ${counts[column] ?? '—'}`} />)}
                    </Tabs>}
                    {narrow?currentQueue:<Box sx={{display:'grid',gridTemplateColumns:{md:'repeat(2,minmax(0,1fr))',lg:'repeat(4,minmax(0,1fr))'},gap:1.5,alignItems:'start'}}>
                        {BOARD_COLUMNS.map(column=>column===view.column?<BoardQueue key={column} {...columnProps(column)} state={main} />:
                            <LoadedBoardQueue key={column} {...columnProps(column)} request={{enabled:ready && hasLocations,base,token,identity,epoch,params:boardParams(view,column)}} />)}
                    </Box>}
                </>}
                {data && <Box><Typography variant="caption" color="text.secondary" component="p">{t('board.current')}</Typography>
                    {data.scope.studios.map(studio=><Typography key={studio.id} variant="caption" color="text.secondary" component="span" sx={{mr:2}}>{fillText(t('board.localDay'),{studio:studio.name,date:displayDate(studio.today,language)})}</Typography>)}
                </Box>}
                </>}
            </>}
        </Stack></Box>
        <ReadOnlyCaseDialog capabilities={access.capabilities} caseId={selected?.id} open={Boolean(selected)} onClose={closeCase} onExited={restoreScroll} scope={view} actorId={access.user?.id}
            context={`${identity}:${selected?.version || 0}`} {...{token,base,t,language}}
            onUpdated={result=>{refresh();setNotice(result.state==='reopened'?'reopened':result.state==='closed'?'closed':result.state==='recorded'?'contact':result.state==='reply_completed'?'reply':result.state==='reason_updated'?'reason':'assignment');if(!result.can_open)closeCase();}} />
        <Snackbar open={Boolean(notice)} autoHideDuration={5000} onClose={()=>setNotice(null)}><Alert severity="success" onClose={()=>setNotice(null)}>{t(notice==='reopened'?'done.reopened':notice==='closed'?'close.saved':notice==='contact'?'contact.saved':notice==='reply'?'reply.response':notice==='reason'?'reasonUpdate.saved':'board.updated')}</Alert></Snackbar>
    </MainPage>;
}
