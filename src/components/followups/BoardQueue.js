import {useEffect} from 'react';
import {Alert,Box,Button,Chip,LinearProgress,Paper,Stack,Typography} from '@mui/material';
import {displayDate,fillText} from '@/constants/clientOverview.mjs';
import {contactTime} from '@/constants/clientFollowup.mjs';
import useBoardQueue from '@/hooks/useBoardQueue';

export function QueueCard({row,onOpen,t,language}) {
    const queue=row.queue,internal=row.status!=='open' || queue.column==='needs_review' || queue.contact_paused;
    return <Paper variant="outlined" sx={{p:1.5,borderRadius:2,minWidth:0,overflowWrap:'anywhere',borderLeft:queue.contact_paused?'3px solid':undefined,borderLeftColor:queue.contact_paused?'warning.main':undefined}}>
        <Stack spacing={1}>
            <Typography fontWeight={600}>{row.client.name}</Typography>
            <Typography variant="caption" color="text.secondary">{row.opening_context_available?t(`crm.reason.${row.primary_reason}`):t('board.hiddenReason')}</Typography>
            <Typography variant="body2">{row.assigned_to?.name || t('crm.unassigned')}</Typography>
            <Typography variant="caption" color="text.secondary">{row.responsible_studio.name}</Typography>
            {queue.review_reason && <Box><Chip size="small" color="warning" label={t(`board.${queue.review_reason}`)} sx={{height:'auto','& .MuiChip-label':{whiteSpace:'normal',py:0.5}}} /></Box>}
            <Box><Typography variant="caption" color="text.secondary">{t(internal?'board.internalReview':'board.nextContact')}</Typography>
                <Typography variant="body2" fontWeight={500}>{queue.next_action_date?displayDate(queue.next_action_date,language):t('board.unscheduled')}
                    {!internal && contactTime(row.next_contact?.time)?` · ${contactTime(row.next_contact.time)}`:''}</Typography>
            </Box>
            <Button variant="outlined" size="small" onClick={()=>onOpen(row.id)} aria-label={`${t('board.open')} · ${row.client.name}`}>{t('board.open')}</Button>
        </Stack>
    </Paper>;
}
export function BoardQueue({column,state,onPage,onOpen,onRetry,t,language}) {
    const {data,error}=state;
    useEffect(()=>{
        if(data && data.page>Math.max(1,Math.ceil(data.count/data.page_size)))onPage(Math.max(1,Math.ceil(data.count/data.page_size)));
    },[data,onPage]);
    return <Paper component="section" variant="outlined" aria-label={t(`board.${column}`)} sx={{minWidth:0,p:1.5,borderRadius:2,bgcolor:'grey.50',alignSelf:'start'}}>
        <Stack spacing={1.5}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}>
                <Typography component="h2" variant="subtitle1" fontWeight={600}>{t(`board.${column}`)}</Typography>
                <Chip size="small" label={data?.count ?? '—'} color={column==='overdue'?'warning':'default'} />
            </Stack>
            {error?<Alert severity="error" action={<Button size="small" onClick={onRetry}>{t('board.retry')}</Button>}>{t([401,403,404].includes(error)?'board.accessChanged':'board.error')}</Alert>:
                !data?<Box sx={{minHeight:80}}><LinearProgress aria-label={t('board.loading')} /></Box>:
                    <>
                        {data.results.length===0?<Typography variant="body2" color="text.secondary" sx={{py:2}}>{t('board.empty')}</Typography>:
                            data.results.map(row=><QueueCard key={row.id} {...{row,onOpen,t,language}} />)}
                        {(data.has_previous || data.has_next) && <Stack spacing={0.5}>
                            <Typography variant="caption">{fillText(t('board.page'),{page:data.page,count:data.count})}</Typography>
                            <Stack direction="row" justifyContent="space-between" gap={1}>
                                <Button size="small" disabled={!data.has_previous} onClick={()=>onPage(data.page-1)}>{t('board.previous')}</Button>
                                <Button size="small" disabled={!data.has_next} onClick={()=>onPage(data.page+1)}>{t('board.next')}</Button>
                            </Stack>
                        </Stack>}
                    </>}
        </Stack>
    </Paper>;
}
export function LoadedBoardQueue({request,...props}) {
    const state=useBoardQueue(request);
    return <BoardQueue {...props} state={state} />;
}
