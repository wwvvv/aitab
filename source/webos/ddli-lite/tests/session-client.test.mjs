import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionClient } from '../src/browser/session-client.mjs';
import {syncReadResult} from '../src/sync-protocol.mjs';
const reply = (data,status=200) => Response.json({code:status,data,msg:status===409?'conflict':'rejected'},{status});
test('POST login, cookie transport, CSRF, revision conflict and logout invalidation', async () => {
  const calls=[]; let conflict=false;
  const client=createSessionClient({fetchImpl:async(path,options)=>{
    calls.push({path,...options});
    if(path==='/dtab/auth/login')return reply({authenticated:true,user:{userId:'u1'},csrfToken:'csrf'});
    if(path==='/dtab/auth/logout')return reply({authenticated:false});
    if(options.method==='GET')return reply({revision:3,desktop:{schemaVersion:1}});
    return conflict?reply({},409):reply({revision:4});
  }});
  await client.login('alice','secret');
  assert.equal(calls[0].path,'/dtab/auth/login'); assert.equal(calls[0].method,'POST');
  assert.equal(JSON.parse(calls[0].body).password,'secret'); assert.equal(calls[0].credentials,'same-origin');
  await assert.rejects(client.write('desktop',{}),/Read document/);
  await client.read('desktop'); await client.write('desktop',{schemaVersion:1});
  assert.equal(calls.at(-1).headers['X-Dtab-CSRF'],'csrf');
  assert.equal(JSON.parse(calls.at(-1).body).expectedRevision,3);
  conflict=true; await assert.rejects(client.write('desktop',{}),e=>e.status===409);
  assert.equal(JSON.parse(calls.at(-1).body).expectedRevision,4);
  await client.logout(); assert.equal(client.user,null);
  await assert.rejects(client.write('desktop',{}),/Read document/);
});
test('expired session clears identity and pending document access', async()=>{
  let expired=false;
  const client=createSessionClient({fetchImpl:async()=>expired?reply({},401):reply({authenticated:true,user:{userId:'u'},csrfToken:'csrf'})});
  await client.refresh(); assert.equal(client.user.userId,'u');
  expired=true; assert.equal(await client.refresh(),null); assert.equal(client.user,null);
});
test('sync transport sends conditional version, CSRF and full optimistic base',async()=>{
 const calls=[],snapshot=syncReadResult({desktop:{schemaVersion:1,baseConfig:{},navConfig:[]},apps:{schemaVersion:1,notes:[],todo:[],todoFolder:[]},notes:[],expected:{desktopRevision:1,appsRevision:1,notesCursor:0,notesEnabled:false},timestamp:7});
 const client=createSessionClient({fetchImpl:async(path,options)=>{calls.push({path,options});if(path==='/dtab/auth/login')return reply({authenticated:true,user:{userId:'u'},csrfToken:'csrf'});return reply(snapshot);}});
 await client.login('alice','secret');assert.deepEqual(await client.sync('read'),snapshot);
 await client.sync('read',snapshot);assert.equal(calls.at(-1).path,`/dtab/sync?knownTimestamp=7&knownDataHash=${snapshot.dataHash}`);assert.equal(calls.at(-1).options.headers['X-Dtab-CSRF'],'csrf');
 const write={requestId:crypto.randomUUID(),baseTimestamp:7,baseDataHash:snapshot.dataHash,expected:snapshot.expected,modules:{desktop:snapshot.desktop},timestamp:8};
 await client.sync('push',write);assert.equal(calls.at(-1).path,'/dtab/sync');assert.equal(calls.at(-1).options.method,'POST');assert.deepEqual(JSON.parse(calls.at(-1).options.body),write);
});
