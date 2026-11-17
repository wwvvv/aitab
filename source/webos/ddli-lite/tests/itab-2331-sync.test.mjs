import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {createSaveScheduler} from '../src/browser/save-scheduler.mjs';
import {adaptItabSyncModule} from '../src/itab-2331-sync.mjs';
const original=await readFile(new URL('../../../vendor/itab-2.3.31/chunks/public-api-DXJvg-5P.js',import.meta.url));
test('native hydration waits for all app writes and propagates persistence failure',async()=>{
 const source=adaptItabSyncModule(original).toString();const start=source.indexOf('P=async i=>{'),end=source.indexOf(',O={baseConfig',start);assert.ok(start>=0&&end>start);
 const calls=[];let release;const pending=new Promise(resolve=>{release=resolve;});
 const context=vm.createContext({C:{hydrateTodos:async()=>{calls.push('todo-start');await pending;calls.push('todo-end');},hydrateFolders:async()=>calls.push('folders')},E:{hydrateNotes:async()=>calls.push('notes')}});
 const hydrate=vm.runInContext('('+source.slice(start+2,end)+')',context);
 let finished=false;const job=hydrate({todo:[],todoFolder:[],notes:[]}).then(()=>{finished=true});
 await Promise.resolve();assert.equal(finished,false);assert.deepEqual(calls,['todo-start']);release();await job;assert.deepEqual(calls,['todo-start','todo-end','folders','notes']);
 context.E.hydrateNotes=async()=>{throw Error('disk failed')};await assert.rejects(hydrate({notes:[]}),/disk failed/);
});
test('changed native module is rejected',()=>{assert.throws(()=>adaptItabSyncModule(Buffer.from('changed')),/ITAB_SYNC_MODULE_CHANGED/)});

test('native save distinguishes offline request failure from local write failure',async()=>{
 const source=adaptItabSyncModule(original).toString();
 const start=source.indexOf('const $=async('),end=source.indexOf(';function q(',start);
 assert.ok(start>=0&&end>start);
 for(const [fail,online,localFailure] of [[false,true,false],[true,true,false],[true,false,false],[false,false,true]]){
  let resolve,reject;const acknowledgement=new Promise((a,b)=>{resolve=a;reject=b});
  const events=[],writes=[],messages=[];
  const context=vm.createContext({
   navigator:{onLine:online},N:async()=>({get:async()=>[],set:async()=>{}}),
   l:{get:()=> 'ui-marker',set:(...args)=>{if(localFailure)throw Error('local write failed');writes.push(args)}},
   B:async()=>({localData:{baseConfig:{sample:true}},asyncParams:{'itabAsyncTime.baseConfig':10},asyncTime:{baseConfig:10}}),
   R:value=>value==null,I:{value:{ddliDesktopRevision:1,itabAsyncTime:{baseConfig:1}}},
   w:(...args)=>events.push(args),h:()=>acknowledgement,
   setTimeout:fn=>{fn();return 1},
   t:async()=>({ElMessage:value=>messages.push(value)}),__vite__mapDeps:()=>[],
   p:()=>{throw Error('Detached timestamp request must not be sent')},
  });
  const save=vm.runInContext(source.slice(start,end)+';$',context);
  let finished=false;let outcome;const operation=save('baseConfig').then(value=>{finished=true;outcome=value});
  for(let i=0;i<5;i++)await Promise.resolve();
  assert.equal(finished,false);assert.equal(writes.length,0);assert.equal(context.I.value.ddliDesktopRevision,1);
  if(fail)reject(Error('server unavailable'));else resolve({data:{ddliDesktopRevision:2}});
  await operation;
  if(fail||localFailure){assert.equal(outcome.ddliSaveFailed,true);assert.equal(outcome.error.message,localFailure?'local write failed':'server unavailable');assert.equal(writes.length,0);assert.equal(context.I.value.ddliDesktopRevision,localFailure?2:1);assert.equal(events.some(e=>e[0]==='备份失败'),online||localFailure);assert.ok(!events.some(e=>e[0]==='备份成功'));assert.equal(messages.length,online||localFailure?1:0);}
  else{assert.equal(context.I.value.ddliDesktopRevision,2);assert.equal(writes.length,1);assert.ok(events.some(e=>e[0]==='备份成功'));}
  if(fail&&!online)assert.ok(events.some(e=>e[0]===false),'offline failure closes the pending toast');
 }
});
test('offline local preparation failure still rejects before the cloud request',async()=>{
 const source=adaptItabSyncModule(original).toString();
 const start=source.indexOf('const $=async('),end=source.indexOf(';function q(',start);
 let requested=false;
 const context=vm.createContext({navigator:{onLine:false},N:async()=>({}),l:{get:()=> 'ui-marker'},
  B:async()=>{throw Error('local read failed')},h:()=>{requested=true}});
 const save=vm.runInContext(source.slice(start,end)+';$',context);
 await assert.rejects(save('baseConfig'),/local read failed/);assert.equal(requested,false);
});



test('actual adapted native save failure blocks scheduler checkpoint until a real successful retry',async()=>{
 const source=adaptItabSyncModule(original).toString();
 const start=source.indexOf('const $=async('),end=source.indexOf(';function q(',start);
 let failed=true;const reports=[];
 const context=vm.createContext({navigator:{onLine:false},N:async()=>({get:async()=>[],set:async()=>{}}),
  l:{get:()=> 'ui-marker',set(){}},B:async()=>({localData:{baseConfig:{}},asyncParams:{},asyncTime:{}}),
  R:value=>value==null,I:{value:{}},w(){},h:async()=>{if(failed)throw Error('offline');return {data:{ddliDesktopRevision:2}}},
  setTimeout:fn=>{fn();return 1},t:async()=>({ElMessage(){}}),__vite__mapDeps:()=>[]});
 const save=vm.runInContext(source.slice(start,end)+';$',context);
 const queue=createSaveScheduler({save,onError:error=>reports.push(error.message)});
 await queue.schedule('baseConfig',true);
 await assert.rejects(queue.flush(),/不能继续重置/);assert.deepEqual(reports,['offline']);
 failed=false;await queue.schedule('baseConfig',true);await queue.flush();
 assert.equal(context.I.value.ddliDesktopRevision,2);
});
