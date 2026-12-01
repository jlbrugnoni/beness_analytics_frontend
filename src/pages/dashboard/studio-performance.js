import Head from 'next/head';
import Link from 'next/link';
import {useEffect, useMemo, useState} from 'react';
import axios from 'axios';
import {Alert, Box, Button, Checkbox, Chip, DialogActions, DialogContent, DialogTitle, FormControlLabel,
 IconButton, LinearProgress, MenuItem, Paper, Stack, Tab, Tabs, Table, TableBody, TableCell, TableContainer,
 TableHead, TableRow, TextField, Typography} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import {Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts';
import MainPage from '@/pages/mainPage';
import Dialog from '@/components/ResponsiveDialog';
import useFetchToken from '@/components/useFetchUserId';
import useAccess from '@/hooks/useAccess';
import useI18n from '@/hooks/useI18n';
import {normalizeApiNextUrl} from '@/utils/apiPagination';
import {addMonths, lastCompletedMonthValue, currentMonthValue} from '@/utils/dashboardHelpers';
import {charts, colors, metrics, sections, sectionFields, valueAt, visibleTotal, toggleSeries, permittedSections, serviceKeys, serviceLabels, chartLabel, totalLabelSeries} from '@/components/performance/model.mjs';
import styles from '@/styles/tablePage.module.css';

const endpoint='/api/data/analytics/reports/studio-performance/';
const rates=['retention.rate','conversion.rate','conversion.member_rate','conversion.non_member_rate'];
const ui={
 title:['Studio Performance','Rendimiento de estudios'],intro:['Monthly members, attendance, conversion and service sales.','Socios, asistencia, conversión y ventas de servicios por mes.'],
 site:['Country / site','País / sede'],studio:['Studio','Estudio'],all:['All authorized studios','Todos los estudios autorizados'],
 month:['Ending month','Mes final'],year:['Year','Año'],window:['Comparison','Comparación'],months:['months','meses'],
 export:['Download CSV','Descargar CSV'],detail:['Monthly detail','Detalle mensual'],current:['Current section','Sección actual'],allMetrics:['All metrics','Todas las métricas'],
 columns:['Columns','Columnas'],close:['Close','Cerrar'],loading:['Loading report…','Cargando informe…'],
 error:['Could not load the report. Try again.','No se pudo cargar el informe. Inténtalo de nuevo.'],retry:['Retry','Reintentar'],
 missing:['—','—'],none:['No evidence for this selection. Missing data is not zero.','No hay evidencia para esta selección. La ausencia de datos no es cero.'],
 source:['Sources & calculation notes','Fuentes y notas de cálculo'],
 partial:['Partial month','Mes parcial'],provisional:['Provisional conversion','Conversión provisional'],
 note:['Membership sales use activation month; other service sales use sale month. Purchase counts use sale month.','Las ventas de membresías usan el mes de activación; los demás servicios y las compras usan el mes de venta.'],
 switches:['Choose series below. Labels sum only visible series; cards, table and CSV retain all figures.','Selecciona las series. Las etiquetas suman las visibles; tarjetas, tabla y CSV conservan todas las cifras.'],
 coverage:['Observed source dates do not certify complete reporting. Blank values indicate missing evidence; rates with no denominator show N/A.','Las fechas observadas no garantizan datos completos. Los valores vacíos indican falta de evidencia; las tasas sin denominador muestran N/A.'],
 pending:['Some records need classification or activation dates. Known sales exclude unresolved values; see the monthly detail and source notes.','Hay registros sin clasificación o fecha de activación. Las ventas conocidas excluyen valores pendientes; consulta el detalle y las fuentes.'],
 first:['First date','Primera fecha'],last:['Last date','Última fecha'],asof:['As of','Actualizado al'],
 choose:['Choose a country/site to view this report.','Selecciona un país/sede para consultar el informe.'],
 purchaseSource:['Service purchases','Compras de servicios'],attendanceSource:['Attendance','Asistencia'],
 pendingClassification:['Pending classifications','Clasificaciones pendientes'],missingActivation:['Memberships missing activation','Membresías sin activación'],
 unallocated:['Unallocated membership value','Valor de membresías sin asignar'],flags:['Status','Estado'],
 noAccess:['You do not have access to this report.','No tienes acceso a este informe.'],
 detailHint:['Select a month in the table to inspect its complete aggregate breakdown.','Selecciona un mes en la tabla para ver su detalle agregado.'],
};
const text=(pair,es)=>pair?.[es?1:0]||'';
const displayValue=(row,key)=>valueAt(row,key)==null&&['no_source_data','no_snapshot_evidence'].includes(row?.coverage?.[key.split('.')[0]])?'—':format(valueAt(row,key),key);
const format=(value,key)=>value==null?(key.endsWith('rate')?'N/A':'—'):new Intl.NumberFormat('en-US',{minimumFractionDigits:key.startsWith('sales.')?2:0,maximumFractionDigits:2}).format(value)+(key.endsWith('rate')?'%':'');
const monthLabel=(value,es,short=false)=>new Intl.DateTimeFormat(es?'es':'en',{month:short?'short':'long',year:'numeric',timeZone:'UTC'}).format(new Date(value.slice(0,7)+'-01T12:00:00Z'));

function ChartPanel({config,rows,fields,es,currency,onMonth,rate,setRate,selection,setSelection}) {
 const available=config.rate?fields.filter(k=>rates.includes(k)):config.fields.filter(k=>fields.includes(k));
 const active=config.rate?[rate&&available.includes(rate)?rate:available[0]]:available.filter(k=>selection.includes(k));
 const selected=active.filter(Boolean).length?active.filter(Boolean):available.slice(0,1);
 if(!available.length)return null;
 const data=rows.map(row=>({...Object.fromEntries(available.map(k=>[k.replaceAll('.','_'),valueAt(row,k)])),month:row.month,
  label:monthLabel(row.month,es,true),visibleTotal:visibleTotal(row,selected)}));
 const hasData=data.some(row=>row.visibleTotal!=null);
 return <Box component={config.shared?"div":Paper} variant={config.shared?undefined:"outlined"} sx={{p:config.shared?0:2,minWidth:0}}>
  <Typography variant="h6">{text(config.title,es)}{config.money?' · '+currency:''}</Typography>
  {config.rate?<TextField select size="small" label={es?'Tasa':'Rate'} value={selected[0]||''} onChange={e=>setRate(e.target.value)} sx={{mt:1,minWidth:230}}>
   {available.map(k=><MenuItem key={k} value={k}>{text(metrics[k],es)}</MenuItem>)}</TextField>:<Typography variant="caption" color="text.secondary">{config.shared?(es?'Filtros compartidos debajo de los gráficos. Las etiquetas suman las series visibles.':'Shared filters below the charts. Labels sum the visible series.'):text(ui.switches,es)}</Typography>}
  <Box sx={{height:320,mt:2,overflowX:"auto"}}>{!hasData?<Alert severity="info">{text(ui.none,es)}</Alert>:<Box sx={{height:300,width:"100%",minWidth:rows.length*(config.money&&rows.length<12?80:40)}}><ResponsiveContainer width="100%" height="100%">
   {/* Reset the chart's internal series registration when visibility changes so
       stack geometry and total-label anchoring use the same canonical order. */}
   <BarChart key={selected.join('|')} data={data} margin={{top:28,right:12,left:0,bottom:12}} accessibilityLayer onClick={state=>{if(state?.activeLabel)onMonth(rows.find(row=>monthLabel(row.month,es,true)===state.activeLabel));}}>
    <CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="label" tick={{fontSize:11}} minTickGap={12}/>
    <YAxis tick={{fontSize:11}} width={65} tickFormatter={v=>new Intl.NumberFormat('en-US',{notation:'compact'}).format(v)}/>
    <Tooltip formatter={(v,name)=>[format(v,available.find(k=>text(metrics[k],es)===name)||''),name]}/>
    {selected.map(key=><Bar key={key} dataKey={key.replaceAll('.','_')} name={text(metrics[key],es)} stackId="values"
      fill={colors[Math.max(0,config.fields.indexOf(key))%colors.length]} isAnimationActive={false} maxBarSize={65}>
     <LabelList valueAccessor={entry=>entry.payload} content={props=>{
      const row=rows.find(candidate=>candidate.month===props.value?.month),total=visibleTotal(row,selected),box=props.viewBox;
      if(total==null||!box||totalLabelSeries(row,selected)!==key)return null;
      return <text x={Number(box.x)+Number(box.width)/2} y={Number(box.y)-10} textAnchor="middle" fontSize={rows.length<=6?16:13} fontWeight={600} fill="currentColor">{chartLabel(total,{money:config.money,months:rows.length,rate:config.rate})}</text>;
     }}/>
    </Bar>)}
   </BarChart>
  </ResponsiveContainer></Box>}</Box>
  {!config.rate&&!config.shared&&available.length>1&&<Stack direction="row" flexWrap="wrap">{available.map(key=><FormControlLabel key={key} sx={{mr:1}} label={<Typography variant="caption">{text(metrics[key],es)}</Typography>}
   control={<Checkbox size="small" checked={selected.includes(key)} sx={{color:colors[config.fields.indexOf(key)],'&.Mui-checked':{color:colors[config.fields.indexOf(key)]}}} onChange={()=>setSelection(toggleSeries(selected,key))}/>}/>)}</Stack>}
 </Box>;
}

export default function StudioPerformancePage(){
 const token=useFetchToken(),access=useAccess(),{language,t}=useI18n(),es=language==='es';
 const tr=key=>text(ui[key],es);
 const caps=access.capabilities||{},authorized=!!caps.can_view_monthly_dashboard;
 const permissionKey=JSON.stringify(permittedSections(caps));
 const scopeKey=JSON.stringify([access.location_scope,access.allowed_sites,access.effective_allowed_studios]);
 const domains=useMemo(()=>JSON.parse(permissionKey),[permissionKey]);
 const backend=process.env.NEXT_PUBLIC_BACKEND_URL;
 const [sites,setSites]=useState([]),[studios,setStudios]=useState([]);
 const [filters,setFilters]=useState({site:'',studio:'',month:lastCompletedMonthValue(),months:6});
 const [report,setReport]=useState(null),[loading,setLoading]=useState(false),[error,setError]=useState(false),[attempt,setAttempt]=useState(0);
 const [section,setSection]=useState('members'),[allFields,setAllFields]=useState(false),[detail,setDetail]=useState(null),[rate,setRate]=useState('retention.rate'),[exporting,setExporting]=useState(false);
 const [series,setSeries]=useState({});
 const [services,setServices]=useState(serviceKeys),[attendanceTab,setAttendanceTab]=useState('group');
 useEffect(()=>{
  if(!token||!authorized)return;
  const controller=new AbortController();
  async function all(resource){let url=`${backend}/api/data/${resource}/`,out=[];while(url){const {data}=await axios.get(url,{headers:{Authorization:`Token ${token}`},signal:controller.signal});out.push(...(data.results||data));url=normalizeApiNextUrl(data.next,backend);}return out;}
  Promise.all([all('sites'),all('studios')]).then(([s,l])=>{setSites(s);setStudios(l);setFilters(f=>({...f,site:s.some(x=>String(x.id)===String(f.site))?f.site:String(s[0]?.id||''),studio:''}));}).catch(e=>{if(!axios.isCancel(e))setError(true);});
  return()=>controller.abort();
 },[token,authorized,backend,attempt,scopeKey]);
 const query=useMemo(()=>new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([,v])=>v!==''))).toString(),[filters]);
 useEffect(()=>{
  setReport(null);setDetail(null);setError(false);
  if(!token||!authorized||!filters.site)return;
  const controller=new AbortController();setLoading(true);
  axios.get(`${backend}${endpoint}?${query}`,{headers:{Authorization:`Token ${token}`},signal:controller.signal}).then(({data})=>setReport({data,query,permissionKey,scopeKey})).catch(e=>{if(!axios.isCancel(e))setError(true);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  return()=>controller.abort();
 },[token,authorized,backend,filters.site,query,permissionKey,scopeKey,attempt]);
 const data=report?.query===query&&report?.permissionKey===permissionKey&&report?.scopeKey===scopeKey?report.data:null;
 const fields=Object.keys(metrics).filter(k=>domains[k.split('.')[0]]&&data?.sections[k.split('.')[0]]);
 const tabs=Object.keys(sections).filter(s=>sectionFields[s].some(k=>fields.includes(k)));
 const activeSection=tabs.includes(section)?section:tabs[0];
 const attendanceFields=charts[attendanceTab==='private'?'privateAttendance':'attendance'].flatMap(chart=>chart.fields);
 const columns=allFields?fields:(activeSection==='attendance'?attendanceFields:sectionFields[activeSection]||[]).filter(k=>fields.includes(k));
 const rows=data?.months||[],latest=rows.at(-1);
 const canExport=!!caps.can_export_client_data&&!!caps.can_view_client_dashboard;
 const visibleDetail=detail&&rows.find(row=>row.month===detail.month);
 const warnings=data?.warnings||{};
 const pending=Object.entries(warnings).some(([,v])=>Number(v)!==0);
 const [year,month]=filters.month.split('-');
 const years=Array.from({length:new Date().getFullYear()-2019},(_,i)=>String(new Date().getFullYear()-i));
 async function download(){setExporting(true);try{const response=await axios.get(`${backend}${endpoint}?${query}&export=1`,{headers:{Authorization:`Token ${token}`},responseType:'blob'});const url=URL.createObjectURL(response.data);const a=document.createElement('a');a.href=url;a.download=`studio-performance-${filters.month}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch{setError(true);}finally{setExporting(false);}}
 function setMonth(next){if(next<=currentMonthValue())setFilters(f=>({...f,month:next}));}
 return <MainPage hideScopeNotice><Head><title>Beness Analytics | {tr('title')}</title></Head><div className={`${styles.container} responsive-dashboard`}>
 <Stack spacing={2.5} sx={{width:'100%',minWidth:0}}>
 <Box><Stack direction="row" alignItems="center" spacing={1} sx={{mb:0.5}}><IconButton component={Link} href="/dashboard" size="small" aria-label={t("dashboard.title")}><ArrowBackIcon fontSize="small"/></IconButton><Typography variant="body2" color="text.secondary">{t("dashboard.title")} / {t("dashboard.hub.performance.title")}</Typography></Stack><Typography variant="h4" fontWeight={700} sx={{mt:1}}>{tr('title')}</Typography><Typography color="text.secondary">{tr('intro')}</Typography></Box>
 {!authorized?<Alert severity="warning">{tr('noAccess')}</Alert>:<>
 <Paper variant="outlined" sx={{p:2}}><Stack direction="row" gap={2} flexWrap="wrap" alignItems="center">
 <TextField select size="small" label={tr('site')} value={filters.site} onChange={e=>setFilters(f=>({...f,site:e.target.value,studio:''}))} sx={{minWidth:170}}>{sites.map(s=><MenuItem key={s.id} value={String(s.id)}>{s.name}</MenuItem>)}</TextField>
 <TextField select size="small" SelectProps={{displayEmpty:true}} InputLabelProps={{shrink:true}} label={tr('studio')} value={filters.studio} onChange={e=>setFilters(f=>({...f,studio:e.target.value}))} sx={{minWidth:210,maxWidth:'100%'}}><MenuItem value="">{tr('all')}</MenuItem>{studios.filter(s=>String(s.site)===filters.site).map(s=><MenuItem key={s.id} value={String(s.id)}>{s.name}</MenuItem>)}</TextField>
 <Stack direction="row" alignItems="center" gap={1} sx={{maxWidth:'100%'}}><IconButton aria-label={es?'Mes anterior':'Previous month'} onClick={()=>setMonth(addMonths(filters.month,-1))}><ChevronLeftIcon/></IconButton>
 <TextField select size="small" label={tr('month')} value={month} onChange={e=>setMonth(`${year}-${e.target.value}`)} sx={{minWidth:115}}>{Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0')).map(m=><MenuItem key={m} value={m} disabled={`${year}-${m}`>currentMonthValue()}>{new Intl.DateTimeFormat(es?'es':'en',{month:'long'}).format(new Date(2020,Number(m)-1,1))}</MenuItem>)}</TextField>
 <TextField select size="small" label={tr('year')} value={year} onChange={e=>setMonth(`${e.target.value}-${month}`)} sx={{minWidth:85}}>{years.map(y=><MenuItem key={y} value={y}>{y}</MenuItem>)}</TextField>
 <IconButton aria-label={es?'Mes siguiente':'Next month'} disabled={filters.month>=currentMonthValue()} onClick={()=>setMonth(addMonths(filters.month,1))}><ChevronRightIcon/></IconButton></Stack>
 <TextField select size="small" label={tr('window')} value={filters.months} onChange={e=>setFilters(f=>({...f,months:e.target.value}))} sx={{minWidth:135}}>{[3,6,12].map(n=><MenuItem key={n} value={n}>{n} {tr('months')}</MenuItem>)}</TextField>
 {canExport&&<Button variant="outlined" disabled={!data||loading||exporting} onClick={download}>{tr('export')}</Button>}
 </Stack></Paper>
 {loading&&<Box><LinearProgress/><Typography variant="caption">{tr('loading')}</Typography></Box>}
 {error&&<Alert severity="error" action={<Button onClick={()=>setAttempt(n=>n+1)}>{tr('retry')}</Button>}>{tr('error')}</Alert>}
 {!filters.site&&!loading&&<Alert severity="info">{tr('choose')}</Alert>}
 {data&&<>
 <Stack direction="row" spacing={1} flexWrap="wrap"><Chip size="small" label={`${data.month_count} ${tr('months')} · ${data.currency}`}/><Chip size="small" label={`${tr('asof')} ${data.as_of}`}/>{latest?.partial&&<Chip size="small" color="warning" label={tr('partial')}/>}{latest?.conversion?.provisional&&domains.conversion&&<Chip size="small" color="warning" label={tr('provisional')}/>}</Stack>
 {pending&&<Alert severity="warning">{tr('pending')}</Alert>}
 <Box sx={{display:'grid',gridTemplateColumns:{xs:'repeat(2,minmax(0,1fr))',md:'repeat(4,minmax(0,1fr))'},gap:2}}>
 {['retention.current_members','retention.rate','conversion.rate','sales.total'].filter(k=>fields.includes(k)).map(k=><Paper key={k} variant="outlined" sx={{p:2,minWidth:0}}><Typography variant="body2" color="text.secondary">{text(metrics[k],es)}</Typography><Typography variant="h5" sx={{overflowWrap:'anywhere'}}>{displayValue(latest,k)}</Typography><Typography variant="caption">{monthLabel(latest.month,es)}{k.startsWith('sales.')?' · '+data.currency:''}</Typography></Paper>)}
 </Box>
 <Tabs value={activeSection||false} onChange={(_,v)=>setSection(v)} variant="scrollable" scrollButtons="auto" aria-label={tr('title')}>{tabs.map(s=><Tab key={s} value={s} label={text(sections[s],es)}/>)}</Tabs>
 {activeSection==='attendance'&&<Tabs value={attendanceTab} onChange={(_,value)=>setAttendanceTab(value)} aria-label={es?'Tipo de asistencia':'Attendance type'}><Tab value="group" label={es?'Grupales':'Group'}/><Tab value="private" label={es?'Privadas y masajes':'Private & massages'}/></Tabs>}
 <Box component={activeSection==='sales'?Paper:'div'} variant={activeSection==='sales'?'outlined':undefined} sx={{minWidth:0,p:activeSection==='sales'?2:0}}>
 <Box sx={{display:'grid',gridTemplateColumns:{xs:'minmax(0,1fr)',lg:'repeat(2,minmax(0,1fr))'},gap:2}}>
 {(charts[activeSection==='attendance'&&attendanceTab==='private'?'privateAttendance':activeSection]||[]).map(config=><ChartPanel key={config.id} config={config} rows={rows} fields={fields} es={es} currency={data.currency} onMonth={setDetail} rate={rate} setRate={setRate} selection={config.shared?config.fields.filter(key=>services.includes(key.split('.')[1])):series[config.id]||config.fields} setSelection={next=>setSeries(previous=>({...previous,[config.id]:next}))}/>)}</Box>
 {activeSection==='sales'&&<Box sx={{pt:2,mt:2,borderTop:1,borderColor:'divider'}}><Typography variant="body2">{es?'Filtros compartidos para unidades e importe. Un paquete cuenta como una venta. Las devoluciones se reflejan en el importe; no añaden unidades.':'Shared filters for units and amount. A pack counts as one sale. Reversals affect amount without adding units.'}</Typography><Stack direction="row" flexWrap="wrap">{serviceKeys.map(key=><FormControlLabel key={key} label={text(serviceLabels[key],es)} control={<Checkbox checked={services.includes(key)} sx={{color:colors[serviceKeys.indexOf(key)],'&.Mui-checked':{color:colors[serviceKeys.indexOf(key)]}}} onChange={()=>setServices(toggleSeries(services,key))}/>}/>)}</Stack></Box>}
 </Box>
 <Paper variant="outlined" sx={{minWidth:0}}><Stack direction="row" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap={2} sx={{p:2}}><Box><Typography variant="h6">{tr('detail')}</Typography><Typography variant="caption">{tr('detailHint')}</Typography></Box><TextField select size="small" label={tr('columns')} value={allFields?'all':'section'} onChange={e=>setAllFields(e.target.value==='all')}><MenuItem value="section">{tr('current')}</MenuItem><MenuItem value="all">{tr('allMetrics')}</MenuItem></TextField></Stack>
 <TableContainer><Table size="small"><TableHead><TableRow><TableCell sx={{minWidth:150}}>{es?'Mes':'Month'}</TableCell>{columns.map(k=><TableCell key={k} align="right" sx={{minWidth:125}}>{text(metrics[k],es)}{k.startsWith('sales.')?' · '+data.currency:''}</TableCell>)}<TableCell>{tr('flags')}</TableCell></TableRow></TableHead><TableBody>{rows.map(row=><TableRow key={row.month} hover><TableCell><Button size="small" onClick={()=>setDetail(row)} sx={{textTransform:'none'}}>{monthLabel(row.month,es)}</Button></TableCell>{columns.map(k=><TableCell key={k} align="right">{displayValue(row,k)}</TableCell>)}<TableCell sx={{minWidth:180}}>{row.partial&&<Chip size="small" label={tr('partial')}/>} {domains.conversion&&row.conversion?.provisional&&<Chip size="small" label={tr('provisional')}/>}</TableCell></TableRow>)}</TableBody></Table></TableContainer>
 </Paper>
 <Paper variant="outlined" sx={{p:2}} component="details"><Typography component="summary" sx={{cursor:'pointer'}}>{tr('source')}</Typography><Typography variant="body2" sx={{mt:1}}>{tr('note')} {tr('coverage')}</Typography>
 {Object.entries(data.sources).filter(([key])=>key!=='snapshots').map(([key,s])=><Typography key={key} variant="body2">{tr(key==='purchases'?'purchaseSource':'attendanceSource')}: {s.first_date||'—'} → {s.last_date||'—'}</Typography>)}
 <Typography variant="caption" component="p" sx={{mt:1}}>{rows.filter(row=>Object.values(row.coverage).some(v=>v==='no_source_data'||v==='no_snapshot_evidence')).map(row=>monthLabel(row.month,es)).join(' · ')}{rows.some(row=>Object.values(row.coverage).some(v=>v==='no_source_data'||v==='no_snapshot_evidence'))?' — '+tr('none'):''}</Typography>
 {Number(warnings.membership_flag_missing)>0&&<Typography variant="body2">{tr('pendingClassification')}: {warnings.membership_flag_missing}</Typography>}
 {Number(warnings.membership_activation_missing)>0&&<Typography variant="body2">{tr('missingActivation')}: {warnings.membership_activation_missing}</Typography>}
 {domains.sales&&Number(warnings.unallocated_membership_value)!==0&&<Typography variant="body2">{tr('unallocated')}: {format(Number(warnings.unallocated_membership_value),'sales.total')} {data.currency}</Typography>}
 </Paper>
 </>}
 </>}
 </Stack></div>
 <Dialog open={!!visibleDetail&&authorized} onClose={()=>setDetail(null)} fullWidth maxWidth="md"><DialogTitle>{visibleDetail?monthLabel(visibleDetail.month,es):''} · {tr('detail')}</DialogTitle><DialogContent><Typography variant="body2" sx={{mb:2}}>{tr('note')}</Typography><Table size="small"><TableBody>{fields.map(k=><TableRow key={k}><TableCell>{text(metrics[k],es)}{k.startsWith('sales.')?' · '+data?.currency:''}</TableCell><TableCell align="right">{displayValue(visibleDetail,k)}</TableCell></TableRow>)}</TableBody></Table></DialogContent><DialogActions><Button onClick={()=>setDetail(null)}>{tr('close')}</Button></DialogActions></Dialog>
 </MainPage>;
}
