import {readCookie,validCSRF} from '../../ddli-api/src/lib/contracts.mjs';
import {AI_INTERNAL_PATHS,AI_STATUS_PATH,aiFailure as fail,parseAiReserve,parseAiSettle} from './ai-contract.mjs';
const reply=(status,data)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
async function body(request){
 if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))throw fail(415);
 if(!request.body)throw fail(400);
 const reader=request.body.getReader(),chunks=[];let size=0;
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>16384){await reader.cancel();throw fail(413);}chunks.push(value);}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
 }catch(error){throw fail(error.status||400);}finally{reader.releaseLock();}
}
export function createAiHandler({ai,origin,csrfSecret,cookieName='ddli_web_token',allowLocal=false}){
 const base=new URL(origin);
 if(base.origin!==origin||!(base.protocol==='https:'||allowLocal&&base.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(base.hostname))||typeof csrfSecret!=='string'||csrfSecret.length<32||!/^[a-zA-Z0-9_]{1,64}$/.test(cookieName)||!ai||['status','reserve','settle'].some(key=>typeof ai[key]!=='function'))throw Error('Invalid AI configuration');
 return async(request,{serviceAuthenticated=false}={})=>{
  const url=new URL(request.url),path=url.pathname;
  if(![AI_STATUS_PATH,AI_INTERNAL_PATHS.reserve,AI_INTERNAL_PATHS.settle].includes(path))return reply(404,{code:404,msg:'Route not implemented'});
  const internal=path!==AI_STATUS_PATH;
  if(request.method!==(internal?'POST':'GET'))return reply(405,{code:405,msg:'Method not allowed'});
  try{
   if(url.search||internal&&!serviceAuthenticated)throw fail(403);
   if(path===AI_INTERNAL_PATHS.settle)return reply(200,{code:200,data:await ai.settle(parseAiSettle(await body(request)))});
   if(request.headers.get('origin')!==origin||request.headers.get('x-dtab-client')!=='newtab-v1')throw fail(403);
   const token=readCookie(request.headers,cookieName);if(!token)throw fail(401);
   if(!validCSRF(request.headers.get('x-dtab-csrf'),token,csrfSecret))throw fail(403);
   const data=path===AI_STATUS_PATH?await ai.status(token):await ai.reserve(token,parseAiReserve(await body(request)));
   return reply(200,{code:200,data});
  }catch(error){const status=[400,401,402,403,404,409,413,415,422,429,503].includes(error.status)?error.status:502;return reply(status,{code:status,msg:'AI request rejected'});}
 };
}
