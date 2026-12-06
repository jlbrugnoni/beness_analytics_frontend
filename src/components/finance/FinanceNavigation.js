import {useEffect,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/router';
import {Box,Button,Divider,Menu,MenuItem,Stack} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import useAccess from '@/hooks/useAccess';
import useI18n from '@/hooks/useI18n';
import {financeHref,readFinanceSelection,validFinanceMonth} from './useFinanceSelection';

export default function FinanceNavigation({current,company,month}){
 const access=useAccess(),{t,language}=useI18n(),router=useRouter(),es=language==='es';
 const [menu,setMenu]=useState(null),[saved,setSaved]=useState({});
 useEffect(()=>{setSaved(readFinanceSelection());},[router.asPath]);
 const selectedCompany=company===undefined?(router.query.company||saved.company||''):company;
 const selectedMonth=validFinanceMonth(month)?month:validFinanceMonth(router.query.month)?router.query.month:saved.month;
 const href=path=>financeHref(path,selectedCompany,selectedMonth),cap=access.capabilities||{};
 const tools=[...(cap.can_view_sensitive_finance?[{id:'upload',path:'/finance/upload',label:t('finance.workspace.upload')}]:[]),
  ...(cap.can_manage_finance_settings?[{id:'settings',path:'/finance/configuration',label:t('finance.workspace.settings')}]:[])];
 const setup=cap.can_import_finance_migration&&cap.can_view_sensitive_finance?[
  {id:'initialSetup',path:'/finance/migration-imports',label:t('finance.workspace.initialSetup')},
  {id:'catalog',path:'/finance/category-catalog',label:t('finance.catalog.title')}]:[];
 const button=(id,path,label)=><Button key={id} component={Link} href={href(path)} variant={current===id?'contained':'text'} aria-current={current===id?'page':undefined}>{label}</Button>;
 const dropdown=(id,label,items)=><Box><Button size="small" aria-controls={menu?.id===id?`finance-${id}-menu`:undefined} aria-haspopup="true" aria-expanded={menu?.id===id?'true':undefined} endIcon={<ExpandMoreIcon/>} onClick={e=>setMenu({id,anchor:e.currentTarget})} variant={items.some(item=>item.id===current)?'outlined':'text'}>{label}</Button><Menu id={`finance-${id}-menu`} anchorEl={menu?.id===id?menu.anchor:null} open={menu?.id===id} onClose={()=>setMenu(null)}>{items.map(item=><MenuItem key={item.id} component={Link} href={href(item.path)} selected={current===item.id} onClick={()=>setMenu(null)}>{item.label}</MenuItem>)}</Menu></Box>;
 return <Stack component="nav" aria-label={es?'Navegación financiera':'Finance navigation'} direction="row" gap={1} alignItems="center" useFlexGap flexWrap="wrap">
  {cap.can_view_sensitive_finance&&button('records','/finance/records',t('finance.workspace.records'))}
  {cap.can_view_sensitive_finance&&cap.can_view_finance_bank_accounts&&button('closures','/finance/closures',t('finance.workspace.closures'))}
  {process.env.NEXT_PUBLIC_FINANCE_RESULTS_PREVIEW==='1'&&access.finance?.can_enter&&button('results','/finance/results',t('finance.results.previewTitle'))}
  {(tools.length>0||setup.length>0)&&<Stack direction="row" alignItems="center" gap={1} sx={{ml:{xs:0,sm:'auto'}}}><Divider orientation="vertical" flexItem/>{tools.length>0&&dropdown('tools',es?'Herramientas':'Tools',tools)}{setup.length>0&&dropdown('setup',es?'Configuración inicial':'Setup & migration',setup)}</Stack>}
 </Stack>;
}
