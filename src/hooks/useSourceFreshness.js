import {useCallback,useEffect,useRef,useState} from 'react';
import axios from 'axios';
import {sourceChanged} from '@/constants/sourceFreshness.mjs';
export default function useSourceFreshness({enabled,base,token,query,baseline}) {
    const [result,setResult]=useState(null),[error,setError]=useState(false),[retry,setRetry]=useState(0);
    const baselineVersion=baseline?.version,key=JSON.stringify([token,query,baselineVersion]);
    const check=useCallback(()=>setRetry(n=>n+1),[]),inflight=useRef(false);
    useEffect(()=>{
        if(!enabled || !token || !baselineVersion)return;
        let valid=true;const controller=new AbortController();inflight.current=false;
        const inspect=async()=>{
            if(!valid || inflight.current || document.visibilityState!=='visible')return;
            inflight.current=true;
            try {
                const response=await axios.get(`${base}/api/crm/freshness/?${query}`,{headers:{Authorization:`Token ${token}`},signal:controller.signal,timeout:10000});
                if(valid){setResult({key,data:response.data});setError(false);}
            }catch(err){if(valid && !axios.isCancel(err))setError(true);}
            finally{if(valid)inflight.current=false;}
        };
        inspect();const timer=setInterval(inspect,30000);
        window.addEventListener('focus',inspect);document.addEventListener('visibilitychange',inspect);
        return ()=>{valid=false;controller.abort();clearInterval(timer);window.removeEventListener('focus',inspect);document.removeEventListener('visibilitychange',inspect);};
    },[enabled,base,token,query,baselineVersion,key,retry]);
    return {changed:sourceChanged(baseline,result?.key===key?result.data:null),checkedAt:baseline?.checked_at,error,check};
}
