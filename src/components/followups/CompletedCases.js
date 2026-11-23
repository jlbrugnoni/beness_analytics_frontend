import {Alert,Box,Button,LinearProgress,Paper,Stack,Table,TableBody,TableCell,TableContainer,TableHead,TableRow,Typography,useMediaQuery} from '@mui/material';
import {actualTime} from '@/components/clients/ContactHistory';
export default function CompletedCases({state,outcome,onOutcome,onOpen,onPage,onRetry,t,language}) {
 const phone=useMediaQuery('(max-width:767px)');
 const {data,error}=state;
 if(error)return <Alert severity="error" action={<Button onClick={onRetry}>{t('overview.retry')}</Button>}>{t(error===400?'done.invalidFilters':'crm.loadError')}</Alert>;
 if(!data)return <LinearProgress aria-label={t('board.loading')} />;
 return <Stack spacing={1.5}>
  <Box role="group" aria-label={t('done.outcome')} sx={{display:'flex',flexWrap:'wrap',gap:1}}>
   {[{key:'',count:data.outcome_summary.total},...data.outcome_summary.outcomes].map(item=><Button key={item.key} size="small" variant={outcome===item.key?'contained':'outlined'} aria-pressed={outcome===item.key} onClick={()=>onOutcome(item.key)}>{t(item.key?`crm.closure.${item.key}`:'done.allOutcomes')} · {item.count}</Button>)}
  </Box>
  <Typography role="status">{t('done.count')}: {data.count}</Typography>
  {!data.count?<Alert severity="info">{t('done.empty')}</Alert>:phone?<Stack spacing={1.5}>{data.results.map(item=><Paper key={item.id} variant="outlined" sx={{p:1.5,overflowWrap:'anywhere'}}><Stack spacing={1}>
   <Typography fontWeight={600}>{item.client.name}</Typography><Typography variant="caption">{item.client.mindbody_id} · {item.responsible_studio.name}</Typography>
   <Typography>{t(`crm.closure.${item.closure_outcome}`)}</Typography><Typography variant="body2">{actualTime(item.closed_at,item.timezone,language)} · {item.closed_by?.name || '—'}</Typography>
   <Button variant="outlined" onClick={()=>onOpen(item.id)}>{t('done.open')}</Button>
  </Stack></Paper>)}</Stack>:<TableContainer component={Paper} variant="outlined"><Table size="small"><TableHead><TableRow>
   {['done.client','overview.studio',...(!data.workflow?.all_shared?['done.owner']:[]),'done.outcome','done.closedAt','done.closedBy'].map(key=><TableCell key={key}>{t(key)}</TableCell>)}<TableCell />
  </TableRow></TableHead><TableBody>{data.results.map(item=><TableRow key={item.id}>
   <TableCell>{item.client.name}<Typography variant="caption" display="block">{item.client.mindbody_id}</Typography></TableCell><TableCell>{item.responsible_studio.name}</TableCell>{!data.workflow?.all_shared && <TableCell>{item.shared_mode?'—':item.assigned_to?.name || t('crm.unassigned')}</TableCell>}<TableCell>{t(`crm.closure.${item.closure_outcome}`)}</TableCell><TableCell>{actualTime(item.closed_at,item.timezone,language)}</TableCell><TableCell>{item.closed_by?.name || '—'}</TableCell><TableCell><Button size="small" onClick={()=>onOpen(item.id)}>{t('done.open')}</Button></TableCell>
  </TableRow>)}</TableBody></Table></TableContainer>}
  <Box><Button disabled={data.page<=1} onClick={()=>onPage(data.page-1)}>{t('done.previous')}</Button><Button disabled={!data.has_next} onClick={()=>onPage(data.page+1)}>{t('done.next')}</Button></Box>
 </Stack>;
}
