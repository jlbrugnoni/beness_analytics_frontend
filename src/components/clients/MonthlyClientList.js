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
        {row.is_provisional && <Tooltip title={t('overview.provisionalHelp')}><Chip size="small" variant="outlined" label={t('overview.provisional')} /></Tooltip>}
    </Stack>;
}
export default function MonthlyClientList({rows,ordering,onSort,onDetails,canViewMoney,canViewCases,canCreateCases,onCase,onCreate,t,language}) {
    const mobile=useMediaQuery('(max-width: 899px)');
    const date = value=>displayDate(value,language);
    const activity = row=>fillText(t('overview.activitySummary'),{visits:row.selected_month.attended_visits,purchases:row.selected_month.service_purchase_rows});
    const studios = row=>row.studios?.map(studio=>studio.name).join(', ') || t('overview.noMonthlyStudio');
    const sort = (key,label)=><TableSortLabel active={ordering.replace(/^-/, '')===key} direction={ordering.startsWith('-')?'desc':'asc'} onClick={()=>onSort(key)}>{label}</TableSortLabel>;
    if(mobile) return <Stack spacing={1.5} sx={{p:{xs:1.5,sm:2}}}>
        {rows.map(row=><Paper key={`${row.site_id}:${row.client_id}`} variant="outlined" sx={{p:2}}>
            <Stack spacing={1.25}>
                <Button variant="text" onClick={()=>onDetails(row)} sx={{p:0,justifyContent:'flex-start',textAlign:'left',textTransform:'none',fontWeight:700}}>{row.client}</Button>
                <Typography variant="caption" color="text.secondary">{row.mindbody_id || '—'} · {studios(row)}</Typography>
                <ClientCategory {...{row,t}} /><Indicators {...{row,t}} />
                <Typography variant="body2">{activity(row)}</Typography>
                {canViewMoney && <Typography variant="body2">{t('overview.spending')}: {displayAmount(row.selected_month.general_sales_spending,row.selected_month.currency,language,canViewMoney)}</Typography>}
                <Box sx={{borderTop:'1px solid',borderColor:'divider',pt:1}}>
                    <Typography variant="caption" color="text.secondary">{t('overview.latestInfo')}</Typography>
                    <Typography variant="body2">{t('overview.latestAttendance')}: {date(row.latest_imported_facts.last_attended_date)}</Typography>
                    <Typography variant="body2">{t('overview.latestPurchase')}: {date(row.latest_imported_facts.last_service_record_date)}</Typography>
                </Box>
                <ClientFollowup info={row.follow_up} canRead={canViewCases} canCreate={canCreateCases} onOpen={onCase} onCreate={()=>onCreate(row)} {...{t,language}} />
                <Button variant="outlined" onClick={()=>onDetails(row)} aria-label={fillText(t('overview.detailsFor'),{client:row.client})}>{t('overview.details')}</Button>
            </Stack>
        </Paper>)}
    </Stack>;
    return <TableContainer sx={{maxHeight:'65vh'}}>
        <Table stickyHeader size="small" aria-label={t('overview.subtitle')}>
            <TableHead>
                <TableRow>
                    <TableCell rowSpan={2} sx={{minWidth:180,left:0,zIndex:5}}>{sort('client',t('overview.client'))}</TableCell>
                    {canViewCases && <TableCell rowSpan={2} sx={{minWidth:180}}>{t('crm.current')}</TableCell>}
                    <TableCell colSpan={canViewMoney?4:3} align="center" sx={{backgroundColor:'action.hover',fontWeight:700}}>{t('overview.selectedMonth')}</TableCell>
                    <TableCell colSpan={2} align="center" sx={{fontWeight:700}}>{t('overview.latestInfo')}</TableCell>
                    <TableCell rowSpan={2}>{t('overview.details')}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell sx={{top:37,minWidth:140}}>{sort('category',t('overview.category'))}</TableCell>
                    <TableCell sx={{top:37,minWidth:140}}>{t('overview.indicators')}</TableCell>
                    <TableCell sx={{top:37,minWidth:110}}>{sort('monthly_visits',t('overview.monthActivity'))}</TableCell>
                    {canViewMoney && <TableCell sx={{top:37,minWidth:130}}>{sort('selected_month_spending',t('overview.spending'))}</TableCell>}
                    <TableCell sx={{top:37,minWidth:140}}>{sort('last_attendance_date',t('overview.latestAttendance'))}</TableCell>
                    <TableCell sx={{top:37,minWidth:140}}>{sort('latest_purchase_date',t('overview.latestPurchase'))}</TableCell>
                </TableRow>
            </TableHead>
            <TableBody>
                {rows.map(row=><TableRow hover key={`${row.site_id}:${row.client_id}`}>
                    <TableCell sx={{position:'sticky',left:0,backgroundColor:'background.paper',zIndex:1}}>
                        <Button variant="text" onClick={()=>onDetails(row)} sx={{px:0,textAlign:'left',textTransform:'none',justifyContent:'flex-start',fontWeight:600}}>{row.client}</Button>
                        <Typography variant="caption" display="block" color="text.secondary">{row.mindbody_id || '—'} · {row.site}</Typography>
                        <Typography variant="caption" color="text.secondary">{studios(row)}</Typography>
                    </TableCell>
                    {canViewCases && <TableCell><ClientFollowup info={row.follow_up} canRead={canViewCases} canCreate={canCreateCases} onOpen={onCase} onCreate={()=>onCreate(row)} {...{t,language}} /></TableCell>}
                    <TableCell><ClientCategory {...{row,t}} /></TableCell>
                    <TableCell><Indicators {...{row,t}} /></TableCell>
                    <TableCell><Typography variant="body2">{activity(row)}</Typography></TableCell>
                    {canViewMoney && <TableCell>{displayAmount(row.selected_month.general_sales_spending,row.selected_month.currency,language,canViewMoney)}</TableCell>}
                    <TableCell>{date(row.latest_imported_facts.last_attended_date)}</TableCell>
                    <TableCell>{date(row.latest_imported_facts.last_service_record_date)}</TableCell>
                    <TableCell><Button size="small" onClick={()=>onDetails(row)} aria-label={fillText(t('overview.detailsFor'),{client:row.client})}>{t('overview.details')}</Button></TableCell>
                </TableRow>)}
            </TableBody>
        </Table>
    </TableContainer>;
}
