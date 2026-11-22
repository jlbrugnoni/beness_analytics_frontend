import {Alert,Button,Paper,Stack,Typography} from '@mui/material';
import {displayAmount,displayDate} from '@/constants/clientOverview.mjs';
import {resolutionSelection} from '@/constants/caseResolution.mjs';

export default function CaseResolution({workspace,t,language,blocked,onReview}) {
    const preview=workspace.resolution,selection=resolutionSelection(workspace,blocked);
    if(!preview || preview.state==='closed')return null;
    return <Paper variant="outlined" sx={{p:2}}><Stack spacing={1.5}>
        <Typography variant="h6">{t('resolution.title')}</Typography>
        <Alert severity={preview.state==='needs_review'?'warning':'info'}>
            <Typography fontWeight={600}>{t(`resolution.state.${preview.state}`)}</Typography>
            <Typography variant="body2">{t(`resolution.reason.${preview.reason}`)}</Typography>
        </Alert>
        {preview.evidence.map(purchase=><Stack key={purchase.id} spacing={0.5} sx={{overflowWrap:'anywhere'}}>
            <Typography fontWeight={600}>{purchase.service}</Typography>
            <Typography variant="body2">{displayDate(purchase.date,language)} · {purchase.studio}</Typography>
            <Typography variant="body2" color="text.secondary">{t('overview.activation')}: {displayDate(purchase.activation_date,language)} · {t('overview.expiry')}: {displayDate(purchase.expiration_date,language)}</Typography>
            {workspace.can_view_money && purchase.amount!==null && <Typography variant="body2">{displayAmount(purchase.amount,workspace.current?.currency,language,true)}</Typography>}
        </Stack>)}
        <Typography variant="body2" color="text.secondary">{t('resolution.manual')}</Typography>
        {preview.can_review_closure && <Button variant="outlined" disabled={!selection} onClick={()=>onReview(selection)} sx={{alignSelf:'flex-start'}}>{t('resolution.review')}</Button>}
        {blocked && preview.can_review_closure && <Typography variant="caption">{t('resolution.pending')}</Typography>}
    </Stack></Paper>;
}
