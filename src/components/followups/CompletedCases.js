import {Alert,Box,Button,LinearProgress,Paper,Stack,Table,TableBody,TableCell,TableContainer,TableHead,TableRow,Typography} from '@mui/material';
import {actualTime} from '@/components/clients/ContactHistory';
export default function CompletedCases({state,onOpen,onPage,onRetry,t,language}) {
 const {data,error}=state;
 if(error)return <Alert severity="error" action={<Button onClick={onRetry}>{t('overview.retry')}</Button>}>{t(error===400?'done.invalidFilters':'crm.loadError')}</Alert>;
 if(!data)return <LinearProgress aria-label={t('board.loading')} />;
 return <Stack spacing={1.5}>
  <Typography role="status">{t('done.count')}: {data.count}</Typography>
  {!data.count?<Alert severity="info">{t('done.empty')}</Alert>:<TableContainer component={Paper} variant="outlined"><Table size="small"><TableHead><TableRow>
   {['done.client','overview.studio','done.owner','done.outcome','done.closedAt','done.closedBy'].map(key=><TableCell key={key}>{t(key)}</TableCell>)}<TableCell />
  </TableRow></TableHead><TableBody>{data.results.map(item=><TableRow key={item.id}>
   <TableCell>{item.client.name}<Typography variant="caption" display="block">{item.client.mindbody_id}</Typography></TableCell><TableCell>{item.responsible_studio.name}</TableCell><TableCell>{item.assigned_to?.name || t('crm.unassigned')}</TableCell><TableCell>{t(`crm.closure.${item.closure_outcome}`)}</TableCell><TableCell>{actualTime(item.closed_at,item.timezone,language)}</TableCell><TableCell>{item.closed_by?.name || '—'}</TableCell><TableCell><Button size="small" onClick={()=>onOpen(item.id)}>{t('done.open')}</Button></TableCell>
  </TableRow>)}</TableBody></Table></TableContainer>}
  <Box><Button disabled={data.page<=1} onClick={()=>onPage(data.page-1)}>{t('done.previous')}</Button><Button disabled={!data.has_next} onClick={()=>onPage(data.page+1)}>{t('done.next')}</Button></Box>
 </Stack>;
}
