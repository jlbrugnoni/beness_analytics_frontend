import AttendanceOutcome from '@/components/clients/AttendanceOutcome';
import SourceFreshness from './SourceFreshness';
import ClientFollowup,{ContactRestriction} from './ClientFollowup';
import {visibleClientWarnings} from '@/constants/clientNotices.mjs';
import {useEffect, useState} from 'react';
import {Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Paper, Stack, Tab, Tabs, Typography, useMediaQuery} from '@mui/material';
import {categoryColor, displayAmount, displayDate, displayMonth} from '@/constants/clientOverview.mjs';

function Fact({label, children}) {
    return <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:'minmax(150px, 1fr) 1fr'},gap:0.5,py:0.65}}>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        <Typography component="div" variant="body2" sx={{overflowWrap:'anywhere'}}>{children ?? '—'}</Typography>
    </Box>;
}
function Purchase({purchase, t, language, canViewMoney, currency}) {
    if(!purchase) return <Typography variant="body2" color="text.secondary">{t('overview.noPurchase')}</Typography>;
    return <Box>
        <Typography fontWeight={600} sx={{overflowWrap:'anywhere'}}>{purchase.service}</Typography>
        <Fact label={t('overview.purchaseDate')}>{displayDate(purchase.date,language)}</Fact>
        <Fact label={t('overview.activation')}>{displayDate(purchase.activation_date,language)}</Fact>
        <Fact label={t('overview.expiry')}>{displayDate(purchase.expiration_date,language)}</Fact>
        {canViewMoney && <Fact label={t('overview.amount')}>{displayAmount(purchase.amount,currency,language,canViewMoney)}</Fact>}
    </Box>;
}

export default function MonthlyClientDetails({row, month, open, onClose, onProfile, canViewMoney, canViewCases, canCreateCases, onCase, onCreate, t, language,freshness,onUpdateSource}) {
    const mobile = useMediaQuery('(max-width: 599px)');
    const [historyTab,setHistoryTab]=useState('purchases');
    useEffect(()=>setHistoryTab('purchases'),[row?.client_id,open]);
    if(!row) return null;
    const membership=row.membership, activity=membership.not_renewed_activity, nonMember=row.non_member, trial=row.trial;
    const warnings=visibleClientWarnings(row.evidence_warnings);
    const member = row.segments?.includes('members');
    const fmt = value=>displayDate(value,language);
    const amount = value=>displayAmount(value,row.selected_month.currency,language,canViewMoney);
    const yes = value=>t(value ? 'overview.yes' : 'overview.no');
    return <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth fullScreen={mobile} aria-labelledby="monthly-client-title">
        <DialogTitle id="monthly-client-title">
            <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1}>
                <Typography component="span" variant="h6">{row.client}</Typography>
                <Chip size="small" color={categoryColor(row.category)} label={t(`overview.category.${row.category}`)} />
            </Stack>
            <Typography variant="body2" color="text.secondary">{row.site} · {row.mindbody_id || '—'}</Typography>
        </DialogTitle>
        <DialogContent dividers>{freshness && <SourceFreshness state={freshness} onUpdate={onUpdateSource} {...{t,language}} compact />}
            <Stack spacing={2}>
                <ContactRestriction active={row.follow_up?.restriction_active} t={t} />
                <ClientFollowup info={row.follow_up} canRead={canViewCases} canCreate={canCreateCases} onOpen={onCase} onCreate={()=>onCreate(row)} {...{t,language}} expanded />
                {(row.email || row.phone) && <Box>
                    {row.email && <Fact label={t('overview.email')}>{row.email}</Fact>}
                    {row.phone && <Fact label={t('overview.phone')}>{row.phone}</Fact>}
                </Box>}
                {warnings.length>0 && <Alert severity="warning">
                    <Typography fontWeight={600}>{t('overview.reviewEvidence')}</Typography>
                    <Box component="ul" sx={{m:0,pl:2.5}}>{warnings.map(key=><li key={key}>{t(`overview.warning.${key}`,t('overview.provisionalHelp'))}</li>)}</Box>
                </Alert>}
                <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',md:'minmax(0,1fr) minmax(0,1fr)'},gap:2}}>
                    <Paper variant="outlined" sx={{p:2,minWidth:0}}>
                        <Stack spacing={2}>
                            <Box><Typography variant="h6">{t('overview.selectedMonth')}</Typography><Typography color="text.secondary">{displayMonth(month,language)}</Typography></Box>
                            <Box>
                                <Fact label={t('overview.visits')}>{row.selected_month.attended_visits}</Fact>
                                <Fact label={t('overview.purchases')}>{row.selected_month.service_purchase_rows}</Fact>
                                <Fact label={t('overview.noShows')}>{row.selected_month.no_shows}</Fact>
                                <Fact label={t('overview.lateCancels')}>{row.selected_month.late_cancels}</Fact>
                            </Box>
                            {canViewMoney && <Box>
                                <Fact label={t('overview.spending')}>{amount(row.selected_month.general_sales_spending)}</Fact>
                                <Fact label={t('overview.serviceAmounts')}>{amount(row.selected_month.service_purchase_amount)}</Fact>
                                <Fact label={t('overview.attendanceRevenue')}>{amount(row.selected_month.attendance_revenue)}</Fact>
                                <Typography variant="caption" color="text.secondary">{t('overview.separateAmounts')}</Typography>
                            </Box>}
                            <Divider />
                            {member && <Box>
                                <Typography fontWeight={600}>{t('overview.membershipInformation')}</Typography>
                                <Purchase purchase={membership.source_purchase || membership.latest_purchase_in_month} {...{t,language,canViewMoney}} currency={row.selected_month.currency} />
                            </Box>}
                            {row.membership_status==='not_renewed' && <Box>
                                <Typography fontWeight={600}>{t('overview.notRenewedActivity')}</Typography>
                                <Chip size="small" sx={{my:1}} label={t(`overview.activity.${activity.status || 'unknown'}`)} />
                                {activity.from && <Fact label={t('overview.activityWindow')}>{fmt(activity.from)} – {fmt(activity.to)}</Fact>}
                                <Fact label={t('overview.paidVisits')}>{activity.paid_visits}</Fact>
                                <Fact label={t('overview.unpaidVisits')}>{activity.unpaid_visits}</Fact>
                            </Box>}
                            {!member && (nonMember.status || nonMember.products.length>0) && <>
                                <Divider />
                                <Box>
                                    <Typography fontWeight={600}>{t('overview.nonMemberEvidence')}</Typography>
                                    {nonMember.status && <Chip size="small" sx={{my:1}} label={t(`overview.category.${nonMember.status}`)} />}
                                    <Fact label={t('overview.previousActivity')}>{yes(nonMember.previous_month_activity)}</Fact>
                                    <Fact label={t('overview.currentActivity')}>{yes(nonMember.current_month_activity)}</Fact>
                                    <Fact label={t('overview.firstPurchaseDate')}>{fmt(nonMember.first_known_positive_non_trial_purchase_date)}</Fact>
                                    {nonMember.products.length>0 && <Stack spacing={1.5} sx={{mt:1}}>
                                        <Typography fontWeight={600}>{t('overview.validity')}</Typography>
                                        {nonMember.products.map(product=><Paper variant="outlined" key={product.id} sx={{p:1.5}}>
                                            <Purchase purchase={product} {...{t,language,canViewMoney}} currency={row.selected_month.currency} />
                                            <Chip size="small" color={product.valid_at_month_end===true?'success':'default'} variant="outlined"
                                                label={t(product.valid_at_month_end===true?'overview.valid':product.valid_at_month_end===false?'overview.notValid':'overview.validityUnknown')} />
                                        </Paper>)}
                                        <Typography variant="caption" color="text.secondary">{t('overview.creditsHelp')}</Typography>
                                    </Stack>}
                                </Box>
                            </>}
                            {trial.bookings>0 && <>
                                <Divider />
                                <Box>
                                    <Typography fontWeight={600}>{t('overview.trialEvidence')}</Typography>
                                    <Fact label={t('overview.trialBookings')}>{trial.bookings}</Fact>
                                    <Fact label={t('overview.trialAttended')}>{trial.attended_count}</Fact>
                                    {trial.attended_count>0 && <Fact label={t('overview.firstTrial')}>{fmt(trial.first_attended_date)}</Fact>}
                                    {trial.attended_count>0 && <>
                                        <Typography variant="body2" sx={{my:1}}>{t(trial.converted_to_member_within_30_days?'overview.convertedMember':trial.converted_within_30_days?'overview.converted':'overview.notConverted')}</Typography>
                                        <Typography variant="caption" color="text.secondary">{t('overview.trialHistoryHelp')}</Typography>
                                        {trial.membership_conversion_purchase && <Purchase purchase={trial.membership_conversion_purchase} {...{t,language,canViewMoney}} currency={row.selected_month.currency} />}
                                    </>}
                                </Box>
                            </>}
                        </Stack>
                    </Paper>
                    <Paper variant="outlined" sx={{p:2,minWidth:0,alignSelf:'start',borderTop:'3px solid',borderTopColor:'primary.light'}}>
                        <Stack spacing={2}>
                            <Box><Typography variant="h6">{t('overview.latestInfo')}</Typography><Typography variant="body2" color="text.secondary">{t('overview.latestHelp')}</Typography></Box>
                            <Box>
                                <Fact label={t('overview.latestAttendance')}>{fmt(row.latest_imported_facts.last_attended_date)}</Fact>
                                <Fact label={t('overview.latestPurchase')}>{fmt(row.latest_imported_facts.last_service_record_date)}</Fact>
                            </Box>
                            <Divider />
                            <Tabs value={historyTab} onChange={(_,value)=>setHistoryTab(value)} variant="fullWidth" aria-label={t('overview.historyTabs')}>
                                <Tab id="client-purchases-tab" aria-controls="client-purchases-panel" value="purchases" label={t('overview.purchasesTab')} />
                                <Tab id="client-attendance-tab" aria-controls="client-attendance-panel" value="attendance" label={t('overview.attendanceTab')} />
                            </Tabs>
                            {historyTab==='purchases' ? <Stack spacing={1.5} role="tabpanel" id="client-purchases-panel" aria-labelledby="client-purchases-tab">
                                <Typography fontWeight={600}>{t('overview.recentPurchases')}</Typography>
                                <Typography variant="caption" color="text.secondary">{t('overview.recentPurchasesHelp')}</Typography>
                                {row.latest_imported_facts.recent_purchases?.length ?
                                    row.latest_imported_facts.recent_purchases.map(purchase=><Paper variant="outlined" key={purchase.id} sx={{p:1.5}}>
                                        <Purchase purchase={purchase} {...{t,language,canViewMoney}} currency={row.selected_month.currency} />
                                    </Paper>) : <Typography variant="body2" color="text.secondary">{t('overview.noPurchase')}</Typography>}
                            </Stack> : <Stack spacing={1.5} role="tabpanel" id="client-attendance-panel" aria-labelledby="client-attendance-tab">
                                <Typography fontWeight={600}>{t('overview.recentAttendance')}</Typography>
                                <Typography variant="caption" color="text.secondary">{t('overview.recentAttendanceHelp')}</Typography>
                                {row.latest_imported_facts.recent_attendance?.length ?
                                    row.latest_imported_facts.recent_attendance.map(visit=><Paper variant="outlined" key={visit.id} sx={{p:1.5}}>
                                        <Typography fontWeight={600}>{fmt(visit.date)} · {visit.time || '—'}</Typography>
                                        <AttendanceOutcome outcome={visit.outcome} t={t} />
                                        <Fact label={t('overview.attendanceService')}>{visit.service || t('overview.unknownService')}</Fact>
                                        <Typography variant="caption" color="text.secondary">{visit.studio}</Typography>
                                    </Paper>) : <Typography variant="body2" color="text.secondary">{t('overview.noAttendance')}</Typography>}
                            </Stack>}

                        </Stack>
                    </Paper>
                </Box>
            </Stack>
        </DialogContent>
        <DialogActions sx={{p:2}}>
            <Button onClick={onClose}>{t('overview.close')}</Button>
            {onProfile && <Button variant="contained" onClick={onProfile}>{t('overview.openProfile')}</Button>}
        </DialogActions>
    </Dialog>;
}
