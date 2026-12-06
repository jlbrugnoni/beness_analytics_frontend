import {useEffect,useState} from 'react';
import axios from 'axios';
import {Alert,Box,Button,Chip,CircularProgress,DialogActions,DialogContent,DialogTitle,IconButton,MenuItem,Paper,Stack,Table,TableBody,TableCell,TableContainer,TableHead,TableRow,TextField,Typography} from '@mui/material';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight';
import {Bar,BarChart,CartesianGrid,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import Dialog from '@/components/ResponsiveDialog';
import MonthSelector from '@/components/finance/MonthSelector';
import {api,auth,WorkspaceFrame} from '@/components/finance/workspace/common';
import useAccess from '@/hooks/useAccess';
import useI18n from '@/hooks/useI18n';
import useFinanceSelection from '@/components/finance/useFinanceSelection';


const enabled=process.env.NEXT_PUBLIC_FINANCE_RESULTS_PREVIEW==='1';
const viewMonth=d=>({...d,...d.management});
const amount=v=>v===null||v===undefined?'—':new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}).format(v===0?0:v);
export default function FinanceResults(){
 const access=useAccess(),{language}=useI18n(),es=language==='es';
 const txt=(en,spanish)=>es?spanish:en;
 const [companies,setCompanies]=useState([]);
 const {company,setCompany,month,setMonth}=useFinanceSelection(companies,{enabled:enabled&&access.finance?.can_enter});
 const [open,setOpen]=useState([]),[detail,setDetail]=useState(null),[window,setWindow]=useState(6);
 const [amountBasis,setAmountBasis]=useState('gross');
 const [studio,setStudio]=useState(''),[expenseDetail,setExpenseDetail]=useState(null),[expenseOffset,setExpenseOffset]=useState(0),[expenseBusy,setExpenseBusy]=useState(false),[expenseError,setExpenseError]=useState('');
 const studioQuery=studio?`&studio=${studio}`:'';
 const [exportBusy,setExportBusy]=useState(false),[exportError,setExportError]=useState('');
 const exportCsv=async()=>{setExportBusy(true);setExportError('');try{const {data}=await axios.get(api(`results/export/?company=${company}&month=${month}${studioQuery}`),{...auth(),responseType:'blob'});const url=URL.createObjectURL(data),link=document.createElement('a');link.href=url;link.download=`finance-results-${company}-${studio||'company'}-${month}.csv`;document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);}catch{setExportError(txt('Could not export financial results. Check export permission and try again.','No se pudieron exportar los resultados. Comprueba el permiso de exportación e inténtalo de nuevo.'));}finally{setExportBusy(false);}};
 const [year,monthNumber]=month.split('-').map(Number),previousDate=new Date(Date.UTC(year,monthNumber-2,1));
 const previousMonth=`${previousDate.getUTCFullYear()}-${String(previousDate.getUTCMonth()+1).padStart(2,'0')}`;
 const periods=[month,previousMonth];
 const monthLabel=period=>new Intl.DateTimeFormat(es?'es':'en',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${period}-01T00:00:00Z`));
 const detailMonth=detail?.month||month;
 const extraordinaryKind=detail?.metric==='extraIn'?'inflow':detail?.metric==='extraOut'?'outflow':null;
 const [report,setReport]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [trendReport,setTrendReport]=useState(null),[trendBusy,setTrendBusy]=useState(false),[trendError,setTrendError]=useState('');
 const allowed=enabled&&access.finance?.can_enter;
 const selectedCompany=companies.find(c=>String(c.id)===company);
 const initialStudio=selectedCompany&&!selectedCompany.company_total_allowed?String(selectedCompany.studios[0]?.id||''):'';
 useEffect(()=>{setStudio(initialStudio);},[company,initialStudio]);
 useEffect(()=>{let live=true;if(!allowed)return undefined;
  axios.get(api('results/companies/'),auth()).then(({data})=>{if(live)setCompanies(data);}).catch(()=>{if(live)setError(txt('Could not load financial results.','No se pudieron cargar los resultados.'));});
  return()=>{live=false;};
 // Text follows language changes without resetting the selected company.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[allowed]);
 useEffect(()=>{let live=true;setReport(null);setDetail(null);setError('');if(!allowed||!company||(selectedCompany&&!selectedCompany.company_total_allowed&&!studio))return undefined;
  setBusy(true);axios.get(api(`results/?company=${company}&month=${month}${studioQuery}`),auth()).then(({data})=>{if(live)setReport(data);}).catch(()=>{if(live)setError(txt('Could not load financial results. Reload or check company access.','No se pudieron cargar los resultados. Recarga o comprueba el acceso a la empresa.'));}).finally(()=>{if(live)setBusy(false);});
  return()=>{live=false;};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[allowed,company,month,studioQuery]);
 useEffect(()=>{let live=true;setTrendReport(null);setTrendError('');if(!allowed||!detail)return undefined;
  setTrendBusy(true);axios.get(api(`results/?company=${company}&month=${detail.month}&months=${window}${studioQuery}`),auth()).then(({data})=>{if(live)setTrendReport(data);}).catch(()=>{if(live)setTrendError(txt('Could not load the chart.','No se pudo cargar el gráfico.'));}).finally(()=>{if(live)setTrendBusy(false);});
  return()=>{live=false;};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[allowed,company,detail,window,studioQuery]);
 useEffect(()=>{let live=true;setExpenseDetail(null);setExpenseError('');if(!allowed||(!detail?.category&&!extraordinaryKind))return undefined;
  setExpenseBusy(true);const subcategory=detail.item?`&subcategory=${detail.item.id??0}`:'';
  const path=extraordinaryKind?`results/extraordinary-details/?company=${company}&month=${detail.month}${studioQuery}&kind=${extraordinaryKind}&offset=${expenseOffset}&basis=provisional`:`results/expense-details/?company=${company}&month=${detail.month}${studioQuery}&category=${detail.category.id??0}${subcategory}&offset=${expenseOffset}&basis=provisional`;
  axios.get(api(path),auth()).then(({data})=>{if(live)setExpenseDetail(data);}).catch(()=>{if(live)setExpenseError(txt('Could not load contributing records.','No se pudieron cargar los registros incluidos.'));}).finally(()=>{if(live)setExpenseBusy(false);});
  return()=>{live=false;};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[allowed,company,detail,expenseOffset,studioQuery,extraordinaryKind]);
 const datasets=(report?.months||[]).map(viewMonth),currency=report?.currency||companies.find(c=>String(c.id)===company)?.currency||'';
 const groups=new Map();datasets.forEach(d=>d.categories.forEach(c=>{const old=groups.get(c.id);groups.set(c.id,{...c,items:[...new Map([...(old?.items||[]),...c.items].map(i=>[i.id,i])).values()]});}));
 const categories=[...groups.values()].sort((a,b)=>(a.name||'').localeCompare(b.name||''));
 const categoryLabel=c=>c.name||txt('Unclassified expenses','Gastos sin clasificar');
 const categoryFor=(d,c)=>{const found=d.categories.find(x=>x.id===c.id);return {...(found||c),net:found?found.net:'0.00',gross:found?found.gross:'0.00',items:c.items.map(i=>{const original=found?.items.find(x=>x.id===i.id);return {...i,net:original?original.net:'0.00',gross:original?original.gross:'0.00'};})};};
 const toggle=id=>setOpen(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);
 const openDetail=(category,item=null,period=month)=>{setExpenseOffset(0);setDetail({category,item,month:period,gross:amountBasis==='gross'});};
 const metricLabels={extraIn:txt('Extraordinary inflows','Ingresos extraordinarios'),extraOut:txt('Extraordinary outflows','Egresos extraordinarios'),sales:txt('Sales income','Ingresos por ventas'),costs:txt('Total net operating expenses','Total de gastos operativos netos'),sales_gross:txt('Recorded sales payments · tax included','Pagos de ventas registrados · con impuestos'),expense_gross:txt('Recorded expenses · tax included','Gastos registrados · con impuestos'),costs_gross:txt('Recorded operating expenses · tax included','Gastos operativos registrados · con impuestos')};
 const grossTrend=detail?.gross||['sales_gross','expense_gross','costs_gross'].includes(detail?.metric);
 const trend=[...(trendReport?.months||[])].map(viewMonth).reverse().map(d=>{const c=d.categories.find(c=>c.id===detail?.category?.id),key=grossTrend?'gross':'net',item=c?.items.find(i=>i.id===detail?.item?.id);const value=detail?.metric?d[detail.metric]:detail?.item?(item?item[key]:'0.00'):c?c[key]:'0.00';return {month:d.month,value:value==null?null:Number(value)};});
 const summaryRow=(name,getValue,{strong=false,negative=false,result=false,final=false,level=1,metric=null}={})=><ResultRow label={name} values={datasets.map(d=>{const v=getValue(d);return v==null?null:Number(v)*(negative?-1:1);})} strong={strong} result={result} final={final} level={level} action={metric?index=>{setExpenseOffset(0);setDetail({metric,month:periods[index]});}:undefined}/>;
 const section=(name,note)=><Box sx={{pt:4,pb:1.5}}><Typography variant="h6" fontWeight={700}>{name}</Typography>{note&&<Typography variant="body2" color="text.secondary" sx={{mt:0.5}}>{note}</Typography>}</Box>;
 return <WorkspaceFrame title={txt('Financial results','Resultados financieros')} current="results" company={company} month={month}>
 {!allowed?<Alert severity="info">{txt('This preview is available only in the local finance review environment.','Esta vista previa solo está disponible en el entorno local de revisión financiera.')}</Alert>:<>
 <Alert severity="info">{txt('Monthly management estimates use the recorded data and agreed tax assumptions. Warnings identify missing information without blocking the whole month.','Las estimaciones mensuales usan los datos registrados y los impuestos acordados. Las advertencias señalan información pendiente sin bloquear todo el mes.')}</Alert>
 <Paper variant="outlined" sx={{p:2}}><Stack direction="row" gap={2} flexWrap="wrap" alignItems="center">
 <TextField select size="small" label={txt('Company','Empresa')} value={company} onChange={e=>{const value=e.target.value,c=companies.find(c=>String(c.id)===value);setCompany(value);setStudio(c&&!c.company_total_allowed?String(c.studios[0]?.id||''):'');}} sx={{minWidth:240}}><MenuItem value="">{txt('Select a company','Selecciona una empresa')}</MenuItem>{companies.map(c=><MenuItem key={c.id} value={String(c.id)}>{c.name}</MenuItem>)}</TextField>
 <MonthSelector value={month} onChange={value=>{setMonth(value);setDetail(null);}} allowEmpty={false}/>
 <TextField select size="small" label={txt('Studio','Estudio')} InputLabelProps={{shrink:true}} SelectProps={{displayEmpty:true}} value={studio} onChange={e=>setStudio(e.target.value)} disabled={!company} sx={{minWidth:220}}>{(!selectedCompany||selectedCompany.company_total_allowed)&&<MenuItem value="">{txt('Company total','Total de la empresa')}</MenuItem>}{(selectedCompany?.studios||[]).map(s=><MenuItem key={s.id} value={String(s.id)}>{s.name}</MenuItem>)}</TextField>
 <TextField select size="small" label={txt('Income / expenses','Ingresos / gastos')} value={amountBasis} onChange={e=>{setAmountBasis(e.target.value);setDetail(null);}} sx={{minWidth:240}}><MenuItem value="gross">{txt('Recorded · tax included','Registrados · con impuestos')}</MenuItem><MenuItem value="net">{txt('Net · tax excluded','Netos · sin impuestos')}</MenuItem></TextField>
 {access.capabilities?.can_export_finance&&<Button disabled={!report||busy||exportBusy} onClick={exportCsv}>{exportBusy?txt('Exporting…','Exportando…'):txt('Export CSV','Exportar CSV')}</Button>}<Chip size="small" label={currency}/>
 </Stack></Paper>
 {exportError&&<Alert severity="error">{exportError}</Alert>}
 {error&&<Alert severity="error">{error}</Alert>}{busy&&<CircularProgress/>}
 {report&&<>
 {datasets.some(d=>visibleIssues(d).length>0||d.final==null||Number(d.fees)>0)&&<Alert severity="warning">{txt("Provisional results: pending imports, excluded records and estimated fees or taxes can change these amounts. Review the warnings below.","Resultados provisionales: importaciones pendientes, registros excluidos y estimaciones de impuestos o comisiones pueden cambiar estos importes. Revisa las advertencias abajo.")}</Alert>}
 <Stack direction="row" gap={1} flexWrap="wrap"><Button onClick={()=>setOpen(categories.map(c=>c.id))}>{txt('Expand all categories','Expandir todas las categorías')}</Button><Button onClick={()=>setOpen([])}>{txt('Collapse categories','Contraer categorías')}</Button></Stack>
 <Box sx={{bgcolor:'background.paper',p:{xs:2,md:3},borderRadius:1,minWidth:0}}>
 <Box sx={{overflowX:'auto'}}><Box sx={{minWidth:520}}>
 <Box sx={{display:'grid',gridTemplateColumns:columns,alignItems:'end',gap:2,pb:2,borderBottom:'1px solid',borderColor:'divider'}}>
 <Box><Typography variant="h6" fontWeight={700}>{txt('Monthly result · provisional','Resultado mensual · provisional')}</Typography><Typography variant="body2" color="text.secondary">{currency}</Typography></Box>
 {periods.map((period,index)=><Box key={period} sx={{textAlign:'right'}}><Typography variant="caption" color="text.secondary">{index===0?txt('Selected month','Mes seleccionado'):txt('Previous month','Mes anterior')}</Typography><Typography fontWeight={700} sx={{textTransform:'capitalize'}}>{monthLabel(period)}</Typography></Box>)}
 </Box>
 {section(txt('Income','Ingresos'),amountBasis==='gross'?txt('Recorded payments · tax included','Pagos registrados · con impuestos'):txt('Net amounts · tax excluded','Importes netos · sin impuestos'))}
 {summaryRow(txt('Sales income · payment month','Ingresos por ventas · mes del pago'),d=>amountBasis==='gross'?d.sales_gross:d.sales,{strong:true,metric:amountBasis==='gross'?'sales_gross':'sales'})}
 {summaryRow(txt('Withheld processing fees · estimated','Comisiones retenidas · estimadas'),d=>d.fees,{negative:true})}
 {section(txt('Operating expenses','Gastos operativos'),amountBasis==='gross'?txt('Recorded category amounts · tax included. Items awaiting classification remain flagged.','Importes registrados por categoría · con impuestos. Los elementos pendientes de clasificación siguen señalados.'):txt('Net amounts · tax excluded','Importes netos · sin impuestos'))}
 {categories.map(category=><CategoryRows key={category.id??'unclassified'} categories={datasets.map(d=>categoryFor(d,category))} periods={periods} expanded={open.includes(category.id)} toggle={()=>toggle(category.id)} label={categoryLabel} onDetail={openDetail} es={es} amountBasis={amountBasis}/>)}
 {summaryRow(amountBasis==='gross'?txt('Total recorded operating expenses','Total de gastos operativos registrados'):txt('Total net operating expenses','Total de gastos operativos netos'),d=>amountBasis==='gross'?d.costs_gross:d.costs,{negative:true,strong:true,level:0,metric:amountBasis==='gross'?'costs_gross':'costs'})}
 {section(txt('Calculated results · taxes excluded','Resultados calculados · sin impuestos'),txt('Operating results exclude tax. Missing expense months use the bank month; unclassified expenses are provisionally operating. Saved records stay unchanged.','El resultado operativo excluye impuestos. Sin mes del gasto se usa el mes bancario; los gastos sin clasificar se consideran operativos provisionalmente. No se modifican los registros.'))}
 {studio?<>
 {summaryRow(txt('Direct operating expenses','Gastos operativos directos'),d=>d.direct_costs,{negative:true})}
 {summaryRow(txt('Studio result before administration','Resultado del estudio antes de administración'),d=>d.activity_before_administration,{result:true})}
 {summaryRow(txt('Allocated administration','Administración repartida'),d=>d.administration_costs,{negative:true,strong:true})}
 <Typography variant="caption" color="text.secondary" sx={{pl:3}}>{txt('Allocated by each studio’s share of company gross sales in the expense month.','Repartida según el peso de las ventas brutas de cada estudio en el mes del gasto.')}</Typography>
 {summaryRow(txt('Studio result after administration','Resultado del estudio después de administración'),d=>d.activity,{result:true})}
 </>:summaryRow(txt('Operating activity result','Resultado de la actividad operativa'),d=>d.activity,{result:true})}
 <Box component="details" sx={{pt:4,'&[open] > summary .tax-chevron':{transform:'rotate(90deg)'}}}>
 <Box component="summary" sx={{display:'flex',alignItems:'center',gap:1,cursor:'pointer',listStyle:'none','&::-webkit-details-marker':{display:'none'},'&:focus-visible':{outline:'2px solid',outlineColor:'primary.main',outlineOffset:4}}}>
 <KeyboardArrowRightIcon className="tax-chevron" aria-hidden="true"/>
 <Typography component="span" variant="h6" fontWeight={700}>{txt('Tax analysis','Análisis de impuestos')}</Typography>
 </Box>
 <Typography variant="body2" color="text.secondary" sx={{mt:0.5,mb:1.5}}>{txt('Tax amounts shown separately from the operating activity result.','Impuestos separados del resultado de la actividad operativa.')}</Typography>
 {summaryRow(txt('Tax collected on sales','Impuestos cobrados en ventas'),d=>d.collected)}
 {summaryRow(txt('Total tax paid on expenses','Total de impuestos pagados en gastos'),d=>d.paid)}
 {summaryRow(txt('Tax paid minus tax collected · comparison','Impuesto pagado menos cobrado · comparación'),d=>d.management_tax_difference,{strong:true})}
 {summaryRow(txt('Non-recoverable purchase tax · cost','Impuesto de compras llevado al costo'),d=>d.borne)}
 </Box>
 {section(txt('Final result','Resultado final'))}
 {summaryRow(studio?txt('Studio result after administration','Resultado del estudio después de administración'):txt('Operating activity result','Resultado de la actividad operativa'),d=>d.activity,{strong:true})}
 {summaryRow(txt('Non-recoverable tax adjustment','Ajuste por impuestos llevados al costo'),d=>d.borne,{negative:true})}
 {datasets.some(d=>Number(d.tax_writeoff)>0)&&summaryRow(txt('Other tax adjustments','Otros ajustes de impuestos'),d=>d.tax_writeoff,{negative:true})}
 {summaryRow(txt('Result after tax cost','Resultado después del costo de impuestos'),d=>d.after_tax,{strong:true})}
 {summaryRow(txt('Extraordinary inflows','Ingresos extraordinarios'),d=>d.extraIn,{metric:'extraIn'})}
 {summaryRow(txt('Extraordinary outflows','Egresos extraordinarios'),d=>d.extraOut,{negative:true,metric:'extraOut'})}
 {summaryRow(txt('Final management result · provisional','Resultado final de gestión · provisional'),d=>d.final,{result:true,final:true})}
 </Box></Box></Box>
 <Typography variant="caption" color="text.secondary">{txt('Click an amount for its 6/12-month chart; categories and extraordinary flows also show contributing records. Bank and cash collections are not added to sales again.','Pulsa un importe para ver su gráfico de 6/12 meses; las categorías y los movimientos extraordinarios muestran sus registros. Los cobros de banco y efectivo no se suman de nuevo a las ventas.')}</Typography>
 <Box component="details"><Typography component="summary" sx={{cursor:'pointer'}}>{txt('Assumptions, coverage and review warnings','Supuestos, cobertura y advertencias de revisión')}</Typography>{datasets.map(d=><Box key={d.month} sx={{py:1}}><Typography fontWeight={700}>{monthLabel(d.month)}</Typography><Typography variant="body2">{txt('Recorded gross sales','Ventas brutas registradas')}: {amount(d.sales_gross)} · {txt('Recorded expense total','Total de gastos registrado')}: {amount(d.expense_gross)}</Typography><Typography variant="body2">{txt('Net expenses used in estimate','Gastos netos usados en la estimación')}: {amount(d.costs_known)} · {txt('Expense tax used in estimate','Impuestos usados en la estimación')}: {amount(d.paid_known)}</Typography><Typography variant="body2">{Object.entries(d.provenance).map(([k,v])=>`${issueLabel(k,es)}: ${v}`).join(' · ')||txt('No source records in this period','Sin registros de origen en este período')}</Typography>{visibleIssues(d).map(([k,v])=><Typography variant="body2" color="warning.dark" key={k}>{issueLabel(k,es)}: {v}</Typography>)}</Box>)}<Typography variant="caption">{txt('Report coverage is not automatically certified. Fees use the daily payment-method estimate; separate bank charges remain recorded expenses.','La cobertura de los informes no se certifica automáticamente. Las comisiones se estiman por día y método de pago; los cargos bancarios separados siguen siendo gastos registrados.')}</Typography></Box>
 </>}
 </>}
 <Dialog open={allowed&&!!detail} onClose={()=>setDetail(null)} maxWidth="md" fullWidth><DialogTitle>{detail?.metric?metricLabels[detail.metric]:detail?(detail.item?.name||categoryLabel(detail.category)):''} · {monthLabel(detailMonth)}</DialogTitle><DialogContent>
 <Typography variant="body2" sx={{mb:2}}>{grossTrend?txt('Recorded monthly amounts · tax included. Pending source information can affect completeness.','Importes mensuales registrados · con impuestos. La información pendiente puede afectar la integridad.'):txt('Provisional monthly totals · tax excluded. Uses the same assumptions as the statement.','Totales mensuales provisionales · sin impuestos. Se usan los mismos supuestos del estado de resultados.')}</Typography>
 <TextField select size="small" label={txt('Trend','Tendencia')} value={window} onChange={e=>setWindow(Number(e.target.value))} sx={{mb:2,minWidth:150}}>{[6,12].map(n=><MenuItem key={n} value={n}>{n} {txt('months','meses')}</MenuItem>)}</TextField>
 {trendBusy&&<CircularProgress/>}{trendError&&<Alert severity="error">{trendError}</Alert>}
 <Box sx={{height:240,minWidth:0}}><ResponsiveContainer width="100%" height="100%"><BarChart data={trend}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="month" tick={{fontSize:11}}/><YAxis width={65} tickFormatter={v=>new Intl.NumberFormat('en-US',{notation:'compact'}).format(v)}/><Tooltip formatter={v=>[amount(v)+' '+currency,(detail?.metric?metricLabels[detail.metric]:grossTrend?txt('Recorded expense','Gasto registrado'):txt('Net expense','Gasto neto'))]}/><Bar dataKey="value" fill="#24678c" isAnimationActive={false}/></BarChart></ResponsiveContainer></Box>
 {(detail?.category||extraordinaryKind)&&<Box sx={{mt:3}}>
 <Typography variant="h6">{txt('Contributing records','Registros incluidos')}</Typography>
 {expenseBusy&&<CircularProgress size={24}/>} {expenseError&&<Alert severity="error">{expenseError}</Alert>}
 {expenseDetail?.restricted_details&&<Alert severity="info">{txt('Some source details are restricted by your account or sensitive-detail permissions. Chart totals still include them.','Algunos detalles están restringidos por tus permisos de cuenta o datos sensibles. Los totales del gráfico los incluyen.')}</Alert>}
 {expenseDetail?.allocation_pending&&<Alert severity="warning">{txt('Administration allocation is pending until this month has complete, positive company sales.','El reparto de administración queda pendiente hasta tener ventas completas y positivas de la empresa en este mes.')}</Alert>}
 {expenseDetail&&<><TableContainer><Table size="small"><TableHead><TableRow>{[extraordinaryKind==='inflow'?txt('Bank date / operation month','Fecha bancaria / mes de operación'):txt('Date / expense month','Fecha / mes del gasto'),txt('Description / source','Descripción / origen'),txt('Assignment','Asignación'),...(extraordinaryKind==='inflow'?[]:[txt('Gross','Bruto')]),extraordinaryKind==='inflow'?txt('Amount received','Importe recibido'):txt('Net expense','Gasto neto')].map(label=><TableCell key={label}>{label}</TableCell>)}</TableRow></TableHead><TableBody>{expenseDetail.results.map(row=><TableRow key={row.id}>
 <TableCell sx={{whiteSpace:'nowrap'}}>{row.date}<Typography variant="caption" display="block">{row.period?.slice(0,7)||'—'}</Typography></TableCell>
 <TableCell>{row.description||row.bank_concept||'—'}{row.description&&row.bank_concept&&<Typography variant="caption" display="block" color="text.secondary">{row.bank_concept}</Typography>}<Typography variant="caption" display="block" color="text.secondary">{row.account} · {row.report||txt(row.origin==='manual'?'Manual entry':'Imported record',row.origin==='manual'?'Registro manual':'Registro importado')}</Typography></TableCell>
 <TableCell>{row.allocation==='administration'?txt('Shared administration','Administración compartida'):row.studio||'—'}<Typography variant="caption" display="block">{row.subcategory||row.category||txt('Unclassified','Sin clasificar')}</Typography></TableCell>
 {extraordinaryKind!=='inflow'&&<TableCell align="right" sx={{whiteSpace:'nowrap'}}>{amount(row.gross)}</TableCell>}<TableCell align="right" sx={{whiteSpace:'nowrap'}}>{amount(row.net)}{row.estimated&&<Typography variant="caption" display="block" color="warning.dark">{txt('Estimated','Estimado')}</Typography>}</TableCell>
 </TableRow>)}</TableBody></Table></TableContainer>
 {!expenseDetail.results.length&&<Typography sx={{py:2}} variant="body2">{txt('No accessible records for this selection.','No hay registros accesibles para esta selección.')}</Typography>}
 {studio&&<Typography variant="caption" color="text.secondary">{txt('Shared rows show only this studio’s allocated amounts.','Las filas compartidas muestran solo los importes asignados a este estudio.')}</Typography>}
 <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{mt:2}}><Button disabled={expenseBusy||expenseOffset===0} onClick={()=>setExpenseOffset(v=>Math.max(0,v-50))}>{txt('Previous','Anterior')}</Button><Typography variant="caption">{expenseDetail.count?`${expenseOffset+1}–${Math.min(expenseOffset+50,expenseDetail.count)} / ${expenseDetail.count}`:'0'} {txt('accessible records','registros accesibles')}</Typography><Button disabled={expenseBusy||expenseOffset+50>=expenseDetail.count} onClick={()=>setExpenseOffset(v=>v+50)}>{txt('Next','Siguiente')}</Button></Stack>
 </>}
 </Box>}
 </DialogContent><DialogActions><Button onClick={()=>setDetail(null)}>{txt('Close','Cerrar')}</Button></DialogActions></Dialog>
 </WorkspaceFrame>;
}
const columns='minmax(220px, 1fr) repeat(2, minmax(130px, 180px))';
function ResultRow({label,values,strong=false,result=false,final=false,level=1,action,restricted=false}){
 const {language}=useI18n();
 const display=value=>value==null?(language==='es'?'Pendiente':'Pending'):amount(value);
 return <Box sx={{display:'grid',gridTemplateColumns:columns,gap:2,alignItems:'center',minHeight:48,py:result?2:0.75,mt:result?2:0,borderTop:result?'2px solid':undefined,borderBottom:result?'1px solid':undefined,borderColor:final?'primary.main':'divider',bgcolor:final?'primary.main':result?'action.hover':undefined,color:final?'primary.contrastText':undefined,borderRadius:result?1:0,px:0}}>
 <Box sx={{pl:result?1.5:level*3,display:'flex',alignItems:'center',minWidth:0,gap:0.5}}>{typeof label==='string'?<Typography fontWeight={result?700:strong?600:400} variant={result?'subtitle1':'body2'}>{label}</Typography>:label}</Box>
 {values.map((value,index)=><Box key={index} sx={{textAlign:'right',fontVariantNumeric:'tabular-nums',whiteSpace:'nowrap'}}>{action?<Button disabled={restricted} onClick={()=>action(index)} size="small" sx={{fontWeight:strong?700:400,color:value==null?'warning.dark':'text.primary',fontVariantNumeric:'tabular-nums',minWidth:0,px:0.5}}>{display(value)}</Button>:<Typography variant={result?'h6':'body2'} color={value==null&&!final?'warning.dark':undefined} fontWeight={result?700:strong?600:400}>{display(value)}</Typography>}</Box>)}
 </Box>;
}
function CategoryRows({categories,periods,expanded,toggle,label,onDetail,es,amountBasis}){
 const category=categories[0],restricted=false,key=amountBasis==='gross'?'gross':'net';
 return <>
 <ResultRow level={1} strong values={categories.map(c=>c[key]==null?null:-Number(c[key]))} restricted={restricted} action={index=>onDetail(categories[index],null,periods[index])} label={<><IconButton size="small" onClick={toggle} aria-label={(expanded?(es?'Contraer ':'Collapse '):(es?'Expandir ':'Expand '))+label(category)} aria-expanded={expanded}>{expanded?<KeyboardArrowDownIcon/>:<KeyboardArrowRightIcon/>}</IconButton><Typography variant="body2" fontWeight={700}>{label(category)}</Typography>{restricted&&<Chip size="small" sx={{ml:1}} label={es?'Detalle restringido':'Restricted details'}/>}</>}/>
 {expanded&&category.items.map(item=><ResultRow key={item.id??'uncategorized'} level={3} label={item.name||(es?'Sin subcategoría':'No subcategory')} values={categories.map(c=>{const value=c.items.find(i=>i.id===item.id)?.[key];return value===undefined?0:value===null?null:-Number(value);})} restricted={restricted} action={index=>onDetail(categories[index],item,periods[index])}/>)}
 </>;
}

function issueLabel(key,es){
 const labels={management_sales_tax_estimated:['Sales tax estimated from agreed assumptions','Impuesto de ventas estimado según lo acordado'],management_expense_tax_estimated:['Expense tax estimated from the company default','Impuestos de gastos estimados según el valor de la empresa'],management_tax_treatment_assumed:['Purchase-tax treatment estimated from agreed assumptions','Tratamiento fiscal estimado según lo acordado'],management_unclassified_as_operating:['Unclassified expenses counted as operating for this estimate','Gastos sin clasificar incluidos como operativos en la estimación'],management_bank_month_used:['Expenses using the bank month for this estimate','Gastos que usan el mes bancario en la estimación'],management_unestimated_fees_excluded:['Unestimated fees are excluded; result may be overstated','Comisiones sin estimar excluidas; el resultado puede estar sobreestimado'],management_unallocated_expenses_excluded:['Unassigned/shared costs cannot yet be attributed to this studio','Costos sin asignar o compartidos aún no atribuibles a este estudio'],sales_tax_management_default:['Sales tax uses the approved company management profile','Impuesto de ventas según el perfil de gestión aprobado'],historical_tax_default:['Expenses using the approved historical tax default','Gastos con el impuesto histórico predeterminado'],administration_allocation_pending:['Shared administration allocation pending','Reparto de administración pendiente'],allocation_source_pending:['Company sales basis for administration is incomplete or non-positive','La base de ventas para repartir administración está incompleta o no es positiva'],extraordinary_studio_missing:['Extraordinary inflows without a studio assignment','Ingresos extraordinarios sin estudio asignado'],expense_studio_missing:['Expenses without a studio assignment','Gastos sin estudio asignado'],sales_studio_missing:['Sales without a valid studio assignment','Ventas sin estudio válido'],tax_default_estimate:['Company-default tax estimates awaiting review','Estimaciones de impuestos pendientes de revisión'],tax_eligibility_pending:['Purchase tax credit treatment unconfirmed','Tratamiento del crédito de compras sin confirmar'],tax_opening_unconfirmed:['Opening credit unconfirmed','Crédito inicial sin confirmar'],tax_prior_period_pending:['An earlier tax month has pending information','Un mes fiscal anterior tiene información pendiente'],tax_before_opening_month:['Period precedes the configured opening month','El período es anterior al mes inicial configurado'],tax_settlement_changed:['Linked tax movement changed; review link','Movimiento fiscal vinculado cambiado; revisar vínculo'],tax_refund_exceeds_credit:['Tax refund exceeds available credit','La devolución supera el crédito disponible'],tax_payment_exceeds_balance:['Tax payment exceeds the assessed balance','El pago supera el saldo calculado'],tax_writeoff_exceeds_credit:['Write-off exceeds available credit','La baja supera el crédito disponible'],alegra_payments:['Alegra payments','Pagos de Alegra'],mindbody_sales:['Mindbody sales','Ventas de Mindbody'],expense_movements:['Expense records','Registros de gastos'],customer_refund_link_pending:['Original sale link for refund pending','Vínculo de venta original de devolución pendiente'],expense_tax_missing:['Expense tax not specified','Impuestos de gastos sin especificar'],expense_period_missing:['Expense month missing','Mes del gasto pendiente'],expense_treatment_missing:['Category treatment pending','Tratamiento de categoría pendiente'],expense_review:['Expenses awaiting operational review','Gastos pendientes de revisión operativa'],sales_tax_missing:['Sales tax information pending','Impuestos de ventas pendientes'],sales_review:['Sales awaiting review','Ventas pendientes de revisión'],payment_link:['Invoice/payment link needs review','Vínculo de factura y pago pendiente'],invoice_without_payments:['Invoices without payment coverage','Facturas sin cobertura de pagos'],fee_policy_missing:['Fee policy or payment method missing','Falta política de comisiones o método de pago'],cancellation_review:['Cancelled invoice treatment pending','Tratamiento de factura anulada pendiente'],refund_fee_review:['Processing fees on refunds need review','Comisiones de devoluciones pendientes'],reimbursement_link_pending:['Reimbursement linkage pending','Vínculo de reembolso pendiente'],pending_bank_import:['Pending bank import decisions','Decisiones de importación bancaria pendientes'],pending_payment_import:['Pending payment import decisions','Decisiones de importación de pagos pendientes'],pending_sales_import:['Pending invoice import decisions','Decisiones de importación de facturas pendientes'],sales_source_invalid:['Invalid sales source facts','Datos de ventas no válidos'],movement_source_invalid:['Invalid expense source facts','Datos de gastos no válidos'],extraordinary_tax_missing:['Extraordinary expense tax pending','Impuestos de gastos extraordinarios pendientes']};
 return labels[key]?.[es?1:0]||key;
}

// Carry-forward setup is deferred from the operational management UI.
const hiddenBalanceIssues=new Set(['tax_opening_unconfirmed','tax_prior_period_pending','tax_before_opening_month','tax_refund_exceeds_credit','tax_payment_exceeds_balance']);
const visibleIssues=d=>Object.entries(d.issues||{}).filter(([key])=>!hiddenBalanceIssues.has(key));
