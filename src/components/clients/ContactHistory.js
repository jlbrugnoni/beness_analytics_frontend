import {useEffect,useState} from 'react';
import axios from 'axios';
import {Accordion,AccordionDetails,AccordionSummary,Alert,Box,Button,Chip,Divider,LinearProgress,Paper,Stack,Typography} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {fillText} from '@/constants/clientOverview.mjs';
export function actualTime(value,zone,language) {
    try{return new Intl.DateTimeFormat(language,{dateStyle:'medium',timeStyle:'short',timeZone:zone}).format(new Date(value));}catch{return value;}
}
function HistoryList({clientId,caseId,kind,active,epoch,query,base,token,t,language,zone}) {
    const [page,setPage]=useState(1),[retry,setRetry]=useState(0),[payload,setPayload]=useState(null),[error,setError]=useState(null);
    const key=JSON.stringify([clientId,caseId,kind,page,epoch,query,token,retry]);
    const data=payload?.key===key?payload.data:null,failure=error?.key===key;
    useEffect(()=>{
        if(!active)return;
        let valid=true;const controller=new AbortController();
        axios.get(`${base}/api/crm/${clientId?`clients/${clientId}`:`cases/${caseId}`}/history/?${query}&kind=${kind}&page=${page}`,{headers:{Authorization:`Token ${token}`},signal:controller.signal})
            .then(response=>{if(valid){setPayload({key,data:response.data});setError(null);}})
            .catch(err=>{if(valid && !axios.isCancel(err))setError({key});});
        return ()=>{valid=false;controller.abort();};
    },[active,base,clientId,caseId,kind,page,query,token,key]);
    if(failure)return <Alert severity="error" action={<Button onClick={()=>setRetry(n=>n+1)}>{t('contact.retryLoad')}</Button>}>{t('contact.loadError')}</Alert>;
    if(!data)return <LinearProgress aria-label={t('crm.loading')} />;
    return <Stack spacing={1.5}>
        {!data.results.length && <Typography color="text.secondary">{t(kind==='contacts'?'contact.noHistory':'contact.emptyEvents')}</Typography>}
        {data.results.map(item=><Paper variant="outlined" key={item.id} sx={{p:1.5,overflowWrap:'anywhere'}}>
            <Typography fontWeight={600}>{kind==='contacts'?`${t(`contact.channel.${item.channel}`)} · ${t(`contact.outcome.${item.response?.outcome || item.outcome}`)}`:t(`contact.event.${item.event}`)}</Typography>
            <Typography variant="body2">{item.actor.name} · {actualTime(item.occurred_at,item.timezone || zone,language)}</Typography>
            <Typography variant="caption" color="text.secondary">{item.studio.name}{kind==='contacts'?` · ${t(`contact.${item.direction}`)}`:''}</Typography>
            {item.notes && <Typography variant="body2" sx={{mt:1,whiteSpace:'pre-wrap'}}>{item.notes}</Typography>}
            {item.reason_change && <Typography variant="body2">{t(`crm.reason.${item.reason_change.from}`)} → {t(`crm.reason.${item.reason_change.to}`)}</Typography>}
            {item.interaction_state==='awaiting_reply' && <Chip size="small" color="warning" label={t('reply.title')} sx={{mt:1}} />}
            {item.response && <Box sx={{mt:1,pl:1.5,borderLeft:'2px solid',borderColor:'divider'}}>
                <Typography variant="body2" fontWeight={600}>{t('reply.response')} · {t(`contact.outcome.${item.response.outcome}`)}</Typography>
                <Typography variant="caption" color="text.secondary">{item.response.completed_by.name} · {actualTime(item.response.completed_at,item.timezone || zone,language)}</Typography>
                {item.response.notes && <Typography variant="body2" sx={{whiteSpace:'pre-wrap'}}>{item.response.notes}</Typography>}
            </Box>}
        </Paper>)}
        {(page>1 || data.has_next) && <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap"><Button disabled={page===1} onClick={()=>setPage(n=>n-1)}>{t('board.previous')}</Button>
            <Typography variant="caption">{fillText(t('contact.page'),{page,count:data.count})}</Typography><Button disabled={!data.has_next} onClick={()=>setPage(n=>n+1)}>{t('board.next')}</Button></Stack>}
    </Stack>;
}
export default function ContactHistory(props) {
    const [admin,setAdmin]=useState(false);
    return <Stack spacing={2}>
        <HistoryList {...props} kind="contacts" />
        <Divider />
        <Accordion expanded={admin} onChange={(_,value)=>setAdmin(value)} disableGutters elevation={0}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}><Typography>{props.t('contact.admin')}</Typography></AccordionSummary>
            <AccordionDetails><Box><HistoryList {...props} kind="events" active={props.active && admin} /></Box></AccordionDetails>
        </Accordion>
    </Stack>;
}
