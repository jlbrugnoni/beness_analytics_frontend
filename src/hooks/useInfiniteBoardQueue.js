import {useCallback,useEffect,useRef,useState} from 'react';
import axios from 'axios';
import {appendQueuePage,readQueuePages} from '@/constants/infiniteQueue.mjs';

export default function useInfiniteBoardQueue({enabled,base,token,identity,params,epoch}) {
    const query=new URLSearchParams(params);query.delete('page');
    const normalized=query.toString(),key=JSON.stringify([base,token,identity,normalized]);
    const [snapshot,setSnapshot]=useState(null),[failure,setFailure]=useState(null),[busy,setBusy]=useState(false);
    const current=useRef(null),run=useRef(null);
    const fetchPage=useCallback((page,signal)=>axios.get(`${base}/api/crm/board/?${normalized}&page=${page}`,{
        headers:{Authorization:`Token ${token}`},signal,timeout:20000,
    }).then(response=>response.data),[base,token,normalized]);
    const publish=useCallback(value=>{current.current=value;setSnapshot(value);},[]);
    useEffect(()=>{
        run.current?.abort();
        if(!enabled || !token){current.current=null;setSnapshot(null);return;}
        const controller=new AbortController();run.current=controller;
        const previous=current.current?.key===key?current.current:null;
        if(!previous)publish(null);
        setFailure(null);setBusy(true);
        readQueuePages(page=>fetchPage(page,controller.signal),previous?.data.page || 1)
            .then(data=>{if(!controller.signal.aborted)publish({key,data});})
            .catch(error=>{if(!controller.signal.aborted){
                const status=error.response?.status || 500;
                if([401,403,404].includes(status))publish(null);
                setFailure({key,status});
            }})
            .finally(()=>{if(!controller.signal.aborted){run.current=null;setBusy(false);}});
        return ()=>{controller.abort();run.current?.abort();run.current=null;};
    },[enabled,token,key,epoch,fetchPage,publish]);
    const loadMore=useCallback(()=>{
        const previous=current.current;
        if(!enabled || run.current || previous?.key!==key || !previous.data.has_next)return;
        const controller=new AbortController();run.current=controller;setBusy(true);setFailure(null);
        fetchPage(previous.data.page+1,controller.signal)
            .then(data=>{if(!controller.signal.aborted)publish({key,data:appendQueuePage(previous.data,data)});})
            .catch(error=>{if(!controller.signal.aborted){
                const status=error.response?.status || 500;
                if([401,403,404].includes(status))publish(null);
                setFailure({key,status});
            }})
            .finally(()=>{if(!controller.signal.aborted){run.current=null;setBusy(false);}});
    },[enabled,key,fetchPage,publish]);
    return {data:enabled && snapshot?.key===key?snapshot.data:null,error:enabled && failure?.key===key?failure.status:null,loading:busy,loadMore};
}
