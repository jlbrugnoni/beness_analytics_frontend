import {useEffect,useState} from 'react';
import axios from 'axios';
export default function useBoardQueue({enabled,base,token,identity,params,epoch,endpoint='board'}) {
    const key=JSON.stringify([identity,params,epoch]),[payload,setPayload]=useState(null),[error,setError]=useState(null);
    useEffect(()=>{
        if(!enabled || !token)return;
        let active=true;const controller=new AbortController();setError(null);
        axios.get(`${base}/api/crm/${endpoint}/?${params}`,{headers:{Authorization:`Token ${token}`},signal:controller.signal,timeout:20000})
            .then(response=>{if(active)setPayload({key,data:response.data});})
            .catch(err=>{if(active && !axios.isCancel(err))setError({key,status:err.response?.status || 500});});
        return ()=>{active=false;controller.abort();};
    },[enabled,base,token,params,key,endpoint]);
    return {data:enabled && payload?.key===key?payload.data:null,error:enabled && error?.key===key?error.status:null};
}
