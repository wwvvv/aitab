import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createFeedbackHandler} from '../src/feedback.mjs';
import {tokenHash} from '../src/security.mjs';
import {csrfFor} from '../../webos/ddli-api/src/lib/contracts.mjs';

function fixture(t){
 const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());
 sql.exec('PRAGMA foreign_keys=ON; CREATE TABLE members(id TEXT PRIMARY KEY,username TEXT,nickname TEXT,email TEXT,disabled INTEGER DEFAULT 0); CREATE TABLE sessions(token_hash TEXT PRIMARY KEY,member_id TEXT,revoked INTEGER DEFAULT 0,expires_at INTEGER); CREATE TABLE administrators(member_id TEXT); CREATE TABLE request_guards(valid INTEGER CHECK(valid=1));');
 const admin='a'.repeat(43),user='b'.repeat(43),other='c'.repeat(43);
 for(const [id,token] of [['admin',admin],['user',user],['other',other]]){sql.prepare('INSERT INTO members(id,username) VALUES(?,?)').run(id,id);sql.prepare('INSERT INTO sessions(token_hash,member_id,expires_at) VALUES(?,?,?)').run(tokenHash(token),id,Date.now()+3600000);}
 sql.exec("INSERT INTO administrators VALUES('admin');");sql.exec(readFileSync(new URL('../migrations/020-feedback.sql',import.meta.url),'utf8'));
 let beforeBatch;
 const db={prepare(query){let args=[];return {bind(...values){args=values;return this;},async first(){return sql.prepare(query).get(...args)||null;},run(){const statement=sql.prepare(query);if(statement.columns().length)return {results:statement.all(...args)};return {results:[],meta:statement.run(...args)};}};},async batch(statements){if(beforeBatch){const fn=beforeBatch;beforeBatch=null;fn();}sql.exec('BEGIN');try{const result=statements.map(statement=>statement.run());sql.exec('COMMIT');return result;}catch(e){sql.exec('ROLLBACK');throw e;}}};
 const origin='http://localhost:18191',csrfSecret='fixture-secret-'.repeat(3),handler=createFeedbackHandler({db,origin,csrfSecret});
 const payload={requestId:crypto.randomUUID(),category:'bug',content:'反馈正文',contact:'',version:'1.2.31'};
 const request=({token=user,adminPage=false,data=payload,headers={},raw}={})=>handler(new Request(origin+(adminPage?'/dtab/admin/feedback':'/dtab/feedback'),{method:adminPage?'GET':'POST',headers:{Cookie:'ddli_web_token='+token,Origin:origin,'X-Dtab-Client':'newtab-v1','X-Dtab-CSRF':csrfFor(token,csrfSecret),'Content-Type':'application/json',...headers},...(adminPage?{}:{body:raw??JSON.stringify(data)})}));
 return {sql,user,admin,other,payload,request,changeBeforeBatch(fn){beforeBatch=fn;}};
}
test('feedback requires login, same-origin CSRF and administrator access',async t=>{
 const f=fixture(t);
 assert.equal((await f.request({headers:{Cookie:''}})).status,401);
 assert.equal((await f.request({headers:{Origin:'https://elsewhere.example'}})).status,403);
 assert.equal((await f.request({headers:{'X-Dtab-CSRF':'bad'}})).status,403);
 assert.equal((await f.request({adminPage:true})).status,403);
 assert.equal((await f.request({adminPage:true,token:f.admin,headers:{'X-Dtab-CSRF':'bad'}})).status,403);
 assert.equal(f.sql.prepare('SELECT count(*) AS n FROM feedback').get().n,0);
});
test('feedback size bounds and idempotent requests are enforced per account',async t=>{
 const f=fixture(t);
 assert.equal((await f.request({raw:' '.repeat(16385)})).status,413);
 assert.equal((await f.request({data:{...f.payload,content:'x'.repeat(4001)}})).status,400);
 const first=await f.request(),firstData=(await first.json()).data;assert.equal(first.status,200);
 const again=await f.request();assert.equal(again.status,200);assert.deepEqual((await again.json()).data,firstData);
 assert.equal((await f.request({data:{...f.payload,content:'不同内容'}})).status,409);
 assert.equal((await f.request({token:f.other})).status,200);
 assert.equal(f.sql.prepare('SELECT count(*) AS n FROM feedback').get().n,2);
 const listing=await f.request({adminPage:true,token:f.admin});assert.equal(listing.status,200);assert.equal((await listing.json()).data.items.length,2);
});
test('revocation or account change before commit prevents feedback writes',async t=>{
 for(const change of ['revoke','switch'])await t.test(change,async t=>{
  const f=fixture(t);f.changeBeforeBatch(()=>f.sql.prepare(change==='revoke'?'UPDATE sessions SET revoked=1 WHERE token_hash=?':"UPDATE sessions SET member_id='other' WHERE token_hash=?").run(tokenHash(f.user)));
  assert.equal((await f.request()).status,401);assert.equal(f.sql.prepare('SELECT count(*) AS n FROM feedback').get().n,0);
 });
});
