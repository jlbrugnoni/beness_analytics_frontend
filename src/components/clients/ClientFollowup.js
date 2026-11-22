import {Alert,Box,Button,Chip,Stack,Typography} from '@mui/material';
import {displayDate} from '@/constants/clientOverview.mjs';
import {contactTime,readableCase} from '@/constants/clientFollowup.mjs';

export default function ClientFollowup({info,canRead,canCreate,onOpen,onCreate,t,language,expanded=false,compact=false}) {
    const current=readableCase(info,canRead);
    if(!canRead) return null;
    return <Stack spacing={0.75} alignItems="flex-start" sx={{minWidth:160,maxWidth:'100%'}}>
        {expanded && <Box><Typography fontWeight={600}>{t('crm.current')}</Typography><Typography variant="caption" color="text.secondary">{t('crm.currentHelp')}</Typography></Box>}
        {current ? <>
            <Chip size="small" variant={current.status==='closed'?'outlined':'filled'} color={current.status==='restricted_review'?'warning':current.status==='awaiting_confirmation'?'info':current.status==='open'?'primary':'default'} label={t(`crm.status.${current.status}`)} />
            <Typography variant="body2" sx={{overflowWrap:'anywhere',maxWidth:'100%'}}>{current.shared_mode?t('shared.queue'):current.assigned_to?.name || t('crm.unassigned')}</Typography>
            {current.next_contact && <Typography variant="caption" color="text.secondary">{t('crm.nextContact')}: {displayDate(current.next_contact.date,language)}{contactTime(current.next_contact.time)?` · ${contactTime(current.next_contact.time)}`:''}</Typography>}
            {current.review_date && <Typography variant="caption" color="text.secondary">{t('crm.reviewDate')}: {displayDate(current.review_date,language)}</Typography>}
            <Button size="small" variant={compact?'text':'outlined'} onClick={()=>onOpen(current.id)}>{t('crm.openCase')}</Button>
        </> : info?.availability==='restricted' ? <Typography variant="body2" color="text.secondary">{t('crm.restricted')}</Typography> :
            info?.availability==='none' ? <>
                <Typography variant="body2" color="text.secondary">{t('crm.noActive')}</Typography>
                {canCreate && info.creation_allowed && <Button size="small" variant={compact?'text':'outlined'} onClick={onCreate} disabled={!info.creation_enabled}>{t('crm.createCase')}</Button>}
            </> : <Typography variant="body2" color="text.secondary">{t('crm.unavailable')}</Typography>}
    </Stack>;
}

export function ContactRestriction({active,t}) {
    return active?<Alert severity="warning"><Typography fontWeight={600}>{t('crm.doNotContact')}</Typography>{t('crm.doNotContactHelp')}</Alert>:null;
}
