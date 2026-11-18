import test from 'node:test';
import assert from 'node:assert/strict';
import {createCloudSync} from '../src/browser/cloud-sync.mjs';
import {createNativeBridge} from '../src/browser/native-bridge.mjs';
import {syncReadResult} from '../src/sync-protocol.mjs';

const wire=()=>syncReadResult({desktop:{schemaVersion:1,baseConfig:{},navConfig:[{id:'g',name:'Home',children:[{id:'icon',size:'mini'}]}],unionConfig:[]},apps:{schemaVersion:1,notes:[],todo:[],todoFolder:[]},notes:[],expected:{desktopRevision:0,appsRevision:0,notesCursor:1,notesEnabled:false},timestamp:0});
const normalized=remote=>{const value=structuredClone(remote);Object.assign(value.desktop.navConfig[0].children[0],{size:'1x1',pos:'14:1,1'});return value;};
function fixture(change=()=>{},remoteChanged=false){
 const remote=wire(),ack=normalized(remote),local=structuredClone(ack),choices=[],applied=[],writes=[];
 change(local);
 if(remoteChanged){remote.desktop.baseConfig.theme='remote';remote.dataHash='different';}
 const sync=createCloudSync({client:{async sync(operation,input){if(operation==='read')return structuredClone(remote);writes.push(input);throw Error('Unexpected write');}},capture:async()=>structuredClone(local),apply:async value=>applied.push(value),choose:async options=>{choices.push(options);return 'cancel';},backup:async()=>{},check:async()=>{},owner:()=> 'member',localTimestamp:()=>100,recoverBaseline:async value=>value.dataHash===ack.dataHash?ack:null});
 sync.seed(remote,false);
 return {sync,choices,applied,writes};
}

test('a confirmed normalized cache reopens without another choice or remote write',async()=>{
 const f=fixture();await f.sync.pull({userId:'member'});
 assert.deepEqual(f.choices,[]);assert.deepEqual(f.writes,[]);
 assert.equal(f.applied[0].dataHash,wire().dataHash);assert.equal(f.sync.state,'ready');
});

test('confirmed recovery never hides subsequent drag, task or note edits',async()=>{
 for(const change of [s=>s.desktop.navConfig[0].children[0].pos='14:2,1',s=>s.apps.todo.push({id:'t',content:'keep'}),s=>s.notes.push({id:'n',content:'keep'})]){
  const f=fixture(change);
  await assert.rejects(f.sync.pull({userId:'member'}),error=>error.code==='DDLI_LOGIN_CANCELLED');
  assert.equal(f.choices.length,1);assert.deepEqual(f.applied,[]);assert.deepEqual(f.writes,[]);
 }
});

test('an acknowledgement cannot authorize a different cloud snapshot',async()=>{
 const f=fixture(()=>{},true);
 await assert.rejects(f.sync.pull({userId:'member'}),error=>error.code==='DDLI_LOGIN_CANCELLED');
 assert.equal(f.choices.length,1);assert.deepEqual(f.applied,[]);assert.deepEqual(f.writes,[]);
});

test('native normalization does not mutate the confirmed wire snapshot or its hash',async()=>{
 const remote=wire(),user={userId:'member'},local=normalized(remote);let confirmed;
 const bridge=createNativeBridge({client:{user,login:async()=>user,refresh:async()=>user,sync:async operation=>{assert.equal(operation,'read');return structuredClone(remote);}},loginChoice:{owner:()=>null,capture:async()=>local,choose:async()=> 'cloud',transition:async run=>run(),markDestructive:()=>{},confirm:async value=>{confirmed=structuredClone(value);}},hydrate:async data=>{data.navConfig[0].children[0].size='1x1';data.navConfig[0].children[0].pos='14:1,1';}});
 await bridge.request('/user/login',{});
 assert.deepEqual(confirmed,remote);
 assert.equal((await bridge.previewDesktop()).desktop.navConfig[0].children[0].size,'mini');
});
