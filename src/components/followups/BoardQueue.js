import {useEffect,useRef} from 'react';
import {Alert,Box,Button,Chip,LinearProgress,Paper,Stack,Tooltip,Typography,useMediaQuery} from '@mui/material';
import {displayDate,fillText} from '@/constants/clientOverview.mjs';
import {contactTime} from '@/constants/clientFollowup.mjs';
import {actualTime} from '@/components/clients/ContactHistory';
import useInfiniteBoardQueue from '@/hooks/useInfiniteBoardQueue';

export function QueueCard({row,onOpen,t,language}) {
    const queue=row.queue,internal=row.status!=='open' || queue.column==='needs_review' || queue.contact_paused;
    return <Paper variant="outlined" sx={{p:1.5,borderRadius:2,minWidth:0,overflowWrap:'anywhere',borderLeft:queue.contact_paused?'3px solid':undefined,borderLeftColor:queue.contact_paused?'warning.main':undefined}}>
        <Stack spacing={1}>
            <Typography fontWeight={600}>{row.client.name}</Typography>
            <Typography variant="caption" color="text.secondary">{row.opening_context_available?t(`crm.reason.${row.followup_reason || row.primary_reason}`):t('board.hiddenReason')}</Typography>
            {!row.shared_mode && <Typography variant="body2">{row.assigned_to?.name || t('crm.unassigned')}</Typography>}
            <Typography variant="caption" color="text.secondary">{row.responsible_studio.name}</Typography>
            {queue.review_reason && <Box><Chip size="small" color="warning" label={t(`board.${queue.review_reason}`)} sx={{height:'auto','& .MuiChip-label':{whiteSpace:'normal',py:0.5}}} /></Box>}
            {row.status_change?.changed && <Box>
                <Tooltip title={t('board.statusChangedHelp')}><Chip size="small" color="warning" label={t('board.statusChanged')} /></Tooltip>
                <Typography variant="caption" component="p" color="text.secondary" sx={{mt:0.5}}>
                    {t(`crm.reason.${row.status_change.baseline_reason || row.status_change.opening_reason}`)} → {t(`crm.reason.${row.status_change.current_reason}`)}
                </Typography>
            </Box>}
            {row.pending_reply && <Box>
                <Chip size="small" color="warning" label={row.pending_reply.count>1?fillText(t('reply.pendingCount'),{count:row.pending_reply.count}):t('reply.title')} />
                <Typography variant="caption" component="p" color="text.secondary" sx={{mt:0.5}}>{t(`contact.channel.${row.pending_reply.latest.channel}`)} · {row.pending_reply.latest.actor.name} · {actualTime(row.pending_reply.latest.occurred_at,row.pending_reply.latest.timezone,language)}</Typography>
            </Box>}
            <Box><Typography variant="caption" color="text.secondary">{t(internal?'board.internalReview':'board.nextContact')}</Typography>
                <Typography variant="body2" fontWeight={500}>{queue.next_action_date?displayDate(queue.next_action_date,language):t('board.unscheduled')}
                    {!internal && contactTime(row.next_contact?.time)?` · ${contactTime(row.next_contact.time)}`:''}</Typography>
            </Box>
            <Button variant="outlined" size="small" onClick={event=>onOpen(row.id,event.currentTarget)} aria-label={`${t('board.open')} · ${row.client.name}`}>{t('board.open')}</Button>
        </Stack>
    </Paper>;
}
export function BoardQueue({column,state,onOpen,onRetry,t,language,paused=false}) {
    const phone=useMediaQuery('(max-width:767px)');
    const tablet=useMediaQuery('(min-width:900px) and (max-width:1199px)');
    const {data,error,loading,loadMore}=state,sentinel=useRef(null),scroller=useRef(null);
    useEffect(()=>{
        const target=sentinel.current;
        if(!target || paused || loading || error || !data?.has_next || !globalThis.IntersectionObserver)return;
        const observer=new IntersectionObserver(entries=>{
            if(entries.some(entry=>entry.isIntersecting))loadMore();
        },{root:phone?scroller.current?.closest('main'):scroller.current,rootMargin:'0px 0px 240px 0px'});
        observer.observe(target);return ()=>observer.disconnect();
    },[paused,loading,error,data,loadMore,phone]);
    return <Paper component="section" variant="outlined" aria-label={t(`board.${column}`)} sx={{minWidth:0,minHeight:260,height:phone?'auto':tablet?'50dvh':'65dvh',maxHeight:phone?'none':760,display:'flex',flexDirection:'column',overflow:phone?'visible':'hidden',borderRadius:2,bgcolor:'grey.50'}}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1} sx={{position:phone?'sticky':'static',top:48,zIndex:2,bgcolor:'grey.50',p:1.5,flexShrink:0,borderBottom:'1px solid',borderColor:'divider'}}>
                <Typography component="h2" variant="subtitle1" fontWeight={600}>{t(`board.${column}`)}</Typography>
                <Chip size="small" label={data?.count ?? '—'} color={column==='overdue'?'warning':'default'} />
            </Stack>
        <Stack ref={scroller} data-followup-scroll={column} spacing={1.5} tabIndex={0} role="region" aria-label={t(`board.${column}`)} aria-busy={loading}
            sx={{p:1.5,minHeight:0,overflowY:phone?'visible':'auto',overscrollBehaviorY:phone?'auto':'contain',scrollbarGutter:phone?'auto':'stable',flex:1}}>
            {error && <Alert severity="error" action={<Button size="small" onClick={onRetry}>{t('board.retry')}</Button>}>{t([401,403,404].includes(error)?'board.accessChanged':'board.error')}</Alert>}
            {!data && !error?<Box sx={{minHeight:80}}><LinearProgress aria-label={t('board.loading')} /></Box>:data &&
                    <>
                        {data.results.length===0?<Typography variant="body2" color="text.secondary" sx={{py:2}}>{t('board.empty')}</Typography>:
                            data.results.map(row=><QueueCard key={row.id} {...{row,onOpen,t,language}} />)}
                        <Box ref={sentinel} sx={{minHeight:8}} />
                        {loading && <LinearProgress aria-label={t('board.loading')} />}
                        {data.has_next && !loading && !error && <Button size="small" onClick={loadMore}>{t('board.more')}</Button>}
                    </>}
        </Stack>
    </Paper>;
}
export function LoadedBoardQueue({request,...props}) {
    const state=useInfiniteBoardQueue(request);
    return <BoardQueue {...props} state={state} />;
}
