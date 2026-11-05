import test from 'node:test';
import assert from 'node:assert/strict';
import {createNativeBridge} from '../src/browser/native-bridge.mjs';
const selection={kind:'base',templateVersion:'1',templateContentHash:'a'.repeat(64)};
function fixture(){
 let user={userId:'a',username:'a'},pause=false,release;
 const gate=new Promise(r=>{release=r}),applied=[],resets=[],writes=[];
 const client={get user(){return user},login:async name=>(user={userId:name,username:name}),refresh:async()=>user,logout:async()=>{user=null},
  read:async kind=>kind==='desktop'?{revision:4,desktop:{baseConfig:{theme:'old'},navConfig:[]}}:{revision:2,apps:{notes:['keep'],todo:['keep'],todoFolder:[]}},
  write:async(kind,doc)=>{writes.push({kind,doc});return 5},
  resetDesktop:async(s,rev)=>{resets.push({s,rev});if(pause)await gate;return {revision:5,desktop:{baseConfig:{theme:'new'},navConfig:[],unionConfig:[],notes:['must not hydrate']}}}};
 const bridge=createNativeBridge({client,hydrate:async value=>applied.push(value)});
 return {bridge,applied,resets,writes,release,hold(){pause=true},switchCookie(){user={userId:'b'}}};
}
test('reset uses captured identity/revision and hydrates only desktop, retaining apps',async()=>{
 const f=fixture();await f.bridge.request('/user/login',{username:'a'});f.applied.length=0;
 const preview=await f.bridge.previewDesktop();
 assert.equal(preview.userId,'a');assert.equal(preview.revision,4);
 const result=await f.bridge.resetDesktop(selection,preview);
 assert.equal(result.data.ddliDesktopRevision,5);assert.equal(f.resets.length,1);
 assert.deepEqual(f.applied,[{baseConfig:{theme:'new'},navConfig:[],unionConfig:[]}]);
 await f.bridge.request('/itab/update',{todo:['edited']});
 assert.equal(f.writes[0].kind,'apps');assert.deepEqual(f.writes[0].doc.notes,['keep']);
});
test('queued desktop edits invalidate earlier preview without sending reset',async()=>{
 const f=fixture();await f.bridge.request('/user/login',{username:'a'});
 const preview=await f.bridge.previewDesktop();
 await f.bridge.request('/itab/update',{baseConfig:{theme:'edited'}});
 await assert.rejects(f.bridge.resetDesktop(selection,preview),/重新预览/);
 assert.equal(f.resets.length,0);
});
for(const change of ['login','cookie'])test('account change while reset is pending cannot hydrate old data: '+change,async()=>{
 const f=fixture();await f.bridge.request('/user/login',{username:'a'});f.applied.length=0;
 const preview=await f.bridge.previewDesktop();f.hold();
 const pending=f.bridge.resetDesktop(selection,preview);
 const failed=assert.rejects(pending,/账号/);
 // Wait until the queued reset is inside the client, before triggering the change.
 for(let i=0;i<20&&!f.resets.length;i++)await Promise.resolve();
 assert.equal(f.resets.length,1);
 let login;
 if(change==='login')login=f.bridge.request('/user/login',{username:'b'});else f.switchCookie();
 f.release();await failed;if(login)await login;
 assert.ok(f.applied.every(value=>value.baseConfig.theme!=='new'));
});
