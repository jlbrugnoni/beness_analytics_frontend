import {Alert,Button,Typography} from '@mui/material';
import {actualTime} from './ContactHistory';
export default function SourceFreshness({state,onUpdate,t,language,zone,blocked=false,compact=false}) {
    if(state.changed)return <Alert severity="info" action={<Button disabled={blocked} onClick={onUpdate}>{t('fresh.update')}</Button>}>{t('fresh.available')}</Alert>;
    if(compact)return null;
    if(state.error)return <Typography variant="caption" color="text.secondary">{t('fresh.unavailable')} <Button size="small" onClick={state.check}>{t('overview.retry')}</Button></Typography>;
    if(!state.checkedAt)return null;
    return <Typography variant="caption" color="text.secondary">{t('fresh.checked')} {actualTime(state.checkedAt,zone || Intl.DateTimeFormat().resolvedOptions().timeZone,language)}</Typography>;
}
