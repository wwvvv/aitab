import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createPersonalServices} from '../src/personal.mjs';
import {tokenHash} from '../src/security.mjs';
import {emptyApps} from '../../webos/ddli-api/src/lib/contracts.mjs';

const desktop={schemaVersion:1,navConfig:[],baseConfig:{}};
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
function fixture(t){
 const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());
 for(const name of ['000-security.sql','001-identity.sql','002-personal.sql','018-personal-sync.sql'])sql.exec(readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8'));
 const tokens=['a'.repeat(43),'b'.repeat(43)];
 for(const [i,token] of tokens.entries()){
  sql.prepare('INSERT INTO members(id,username,password_hash,created_at) VALUES(?,?,?,?)').run(String(i),String(i),'hash',1);
  sql.prepare('INSERT INTO sessions(token_hash,member_id,expires_at,created_at) VALUES(?,?,?,?)').run(tokenHash(token),String(i),Date.now()+3600000,1);
 }
 const db={prepare(query){return {bind(...args){return {query,args,first:async()=>sql.prepare(query).get(...args)||null};}};},
  async batch(statements){sql.exec('BEGIN');try{const result=statements.map(({query,args})=>{const statement=sql.prepare(query);return {results:statement.columns().length?statement.all(...args):(statement.run(...args),[])};});sql.exec('COMMIT');return result;}catch(error){sql.exec('ROLLBACK');throw error;}}};
 const personal=createPersonalServices({db});return {sql,tokens,personal,sync:personal.createSync({initialDesktop:desktop})};
}
const update=(live,requestId,modules,removedModules=[])=>({requestId,baseTimestamp:live.timestamp,baseDataHash:live.dataHash,expected:live.expected,modules,removedModules});
test('sync writes atomically, retains backup, rejects stale writes and isolates accounts',async t=>{
 const {sync,personal,tokens}=fixture(t),[token,other]=tokens,initial=await sync.read(token);
 assert.deepEqual(initial.desktop,desktop);assert.deepEqual(initial.apps,emptyApps());assert.deepEqual(initial.notes,[]);
 const changed={...desktop,baseConfig:{theme:'dark'}},input=update(initial,id(1),{desktop:changed});
 const saved=await sync.write(token,input);assert.ok(saved.timestamp>initial.timestamp);assert.deepEqual(await sync.write(token,input),saved);
 assert.deepEqual((await sync.read(token)).desktop,changed);assert.deepEqual((await sync.read(other)).desktop,desktop);
 const history=await personal.history.preview(token,saved.backupSnapshotId);assert.deepEqual(history.snapshot.desktop,desktop);
 await assert.rejects(sync.write(token,update(initial,id(2),{desktop})),{status:409});
 const live=await sync.read(token),noop=await sync.write(token,update(live,id(3),{}));assert.equal(noop.timestamp,live.timestamp);
 const removed=await sync.write(token,update(live,id(4),{},['desktop']));assert.ok(removed.timestamp>live.timestamp);assert.deepEqual((await sync.read(token)).desktop,desktop);
});
test('ordinary document writes advance the sync version',async t=>{
 const {sync,personal,tokens}=fixture(t),token=tokens[0],before=await sync.read(token);
 await personal.documents.write(token,'desktop',0,{...desktop,baseConfig:{theme:'light'}});
 const after=await sync.read(token);assert.ok(after.timestamp>before.timestamp);assert.notEqual(after.dataHash,before.dataHash);
});
