import test from 'node:test';
import assert from 'node:assert/strict';
import {appPolicy,createGateController,readCookieSession} from '../src/browser/app-login-logic.mjs';

test('catalog policy protects native apps without blocking guests or third party frames',()=>{
 const widgets=[{component:'docs',requiresLogin:true},{component:'reader',requiresLogin:false},{component:'clock',requiresLogin:false}];
 assert.equal(appPolicy({},'docs',widgets).kind,'protected');
 assert.equal(appPolicy({},'gallery',[]).kind,'protected');
 for(const id of ['reader','notes','clock'])assert.equal(appPolicy({},id,widgets).kind,'free');
 assert.equal(appPolicy({},'third',widgets,['third']).kind,'free');
 assert.equal(appPolicy({},'missing',widgets).kind,'unknown');
});
test('gate follows verified cookie identity and discards stale requests',async()=>{
 let user=null,updates=[],release;
 const gate=createGateController({getApp:()=>({component:'gallery'}),loadCatalog:async()=>[],session:async()=>user,update:s=>updates.push(s)});
 gate.start();await new Promise(resolve=>setImmediate(resolve));assert.equal(updates.at(-1).kind,'guest');
 user={userId:'alice'};await gate.refresh();assert.deepEqual([updates.at(-1).kind,updates.at(-1).identity],['ready','alice']);
 user={userId:'bob'};await gate.refresh();assert.equal(updates.at(-1).identity,'bob');
 user=null;await gate.refresh();assert.equal(updates.at(-1).kind,'guest');
 gate.stop();
 const slow=createGateController({getApp:()=>({component:'gallery'}),loadCatalog:async()=>[],session:()=>new Promise(r=>{release=r;}),update:s=>updates.push(s)});
 slow.start();await new Promise(resolve=>setImmediate(resolve));slow.stop();release({userId:'alice'});await new Promise(resolve=>setImmediate(resolve));assert.equal(updates.at(-1).kind,'guest');
});
test('failed catalog and malformed session never authorize mount',async()=>{
 let state;const gate=createGateController({getApp:()=>({component:'missing'}),loadCatalog:async()=>{throw Error('offline');},session:async()=>({userId:'x'}),update:s=>state=s});
 gate.start();await new Promise(resolve=>setImmediate(resolve));assert.equal(state.kind,'error');gate.stop();
 assert.equal(await readCookieSession(async()=>new Response('',{status:401})),null);
 await assert.rejects(readCookieSession(async()=>Response.json({code:200,data:{authenticated:true,user:{userId:'x'}}})));
});
test('standalone protected apps resolve their real title and icon before displaying the login screen',async()=>{
 let state;
 const gate=createGateController({getApp:()=>({component:'gallery',row:{}}),loadCatalog:async()=>[{component:'gallery',name:'我的相册',src:'/gallery.png',requiresLogin:true}],session:async()=>null,update:value=>{state=value;}});
 gate.start();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(state.kind,'guest');assert.equal(state.app.name,'我的相册');assert.equal(state.app.src,'/gallery.png');
 gate.stop();
});
