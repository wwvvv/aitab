import {randomUUID} from 'node:crypto';
import {session,guardedBatch,fail} from './security.mjs';
import {readCookie,validCSRF} from '../../webos/ddli-api/src/lib/contracts.mjs';

const reply=(status,data)=>Response.json(status===200?{code:200,data}:{code:status,msg:data},{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
async function body(request){
 if(!/^application\/json(?:\s*;|\s*$)/i.test(request.headers.get('content-type')||''))throw fail(415,'请使用 JSON 格式');
 if(!request.body)throw fail(400,'请求内容为空');
 const reader=request.body.getReader(),chunks=[];let size=0;
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>16384){await reader.cancel();throw fail(413,'请求内容过大');}chunks.push(value);}
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 }catch(error){if(error.status)throw error;throw fail(400,'请求内容无效');}finally{reader.releaseLock();}
}
export function createFeedbackHandler({db,origin,csrfSecret,cookieName='ddli_web_token'}){
 return async request=>{
  try{
   const url=new URL(request.url),admin=url.pathname==='/dtab/admin/feedback';
   if(!admin&&url.pathname!=='/dtab/feedback')throw fail(404);
   if(request.method!==(admin?'GET':'POST'))throw fail(405);
   const requestOrigin=request.headers.get('origin');
   if(url.origin!==origin||(requestOrigin&&requestOrigin!==origin)||(!admin&&requestOrigin!==origin)||request.headers.get('sec-fetch-site')==='cross-site'||request.headers.get('x-dtab-client')!=='newtab-v1')throw fail(403);
   const token=readCookie(request.headers,cookieName),actor=await session(db,token,{admin});
   if(!validCSRF(request.headers.get('x-dtab-csrf'),token,csrfSecret))throw fail(403);
   if(admin){
    if([...url.searchParams.keys()].some(k=>!['before','limit'].includes(k))||url.searchParams.getAll('before').length>1||url.searchParams.getAll('limit').length>1)throw fail(400,'查询参数无效');
    const before=url.searchParams.get('before'),limitValue=url.searchParams.get('limit');
    if(before!==null&&(!/^\d+$/.test(before)||!Number.isSafeInteger(Number(before)))||limitValue!==null&&(!/^\d+$/.test(limitValue)||Number(limitValue)<1||Number(limitValue)>50))throw fail(400,'查询参数无效');
    const limit=limitValue===null?50:Number(limitValue);
    const [result]=await guardedBatch(db,token,[db.prepare('SELECT f.id,m.username,f.category,f.content,f.contact,f.version,f.created_at AS createdAt FROM feedback f JOIN members m ON m.id=f.owner_id WHERE (? IS NULL OR f.created_at<?) ORDER BY f.created_at DESC LIMIT ?').bind(before===null?null:Number(before),before===null?null:Number(before),limit+1)],{admin:true});
    const items=result.results.slice(0,limit);return reply(200,{items,nextCursor:result.results.length>limit?String(items.at(-1).createdAt):null});
   }
   if(url.search)throw fail(400,'查询参数无效');
   const input=await body(request);
   if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['requestId','category','content','contact','version'].includes(k))||typeof input.requestId!=='string'||!uuid.test(input.requestId)||!['bug','suggestion','other'].includes(input.category)||typeof input.content!=='string'||typeof input.contact!=='string'||typeof input.version!=='string'||!/^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(input.version))throw fail(400,'反馈内容无效');
   const content=input.content.trim(),contact=input.contact.trim(),requestId=input.requestId.toLowerCase();
   if(!content||content.length>4000||contact.length>200)throw fail(400,'反馈内容长度超出限制');
   const identity=db.prepare('INSERT INTO request_guards(valid) SELECT 0 WHERE NOT EXISTS(SELECT 1 FROM sessions WHERE token_hash=? AND member_id=?)').bind(actor.tokenHash,actor.id);
   const insert=db.prepare('INSERT INTO feedback(id,owner_id,request_id,category,content,contact,version,created_at) VALUES(?,?,?,?,?,?,?,MAX(?,COALESCE((SELECT MAX(created_at)+1 FROM feedback),0))) ON CONFLICT(owner_id,request_id) DO NOTHING').bind(randomUUID(),actor.id,requestId,input.category,content,contact,input.version,Date.now());
   const select=db.prepare('SELECT id,category,content,contact,version,created_at AS createdAt FROM feedback WHERE owner_id=? AND request_id=?').bind(actor.id,requestId);
   const results=await guardedBatch(db,token,[identity,insert,select]);const row=results[2].results[0];
   if(!row)throw fail(500,'反馈保存失败');
   if(row.category!==input.category||row.content!==content||row.contact!==contact||row.version!==input.version)throw fail(409,'该请求编号已用于其他反馈');
   return reply(200,{id:row.id,createdAt:row.createdAt});
  }catch(error){const status=[400,401,403,404,405,409,413,415].includes(error?.status)?error.status:500;return reply(status,status===500?'反馈服务暂时不可用，请稍后重试':error.message);}
 };
}
