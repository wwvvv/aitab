import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareNativeSession,ownerKey} from '../src/browser/startup.mjs';
function fixture(status,user,entries=[]){
 const data=new Map(entries);let cleared=0;
 return {data,get cleared(){return cleared;},options:{storage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},clearCache:async()=>{cleared++;data.clear();},fetchImpl:async()=>({status,ok:status===200,json:async()=>({code:status,data:user?{authenticated:true,user}:null})})}};
}
test('startup removes expired and switched user caches before native imports',async()=>{
 for(const f of [fixture(401,null,[['token','stale'],['navConfig','private']]),fixture(200,{userId:'new'},[[ownerKey,'old'],['navConfig','private']])]){
  await prepareNativeSession(f.options);assert.equal(f.cleared,1);assert.equal(f.data.has('navConfig'),false);
 }
});
test('same account keeps pending cache; cookie-only login restores UI marker',async()=>{
 const f=fixture(200,{userId:'same'},[[ownerKey,'same'],['navConfig','pending']]);await prepareNativeSession(f.options);assert.equal(f.cleared,0);assert.equal(f.data.get('navConfig'),'pending');assert.equal(f.data.get('token'),'"ddli-cookie-session"');
 const guest=fixture(401,null,[['navConfig','guest']]);await prepareNativeSession(guest.options);assert.equal(guest.cleared,0);
});
test('network/server failure blocks startup without deleting local changes',async()=>{
 const f=fixture(503,null,[[ownerKey,'old']]);await assert.rejects(prepareNativeSession(f.options),/无法确认/);assert.equal(f.cleared,0);
});
