import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import bcrypt from 'bcryptjs';
import {createAuth} from '../src/auth.mjs';
import {tokenHash} from '../src/security.mjs';
import {createAuthHandler} from '../../webos/ddli-lite/src/auth-handler.mjs';
import {csrfFor} from '../../webos/ddli-api/src/lib/contracts.mjs';

async function fixture(t){
 const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());
 sql.exec(readFileSync(new URL('../migrations/001-identity.sql',import.meta.url),'utf8'));
 sql.exec('CREATE TABLE request_guards(valid INTEGER CHECK(valid=1))');
 const password='Profile-test-ordinary-user',hash=await bcrypt.hash(password,4),tokens=['a'.repeat(43),'b'.repeat(43),'c'.repeat(43)];
 for(const id of ['one','two'])sql.prepare('INSERT INTO members(id,username,password_hash,nickname,created_at) VALUES(?,?,?,?,?)').run(id,id,hash,id,Date.now());
 for(const [index,owner] of ['one','one','two'].entries())sql.prepare('INSERT INTO sessions(token_hash,member_id,expires_at,created_at) VALUES(?,?,?,?)').run(tokenHash(tokens[index]),owner,Date.now()+3600000,Date.now());
 const db={prepare(query){let args=[];return {bind(...values){args=values;return this},async first(){return sql.prepare(query).get(...args)||null},async all(){return {results:sql.prepare(query).all(...args)}},run(){const statement=sql.prepare(query);return statement.columns().length?{results:statement.all(...args)}:{meta:statement.run(...args)}}}},async batch(statements){sql.exec('BEGIN');try{const result=statements.map(s=>s.run());sql.exec('COMMIT');return result}catch(error){sql.exec('ROLLBACK');throw error}}};
 const origin='http://127.0.0.1:18187',csrfSecret='profile-test-secret-'.repeat(3),auth=createAuth({db}),handle=createAuthHandler({auth,origin,csrfSecret,allowLocal:true});
 const request=(path,body,headers={},token=tokens[0])=>handle(new Request(origin+'/dtab/auth/'+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-Dtab-Client':'newtab-v1',Cookie:'ddli_web_token='+token,'X-Dtab-CSRF':csrfFor(token,csrfSecret),...headers},body:JSON.stringify(body)}));
 return {sql,auth,password,tokens,request};
}

test('ordinary account updates only its nickname with session and CSRF gates',async t=>{
 const f=await fixture(t);
 assert.equal((await f.request('profile',{nickname:'新昵称'},{Origin:'https://foreign.test'})).status,403);
 assert.equal((await f.request('profile',{nickname:'新昵称'},{'X-Dtab-CSRF':'bad'})).status,403);
 assert.equal((await f.request('profile',{nickname:'越权',userId:'two'})).status,400);
 for(const nickname of ['', 'a'.repeat(41), 'bad\u0000name'])assert.equal((await f.request('profile',{nickname})).status,400);
 const result=await f.request('profile',{nickname:'  中文昵称  '});assert.equal(result.status,200);
 assert.equal((await result.json()).data.user.nickname,'中文昵称');
 assert.equal(f.sql.prepare("SELECT nickname FROM members WHERE id='two'").get().nickname,'two');
 f.sql.exec("UPDATE sessions SET revoked=1 WHERE member_id='one'");
 assert.equal((await f.request('profile',{nickname:'不应写入'})).status,401);
 assert.equal(f.sql.prepare("SELECT nickname FROM members WHERE id='one'").get().nickname,'中文昵称');
});

test('self-service password change verifies old password and revokes only owner sessions',async t=>{
 const f=await fixture(t),newPassword='Changed-self-password-123';
 assert.equal((await f.request('password',{currentPassword:'wrong',newPassword})).status,400);
 assert.ok(await f.auth.session(f.tokens[0]));
 const response=await f.request('password',{currentPassword:f.password,newPassword});assert.equal(response.status,200);
 assert.match(response.headers.get('set-cookie'),/Max-Age=0/);
 assert.equal(await f.auth.session(f.tokens[0]),null);assert.equal(await f.auth.session(f.tokens[1]),null);
 assert.ok(await f.auth.session(f.tokens[2]));
 const member=f.sql.prepare("SELECT password_hash FROM members WHERE id='one'").get();
 assert.ok(await bcrypt.compare(newPassword,member.password_hash));assert.equal(await bcrypt.compare(f.password,member.password_hash),false);
});
