import {readCookie,validCSRF} from '../../ddli-api/src/lib/contracts.mjs';
import {billingFailure as fail,requestId} from './billing-contract.mjs';
const reply=(status,data)=>Response.json(status===200?{code:200,data}:{code:status,msg:data},{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
async function readBody(request){
 if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))throw fail(415);
 const reader=request.body?.getReader();if(!reader)throw fail(400);
 const chunks=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>16384){await reader.cancel();throw fail(413);}chunks.push(value);}
  const value=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!value||typeof value!=='object'||Array.isArray(value))throw fail(400);requestId(value.requestId);return value;
 }catch(error){throw error.status?error:fail(400);}finally{reader.releaseLock();}
}
export function createBillingHandler({billing,origin,csrfSecret,cookieName='ddli_web_token',allowLocal=false}){
 const base=new URL(origin);
 if(base.origin!==origin||!(base.protocol==='https:'||allowLocal&&base.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(base.hostname))||typeof csrfSecret!=='string'||csrfSecret.length<32||!/^[a-zA-Z0-9_]{1,64}$/.test(cookieName)||typeof billing?.handle!=='function')throw Error('Invalid billing configuration');
 return async request=>{
  const url=new URL(request.url),match=/^\/dtab\/(admin\/)?billing(\/[^/]*)$/.exec(url.pathname);
  if(!match)return reply(404,'接口不存在');
  if(!['GET','POST'].includes(request.method))return reply(405,'方法不允许');
  try{
   const token=readCookie(request.headers,cookieName);if(!token)throw fail(401);
   const requestOrigin=request.headers.get('origin');
   if((requestOrigin&&requestOrigin!==origin)||(request.method!=='GET'&&requestOrigin!==origin)||request.headers.get('sec-fetch-site')==='cross-site'||request.headers.get('x-dtab-client')!=='newtab-v1'||!validCSRF(request.headers.get('x-dtab-csrf'),token,csrfSecret))throw fail(403);
   const body=request.method==='POST'?await readBody(request):null;
   return reply(200,await billing.handle(token,{admin:Boolean(match[1]),method:request.method,path:match[2],query:url.searchParams,body}));
  }catch(error){const status=[400,401,403,404,405,409,413,415,429,503].includes(error.status)?error.status:503;return reply(status,status===503?'账单服务不可用':error.message||'账单请求被拒绝');}
 };
}
