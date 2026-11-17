import {ddli} from './ddli';

const base='/dtab/admin/billing';
export function billingGet<T>(path:string,query:Record<string,string>={}):Promise<T>{
 const params=new URLSearchParams();
 for(const [key,value] of Object.entries(query))if(value.trim())params.set(key,value.trim());
 const suffix=params.toString();
 return ddli<T>(base+path+(suffix?'?'+suffix:''));
}
export function billingPost<T>(path:string,body:Record<string,unknown>):Promise<T>{
 return ddli<T>(base+path,'POST',body);
}
