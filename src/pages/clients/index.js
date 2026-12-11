import ClientCategoryFilters from '@/components/clients/ClientCategoryFilters';
import SourceFreshness from '@/components/clients/SourceFreshness';
import useSourceFreshness from '@/hooks/useSourceFreshness';
import {caseScopeQuery} from '@/constants/clientFollowup.mjs';
import CreateCaseDialog from '@/components/clients/CreateCaseDialog';
import ReadOnlyCaseDialog from '@/components/clients/ReadOnlyCaseDialog';
import Head from 'next/head';
import Link from 'next/link';
import {useRouter} from 'next/router';
import {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import axios from 'axios';
import {Alert, Box, Button, Chip, Collapse, IconButton, InputAdornment, LinearProgress, MenuItem, Paper,
    Snackbar, Stack, Tab, TablePagination, Tabs, TextField, Tooltip, Typography, useMediaQuery} from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
import TuneIcon from '@mui/icons-material/Tune';
import SwapVertIcon from '@mui/icons-material/SwapVert';
import MainPage from '@/pages/mainPage';
import useFetchToken from '@/components/useFetchUserId';
import useAccess from '@/hooks/useAccess';
import useI18n from '@/hooks/useI18n';
import MonthlyClientList from '@/components/clients/MonthlyClientList';
import MonthlyClientDetails from '@/components/clients/MonthlyClientDetails';
import {ACTIVITIES,NON_MEMBER_STATES,ORDER_FIELDS,SEGMENTS,TRIAL_FILTERS,clearOverviewFilters,displayDate,
    displayMonth,fillText,currentMonth,locationOptions,moveMonth,overviewParams,overviewQuery,
    parseOverviewQuery,patchOverview} from '@/constants/clientOverview.mjs';

const useClientLayoutEffect=typeof window==='undefined'?useEffect:useLayoutEffect;

export default function MonthlyClientsOverview() {
    const phone=useMediaQuery('(max-width:599px)');
    const router=useRouter();
    const token=useFetchToken();
    const access=useAccess();
    const {t,language}=useI18n();
    const base=process.env.NEXT_PUBLIC_BACKEND_URL;
    const [fallbackMonth]=useState(currentMonth);
    const canView=Boolean(access.capabilities?.can_view_client_dashboard);
    const canViewMoney=Boolean(access.capabilities?.can_view_money);
    const canViewCases=Boolean(access.capabilities?.can_view_followup_cases);
    const canCreateCases=Boolean(access.capabilities?.can_create_followup_cases);
    const canViewProfiles=Boolean(access.capabilities?.can_view_client_profiles);
    const scopeKey=JSON.stringify(access.location_scope || null);
    const query=router.asPath?.split('?')[1] || '';
    const view=useMemo(()=>parseOverviewQuery(query,access,fallbackMonth),[query,access,fallbackMonth]);
    const params=overviewParams(view);
    const requestKey=JSON.stringify([access.user?.id,scopeKey,access.capabilities,params,token]);
    const ready=Boolean(router.isReady && token && access.location_scope && canView);
    const hasLocations=Boolean(access.location_scope?.has_global_access || access.location_scope?.explicit_site_ids?.length || access.location_scope?.selected_studio_ids?.length);
    const tableRef=useRef(null),scrollRestore=useRef(null);
    const [tableHeight,setTableHeight]=useState(0);
    const studioSelected=Boolean(view.studio);
    const [payload,setPayload]=useState(null);
    const [loading,setLoading]=useState(false);
    const [errorStatus,setErrorStatus]=useState(null);
    const [retry,setRetry]=useState(0);
    const [selected,setSelected]=useState(null);
    const [caseSelection,setCaseSelection]=useState(null);
    const caseOpenCounter=useRef(0);
    const [creationSelection,setCreationSelection]=useState(null);
    const [createdNotice,setCreatedNotice]=useState(null);
    const [moreFilters,setMoreFilters]=useState(false);
    const [search,setSearch]=useState(view.search);
    const data=ready && hasLocations && studioSelected && payload?.key===requestKey ? payload.data : null;
    const options=locationOptions(access,data?.options);
    const studios=view.site ? options.studios.filter(s=>String(s.site_id)===String(view.site)) : options.studios;
    const activeAdvanced=[...(view.segment==='members' && view.category==='not_renewed'?[]:[view.activity]),view.non_member_status,view.trial].filter(value=>value!=='all').length + [view.min_lifetime_visits,view.min_lifetime_purchases].filter(value=>value!=='').length;
    const selectedCase=ready && hasLocations && canViewCases && caseSelection?.key===requestKey?caseSelection:null;
    const onCase=(caseId,scope)=>setCaseSelection({id:caseId,scope,key:requestKey,version:++caseOpenCounter.current});
    const selectedCreation=ready && hasLocations && creationSelection?.key===requestKey?creationSelection:null;
    const onCreate=row=>setCreationSelection({clientId:row.client_id,clientName:row.client,site:row.site_id,studio:view.studio,
        month:view.month,key:requestKey,version:++caseOpenCounter.current});
    const onCreated=result=>{
        setCreationSelection(null);setSelected(null);setPayload(null);setRetry(value=>value+1);setCreatedNotice(result.replayed?'confirmed':'saved');
        if(result.can_open)onCase(result.case_id,{site:result.site_id,studio:result.studio_id});
    };
    const onExisting=(caseData,site)=>{
        setCreationSelection(null);setSelected(null);setPayload(null);setRetry(value=>value+1);
        onCase(caseData.id,{site,studio:caseData.responsible_studio.id});
    };
    const freshness=useSourceFreshness({enabled:ready && hasLocations && studioSelected,base,token,query:caseScopeQuery(view),baseline:data?.freshness});
    useEffect(()=>{if(freshness.changed && !selected && !selectedCase && !selectedCreation){setPayload(null);setRetry(n=>n+1);}},[freshness.changed,selected,selectedCase,selectedCreation]);
    const updateSource=()=>{setSelected(null);setPayload(null);setRetry(n=>n+1);};
    const sourceSelectedRow=ready && hasLocations && !errorStatus && selected?.key===requestKey ? (data?data.results.find(row=>row.client_id===selected.row.client_id):selected.row) : null;
    const selectedRow=sourceSelectedRow && view.segment==='trials'?{...sourceSelectedRow,category:sourceSelectedRow.trial_category || sourceSelectedRow.category}:sourceSelectedRow;
    useEffect(()=>{if(data && selected?.key===requestKey && !data.results.some(row=>row.client_id===selected.row.client_id))setSelected(null);},[data,selected,requestKey]);

    useEffect(()=>setSearch(view.search),[view.search]);
    useEffect(()=>{if(activeAdvanced) setMoreFilters(true);},[activeAdvanced]);
    useEffect(()=>{
        if(!ready) return;
        const canonical=overviewParams(view);
        if(new URLSearchParams(query).toString()!==canonical) router.replace({pathname:'/clients',query:overviewQuery(view)},undefined,{shallow:true,scroll:false});
    },[ready,params,query,router,view]);
    useEffect(()=>{
        if(!ready || !hasLocations || !studioSelected) {setLoading(false);setErrorStatus(null);return;}
        const controller=new AbortController();
        let active=true;
        setLoading(true);setErrorStatus(null);
        axios.get(`${base}/api/data/analytics/clients/monthly-overview/?${params}`,{
            headers:{Authorization:`Token ${token}`},signal:controller.signal,
        }).then(response=>{
            if(active) setPayload({key:requestKey,data:response.data});
        }).catch(error=>{
            if(active && !axios.isCancel(error)) {setPayload(null);setErrorStatus(error.response?.status || 500);}
        }).finally(()=>{if(active) setLoading(false);});
        return ()=>{active=false;controller.abort();};
    },[ready,hasLocations,studioSelected,base,token,params,requestKey,retry]);

    useClientLayoutEffect(()=>{
        const saved=scrollRestore.current;
        if(!saved)return;
        saved.main.scrollTop=saved.top;
        if(data || errorStatus)scrollRestore.current=null;
    },[requestKey,data,errorStatus]);

    const commit=patch=>{
        const next=patchOverview(view,patch);
        if(overviewParams(next)===params)return;
        setTableHeight(tableRef.current?.getBoundingClientRect().height || 0);
        const main=tableRef.current?.closest('main');
        if(main)scrollRestore.current={main,top:main.scrollTop};
        router.push({pathname:'/clients',query:overviewQuery(next)},undefined,{shallow:true,scroll:false});
    };
    const clearFilters=()=>{
        setSearch('');
        const next=clearOverviewFilters(view);
        if(overviewParams(next)===params)return;
        setTableHeight(tableRef.current?.getBoundingClientRect().height || 0);
        const main=tableRef.current?.closest('main');
        if(main)scrollRestore.current={main,top:main.scrollTop};
        router.push({pathname:'/clients',query:overviewQuery(next)},undefined,{shallow:true,scroll:false});
    };
    const openProfile=()=>{
        if(!canViewProfiles || !selectedRow) return;
        router.push({pathname:'/clients/[id]',query:{id:selectedRow.client_id,period:'month',month:view.month,
            ...(view.site ? {site:view.site} : {}),...(view.studio ? {studio:view.studio} : {}),return_to:router.asPath}});
    };
    const onSort=field=>commit({ordering:view.ordering===field ? `-${field}` : field});
    const tabCount=segment=>data ? (segment==='all' ? data.counts.unique_clients : data.counts.segments[segment]) : '—';
    const errorText=errorStatus===403 ? t('overview.accessError') : errorStatus===404 ? t('overview.scopeError') : t('overview.loadError');
    const directoryHref={pathname:'/clients/directory',query:{month:view.month,period:'month',metric_period:'month',
        ...(view.site ? {site:view.site} : {}),...(view.studio ? {studio:view.studio} : {})}};
    const select=(name,label,values,labelKey,allLabel)=> <TextField select size="small" fullWidth label={label} value={view[name]}
        onChange={event=>commit({[name]:event.target.value})}>
        <MenuItem value="all">{allLabel}</MenuItem>
        {values.map(value=><MenuItem key={value} value={value}>{t(`${labelKey}.${value}`)}</MenuItem>)}
    </TextField>;

    return <MainPage>
        <Head><title>{t('overview.subtitle')} | Beness Analytics</title></Head>
        <Box sx={{p:{xs:1.5,sm:3},width:'100%',boxSizing:'border-box',maxWidth:1800,mx:'auto'}}>
            <Stack spacing={2}>
                <Stack direction={{xs:'column',sm:'row'}} spacing={1.5} alignItems={{xs:'flex-start',sm:'center'}} justifyContent="space-between">
                    <Box><Typography variant="h4" component="h1" fontWeight={700}>{t('overview.title')}</Typography>
                        <Typography color="text.secondary">{t('overview.subtitle')}</Typography></Box>
                    <Button component={Link} href={`/clients/directory?${new URLSearchParams(directoryHref.query).toString()}`} size="small">{t('overview.directory')}</Button>
                </Stack>
                <Stack direction="row" alignItems="center" gap={1} aria-label={t('overview.month')}>
                    <Tooltip title={t('overview.previousMonth')}><span><IconButton disabled={view.month==='1900-01'} aria-label={t('overview.previousMonth')} onClick={()=>commit({month:moveMonth(view.month,-1)})}><ChevronLeftIcon /></IconButton></span></Tooltip>
                    <Typography component="h2" variant="h6" sx={{minWidth:175,textAlign:'center',fontWeight:600}}>{displayMonth(view.month,language)}</Typography>
                    <Tooltip title={t('overview.nextMonth')}><span><IconButton disabled={view.month==='2100-12'} aria-label={t('overview.nextMonth')} onClick={()=>commit({month:moveMonth(view.month,1)})}><ChevronRightIcon /></IconButton></span></Tooltip>
                </Stack>
                <SourceFreshness compact state={freshness} onUpdate={updateSource} {...{t,language}} />
                <Paper variant="outlined" sx={{overflow:'hidden',borderRadius:2}}>
                    <Tabs value={view.segment} onChange={(_,segment)=>commit({segment,category:'all',activity:'all',non_member_status:'all',trial:'all'})}
                        variant={phone?"fullWidth":"scrollable"} scrollButtons="auto" allowScrollButtonsMobile aria-label={t('overview.subtitle')}>
                        {SEGMENTS.map(segment=><Tab key={segment} value={segment} sx={{textTransform:'none',fontWeight:600,py:1.5,minWidth:0,fontSize:{xs:12,sm:14}}} label={<Stack direction={{xs:'column',sm:'row'}} alignItems="center" gap={1}>
                            <Tooltip title={t('overview.overlapHelp')}><span>{t(`overview.segment.${segment}`)}</span></Tooltip>{data && <Chip size="small" component="span" label={tabCount(segment)} />}
                        </Stack>} />)}
                    </Tabs>

                    <Box component="form" onSubmit={event=>{event.preventDefault();commit({search:search.trim()});}} sx={{p:2,borderTop:'1px solid',borderColor:'divider'}}>
                        <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',md:'minmax(200px,1fr) minmax(260px,2fr)',lg:'minmax(200px,1fr) minmax(260px,2fr) auto'},gap:1.5,alignItems:'start'}}>
                            <TextField select size="small" fullWidth label={t('overview.studio')} value={view.studio} SelectProps={{displayEmpty:true}} InputLabelProps={{shrink:true}} disabled={options.studios.length===1}
                                onChange={event=>commit({studio:event.target.value})}>
                                {options.studios.length!==1 && <MenuItem value="">{t('overview.selectStudio')}</MenuItem>}
                                {studios.map(studio=><MenuItem key={studio.id} value={String(studio.id)}>{studio.name}</MenuItem>)}
                            </TextField>
                            <Stack direction="row" gap={1} sx={{flex:1,minWidth:0}}>
                                <TextField fullWidth size="small" label={t('overview.search')} placeholder={t('overview.searchHint')} value={search}
                                    onChange={event=>setSearch(event.target.value)} inputProps={{maxLength:200}}
                                    InputProps={{endAdornment:search ? <InputAdornment position="end"><IconButton size="small" aria-label={t('overview.clearSearch')}
                                        onClick={()=>{setSearch('');commit({search:''});}}><CloseIcon fontSize="small" /></IconButton></InputAdornment>:undefined}} />
                                <Button type="submit" variant="contained" aria-label={t('overview.searchButton')} sx={{flexShrink:0,minWidth:{xs:44,sm:90},gap:0.75}}>
                                    <SearchIcon /><Box component="span" sx={{display:{xs:'none',sm:'inline'}}}>{t('overview.searchButton')}</Box>
                                </Button>
                            </Stack>
                            <Stack direction="row" gap={1} justifyContent={{xs:'space-between',lg:'flex-end'}}>
                                <Button startIcon={<TuneIcon />} onClick={()=>setMoreFilters(value=>!value)} aria-expanded={moreFilters} aria-controls="monthly-client-extra-filters" sx={{flexShrink:0}}>
                                    {t(moreFilters?'overview.fewerFilters':'overview.moreFilters')}{activeAdvanced>0 ? ` (${activeAdvanced})`:''}
                                </Button>
                                <Button onClick={clearFilters} sx={{flexShrink:0}}>{t('overview.clearFilters')}</Button>
                            </Stack>
                        </Box>
                        <Collapse in={moreFilters}>
                            <Box id="monthly-client-extra-filters" sx={{display:'grid',gridTemplateColumns:{xs:'1fr',md:'repeat(2,minmax(0,1fr))'},gap:1.5,pt:2}}>
                            {options.sites.length>1 && <TextField select size="small" fullWidth label={t('overview.site')} value={view.site} onChange={event=>commit({site:event.target.value,studio:''})}>
                                <MenuItem value="">{t('overview.allSites')}</MenuItem>
                                {options.sites.map(site=><MenuItem key={site.id} value={String(site.id)}>{site.name}</MenuItem>)}
                            </TextField>}
                                {select('activity',t('overview.activityFilter'),ACTIVITIES,'overview.activity',t('overview.allActivity'))}
                                {select('non_member_status',t('overview.nonMemberFilter'),NON_MEMBER_STATES,'overview.category',t('overview.allActivity'))}
                                {select('trial',t('overview.trialFilter'),TRIAL_FILTERS,'overview.trialFilter',t('overview.allTrials'))}
                                {['min_lifetime_visits','min_lifetime_purchases'].map(field=><TextField key={field} size="small" fullWidth type="number"
                                    label={t(`improvements.${field}`)} value={view[field]} inputProps={{min:0,max:999999999,step:1}}
                                    onChange={event=>{const value=event.target.value;if(/^\d{0,9}$/.test(value))commit({[field]:value});}} />)}
                                <Stack direction="row" alignItems="center" gap={1}>
                                    <TextField select fullWidth size="small" label={t('overview.sortBy')} value={view.ordering.replace(/^-/, '')}
                                        onChange={event=>commit({ordering:(view.ordering.startsWith('-')?'-':'')+event.target.value})}>
                                        {ORDER_FIELDS.filter(field=>field!=='selected_month_spending' && (field!=='lifetime_spending' || canViewMoney)).map(field=><MenuItem value={field} key={field}>{t(`overview.sort.${field}`)}</MenuItem>)}
                                    </TextField>
                                    <Tooltip title={t(view.ordering.startsWith('-')?'overview.descending':'overview.ascending')}>
                                        <IconButton aria-label={t('overview.reverseSort')} onClick={()=>commit({ordering:view.ordering.startsWith('-')?view.ordering.slice(1):'-'+view.ordering})}><SwapVertIcon /></IconButton>
                                    </Tooltip>
                                </Stack>
                            </Box>
                        </Collapse>
                    </Box>
                </Paper>
                {data?.period?.is_future_month && <Alert severity="warning">{t('overview.futureWarning')}</Alert>}
                {data?.period?.is_current_month && <Alert severity="info">{t('overview.currentWarning')}</Alert>}
                {ready && !hasLocations && <Alert severity="info">{t('overview.noScope')}</Alert>}
                {errorStatus && <Alert severity="error" action={<Button color="inherit" onClick={()=>setRetry(value=>value+1)}>{t('overview.retry')}</Button>}>{errorText}</Alert>}
                {ready && hasLocations && !studioSelected && <Typography role="status" sx={{py:4,textAlign:'center'}} color="text.secondary">{t('overview.chooseStudio')}</Typography>}
                {hasLocations && studioSelected && <Paper ref={tableRef} variant="outlined" sx={{borderRadius:2,overflow:'hidden',minHeight:!data?tableHeight:undefined,overflowAnchor:'none'}}>
                    <ClientCategoryFilters {...{view,data,t,language}} onChange={commit} />
                    {data && <Typography variant="caption" color="text.secondary" component="p" sx={{px:2,pt:1.5}}>{t("improvements.lifetimeHelp")}</Typography>}
                    {loading && <LinearProgress aria-label={t('overview.loading')} />}
                    {data?.results.length>0 && <MonthlyClientList rows={data.results.map(row=>view.segment==='trials'?{...row,category:row.trial_category || row.category}:row)} ordering={view.ordering} onSort={onSort}
                        onDetails={row=>setSelected({key:requestKey,row})} {...{canViewMoney,canViewCases,canCreateCases,onCase,onCreate,t,language}} />}
                    {data?.results.length===0 && <Box sx={{p:{xs:3,md:5},textAlign:'center'}}>
                        <Typography variant="h6">{t(data.count>0?'overview.emptyPage':'overview.emptyTitle')}</Typography><Typography color="text.secondary" sx={{my:1}}>{t('overview.emptyHelp')}</Typography>
                        <Button variant="outlined" onClick={clearFilters}>{t('overview.clearFilters')}</Button>
                        {view.page>1 && <Button onClick={()=>commit({page:1})}>{t('overview.firstPage')}</Button>}
                    </Box>}
                    {data && view.page<=Math.max(1,data.pages) && <TablePagination component="div" count={data.count} page={view.page-1} rowsPerPage={view.page_size}
                        rowsPerPageOptions={[...new Set([10,25,50,100,view.page_size])].sort((a,b)=>a-b)}
                        onPageChange={(_,page)=>commit({page:page+1})} onRowsPerPageChange={event=>commit({page_size:Number(event.target.value)})}
                        labelRowsPerPage={t('overview.rowsPerPage')}
                        labelDisplayedRows={({from,to,count})=>fillText(t('overview.pageCount'),{from,to,count})}
                        sx={{'& .MuiTablePagination-toolbar':{flexWrap:'wrap',justifyContent:'flex-end',px:{xs:1,sm:2}},'& .MuiTablePagination-spacer':{display:{xs:'none',sm:'block'}}}} />}
                </Paper>}
                {data && <Tooltip title={t('overview.freshnessHelp')}><Typography variant="caption" color="text.secondary" sx={{display:'block'}}>
                    {fillText(t('overview.freshness'),{attendance:displayDate(data.data_freshness.last_attendance_record_date,language),purchases:displayDate(data.data_freshness.last_service_sale_record_date,language)})}
                    {' '}{t('overview.freshnessHelp')}
                </Typography></Tooltip>}
            </Stack>
        </Box>
        <MonthlyClientDetails freshness={freshness} onUpdateSource={updateSource} row={selectedRow} month={view.month} open={Boolean(selectedRow) && !selectedCase && !selectedCreation} onClose={()=>setSelected(null)}
            onProfile={canViewProfiles?openProfile:null} {...{canViewMoney,canViewCases,canCreateCases,onCase,onCreate,t,language}} />
        <ReadOnlyCaseDialog capabilities={access.capabilities} caseId={selectedCase?.id} open={Boolean(selectedCase)} onClose={()=>setCaseSelection(null)} scope={selectedCase?.scope || view}
            context={`${requestKey}:${selectedCase?.version || 0}`} actorId={access.user?.id}
            onUpdated={result=>{setPayload(null);setRetry(n=>n+1);setCreatedNotice(result.state==='closed'?'closed':result.state==='recorded'?'contact':result.state==='reply_completed'?'reply':result.state==='reason_updated'?'reason':'assignment');if(!result.can_open)setCaseSelection(null);}} {...{token,base,t,language}} />
        <CreateCaseDialog selection={selectedCreation} open={Boolean(selectedCreation)} onClose={()=>setCreationSelection(null)}
            onCreated={onCreated} onExisting={onExisting} actorId={access.user?.id} canCreate={canCreateCases} context={requestKey}
            {...{canViewMoney,token,base,t,language}} />
        <Snackbar open={Boolean(createdNotice)} autoHideDuration={5000} onClose={()=>setCreatedNotice(null)}>
            <Alert severity="success" onClose={()=>setCreatedNotice(null)}>{t(createdNotice==='closed'?'close.saved':createdNotice==='reason'?'reasonUpdate.saved':createdNotice==='reply'?'reply.response':createdNotice==='contact'?'contact.saved':createdNotice==='assignment'?'crm.assign.saved':`crm.create.${createdNotice || 'saved'}`)}</Alert>
        </Snackbar>
    </MainPage>;
}
