import {useEffect,useState} from 'react';
import axios from 'axios';
import {Alert,Button,CircularProgress,DialogActions,DialogContent,DialogTitle,Paper,Stack,Typography} from '@mui/material';
import Dialog from '@/components/ResponsiveDialog';
import useI18n from '@/hooks/useI18n';
import {api,auth} from '@/components/finance/workspace/common';

export default function HistoricalTaxSetup({company}){
 const {language}=useI18n(),es=language==='es',txt=(en,spanish)=>es?spanish:en;
 const [enabled,setEnabled]=useState(false),[preview,setPreview]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[done,setDone]=useState(false);
 useEffect(()=>{let live=true;axios.get(api('historical-tax-setup/'),auth()).then(({data})=>{if(live)setEnabled(data.enabled);}).catch(()=>{});return()=>{live=false;};},[]);
 const showPreview=async()=>{setBusy(true);setError('');try{const {data}=await axios.post(api('historical-tax-setup/preview/'),{company:Number(company)},auth());setPreview(data);}catch{setError(txt('Could not prepare tax setup. Check company-wide migration, settings, edit/reopen and account permissions.','No se pudo preparar la configuración. Comprueba los permisos de migración, configuración, edición/reapertura y cuentas de la empresa.'));}finally{setBusy(false);}};
 const apply=async()=>{setBusy(true);setError('');try{await axios.post(api('historical-tax-setup/apply/'),{company:Number(company),token:preview.token},auth());setDone(true);setPreview(null);}catch(e){setError(e.response?.status===409?txt('Records or configuration changed. Close and generate a new preview.','Los registros o la configuración cambiaron. Cierra y genera otra vista previa.'):txt('Could not apply tax setup. Reload and try a new preview.','No se pudo aplicar la configuración. Recarga y genera otra vista previa.'));}finally{setBusy(false);}};
 if(!enabled||!company)return null;
 return <Paper variant="outlined" sx={{p:2}}><Stack spacing={1}>
 <Typography variant="subtitle1" fontWeight={700}>{txt('One-time historical tax setup','Configuración inicial de impuestos históricos')}</Typography>
 <Typography variant="body2">{txt('Apply the agreed company defaults to historical expenses with no tax specified. Existing explicit tax entries and imported sales data are preserved.','Aplica los valores acordados a los gastos históricos sin impuesto especificado. Se conservan los impuestos explícitos y los datos originales de ventas.')}</Typography>
 {done?<Alert severity="success">{txt('Tax defaults applied. Refresh Financial results to see the updated calculations.','Impuestos predeterminados aplicados. Actualiza Resultados financieros para ver los cálculos.')}</Alert>:<Button sx={{alignSelf:'flex-start'}} disabled={busy} onClick={showPreview}>{busy?<CircularProgress size={18}/>:txt('Preview tax setup','Vista previa de impuestos')}</Button>}
 {error&&!preview&&<Alert severity="error">{error}</Alert>}
 </Stack>
 <Dialog open={!!preview} onClose={()=>{if(!busy)setPreview(null);}} maxWidth="sm" fullWidth><DialogTitle>{txt('Review historical tax setup','Revisar configuración histórica')} · {preview?.company_name}</DialogTitle><DialogContent><Stack spacing={1.5}>
 {preview?.completed?<Alert severity="info">{txt('This company’s historical tax setup was already applied. Edit exceptions in Records.','La configuración histórica de esta empresa ya fue aplicada. Edita las excepciones en Registros.')}</Alert>:<>
 <Typography>{txt('Sales tax','Impuesto de ventas')}: {preview?.sales_rate}% · {txt('Tax included in expense totals','Impuesto incluido en gastos')}: {preview?.expense_rate}%</Typography>
 <Typography>{preview?.purchase_tax_treatment==='cost'?txt('Purchase tax is treated as a company cost below the operating result.','El impuesto de compras se lleva al costo debajo del resultado operativo.'):txt('Purchase tax offsets sales tax in the management tax balance.','El impuesto de compras compensa el de ventas en el balance de gestión.')}</Typography>
 <Typography>{txt('Expenses receiving the default','Gastos que reciben el valor predeterminado')}: <b>{preview?.expenses_to_update}</b></Typography>
 <Typography>{txt('Explicit expense tax entries preserved','Impuestos explícitos conservados')}: <b>{preview?.explicit_expenses_preserved}</b></Typography>
 <Typography>{txt('Invalid source records skipped','Registros de origen inválidos omitidos')}: {preview?.invalid_expenses_skipped}</Typography>
 <Typography variant="body2">{txt('Reviewed / reconciled expenses included','Gastos revisados / conciliados incluidos')}: {preview?.reviewed_expenses_included} / {preview?.reconciled_expenses_included}. {txt('Their operational statuses stay unchanged.','Sus estados operativos se mantienen.')}</Typography>
 <Typography variant="body2">{txt('Active sales policies replaced','Políticas activas de ventas sustituidas')}: {preview?.sales_policies_to_replace}. {txt('Company purchase-tax defaults replaced','Valores fiscales de compras sustituidos')}: {preview?.company_purchase_policies_to_replace}. {txt('Category-specific rules preserved','Reglas por categoría conservadas')}: {preview?.category_purchase_policies_preserved}.</Typography>
 <Alert severity="info">{txt('This is an explicit management assumption for all periods. The original reports, bank amounts and sales records are not rewritten. You can correct expense percentages and manual tax amounts afterward. Opening tax credits stay unconfirmed.','Es una hipótesis explícita de gestión para todos los períodos. No se reescriben los informes originales, importes bancarios ni ventas. Puedes corregir porcentajes e importes de impuestos después. Los créditos iniciales siguen sin confirmar.')}</Alert>
 </>}
 {error&&<Alert severity="error">{error}</Alert>}
 </Stack></DialogContent><DialogActions><Button disabled={busy} onClick={()=>setPreview(null)}>{txt('Close','Cerrar')}</Button>{!preview?.completed&&<Button variant="contained" disabled={busy||!preview} onClick={apply}>{busy?txt('Applying…','Aplicando…'):txt('Apply once to this company','Aplicar una vez a esta empresa')}</Button>}</DialogActions></Dialog>
 </Paper>;
}
