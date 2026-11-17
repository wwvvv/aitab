import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createAiHandler} from '../src/ai.mjs';
import {tokenHash} from '../src/security.mjs';
import {csrfFor} from '../../webos/ddli-api/src/lib/contracts.mjs';

const model='@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const conversation='b8242c6e-92e0-4f61-a7c6-826ab29b0a64';
const messages=[{role:'user',content:'Hello'}];
const usage={prompt_tokens:13,completion_tokens:7,total_tokens:20};
const nativeJson=(value={response:'Hello back',choices:[{message:{role:'assistant',content:'Hello back'}}],tool_calls:[],usage})=>new Response(JSON.stringify(value),{headers:{'content-type':'application/json'}});
const nativeStream=(frames)=>new Response(frames.join(''),{headers:{'content-type':'text/event-stream'}});
const frame=value=>'data: '+(typeof value==='string'?value:JSON.stringify(value))+'\n\n';

function fixture(t,run=async()=>nativeJson()){
 const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());
 sql.exec('CREATE TABLE members(id TEXT PRIMARY KEY,username TEXT,nickname TEXT,email TEXT,disabled INTEGER DEFAULT 0); CREATE TABLE sessions(token_hash TEXT PRIMARY KEY,member_id TEXT,revoked INTEGER DEFAULT 0,expires_at INTEGER); CREATE TABLE administrators(member_id TEXT); CREATE TABLE request_guards(valid INTEGER CHECK(valid=1));');
 const admin='a'.repeat(43),other='b'.repeat(43),user='c'.repeat(43);
 for(const [id,token] of [['admin',admin],['other',other],['user',user]]){sql.prepare('INSERT INTO members(id,username) VALUES(?,?)').run(id,id);sql.prepare('INSERT INTO sessions(token_hash,member_id,expires_at) VALUES(?,?,?)').run(tokenHash(token),id,Date.now()+3600000);}
 sql.exec("INSERT INTO administrators VALUES('admin'),('other');");
 sql.exec(readFileSync(new URL('../migrations/006-ai.sql',import.meta.url),'utf8'));
 sql.exec(readFileSync(new URL('../migrations/019-billing.sql',import.meta.url),'utf8'));
 sql.exec("INSERT INTO billing_wallets(owner_id) VALUES('admin'); INSERT INTO billing_ledger(id,owner_id,created_at,type,delta_units,frozen_delta_units,balance_units,reference_id,reason) VALUES('fixture','admin',1,'adjustment',100000,0,100000,'fixture','isolated test funding');");
 sql.prepare("INSERT INTO billing_ai_prices(id,version,model,input_rate,output_rate,max_cost_units,published) VALUES('fixture',1,?,1000000,1000000,100000,1)").run(model);
 const db={prepare(query){let args=[];return {bind(...values){args=values;return this;},async first(){return sql.prepare(query).get(...args)||null;},async all(){return {results:sql.prepare(query).all(...args)};},run(){const statement=sql.prepare(query);if(statement.columns().length)return {results:statement.all(...args)};return {results:[],meta:statement.run(...args)};}};},async batch(statements){sql.exec('BEGIN');try{const results=statements.map(statement=>statement.run());sql.exec('COMMIT');return results;}catch(error){sql.exec('ROLLBACK');throw error;}}};
 const origin='http://127.0.0.1:18187',csrfSecret='fixture-csrf-secret-'.repeat(3),calls=[];
 const env={WORKERS_AI_MODEL:model,AI:{run(...args){calls.push(args);return run(...args);}}};
 const handler=createAiHandler({db,env,origin,csrfSecret,allowLocal:true});
 const request=({token=admin,stream=false,headers={},path='/ddli-ai/v1/chat/completions',signal,requestId=crypto.randomUUID(),maxCostUnits=100000}={})=>handler(new Request(origin+path,{method:path.endsWith('/status')?'GET':'POST',headers:{'X-Dtab-Client':'newtab-v1',Cookie:'ddli_web_token='+token,Origin:origin,'X-Dtab-CSRF':csrfFor(token,csrfSecret),'X-DDLI-Conversation-Id':conversation,'X-DDLI-Component':'reader','Content-Type':'application/json',...headers},...(path.endsWith('/status')?{}:{body:JSON.stringify({model:'ddli',messages,stream,requestId,maxCostUnits})}),signal}));
 const account=()=>sql.prepare("SELECT 100000-available_units-frozen_units AS used,frozen_units AS reserved FROM billing_wallets WHERE owner_id='admin'").get();
 const lastRun=()=>sql.prepare('SELECT state AS status,max_cost_units AS reserved_tokens,input_tokens,output_tokens,model FROM billing_ai_usage ORDER BY rowid DESC LIMIT 1').get();
 return {sql,db,env,request,calls,admin,other,user,account,lastRun};
}

function events(text){return text.split(/\r?\n\r?\n/).flatMap(block=>{const data=block.split(/\r?\n/).filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trimStart()).join('\n');return data?[data==='[DONE]'?data:JSON.parse(data)]:[];});}

test('native nonstream output is normalized and exact usage settles the reservation',async t=>{
 const f=fixture(t);const response=await f.request();assert.equal(response.status,200);
 const data=await response.json();assert.equal(data.object,'chat.completion');assert.equal(data.model,'ddli');assert.equal(data.choices[0].message.role,'assistant');assert.equal(data.choices[0].message.content,'Hello back');assert.deepEqual(data.usage,usage);
 assert.equal(f.calls.length,1);const [calledModel,input,options]=f.calls[0];assert.equal(calledModel,model);assert.deepEqual(input.messages,messages);assert.equal(input.stream,false);assert.equal(input.max_tokens,2048);assert.equal(input.temperature,0.6);assert.equal(options.returnRawResponse,true);assert.ok(options.signal instanceof AbortSignal);
 assert.deepEqual({...f.account()},{used:20,reserved:0});const run=f.lastRun();assert.equal(run.status,'settled');assert.equal(run.input_tokens,13);assert.equal(run.output_tokens,7);assert.equal(run.model,model);
});

test('native streaming frames become OpenAI chunks and settle observed usage',async t=>{
 const f=fixture(t,async()=>nativeStream([frame({response:'Hel',choices:[{delta:{content:'Hel'}}],tool_calls:[],usage:{prompt_tokens:40,completion_tokens:0,total_tokens:40}}),frame({response:'lo',choices:[{delta:{content:'lo'}}],tool_calls:[],usage:{prompt_tokens:0,completion_tokens:2,total_tokens:2}}),frame({response:'',choices:[],usage:{prompt_tokens:0,completion_tokens:0,total_tokens:0}}),frame({response:'',usage:{prompt_tokens:40,completion_tokens:3,total_tokens:43}}),frame('[DONE]')]));
 const response=await f.request({stream:true});assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/text\/event-stream/);
 const chunks=events(await response.text());assert.equal(chunks.at(-1),'[DONE]');const objects=chunks.filter(x=>x!=='[DONE]');assert.ok(objects.every(x=>!x.error));assert.ok(objects.some(x=>x.object==='chat.completion.chunk'&&x.model==='ddli'));assert.equal(objects.map(x=>x.choices?.[0]?.delta?.content||'').join(''),'Hello');
 assert.equal(f.calls[0][1].stream,true);assert.deepEqual({...f.account()},{used:43,reserved:0});assert.equal(f.lastRun().status,'settled');assert.equal(f.lastRun().input_tokens,40);assert.equal(f.lastRun().output_tokens,3);
});

test('missing usage and interrupted native streams retain an uncertain reservation',async t=>{
 for(const [label,run,stream] of [
  ['nonstream missing usage',async()=>nativeJson({response:'unmetered'}),false],
  ['stream missing usage',async()=>nativeStream([frame({response:'unmetered'}),frame('[DONE]')]),true],
  ['interrupted stream with partial usage',async()=>{let sent=false;return new Response(new ReadableStream({pull(controller){if(!sent){sent=true;controller.enqueue(new TextEncoder().encode(frame({response:'partial',choices:[{delta:{content:'partial'}}],tool_calls:[],usage:{prompt_tokens:40,completion_tokens:0,total_tokens:40}})));}else controller.error(new Error('interrupted'));}}),{headers:{'content-type':'text/event-stream'}});},true],
 ])await t.test(label,async t=>{const f=fixture(t,run);const response=await f.request({stream});if(stream){const chunks=events(await response.text());assert.ok(chunks.some(x=>x?.error?.code==='AI_USAGE_UNCERTAIN'));}else{assert.equal(response.status,502);assert.equal((await response.json()).error.code,'AI_USAGE_UNCERTAIN');}const row=f.lastRun();assert.equal(row.status,'uncertain');assert.equal(row.input_tokens,null);assert.equal(row.output_tokens,null);assert.deepEqual({...f.account()},{used:0,reserved:row.reserved_tokens});assert.ok(row.reserved_tokens>0);});
});

test('explicit native 429 releases the reservation',async t=>{
 const f=fixture(t,async()=>new Response('rate limited',{status:429}));const response=await f.request();assert.equal(response.status,429);assert.equal((await response.json()).error.code,'AI_MODEL_REJECTED');assert.equal(f.lastRun().status,'released');assert.deepEqual({...f.account()},{used:0,reserved:0});
});

test('authorization and CSRF failures never invoke native inference',async t=>{
 const f=fixture(t);assert.ok([402,409].includes((await f.request({token:f.user})).status));assert.equal((await f.request({headers:{'X-Dtab-CSRF':'invalid'}})).status,403);assert.equal((await f.request({headers:{Origin:'https://elsewhere.example'}})).status,403);assert.equal((await f.request({headers:{Cookie:''}})).status,401);assert.equal(f.calls.length,0);assert.equal(f.sql.prepare('SELECT count(*) AS n FROM billing_ai_usage').get().n,0);
});

test('missing native binding stays disabled even with obsolete gateway settings',async t=>{
 const f=fixture(t);delete f.env.AI;Object.assign(f.env,{AI_GATEWAY_API_KEY:'old-key',AI_GATEWAY_MODEL:'old-model',AI_GATEWAY_BASE_URL:'https://example.test'});
 const status=await f.request({path:'/ddli-ai/v1/status'});assert.equal(status.status,200);const data=(await status.json()).data;assert.equal(data.enabled,false);assert.equal(data.reason,'AI_NOT_CONFIGURED');
 const response=await f.request();assert.equal(response.status,503);assert.equal((await response.json()).error.code,'AI_NOT_CONFIGURED');assert.equal(f.calls.length,0);assert.equal(f.sql.prepare('SELECT count(*) AS n FROM billing_ai_usage').get().n,0);
});

test('only the new conversation header authorizes a conversation',async t=>{
 const f=fixture(t);const rejected=await f.request({headers:{'X-DDLI-Conversation-Id':'','Makers-Conversation-Id':conversation}});assert.equal(rejected.status,400);assert.equal((await rejected.json()).error.code,'AI_CONVERSATION_INVALID');assert.equal(f.calls.length,0);
 assert.equal((await f.request()).status,200);assert.equal(f.calls.length,1);
});

test('client-authorized ceiling and duplicate request never dispatch a second paid inference',async t=>{
 const f=fixture(t);assert.equal((await f.request({maxCostUnits:0})).status,409);assert.equal(f.calls.length,0);
 const requestId=crypto.randomUUID();assert.equal((await f.request({requestId})).status,200);
 assert.equal((await f.request({requestId})).status,409);assert.equal(f.calls.length,1);assert.deepEqual({...f.account()},{used:20,reserved:0});
});
