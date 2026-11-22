import SourceFreshness from '@/components/clients/SourceFreshness';
import useSourceFreshness from '@/hooks/useSourceFreshness';
import {caseScopeQuery} from '@/constants/clientFollowup.mjs';
import CreateCaseDialog from '@/components/clients/CreateCaseDialog';
import ReadOnlyCaseDialog from '@/components/clients/ReadOnlyCaseDialog';
import Head from 'next/head';
import Link from 'next/link';
import {useRouter} from 'next/router';
import {useEffect, useMemo, useRef, useState} from 'react';
import axios from 'axios';
import {Alert, Box, Button, Chip, Collapse, IconButton, InputAdornment, LinearProgress, MenuItem, Paper,
    Snackbar, Stack, Tab, TablePagination, Tabs, TextField, Tooltip, Typography} from '@mui/material';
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
import {ACTIVITIES,categoryOptions,NON_MEMBER_STATES,ORDER_FIELDS,SEGMENTS,TRIAL_FILTERS,clearOverviewFilters,displayDate,
    displayMonth,fillText,lastCompletedMonth,locationOptions,moveMonth,overviewParams,overviewQuery,
    parseOverviewQuery,patchOverview,validMonth} from '@/constants/clientOverview.mjs';

export default function MonthlyClientsOverview() {
    const router=useRouter();
    const token=useFetchToken();
    const access=useAccess();
    const {t,language}=useI18n();
    const base=process.env.NEXT_PUBLIC_BACKEND_URL;
    const [fallbackMonth]=useState(lastCompletedMonth);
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
    const [monthInput,setMonthInput]=useState(view.month);
    const data=ready && hasLocations && payload?.key===requestKey ? payload.data : null;
    const options=locationOptions(access,data?.options);
    const studios=view.site ? options.studios.filter(s=>String(s.site_id)===String(view.site)) : options.studios;
    const activeAdvanced=[view.activity,view.non_member_status,view.trial].filter(value=>value!=='all').length;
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
    const freshness=useSourceFreshness({enabled:ready && hasLocations,base,token,query:caseScopeQuery(view),baseline:data?.freshness});
    useEffect(()=>{if(freshness.changed && !selected && !selectedCase && !selectedCreation){setPayload(null);setRetry(n=>n+1);}},[freshness.changed,selected,selectedCase,selectedCreation]);
    const updateSource=()=>{setSelected(null);setPayload(null);setRetry(n=>n+1);};
    const selectedRow=ready && hasLocations && !errorStatus && selected?.key===requestKey ? (data?data.results.find(row=>row.client_id===selected.row.client_id):selected.row) : null;
    useEffect(()=>{if(data && selected?.key===requestKey && !data.results.some(row=>row.client_id===selected.row.client_id))setSelected(null);},[data,selected,requestKey]);

    useEffect(()=>setSearch(view.search),[view.search]);
    useEffect(()=>setMonthInput(view.month),[view.month]);
    useEffect(()=>{if(activeAdvanced) setMoreFilters(true);},[activeAdvanced]);
    useEffect(()=>{
        if(!ready) return;
        const canonical=overviewParams(view);
        if(new URLSearchParams(query).toString()!==canonical) router.replace({pathname:'/clients',query:overviewQuery(view)},undefined,{shallow:true,scroll:false});
    },[ready,params,query,router,view]);
    useEffect(()=>{
        if(!ready || !hasLocations) {setLoading(false);return;}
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
    },[ready,hasLocations,base,token,params,requestKey,retry]);

    const commit=patch=>{
        const next=patchOverview(view,patch);
        router.push({pathname:'/clients',query:overviewQuery(next)},undefined,{shallow:true,scroll:false});
    };
    const clearFilters=()=>{
        setSearch('');
        router.push({pathname:'/clients',query:overviewQuery(clearOverviewFilters(view))},undefined,{shallow:true,scroll:false});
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
                        <Typography color="text.secondary">{t('overview.subtitle')} · {displayMonth(view.month,language)}</Typography></Box>
                    <Button component={Link} href={`/clients/directory?${new URLSearchParams(directoryHref.query).toString()}`} variant="outlined" size="small">{t('overview.directory')}</Button>
                </Stack>
                <SourceFreshness state={freshness} onUpdate={updateSource} {...{t,language}} />
                <Paper variant="outlined" sx={{overflow:'hidden'}}>
                    <Tabs value={view.segment} onChange={(_,segment)=>commit({segment,category:'all',activity:'all',non_member_status:'all',trial:'all'})}
                        variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile aria-label={t('overview.subtitle')}>
                        {SEGMENTS.map(segment=><Tab key={segment} value={segment} label={<Stack direction="row" alignItems="center" gap={1}>
                            <span>{t(`overview.segment.${segment}`)}</span><Chip size="small" component="span" label={tabCount(segment)} />
                        </Stack>} />)}
                    </Tabs>
                    <Typography variant="caption" color="text.secondary" component="p" sx={{m:0,px:2,pb:1.5}}>{t('overview.overlapHelp')}</Typography>
                    <Box component="form" onSubmit={event=>{event.preventDefault();commit({search:search.trim()});}} sx={{p:2,borderTop:'1px solid',borderColor:'divider'}}>
                        <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:'repeat(2,minmax(0,1fr))',lg:options.sites.length>1?'minmax(220px,1fr) repeat(2,minmax(150px,1fr))':'repeat(2,minmax(220px,1fr))'},gap:1.5}}>
                            <Stack direction="row" alignItems="center" gap={0.5}>
                                <Tooltip title={t('overview.previousMonth')}><span><IconButton size="small" disabled={view.month==='1900-01'} aria-label={t('overview.previousMonth')} onClick={()=>commit({month:moveMonth(view.month,-1)})}><ChevronLeftIcon /></IconButton></span></Tooltip>
                                <TextField fullWidth size="small" type="month" label={t('overview.month')} value={monthInput} InputLabelProps={{shrink:true}}
                                    inputProps={{min:'1900-01',max:'2100-12'}}
                                    onChange={event=>{setMonthInput(event.target.value);if(validMonth(event.target.value)) commit({month:event.target.value});}}
                                    onBlur={()=>{if(!validMonth(monthInput)) setMonthInput(view.month);}} />
                                <Tooltip title={t('overview.nextMonth')}><span><IconButton size="small" disabled={view.month==='2100-12'} aria-label={t('overview.nextMonth')} onClick={()=>commit({month:moveMonth(view.month,1)})}><ChevronRightIcon /></IconButton></span></Tooltip>
                            </Stack>
                            {options.sites.length>1 && <TextField select size="small" fullWidth label={t('overview.site')} value={view.site} onChange={event=>commit({site:event.target.value,studio:''})}>
                                <MenuItem value="">{t('overview.allSites')}</MenuItem>
                                {options.sites.map(site=><MenuItem key={site.id} value={String(site.id)}>{site.name}</MenuItem>)}
                            </TextField>}
                            <TextField select size="small" fullWidth label={t('overview.studio')} value={view.studio} disabled={options.studios.length===1}
                                onChange={event=>commit({studio:event.target.value})}>
                                {options.studios.length!==1 && <MenuItem value="">{t('overview.allStudios')}</MenuItem>}
                                {studios.map(studio=><MenuItem key={studio.id} value={String(studio.id)}>{studio.name}</MenuItem>)}
                            </TextField>
                        </Box>
                        <Stack direction={{xs:'column',lg:'row'}} gap={1} sx={{mt:1.5}}>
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
                        </Stack>
                        <Collapse in={moreFilters}>
                            <Box id="monthly-client-extra-filters" sx={{display:'grid',gridTemplateColumns:{xs:'1fr',md:'repeat(2,minmax(0,1fr))'},gap:1.5,pt:2}}>
                                {select('activity',t('overview.activityFilter'),ACTIVITIES,'overview.activity',t('overview.allActivity'))}
                                {select('non_member_status',t('overview.nonMemberFilter'),NON_MEMBER_STATES,'overview.category',t('overview.allActivity'))}
                                {select('trial',t('overview.trialFilter'),TRIAL_FILTERS,'overview.trialFilter',t('overview.allTrials'))}
                                <Stack direction="row" alignItems="center" gap={1}>
                                    <TextField select fullWidth size="small" label={t('overview.sortBy')} value={view.ordering.replace(/^-/, '')}
                                        onChange={event=>commit({ordering:(view.ordering.startsWith('-')?'-':'')+event.target.value})}>
                                        {ORDER_FIELDS.filter(field=>field!=='selected_month_spending' || canViewMoney).map(field=><MenuItem value={field} key={field}>{t(`overview.sort.${field}`)}</MenuItem>)}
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
                {hasLocations && <Paper variant="outlined" sx={{overflow:'hidden'}}>
                    <Box sx={{p:2,borderBottom:'1px solid',borderColor:'divider'}}>
                        <Typography fontWeight={600} role="status" aria-live="polite">
                            {data ? fillText(t('overview.matchCount'),{count:data.count.toLocaleString(language),total:data.total_clients.toLocaleString(language)}) : t('overview.loading')}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">{t('overview.collectionHelp')}</Typography>
                    </Box>
                    <Box role="group" aria-label={t('overview.category')} sx={{p:2,borderBottom:'1px solid',borderColor:'divider'}}>
                        <Typography variant="subtitle2" sx={{mb:1}}>{t('overview.category')}</Typography>
                        <Stack direction="row" gap={1} sx={{overflowX:'auto',pb:1}}>
                            {['all',...categoryOptions(view.segment,data?.category_summary?.categories,view.category)].map(category=>{
                                const count=category==='all' ? data?.category_summary?.total : data?.category_summary?.categories[category];
                                return <Chip key={category} clickable disabled={!data} aria-pressed={view.category===category}
                                    color={view.category===category?'primary':'default'} variant={view.category===category?'filled':'outlined'}
                                    label={`${category==='all'?t('overview.allCategories'):t(`overview.category.${category}`)} · ${count?.toLocaleString(language) ?? '—'}`}
                                    onClick={()=>commit({category})} sx={{flexShrink:0}} />;
                            })}
                        </Stack>
                    </Box>
                    {loading && <LinearProgress aria-label={t('overview.loading')} />}
                    {data?.results.length>0 && <MonthlyClientList rows={data.results} ordering={view.ordering} onSort={onSort}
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
            onUpdated={result=>{setPayload(null);setRetry(n=>n+1);setCreatedNotice(result.state==='closed'?'closed':result.state==='recorded'?'contact':'assignment');if(!result.can_open)setCaseSelection(null);}} {...{token,base,t,language}} />
        <CreateCaseDialog selection={selectedCreation} open={Boolean(selectedCreation)} onClose={()=>setCreationSelection(null)}
            onCreated={onCreated} onExisting={onExisting} actorId={access.user?.id} canCreate={canCreateCases} context={requestKey}
            {...{canViewMoney,token,base,t,language}} />
        <Snackbar open={Boolean(createdNotice)} autoHideDuration={5000} onClose={()=>setCreatedNotice(null)}>
            <Alert severity="success" onClose={()=>setCreatedNotice(null)}>{t(createdNotice==='closed'?'close.saved':createdNotice==='contact'?'contact.saved':createdNotice==='assignment'?'crm.assign.saved':`crm.create.${createdNotice || 'saved'}`)}</Alert>
        </Snackbar>
    </MainPage>;
}
