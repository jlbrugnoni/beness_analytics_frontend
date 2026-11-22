import {useEffect,useState} from 'react';
import axios from 'axios';
import {Alert,Button,Chip,LinearProgress,Paper,Stack,Typography} from '@mui/material';
import {actualTime} from './ContactHistory';
import {caseScopeQuery} from '@/constants/clientFollowup.mjs';
export default function ClientCaseHistory({clientId,scope,context,base,token,t,language,onOpen}) {
    const [page,setPage]=useState(1),[epoch,setEpoch]=useState(0),[payload,setPayload]=useState(null),[error,setError]=useState(null);
    const query=caseScopeQuery(scope),key=JSON.stringify([clientId,query,context,token,page,epoch]);
    const data=payload?.key===key?payload.data:null;
    useEffect(()=>{
        let alive=true;const controller=new AbortController();
        axios.get(`${base}/api/crm/clients/${clientId}/history/?${query}&kind=cases&page=${page}`,{headers:{Authorization:`Token ${token}`},signal:controller.signal})
            .then(response=>{if(alive){setPayload({key,data:response.data});setError(null);}})
            .catch(err=>{if(alive && !axios.isCancel(err))setError(key);});
        return ()=>{alive=false;controller.abort();};
    },[clientId,query,context,base,token,page,key]);
    return <Stack spacing={1.5}><Typography variant="subtitle1" fontWeight={600}>{t('profile.caseHistory')}</Typography>
        {error===key?<Alert severity="error" action={<Button onClick={()=>setEpoch(n=>n+1)}>{t('overview.retry')}</Button>}>{t('crm.loadError')}</Alert>:!data?<LinearProgress />:!data.results.length?<Typography color="text.secondary">{t('profile.noCases')}</Typography>:data.results.map(item=><Paper key={item.id} variant="outlined" sx={{p:2}}><Stack spacing={1}>
            <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap"><Chip size="small" label={t(`crm.status.${item.status}`)} /><Typography variant="body2">{item.responsible_studio.name} · {item.shared_mode?t('shared.queue'):item.assigned_to?.name || t('crm.unassigned')}</Typography></Stack>
            {item.status==='closed' && <><Typography fontWeight={600}>{t(`crm.closure.${item.closure_outcome}`)}</Typography><Typography variant="caption">{actualTime(item.closed_at,item.timezone,language)} · {item.closed_by?.name}</Typography>{item.closure_note && <Typography variant="body2" sx={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{item.closure_note}</Typography>}</>}
            <Button size="small" sx={{alignSelf:'flex-start'}} onClick={()=>onOpen(item)}>{t('done.open')}</Button>
        </Stack></Paper>)}
        {data && (page>1 || data.has_next) && <Stack direction="row"><Button disabled={page===1} onClick={()=>setPage(n=>n-1)}>{t('board.previous')}</Button><Button disabled={!data.has_next} onClick={()=>setPage(n=>n+1)}>{t('board.next')}</Button></Stack>}
    </Stack>;
}
