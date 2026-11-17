import bcrypt from 'bcryptjs';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {session as requireSession,guardedBatch} from './security.mjs';

const failure=status=>Object.assign(Error('Authentication unavailable or credentials invalid'),{status});
const userDTO=row=>({id:row.id,username:row.username,nickname:row.nickname||'',email:row.email||''});
export function canonicalUsername(value){
 if(typeof value!=='string')throw failure(400);
 const username=value.trim().toLowerCase();
 if(!/^[a-z0-9_.@+\-]{3,254}$/.test(username))throw failure(400);
 return username;
}
export function passwordInput(value,min=1){
 if(typeof value!=='string'||value.length<min||Buffer.byteLength(value,'utf8')>72||value.includes('\0'))throw failure(400);
 return value;
}
function tokenHash(token){
 if(typeof token!=='string'||!/^[A-Za-z0-9_-]{43,128}$/.test(token))throw failure(401);
 return createHash('sha256').update(token).digest('hex');
}
const changed=result=>result.meta.changes;
const duplicate=error=>/UNIQUE constraint failed: members\.username/i.test(String(error));
const memberInsert=(db,id,username,hash,condition)=>db.prepare(`INSERT INTO members(id,username,password_hash,nickname,created_at) SELECT ?,?,?,?,? WHERE ${condition}`).bind(id,username,hash,username,Date.now());
const desktopInsert=(db,id)=>db.prepare("INSERT INTO documents(owner_id,kind,revision,document,updated_at) SELECT ?, 'desktop', 1, default_desktop, ? FROM site_settings WHERE singleton=1 AND default_desktop IS NOT NULL AND EXISTS (SELECT 1 FROM members WHERE id=?)").bind(id,Date.now(),id);
// Explicit operator-only provisioning: the caller must supply the intended credential.
// The conditional insert makes concurrent bootstrap attempts safe; never expose as a route.
export async function bootstrapAdmin({db,username:inputUsername,password:inputPassword}){
 if(typeof inputUsername!=='string'||!/^[a-zA-Z0-9_]{3,24}$/.test(inputUsername))throw failure(400);
 const username=canonicalUsername(inputUsername),password=passwordInput(inputPassword,8),id=randomUUID();
 const hash=await bcrypt.hash(password,12);
 let results;
 try{results=await db.batch([
  memberInsert(db,id,username,hash,'NOT EXISTS (SELECT 1 FROM members)'),
  db.prepare('INSERT INTO administrators(member_id) SELECT id FROM members WHERE id=?').bind(id),
  desktopInsert(db,id),
 ]);}catch(error){if(duplicate(error))throw failure(409);throw error;}
 if(!changed(results[0]))throw failure(409);
 return {id,username};
}

export function createAuth({db}){
 if(!db||typeof db.prepare!=='function'||typeof db.batch!=='function')throw Error('D1 database required');
 let dummyHash;
 const dummy=()=>dummyHash ||= bcrypt.hash(randomBytes(32).toString('hex'),12);
 async function charge(key,limit){
  const window=Math.floor(Date.now()/60000)*60000;
  const row=await db.prepare(`INSERT INTO login_buckets(key,window_start,attempts) VALUES(?,?,1)
   ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window_start=excluded.window_start THEN min(attempts+1,1000000) ELSE 1 END, window_start=excluded.window_start RETURNING attempts`).bind(key,window).first();
  if(row.attempts>limit)throw failure(429);
 }
 return Object.freeze({
  async registrationStatus(){const row=await db.prepare('SELECT registration_open FROM site_settings WHERE singleton=1').first();return {registrationOpen:row?.registration_open===1};},
  async register(inputUsername,inputPassword){
   if(typeof inputUsername!=='string'||!/^[a-zA-Z0-9_]{3,24}$/.test(inputUsername))throw failure(400);
   const username=canonicalUsername(inputUsername),password=passwordInput(inputPassword,8);
   await charge('global',120);
   const id=randomUUID(),hash=await bcrypt.hash(password,12);
   let results;
   try{results=await db.batch([memberInsert(db,id,username,hash,'EXISTS (SELECT 1 FROM site_settings WHERE singleton=1 AND registration_open=1)'),desktopInsert(db,id)]);}catch(error){if(duplicate(error))throw failure(409);throw error;}
   if(!changed(results[0]))throw failure(403);
   return {username};
  },
  async login(inputUsername,inputPassword){
   const username=canonicalUsername(inputUsername),password=passwordInput(inputPassword);
   await charge('global',120);
   await db.prepare('DELETE FROM login_buckets WHERE window_start<?').bind(Date.now()-900000).run();
   await charge(createHash('sha256').update('login\0').update(username).digest('hex'),5);
   const original=await db.prepare('SELECT id,username,password_hash,disabled,nickname,email FROM members WHERE username=?').bind(username).first();
   const valid=await bcrypt.compare(password,original?.password_hash||await dummy());
   if(!valid||!original||original.disabled)throw failure(401);
   const token=randomBytes(32).toString('base64url'),now=Date.now(),expiresAt=now+3600000;
   const inserted=await db.prepare(`INSERT INTO sessions(token_hash,member_id,expires_at,created_at)
    SELECT ?,id,?,? FROM members WHERE id=? AND username=? AND password_hash=? AND disabled=0
    AND (SELECT count(*) FROM sessions WHERE member_id=members.id AND revoked=0 AND expires_at>?)<10 RETURNING member_id`).bind(tokenHash(token),expiresAt,now,original.id,username,original.password_hash,now).first();
   if(!inserted){
    const current=await db.prepare('SELECT password_hash,disabled FROM members WHERE id=?').bind(original.id).first();
    if(!current||current.disabled||current.password_hash!==original.password_hash)throw failure(401);
    throw failure(429);
   }
   return {token,user:userDTO(original),expiresAt};
  },
  async updateProfile(token,nickname){
   if(typeof nickname!=='string'||!nickname.trim()||[...nickname.trim()].length>40||/[\u0000-\u001f\u007f]/.test(nickname))throw failure(400);
   const owner=await requireSession(db,token);
   await guardedBatch(db,token,[db.prepare('UPDATE members SET nickname=? WHERE id=?').bind(nickname.trim(),owner.id)]);
  },
  async changePassword(token,inputCurrentPassword,inputNewPassword){
   const currentPassword=passwordInput(inputCurrentPassword),newPassword=passwordInput(inputNewPassword,8);
   const owner=await requireSession(db,token);
   await charge('global',120);
   await charge(createHash('sha256').update('password\0').update(owner.id).digest('hex'),5);
   const member=await db.prepare('SELECT password_hash FROM members WHERE id=?').bind(owner.id).first();
   if(!member||!await bcrypt.compare(currentPassword,member.password_hash))throw failure(400);
   const hash=await bcrypt.hash(newPassword,12);
   const results=await guardedBatch(db,token,[
    db.prepare('UPDATE members SET password_hash=? WHERE id=? AND password_hash=?').bind(hash,owner.id,member.password_hash),
    db.prepare('UPDATE sessions SET revoked=1 WHERE member_id=? AND EXISTS (SELECT 1 FROM members WHERE id=? AND password_hash=?)').bind(owner.id,owner.id,hash),
   ]);
   if(!changed(results[0]))throw failure(400);
  },
  async session(token){try{const row=await requireSession(db,token);return {user:userDTO(row),expiresAt:row.expiresAt};}catch(error){if(error.status===401||error.status===403)return null;throw error;}},
  async logout(token){let hash;try{hash=tokenHash(token);}catch{return;}await db.prepare('UPDATE sessions SET revoked=1 WHERE token_hash=?').bind(hash).run();},
  async disable(memberId){
   if(typeof memberId!=='string'||!memberId||memberId.length>120)throw failure(400);
   await db.batch([db.prepare('UPDATE members SET disabled=1 WHERE id=?').bind(memberId),db.prepare('UPDATE sessions SET revoked=1 WHERE member_id=?').bind(memberId)]);
  },
 });
}
