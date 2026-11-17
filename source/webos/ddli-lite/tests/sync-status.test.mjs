import test from 'node:test';
import assert from 'node:assert/strict';
import {installCloudSync} from '../src/browser/sync-local.mjs';

function surface(t,{loggedIn=true}={}){
 const values=new Map(loggedIn?[['token','test-session']]:[]),win=new EventTarget(),doc=new EventTarget();
 const status={textContent:'',style:{},setAttribute(){},remove(){}};
 doc.visibilityState='visible';doc.createElement=()=>status;doc.body={append(){}};
 const network={onLine:true},globals={window:win,document:doc,navigator:network,localStorage:{getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)}};
 const originals=new Map(Object.keys(globals).map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
 for(const [key,value] of Object.entries(globals))Object.defineProperty(globalThis,key,{value,configurable:true});
 t.mock.timers.enable({apis:['setTimeout']});let stop;
 t.after(()=>{stop?.();for(const [key,descriptor] of originals){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}});
 return {status,network,emit(name,detail){win.dispatchEvent(detail?new CustomEvent(name,{detail}):new Event(name));},install(bridge){stop=installCloudSync(bridge);},async tick(){t.mock.timers.tick(120);await new Promise(setImmediate);}};
}

test('disconnect replaces success, avoids offline checks, and reconnect resumes sync',async t=>{
 const ui=surface(t);let calls=0;ui.install({async syncCheck(){calls++;}});
 await ui.tick();assert.equal(calls,1);assert.match(ui.status.textContent,/已同步/);
 ui.network.onLine=false;ui.emit('offline');assert.match(ui.status.textContent,/离线/);
 ui.emit('focus');await ui.tick();assert.equal(calls,1);
 ui.emit('ddli-sync-dirty');ui.emit('ddli-sync-error',Error('Failed to fetch'));assert.match(ui.status.textContent,/离线/);
 ui.network.onLine=true;ui.emit('online');await ui.tick();assert.equal(calls,2);assert.match(ui.status.textContent,/已同步/);
});

test('a response finishing after disconnect cannot falsely show synced',async t=>{
 const ui=surface(t);let finish;const pending=new Promise(resolve=>{finish=resolve;});
 ui.install({syncCheck:()=>pending});await ui.tick();assert.match(ui.status.textContent,/正在同步/);
 ui.network.onLine=false;ui.emit('offline');finish();await new Promise(setImmediate);
 assert.match(ui.status.textContent,/离线/);ui.emit('ddli-sync-saved');assert.match(ui.status.textContent,/离线/);
});

test('new edits stop showing success and online errors remain visible until saved',async t=>{
 const ui=surface(t);ui.install({async syncCheck(){}});await ui.tick();
 ui.emit('ddli-sync-dirty');assert.doesNotMatch(ui.status.textContent,/已同步/);
 ui.emit('ddli-sync-error',Error('服务暂不可用'));assert.match(ui.status.textContent,/服务暂不可用/);
 ui.emit('ddli-sync-saved');assert.match(ui.status.textContent,/已同步/);
});

test('guests are not told their edits will upload',async t=>{
 const ui=surface(t,{loggedIn:false});let calls=0;ui.install({async syncCheck(){calls++;}});
 ui.network.onLine=false;ui.emit('offline');ui.emit('ddli-sync-dirty');await ui.tick();
 assert.equal(calls,0);assert.equal(ui.status.textContent,'');
});
