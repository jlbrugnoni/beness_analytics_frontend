import {Chip} from '@mui/material';
export default function AttendanceOutcome({outcome,t}) {
    if(!['attended','no_show','late_cancel'].includes(outcome))return null;
    return <Chip size="small" variant="outlined" color={outcome==='no_show'?'error':outcome==='late_cancel'?'warning':'success'}
        label={t(`clients.history.${{attended:'attended',no_show:'noShow',late_cancel:'lateCancel'}[outcome]}`)} />;
}
