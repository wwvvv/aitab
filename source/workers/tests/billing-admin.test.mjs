import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {createBillingAdmin} from '../src/billing-admin.mjs';
import {session,guardedBatch,tokenHash,fail} from '../src/security.mjs';

function fixture(t){
 const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());
 sql.exec('CREATE TABLE members(id TEXT PRIMARY KEY,username TEXT,nickname TEXT,email TEXT,disabled INTEGER DEFAULT 0); CREATE TABLE sessions(token_hash TEXT PRIMARY KEY,member_id TEXT,revoked INTEGER DEFAULT 0,expires_at INTEGER); CREATE TABLE administrators(member_id TEXT); CREATE TABLE request_guards(valid INTEGER CHECK(valid=1));');
 const admin='a'.repeat(43),user='b'.repeat(43);for(const [id,token] of [['admin',admin],['user',user]]){sql.prepare('INSERT INTO members(id) VALUES(?)').run(id);sql.prepare('INSERT INTO sessions(token_hash,member_id,expires_at) VALUES(?,?,?)').run(tokenHash(token),id,Date.now()+3600000);}sql.exec("INSERT INTO administrators VALUES('admin')");
 for(const file of ['006-ai.sql','019-billing.sql'])sql.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
 const db={prepare(query){let args=[];return {bind(...values){args=values;return this;},async first(){return sql.prepare(query).get(...args)||null;},async all(){return {results:sql.prepare(query).all(...args)};},run(){const s=sql.prepare(query);return s.columns().length?{results:s.all(...args)}:{results:[],meta:s.run(...args)};}};},async batch(statements){sql.exec('BEGIN');try{const result=statements.map(s=>s.run());sql.exec('COMMIT');return result;}catch(error){sql.exec('ROLLBACK');throw error;}}};
 const stmt=(query,...args)=>db.prepare(query).bind(...args),guard=(query,...args)=>stmt(`INSERT INTO billing_guards(valid) SELECT 0 WHERE NOT (${query})`,...args),wallet=async owner=>{const r=await stmt('SELECT * FROM billing_wallets WHERE owner_id=?',owner).first();return {availableUnits:r?.available_units??0,frozenUnits:r?.frozen_units??0,scale:1000000,pointsPerYuan:10,rechargeEnabled:false};};
 const handle=createBillingAdmin({db,stmt,guard,guardedBatch,session,wallet,guardError:error=>{if(/constraint|BILLING_BALANCE_CONFLICT/i.test(error.message))throw fail(409);throw error;}});
 return {sql,admin,user,get:(path,query={},token=admin)=>handle(token,{path,method:'GET',query:new URLSearchParams(query)}),post:(path,body,token=admin)=>handle(token,{path,method:'POST',body:{requestId:randomUUID(),...body}})};
}

test('admin versions and adjustments are authorized, audited and idempotent',async t=>{
 const f=fixture(t),requestId=randomUUID(),body={requestId,id:'model-price',expectedVersion:0,model:'model',unitsPerMillionInputTokens:2,unitsPerMillionOutputTokens:4,maxCostUnits:100,published:true};
 await assert.rejects(()=>f.post('/ai-prices',body,f.user),e=>e.status===403);
 assert.equal((await f.post('/ai-prices',body)).version,1);assert.equal((await f.post('/ai-prices',body)).version,1);
 await assert.rejects(()=>f.post('/ai-prices',{...body,model:'other'}),e=>e.status===409);
 await assert.rejects(()=>f.post('/ai-prices',{...body,requestId:randomUUID()}),e=>e.status===409);
 assert.equal((await f.get('/ai-prices')).items.length,1);
 await f.post('/adjustments',{ownerId:'user',deltaUnits:100,reason:'补偿'});await assert.rejects(()=>f.post('/adjustments',{ownerId:'user',deltaUnits:-101,reason:'调账'}),e=>e.status===409);
 assert.equal(f.sql.prepare("SELECT available_units FROM billing_wallets WHERE owner_id='user'").get().available_units,100);assert.equal(f.sql.prepare('SELECT COUNT(*) n FROM billing_admin_audit').get().n,2);
});

test('legacy migration holds frozen tokens until an uncertain run is resolved',async t=>{
 const f=fixture(t);await f.post('/ai-prices',{id:'price',expectedVersion:0,model:'model',unitsPerMillionInputTokens:1000000,unitsPerMillionOutputTokens:2000000,maxCostUnits:100,published:true});
 f.sql.exec("INSERT INTO ai_accounts(owner_id,token_limit,used,reserved) VALUES('user',100,10,0); INSERT INTO ai_conversations(id,owner_id,component,created_at) VALUES('c','user','reader',1); INSERT INTO ai_runs(id,owner_id,conversation_id,component,request_hash,model,status,reserved_tokens,created_at,lease_until) VALUES('legacy','user','c','reader','hash','model','uncertain',20,1,2)");
 const preview=await f.get('/legacy-preview',{ownerId:'user',model:'model'});assert.equal(preview.remainingTokens,70);assert.equal(preview.creditUnits,140);
 await f.post('/legacy-migrations',{ownerId:'user',model:'model',priceVersion:1,expectedRemainingTokens:70,reason:'迁移'});
 assert.equal((await f.get('/legacy-preview',{ownerId:'user',model:'model'})).eligible,false);
 await f.post('/ai-resolutions',{usageId:'legacy',outcome:'settled',inputTokens:3,outputTokens:2,reason:'核实'});
 const next=await f.get('/legacy-preview',{ownerId:'user',model:'model'});assert.equal(next.remainingTokens,15);assert.equal(next.creditUnits,30);
 await f.post('/legacy-migrations',{ownerId:'user',model:'model',priceVersion:1,expectedRemainingTokens:15,reason:'补记'});
 assert.equal(f.sql.prepare("SELECT available_units FROM billing_wallets WHERE owner_id='user'").get().available_units,170);assert.equal((await f.get('/legacy-preview',{ownerId:'user',model:'model'})).eligible,false);
});

test('legacy previously counted uncertain usage is restored once when released',async t=>{
 const f=fixture(t);await f.post('/ai-prices',{id:'price',expectedVersion:0,model:'model',unitsPerMillionInputTokens:1000000,unitsPerMillionOutputTokens:1000000,maxCostUnits:100,published:true});
 f.sql.exec("INSERT INTO ai_accounts(owner_id,token_limit,used,reserved) VALUES('user',100,0,0); INSERT INTO ai_conversations(id,owner_id,component,created_at) VALUES('c','user','reader',1); INSERT INTO ai_runs(id,owner_id,conversation_id,component,request_hash,model,status,reserved_tokens,created_at,lease_until) VALUES('legacy','user','c','reader','hash','model','reserved',20,1,2); UPDATE ai_runs SET status='uncertain',input_tokens=3,output_tokens=2,settled_at=3 WHERE id='legacy'");
 const first=await f.get('/legacy-preview',{ownerId:'user',model:'model'});assert.equal(first.remainingTokens,75);
 await f.post('/legacy-migrations',{ownerId:'user',model:'model',priceVersion:1,expectedRemainingTokens:75,reason:'迁移'});
 await f.post('/ai-resolutions',{usageId:'legacy',outcome:'released',reason:'核实'});
 const next=await f.get('/legacy-preview',{ownerId:'user',model:'model'});assert.equal(next.remainingTokens,25);
 await f.post('/legacy-migrations',{ownerId:'user',model:'model',priceVersion:1,expectedRemainingTokens:25,reason:'补记'});
 assert.equal(f.sql.prepare("SELECT available_units FROM billing_wallets WHERE owner_id='user'").get().available_units,100);
});
