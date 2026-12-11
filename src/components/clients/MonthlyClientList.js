import ClientFollowup from './ClientFollowup';
import {Box, Button, Chip, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TableSortLabel, Tooltip, Typography, useMediaQuery} from '@mui/material';
import {categoryColor,displayAmount,displayDate,fillText,rowIndicators} from '@/constants/clientOverview.mjs';

export function ClientCategory({row,t}) {
    return <Stack alignItems="flex-start" spacing={0.5}>
        <Chip size="small" color={categoryColor(row.category)} label={t(`overview.category.${row.category}`)} />
        {row.membership_status==='not_renewed' && <Chip size="small" variant="outlined" label={t(`overview.activity.${row.membership.not_renewed_activity.status || 'unknown'}`)} />}
    </Stack>;
}
function Indicators({row,t}) {
    return <Stack direction="row" flexWrap="wrap" gap={0.5}>
        {rowIndicators(row).map(item=><Chip size="small" variant="outlined" key={item.key} color={item.color}
            label={t(`overview.${item.category?'category':'indicator'}.${item.key}`)} />)}
        {row.follow_up?.restriction_active && <Chip size="small" color="warning" label={t('crm.doNotContact')} />}
    </Stack>;
}
export default function MonthlyClientList({rows,ordering,onSort,onDetails,canViewMoney,canViewCases,canCreateCases,onCase,onCreate,t,language}) {
    const mobile=useMediaQuery('(max-width: 1199px)');
    const date = value=>displayDate(value,language);
    const number = value=>typeof value==='number'?value.toLocaleString(language):'—';
    const lifetime = row=>row.lifetime || {};
    const lifetimeAmount = row=>displayAmount(lifetime(row).general_sales_spending,lifetime(row).currency || row.selected_month.currency,language,canViewMoney);
    const activity = row=>fillText(t('overview.activitySummary'),{visits:row.selected_month.attended_visits,purchases:row.selected_month.service_purchase_rows});
    const studios = row=>row.studios?.map(studio=>studio.name).join(', ') || t('overview.noMonthlyStudio');
    const sort = (key,label)=><TableSortLabel active={ordering.replace(/^-/, '')===key} direction={ordering.startsWith('-')?'desc':'asc'} onClick={()=>onSort(key)}>{label}</TableSortLabel>;
    if(mobile) return <Box sx={{display:'grid',gap:1.5,p:{xs:1.5,sm:2},gridTemplateColumns:{xs:'minmax(0,1fr)',md:'repeat(2,minmax(0,1fr))'}}}>
        <Box sx={{gridColumn:'1/-1',display:'flex',flexWrap:'wrap',gap:1.5}} aria-label={t('responsive.sort')}>{sort('client',t('overview.client'))}{sort('monthly_visits',t('overview.monthActivity'))}{sort('lifetime_visits',t('improvements.lifetimeAttendance'))}{sort('lifetime_purchases',t('improvements.lifetimePurchases'))}</Box>
        {rows.map(row=><Paper key={`${row.site_id}:${row.client_id}`} variant="outlined" sx={{p:1.5,minWidth:0,overflowWrap:'anywhere'}}>
            <Stack spacing={1.25}>
                <Button variant="text" onClick={()=>onDetails(row)} sx={{p:0,justifyContent:'flex-start',textAlign:'left',textTransform:'none',fontWeight:700}}>{row.client}</Button>
                <Typography variant="caption" color="text.secondary">{row.mindbody_id || '—'} · {studios(row)}</Typography>
                <ClientCategory {...{row,t}} /><Indicators {...{row,t}} />
                <Typography variant="body2">{activity(row)}</Typography>
                <Box sx={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:1}}>
                    <Box><Typography variant="caption" color="text.secondary">{t('improvements.lifetimeAttendance')}</Typography><Typography fontWeight={600}>{number(lifetime(row).attended_visits)}</Typography></Box>
                    <Box><Typography variant="caption" color="text.secondary">{t('improvements.lifetimePurchases')}</Typography><Typography fontWeight={600}>{number(lifetime(row).service_purchase_rows)}</Typography></Box>
                </Box>
                {canViewMoney && <Typography variant="body2">{t('improvements.lifetimeSpending')}: {lifetimeAmount(row)}</Typography>}
                <Box component="details" sx={{borderTop:'1px solid',borderColor:'divider',pt:1}}>
                    <Typography component="summary" variant="caption" color="text.secondary" sx={{cursor:'pointer',minHeight:32}}>{t('overview.latestInfo')}</Typography>
                    <Typography variant="body2">{t('overview.latestAttendance')}: {date(row.latest_imported_facts.last_attended_date)}</Typography>
                    <Typography variant="body2">{t('overview.latestPurchase')}: {date(row.latest_imported_facts.last_service_record_date)}</Typography>
                </Box>
                <ClientFollowup info={row.follow_up} canRead={canViewCases} canCreate={canCreateCases} onOpen={onCase} onCreate={()=>onCreate(row)} {...{t,language}} />
            </Stack>
        </Paper>)}
    </Box>;
    return <TableContainer>
        <Table size="small" sx={{tableLayout:'fixed',minWidth:1100,'& .MuiTableCell-root':{px:1.5,py:1.75,overflowWrap:'anywhere'},'& .MuiTableCell-head':{overflowWrap:'normal',bgcolor:'grey.50',color:'text.secondary',fontWeight:600},'& .MuiTableCell-root .MuiStack-root':{minWidth:0},'& .MuiTableSortLabel-root':{whiteSpace:'normal'},'& .MuiChip-root':{maxWidth:'100%',height:'auto',minHeight:24},'& .MuiChip-label':{whiteSpace:'normal',py:0.5}}} aria-label={t('overview.subtitle')}>
            <TableHead>
                <TableRow>
                    <TableCell sx={{width:'16%'}}>{sort('client',t('overview.client'))}</TableCell>
                    <TableCell >{sort('category',t('overview.category'))}</TableCell>
                    <TableCell ><Tooltip title={t('improvements.monthlyHelp')}><Box>{sort('monthly_visits',t('overview.monthActivity'))}</Box></Tooltip></TableCell>
                    <TableCell>{sort('lifetime_visits',t('improvements.lifetimeAttendance'))}</TableCell>
                    <TableCell>{sort('lifetime_purchases',t('improvements.lifetimePurchases'))}</TableCell>
                    {canViewMoney && <TableCell >{sort('lifetime_spending',t('improvements.lifetimeSpending'))}</TableCell>}
                    <TableCell >{sort('last_attendance_date',t('overview.lastVisit'))}</TableCell>
                    <TableCell >{sort('latest_purchase_date',t('overview.lastPurchase'))}</TableCell>
                    {canViewCases && <TableCell sx={{width:'18%'}}>{t('crm.current')}</TableCell>}
                </TableRow>
            </TableHead>
            <TableBody>
                {rows.map(row=><TableRow hover key={`${row.site_id}:${row.client_id}`}>
                    <TableCell>
                        <Button variant="text" onClick={()=>onDetails(row)} sx={{px:0,textAlign:'left',textTransform:'none',justifyContent:'flex-start',fontWeight:600,color:'text.primary','&:hover':{textDecoration:'underline'}}}>{row.client}</Button>
                        <Typography variant="caption" display="block" color="text.secondary">{row.mindbody_id || '—'} · {row.site}</Typography>
                        <Typography variant="caption" color="text.secondary">{studios(row)}</Typography>
                    </TableCell>
                    <TableCell><Stack spacing={0.75}><ClientCategory {...{row,t}} /><Indicators {...{row,t}} /></Stack></TableCell>
                    <TableCell><Typography variant="body2">{activity(row)}</Typography></TableCell>
                    <TableCell>{number(lifetime(row).attended_visits)}</TableCell><TableCell>{number(lifetime(row).service_purchase_rows)}</TableCell>
                    {canViewMoney && <TableCell>{lifetimeAmount(row)}</TableCell>}
                    <TableCell>{date(row.latest_imported_facts.last_attended_date)}</TableCell>
                    <TableCell>{date(row.latest_imported_facts.last_service_record_date)}</TableCell>
                    {canViewCases && <TableCell><ClientFollowup info={row.follow_up} compact canRead={canViewCases} canCreate={canCreateCases} onOpen={onCase} onCreate={()=>onCreate(row)} {...{t,language}} /></TableCell>}
                </TableRow>)}
            </TableBody>
        </Table>
    </TableContainer>;
}
