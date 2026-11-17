import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {createBilling} from '../src/billing.mjs';
import {tokenHash} from '../src/security.mjs';
import {aiCost,rechargeUnits} from '../../webos/ddli-lite/src/billing-contract.mjs';
import {createBillingHandler} from '../../webos/ddli-lite/src/billing-handler.mjs';
import {csrfFor} from '../../webos/ddli-api/src/lib/contracts.mjs';

function fixture(t){
 const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());
 sql.exec('PRAGMA foreign_keys=ON; CREATE TABLE members(id TEXT PRIMARY KEY,username TEXT,nickname TEXT,email TEXT,disabled INTEGER DEFAULT 0); CREATE TABLE sessions(token_hash TEXT PRIMARY KEY,member_id TEXT,revoked INTEGER DEFAULT 0,expires_at INTEGER); CREATE TABLE administrators(member_id TEXT); CREATE TABLE request_guards(valid INTEGER CHECK(valid=1));');
 sql.exec(readFileSync(new URL('../migrations/006-ai.sql',import.meta.url),'utf8'));sql.exec(readFileSync(new URL('../migrations/019-billing.sql',import.meta.url),'utf8'));
 const token='a'.repeat(43),other='b'.repeat(43);
 for(const [id,key] of [['a',token],['b',other]]){sql.prepare('INSERT INTO members(id,username) VALUES(?,?)').run(id,id);sql.prepare('INSERT INTO sessions(token_hash,member_id,expires_at) VALUES(?,?,?)').run(tokenHash(key),id,Date.now()+3600000);}
 const db={prepare(query){let args=[];return {bind(...values){args=values;return this;},async first(){return sql.prepare(query).get(...args)||null;},async all(){return {results:sql.prepare(query).all(...args)};},run(){const s=sql.prepare(query);return s.columns().length?{results:s.all(...args)}:{results:[],meta:s.run(...args)};}};},async batch(statements){sql.exec('BEGIN');try{const out=statements.map(s=>s.run());sql.exec('COMMIT');return out;}catch(error){sql.exec('ROLLBACK');throw error;}}};
 const service=createBilling({db});
 sql.exec("INSERT INTO billing_wallets VALUES('a',1000,0); INSERT INTO billing_ai_prices VALUES('price',1,'model',1000000,2000000,1000,1); INSERT INTO billing_products VALUES('quota',1,'reader','ai','Quota','quota',100,NULL,2,NULL,'{}',1); INSERT INTO billing_packages VALUES('cash',1,'Cash',100,10000000,1);");
 return {sql,db,service,token,other};
}
const call=(service,token,path,body)=>service.handle(token,{admin:false,method:body?'POST':'GET',path,query:new URLSearchParams(),body});
test('purchase is atomic, owner-scoped and idempotent by request body',async t=>{
 const f=fixture(t),input={requestId:randomUUID(),productId:'quota',version:1};
 const [a,b]=await Promise.all([call(f.service,f.token,'/purchases',input),call(f.service,f.token,'/purchases',input)]);
 assert.deepEqual(a,b);assert.equal((await call(f.service,f.token,'/wallet')).availableUnits,900);assert.equal(f.sql.prepare('SELECT count(*) n FROM billing_entitlements').get().n,1);
 await assert.rejects(()=>call(f.service,f.token,'/purchases',{...input,version:2}),e=>e.status===409);
 assert.equal((await call(f.service,f.other,'/entitlements')).items.length,0);
});
test('insufficient funds and failed guards leave no partial debit or order',async t=>{
 const f=fixture(t);f.sql.exec("UPDATE billing_wallets SET available_units=10 WHERE owner_id='a'");
 await assert.rejects(()=>call(f.service,f.token,'/purchases',{requestId:randomUUID(),productId:'quota',version:1}),e=>e.status===409);
 assert.equal(f.sql.prepare('SELECT count(*) n FROM billing_orders').get().n,0);assert.equal(f.sql.prepare('SELECT count(*) n FROM billing_ledger').get().n,0);
});
test('AI quota takes precedence, unknown stays held and release restores once',async t=>{
 const f=fixture(t);await call(f.service,f.token,'/purchases',{requestId:randomUUID(),productId:'quota',version:1});
 const input={requestId:randomUUID(),requestHash:'a'.repeat(64),appId:'reader',model:'model',inputTokenLimit:10,outputTokenLimit:10,maxCostUnits:0};
 const run=await f.service.reserveAi(f.token,input);await assert.rejects(()=>f.service.reserveAi(f.token,input),e=>e.status===409);
 assert.equal(f.sql.prepare('SELECT remaining FROM billing_entitlements').get().remaining,1);assert.equal((await f.service.aiStatus(f.token,{model:'model'})).wallet.availableUnits,900);
 await f.service.settleAi(run,'uncertain');assert.equal(f.sql.prepare('SELECT remaining FROM billing_entitlements').get().remaining,1);
 await f.service.settleAi(run,'released');assert.equal(f.sql.prepare('SELECT remaining FROM billing_entitlements').get().remaining,2);
 await assert.rejects(()=>f.service.settleAi(run,'released'),e=>e.status===409);
});
test('wallet AI freeze settles exact frozen snapshot once and retains uncertainty',async t=>{
 const f=fixture(t),input={requestId:randomUUID(),requestHash:'b'.repeat(64),appId:'reader',model:'model',inputTokenLimit:10,outputTokenLimit:10,maxCostUnits:30};
 const run=await f.service.reserveAi(f.token,input);assert.equal((await f.service.aiStatus(f.token,{model:'model'})).wallet.frozenUnits,30);
 await f.service.settleAi(run,'uncertain');await f.service.settleAi(run,'settled',{inputTokens:3,outputTokens:4});
 const status=await f.service.aiStatus(f.token,{model:'model'});assert.equal(status.wallet.availableUnits,989);assert.equal(status.wallet.frozenUnits,0);
 await assert.rejects(()=>f.service.settleAi(run,'settled',{inputTokens:3,outputTokens:4}),e=>e.status===409);
});
test('recharge cannot be confirmed through browser, trusted confirmation is idempotent',async t=>{
 const f=fixture(t),order=await call(f.service,f.token,'/recharge-orders',{requestId:randomUUID(),packageId:'cash',version:1});assert.equal(order.state,'pending_channel');
 await assert.rejects(()=>call(f.service,f.token,'/confirm-recharge',{requestId:randomUUID(),orderId:order.id}),e=>e.status===404);
 await assert.rejects(()=>f.service.confirmRecharge({orderId:order.id,externalId:'x',amountMinor:99,currency:'CNY',evidence:'verified'}),e=>e.status===409);
 const payload={orderId:order.id,externalId:'x',amountMinor:100,currency:'CNY',evidence:'verified'};await f.service.confirmRecharge(payload);await f.service.confirmRecharge(payload);
 assert.equal((await call(f.service,f.token,'/wallet')).availableUnits,10001000);assert.equal(f.sql.prepare("SELECT count(*) n FROM billing_ledger WHERE type='recharge'").get().n,1);
});
test('integer money conversion is exact and rejects unsafe numbers',()=>{
 assert.equal(aiCost(1,1,1,1),1);assert.equal(rechargeUnits(100),10000000);assert.throws(()=>rechargeUnits(Number.MAX_SAFE_INTEGER));assert.throws(()=>aiCost(-1,0,1,1));
});
test('extended context and AI reservation commit and settle as one transaction',async t=>{
 const f=fixture(t),purchaseId=randomUUID(),entitlementId=randomUUID();
 f.sql.prepare("INSERT INTO billing_orders(id,owner_id,kind,state,name,created_at) VALUES(?,'a','purchase','completed','Context',?)").run(purchaseId,Date.now());
 f.sql.prepare("INSERT INTO billing_entitlements(id,owner_id,app_id,feature,kind,expires_at,order_id) VALUES(?,'a','reader','ai-context','subscription',?,?)").run(entitlementId,Date.now()+100000,purchaseId);
 const input={requestId:randomUUID(),requestHash:'c'.repeat(64),appId:'reader',model:'model',inputTokenLimit:10,outputTokenLimit:10,maxCostUnits:30,extendedContext:true};
 const run=await f.service.reserveAi(f.token,input);
 assert.equal(f.sql.prepare('SELECT state FROM billing_feature_runs WHERE id=?').get(run.id).state,'reserved');
 await f.service.settleAi(run,'released');
 assert.equal(f.sql.prepare('SELECT state FROM billing_feature_runs WHERE id=?').get(run.id).state,'released');
 f.sql.exec("UPDATE billing_wallets SET available_units=0 WHERE owner_id='a'");
 await assert.rejects(()=>f.service.reserveAi(f.token,{...input,requestId:randomUUID()}),e=>e.status===409);
 assert.equal(f.sql.prepare('SELECT count(*) n FROM billing_feature_runs').get().n,1);
});
test('billing handler accepts same-origin GET without Origin and rejects cross-site requests',async t=>{
 const f=fixture(t),origin='http://localhost:18187',secret='billing-fixture-secret-'.repeat(3);
 const handler=createBillingHandler({billing:f.service,origin,csrfSecret:secret,allowLocal:true});
 const headers={'X-Dtab-Client':'newtab-v1','X-Dtab-CSRF':csrfFor(f.token,secret),Cookie:'ddli_web_token='+f.token};
 assert.equal((await handler(new Request(origin+'/dtab/billing/wallet',{headers}))).status,200);
 assert.equal((await handler(new Request(origin+'/dtab/billing/wallet',{headers:{...headers,Origin:'https://evil.example'}}))).status,403);
 assert.equal((await handler(new Request(origin+'/dtab/billing/wallet',{headers:{...headers,'Sec-Fetch-Site':'cross-site'}}))).status,403);
 assert.equal((await handler(new Request(origin+'/dtab/admin/billing/overview',{headers}))).status,403);
});
test('session revocation at commit rolls back every purchase write',async t=>{
 const f=fixture(t),batch=f.db.batch;
 f.db.batch=async statements=>{f.sql.prepare('UPDATE sessions SET revoked=1 WHERE token_hash=?').run(tokenHash(f.token));return batch(statements);};
 await assert.rejects(()=>call(f.service,f.token,'/purchases',{requestId:randomUUID(),productId:'quota',version:1}),e=>e.status===401);
 assert.equal(f.sql.prepare('SELECT count(*) n FROM billing_orders').get().n,0);
 assert.equal(f.sql.prepare('SELECT available_units FROM billing_wallets WHERE owner_id=?').get('a').available_units,1000);
});
test('AI usage history is scoped to authenticated owner',async t=>{
 const f=fixture(t),run=await f.service.reserveAi(f.token,{requestId:randomUUID(),requestHash:'d'.repeat(64),appId:'reader',model:'model',inputTokenLimit:10,outputTokenLimit:10,maxCostUnits:30});
 await f.service.settleAi(run,'settled',{inputTokens:3,outputTokens:4});
 const mine=await call(f.service,f.token,'/ai-usage'),other=await call(f.service,f.other,'/ai-usage');
 assert.equal(mine.items[0].costUnits,11);assert.equal(mine.items[0].source,'wallet');assert.equal(other.items.length,0);
});
test('competing purchases cannot spend the same balance twice',async t=>{
 const f=fixture(t);f.sql.exec("UPDATE billing_wallets SET available_units=100 WHERE owner_id='a'");
 const outcomes=await Promise.allSettled([1,2].map(()=>call(f.service,f.token,'/purchases',{requestId:randomUUID(),productId:'quota',version:1})));
 assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,1);
 assert.equal(f.sql.prepare('SELECT available_units FROM billing_wallets WHERE owner_id=?').get('a').available_units,0);
 assert.equal(f.sql.prepare("SELECT count(*) n FROM billing_ledger WHERE type='purchase'").get().n,1);
 assert.equal(f.sql.prepare('SELECT count(*) n FROM billing_entitlements').get().n,1);
});
test('entitlement insertion failure rolls back debit and order',async t=>{
 const f=fixture(t);f.sql.exec("CREATE TRIGGER reject_entitlement BEFORE INSERT ON billing_entitlements BEGIN SELECT RAISE(ABORT,'TEST_REJECT'); END");
 await assert.rejects(()=>call(f.service,f.token,'/purchases',{requestId:randomUUID(),productId:'quota',version:1}));
 assert.equal(f.sql.prepare("SELECT available_units FROM billing_wallets WHERE owner_id='a'").get().available_units,1000);
 assert.equal(f.sql.prepare('SELECT count(*) n FROM billing_orders').get().n,0);
 assert.equal(f.sql.prepare('SELECT count(*) n FROM billing_ledger').get().n,0);
 assert.equal(f.sql.prepare('SELECT count(*) n FROM billing_requests').get().n,0);
});
test('published product and price versions are immutable',t=>{
 const f=fixture(t);
 assert.throws(()=>f.sql.exec("UPDATE billing_products SET price_units=0 WHERE id='quota' AND version=1"),/BILLING_VERSION_IMMUTABLE/);
 assert.throws(()=>f.sql.exec("DELETE FROM billing_ai_prices WHERE id='price' AND version=1"),/BILLING_VERSION_IMMUTABLE/);
 assert.equal(f.sql.prepare("SELECT price_units FROM billing_products WHERE id='quota'").get().price_units,100);
});
test('product version changes during purchase return 409 without writes',async t=>{
 const f=fixture(t),batch=f.db.batch;
 f.db.batch=async statements=>{f.sql.exec("INSERT INTO billing_products VALUES('quota',2,'reader','ai','Quota','quota',200,NULL,2,NULL,'{}',1)");return batch(statements);};
 await assert.rejects(()=>call(f.service,f.token,'/purchases',{requestId:randomUUID(),productId:'quota',version:1}),e=>e.status===409);
 assert.equal(f.sql.prepare('SELECT count(*) n FROM billing_orders').get().n,0);
 assert.equal(f.sql.prepare("SELECT available_units FROM billing_wallets WHERE owner_id='a'").get().available_units,1000);
});
