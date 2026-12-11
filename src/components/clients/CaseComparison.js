import {Alert,Box,Chip,Divider,Paper,Stack,Typography} from '@mui/material';
import {displayAmount,displayDate,displayMonth} from '@/constants/clientOverview.mjs';
import {comparisonIndicators} from '@/constants/caseComparison.mjs';
import {actualTime} from './ContactHistory';
function Detail({label,children}) {return <Box><Typography variant="caption" color="text.secondary">{label}</Typography><Typography component="div" variant="body2" sx={{overflowWrap:'anywhere'}}>{children}</Typography></Box>;}
export default function CaseComparison({workspace,t,language}) {
    const data=workspace.comparison;if(!data)return null;
    const opening=data.opening,latest=data.latest,source=latest?.membership,flags=comparisonIndicators(data);
    const day=value=>value?displayDate(value,language):t('comparison.notRecorded');
    return <Stack spacing={1.5}>
        <Typography variant="h6">{t('comparison.title')}</Typography>
        {['same_category','different_category'].includes(data.state)?<Box><Chip size="small" variant="outlined" label={t(data.reason_reviewed_at?(data.state==='same_category'?'reasonUpdate.matchesReviewed':'reasonUpdate.differsReviewed'):`comparison.${data.state}`)} /></Box>:<Alert severity="info">{t(`comparison.${data.state}`)}</Alert>}
        {data.reason_reviewed_at && <Typography variant="body2">{t('reasonUpdate.current')}: {t(`crm.reason.${data.followup_reason}`)} · {t('reasonUpdate.reviewed')}: {actualTime(data.reason_reviewed_at,workspace.timezone,language)}</Typography>}
        <Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',md:opening && latest?'1fr 1fr':'1fr'},gap:2}}>
            {opening && <Paper variant="outlined" sx={{p:2,minWidth:0}}><Stack spacing={1.5}>
                <Typography fontWeight={600}>{t('comparison.opening')}</Typography>
                <Detail label={t('comparison.studio')}>{opening.studio.name}</Detail>
                <Detail label={t('comparison.period')}>{displayMonth(opening.month,language)}</Detail>
                <Detail label={t('crm.reason')}>{t(`crm.reason.${opening.reason}`)}</Detail>
                <Detail label={t('comparison.opened')}>{actualTime(opening.opened_at,workspace.timezone,language)}</Detail>
                <Divider />
                {opening.facts_captured?<>
                    <Detail label={t('comparison.expirySaved')}>{day(opening.membership_expiration_date)}</Detail>
                    <Detail label={t('comparison.trialSaved')}>{day(opening.trial_attendance_date)}</Detail>
                    <Detail label={t('comparison.purchaseSaved')}>{day(opening.latest_purchase_date)}</Detail>
                </>:<Typography variant="body2" color="text.secondary">{t('comparison.legacy')}</Typography>}
                <Typography variant="caption" color="text.secondary">{t('comparison.savedOnly')}</Typography>
            </Stack></Paper>}
            {latest && <Paper variant="outlined" sx={{p:2,minWidth:0}}><Stack spacing={1.5}>
                <Typography fontWeight={600}>{t('comparison.latest')}</Typography>
                <Detail label={t('comparison.studio')}>{latest.studio.name}</Detail>
                <Detail label={t('comparison.asOf')}>{day(latest.as_of_date)}</Detail>
                <Detail label={`${t('comparison.monthlyCategory')} · ${displayMonth(latest.month,language)}`}>{t(`crm.reason.${latest.monthly_reason || latest.reason}`)}</Detail>
                {latest.reason_context==='last_meaningful_status' && <Detail label={t('improvements.followupSituation')}>{t(`crm.reason.${latest.reason}`)}<Typography variant="caption" display="block" color="text.secondary">{t('improvements.lastMeaningfulHelp')}</Typography></Detail>}
                {latest.reason_context==='trial_pending_purchase' && <Alert severity="info">{t('improvements.trialPendingHelp')}</Alert>}
                {latest.reason_context==='trial_purchase' && <Alert severity="info">{t('improvements.trialPurchaseHelp')}</Alert>}
                {latest.provisional && <Box><Chip size="small" label={t('overview.provisional')} /></Box>}
                <Typography variant="caption" color="text.secondary">{t('comparison.currentMonthHelp')}</Typography>
                <Divider />
                <Detail label={t('comparison.membership')}>{source?source.service:t('comparison.noMembership')}</Detail>
                {source && <>
                    <Detail label={t('overview.purchaseDate')}>{day(source.date)}</Detail>
                    <Detail label={t('overview.activation')}>{day(source.activation_date)}</Detail>
                    <Detail label={t('overview.expiry')}>{day(source.expiration_date)}</Detail>
                    <Detail label={t('comparison.validity')}>{t(`comparison.${latest.membership_validity}`)}</Detail>
                    {workspace.can_view_money && <Detail label={t('overview.amount')}>{displayAmount(source.amount,latest.currency,language,true)}</Detail>}
                </>}
                <Divider />
                <Detail label={t('comparison.lastAttendance')}>{latest.last_attendance?<>{day(latest.last_attendance.date)}{latest.last_attendance.time?` · ${latest.last_attendance.time}`:''}<br />{latest.last_attendance.service || ''}</>:t('comparison.noAttendance')}</Detail>
                <Detail label={t('comparison.attendedMonth')}>{latest.attended_this_month}</Detail>
                <Detail label={t('comparison.trialDate')}>{day(latest.trial_attendance_date)}</Detail>
                <Detail label={t('comparison.lastPurchase')}>{latest.latest_purchase?<>{latest.latest_purchase.service}<br />{day(latest.latest_purchase.date)}{workspace.can_view_money?` · ${displayAmount(latest.latest_purchase.amount,latest.currency,language,true)}`:''}</>:t('comparison.noPurchase')}</Detail>
            </Stack></Paper>}
        </Box>
        {flags.map(flag=><Typography key={flag} variant="body2" color="text.secondary">{t(`comparison.${flag}`)}</Typography>)}
        <Typography variant="caption" color="text.secondary">{t('comparison.monthlyHelp')}</Typography>
        <Typography variant="caption" color="text.secondary">{t('comparison.importedOnly')}</Typography>
    </Stack>;
}
