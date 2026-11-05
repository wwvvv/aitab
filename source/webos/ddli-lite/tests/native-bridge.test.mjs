import test from 'node:test';
import assert from 'node:assert/strict';
import {createNativeBridge} from '../src/browser/native-bridge.mjs';
test('native login hydrates server documents and saves through revision client',async()=>{
  const calls=[];let conflict=false;
  const user={userId:'u1',username:'alice'};
  const client={login:async(u,p)=>{calls.push(['login',u,p]);return user;},refresh:async()=>user,
    read:async kind=>kind==='desktop'?{revision:2,desktop:{schemaVersion:1,navConfig:[],baseConfig:{theme:'old'}}}:{revision:4,apps:{schemaVersion:1,notes:[],todo:[],todoFolder:[]}},
    write:async(kind,doc)=>{calls.push(['write',kind,doc]);if(conflict)throw Object.assign(Error('conflict'),{status:409});return 5;}};
  let hydrated;
  const bridge=createNativeBridge({client,hydrate:async value=>{hydrated=value;}});
  const login=await bridge.request('/user/login',{username:'alice',password:'secret'});
  assert.equal(login.data._id,'u1'); assert.equal(login.token,'ddli-cookie-session');
  assert.equal(hydrated.baseConfig.theme,'old'); assert.deepEqual(hydrated.notes,[]);
  await bridge.request('/itab/update',{baseConfig:{theme:'new'}});
  assert.equal(calls.at(-1)[2].schemaVersion,1);assert.equal(calls.at(-1)[2].baseConfig.theme,'new');
  conflict=true;await assert.rejects(bridge.request('/itab/update',{navConfig:[]}),e=>e.status===409);
  await assert.rejects(bridge.request('/user/phone-login',{}),/尚未开放/);
  await assert.rejects(bridge.request('/itab/update',{unknown:1}),/尚未支持/);
});

test('logout refreshes CSRF, revokes server session before clearing owned caches',async()=>{
 const order=[];const bridge=createNativeBridge({client:{refresh:async()=>order.push('refresh'),logout:async()=>order.push('revoke')},clearCache:async()=>order.push('clear')});
 await bridge.logout();assert.deepEqual(order,['refresh','revoke','clear']);
 const failing=createNativeBridge({client:{refresh:async()=>{},logout:async()=>{throw Error('offline')}},clearCache:async()=>order.push('bad-clear')});
 await assert.rejects(failing.logout(),/offline/);assert.ok(!order.includes('bad-clear'));
});

test('old-page writes submitted during account transition cannot write into new account',async()=>{
 let current={userId:'a',username:'a'},release;const gate=new Promise(r=>{release=r});const writes=[];
 const client={login:async name=>{if(name==='b')await gate;current={userId:name,username:name};return current;},refresh:async()=>current,
  read:async kind=>kind==='desktop'?{revision:1,desktop:{navConfig:[],baseConfig:{}}}:{revision:1,apps:{notes:[],todo:[],todoFolder:[]}},
  write:async(kind,value)=>{writes.push({user:current.userId,kind,value});return 2;}};
 const bridge=createNativeBridge({client});await bridge.request('/user/login',{username:'a'});
 const login=bridge.request('/user/login',{username:'b'});
 const rejected=assert.rejects(bridge.request('/itab/update',{baseConfig:{oldAccountData:true}}),e=>e.code==='DDLI_ACCOUNT_TRANSITION');
 release();await login;await rejected;assert.deepEqual(writes,[]);
 await bridge.request('/itab/update',{baseConfig:{newAccountData:true}});assert.equal(writes[0].user,'b');
});

test('switch invalidates older queued work and a failed switch does not leave queue locked',async()=>{
 let current={userId:'a'},release,hold=false;const gate=new Promise(r=>{release=r});const writes=[];
 const client={login:async name=>{if(name==='fail')throw Error('bad password');current={userId:name};return current;},refresh:async()=>{if(hold)await gate;return current;},
  read:async kind=>kind==='desktop'?{revision:1,desktop:{navConfig:[],baseConfig:{}}}:{revision:1,apps:{notes:[],todo:[],todoFolder:[]}},write:async()=>{writes.push(current.userId);return 2;}};
 const bridge=createNativeBridge({client});await bridge.request('/user/login',{username:'a'});
 hold=true;const first=bridge.request('/user/info');await Promise.resolve();
 const second=bridge.request('/itab/update',{baseConfig:{old:true}});
 const failedFirst=assert.rejects(first,e=>e.code==='DDLI_ACCOUNT_TRANSITION'),failedSecond=assert.rejects(second,e=>e.code==='DDLI_ACCOUNT_TRANSITION');
 const switched=bridge.request('/user/login',{username:'b'});release();hold=false;
 await Promise.all([failedFirst,failedSecond,switched]);assert.deepEqual(writes,[]);
 await assert.rejects(bridge.request('/user/login',{username:'fail'}),/bad password/);
 await bridge.request('/user/login',{username:'b'});await bridge.request('/itab/update',{baseConfig:{new:true}});assert.deepEqual(writes,['b']);
});

test('history bridge binds previews to identity and blocks stale native writes after restoring',async()=>{
 const user={userId:'a'},calls=[];let hydrates=0;
 const client={login:async()=>user,refresh:async()=>user,
  read:async kind=>kind==='desktop'?{revision:1,desktop:{navConfig:[],baseConfig:{}}}:{revision:1,apps:{notes:[],todo:[],todoFolder:[]}},
  history:async(action,input)=>{calls.push({action,input});return {snapshotId:'point',expected:{notesCursor:3}};},
  write:async()=>assert.fail('stale save must not reach service'),notes:async()=>assert.fail('stale push must not reach service')};
 const bridge=createNativeBridge({client,hydrate:async()=>{hydrates++;}});
 await bridge.request('/user/login',{username:'a'});
 const preview=await bridge.history('preview',{snapshotId:'point'});assert.equal(preview.userId,'a');
 await assert.rejects(bridge.history('restore',{},'b'),/账号已有变化/);assert.equal(calls.length,1);
 await bridge.history('restore',{snapshotId:'point'},preview.userId);
 assert.equal(hydrates,1); // No raw history JSON is written into native stores.
 await assert.rejects(bridge.request('/itab/update',{todo:[]}),/重新打开页面/);
 await assert.rejects(bridge.request('/itab/notes/push',{}),/重新打开页面/);
 await assert.rejects(bridge.resetDesktop({},{}),/重新打开页面/);
});

test('history bridge does not treat a definitive conflict as a committed restore',async()=>{
 let wrote=0;const user={userId:'a'};
 const bridge=createNativeBridge({client:{login:async()=>user,refresh:async()=>user,
  read:async kind=>kind==='desktop'?{revision:1,desktop:{navConfig:[],baseConfig:{}}}:{revision:1,apps:{notes:[],todo:[],todoFolder:[]}},
  history:async()=>{throw Object.assign(Error('changed'),{status:409});},write:async()=>{wrote++;return 2;}}});
 await bridge.request('/user/login',{username:'a'});
 await assert.rejects(bridge.history('restore',{},'a'),e=>e.status===409);
 await bridge.request('/itab/update',{todo:[]});assert.equal(wrote,1);
});

test('history refresh reads current documents but never hydrates legacy notes over V2',async()=>{
 for(const notesV2 of [false,true]){
  const user={userId:'a'};let restored=false;const hydrated=[];
  const bridge=createNativeBridge({client:{login:async()=>user,refresh:async()=>user,
   read:async kind=>kind==='desktop'?{revision:restored?3:1,desktop:{navConfig:[],baseConfig:{theme:restored?'restored':'old'}}}:{revision:2,notesV2,apps:{notes:[{id:'legacy-cache'}],todo:[{id:'current-task'}],todoFolder:[]}},
   history:async()=>{restored=true;return {snapshotId:'point'};},write:async()=>assert.fail('barrier must remain')},hydrate:async data=>hydrated.push(data)});
  await bridge.request('/user/login',{username:'a'});
  await assert.rejects(bridge.refreshAfterHistory('a'),/没有待刷新/);
  await bridge.history('restore',{},'a');
  await assert.rejects(bridge.refreshAfterHistory('b'),e=>e.code==='DDLI_ACCOUNT_TRANSITION');
  assert.deepEqual(await bridge.refreshAfterHistory('a'),{userId:'a',notesV2});
  assert.equal(hydrated.at(-1).baseConfig.theme,'restored');
  assert.deepEqual(hydrated.at(-1).todo,[{id:'current-task'}]);
  assert.equal(Object.hasOwn(hydrated.at(-1),'notes'),!notesV2);
  await assert.rejects(bridge.request('/itab/update',{todo:[]}),/重新打开/);
 }
});
