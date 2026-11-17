import {readCookie,validCSRF} from '../../webos/ddli-api/src/lib/contracts.mjs';
import {createBilling} from './billing.mjs';
import {createHash} from 'node:crypto';
import {fail} from './security.mjs';

const encoder=new TextEncoder();
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const rejected=new Set([400,401,403,404,405,413,415,422,429]);
const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'};
const reply=(status,value)=>new Response(JSON.stringify(value),{status,headers});
const failure=(status,code)=>reply(status,{error:{message:code,type:'ddli_ai_error',code}});
function configuration(env){
 const ai=env?.AI,model=env?.WORKERS_AI_MODEL;
 if(typeof ai?.run!=='function'||typeof model!=='string'||!/^@cf\/[a-zA-Z0-9/_@.-]{1,150}$/.test(model))return null;
 return {ai,model};
}
async function readBody(request){
 if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))throw fail(415);
 if(!request.body)throw fail(400);
 const reader=request.body.getReader(),chunks=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>65536){await reader.cancel();throw fail(413);}chunks.push(value);}const bytes=new Uint8Array(size);let pos=0;for(const chunk of chunks){bytes.set(chunk,pos);pos+=chunk.length;}return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch(e){throw fail(e.status||400);}finally{reader.releaseLock();}
}
function validate(body){
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['model','messages','stream','temperature','requestId','maxCostUnits'].includes(k))||!uuid.test(body.requestId||'')||!Number.isSafeInteger(body.maxCostUnits)||body.maxCostUnits<0||body.model!=='ddli'||typeof body.stream!=='boolean'||body.temperature!==undefined&&(!Number.isFinite(body.temperature)||body.temperature<0||body.temperature>2))throw fail(400);
 if(!Array.isArray(body.messages)||!body.messages.length||body.messages.length>64)throw fail(400);
 let length=0;for(const m of body.messages){if(!m||typeof m!=='object'||Array.isArray(m)||Object.keys(m).some(k=>!['role','content'].includes(k))||!['system','user','assistant'].includes(m.role)||typeof m.content!=='string')throw fail(400);length+=m.content.length;}
 if(length>24000||encoder.encode(JSON.stringify(body)).length>65536)throw fail(413);
 if(!body.messages.some(m=>m.role==='user'&&m.content.trim()))throw fail(400);
 return {messages:body.messages,stream:body.stream,temperature:body.temperature??0.6,estimatedTokens:encoder.encode(JSON.stringify(body.messages)).length+4096,requestId:body.requestId,maxCostUnits:body.maxCostUnits};
}
function usageOf(value){const u=value?.usage;if(!u||![u.prompt_tokens,u.completion_tokens].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000)||u.total_tokens!==undefined&&u.total_tokens!==u.prompt_tokens+u.completion_tokens)return null;return {inputTokens:u.prompt_tokens,outputTokens:u.completion_tokens};}

export function createAiHandler({db,env={},billing=createBilling({db}),origin,csrfSecret,cookieName='ddli_web_token',allowLocal=false}){
 const base=new URL(origin);if(base.origin!==origin||!(base.protocol==='https:'||allowLocal&&base.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(base.hostname))||typeof csrfSecret!=='string'||csrfSecret.length<32||!/^[A-Za-z0-9_]{1,64}$/.test(cookieName))throw Error('Invalid AI configuration');
 const quota={status:token=>billing.aiStatus(token,{model:env.WORKERS_AI_MODEL}),settle:(run,outcome,usage)=>billing.settleAi(run,outcome,usage)};
 return async request=>{
  const url=new URL(request.url),path=url.pathname,isStatus=path==='/ddli-ai/v1/status'||path==='/dtab/ai/status';
  if(url.origin!==origin||url.search||url.hash||!isStatus&&path!=='/ddli-ai/v1/chat/completions')return failure(404,'AI_ROUTE_NOT_FOUND');
  if(request.method!==(isStatus?'GET':'POST'))return failure(405,'AI_METHOD_NOT_ALLOWED');
  const requestOrigin=request.headers.get('origin');
  if(requestOrigin&&requestOrigin!==origin||request.headers.get('sec-fetch-site')==='cross-site'||!isStatus&&requestOrigin!==origin||request.headers.get('x-dtab-client')!=='newtab-v1')return failure(403,'AI_ORIGIN_REJECTED');
  const token=readCookie(request.headers,cookieName);
  if(!token)return failure(401,'AI_AUTH_REQUIRED');
  if(!validCSRF(request.headers.get('x-dtab-csrf'),token,csrfSecret))return failure(403,'AI_CSRF_REQUIRED');
  const config=configuration(env);
  try{
   if(isStatus){const current=await quota.status(token);return reply(200,{code:200,data:{...current,enabled:!!config&&current.enabled,model:'ddli',...(!config?{reason:'AI_NOT_CONFIGURED'}:!current.enabled?{reason:'AI_PRICE_NOT_CONFIGURED'}:{})}});}
   // Authenticate even when the model is disabled.
   await quota.status(token);
   if(!config)return failure(503,'AI_NOT_CONFIGURED');
   const conversationId=request.headers.get('x-ddli-conversation-id');
   if(!uuid.test(conversationId||'')||request.headers.get('x-ddli-component')!=='reader')return failure(400,'AI_CONVERSATION_INVALID');
   const input=validate(await readBody(request));
   const requestHash=createHash('sha256').update(JSON.stringify({messages:input.messages,model:config.model,conversationId,temperature:input.temperature,stream:input.stream})).digest('hex');
   const run=await billing.reserveAi(token,{requestId:input.requestId,appId:'reader',model:config.model,requestHash,inputTokenLimit:input.estimatedTokens-2048,outputTokenLimit:2048,maxCostUnits:input.maxCostUnits,extendedContext:input.messages.length>32});
   return await complete(request,config,input,run,quota);
  }catch(e){const status=[400,401,402,403,404,409,413,415,422,429,503].includes(e.status)?e.status:502;return failure(status,status===402?'AI_INSUFFICIENT_POINTS':status===429?'AI_REQUEST_LIMIT':status===503?'AI_PRICE_NOT_CONFIGURED':status===502?'AI_AUTHORITY_UNAVAILABLE':'AI_REQUEST_REJECTED');}
 };
}

async function complete(request,config,input,run,quota){
 const controller=new AbortController(),abort=()=>controller.abort(),timer=setTimeout(abort,90000);
 request.signal.addEventListener('abort',abort,{once:true});if(request.signal.aborted)abort();
 let dispatched=false,settled=false,observed=null;
 const clean=()=>{clearTimeout(timer);request.signal.removeEventListener('abort',abort);};
 const settle=async(outcome,usage)=>{await quota.settle(run,outcome,usage);settled=true;};
 const finishFailure=async()=>{if(!settled)await settle(observed?'settled':dispatched?'uncertain':'released',observed||undefined);};
 const dispatch=async()=>{
  controller.signal.throwIfAborted();
  dispatched=true;
  return config.ai.run(config.model,{messages:input.messages,stream:input.stream,max_tokens:2048,temperature:input.temperature},{returnRawResponse:true,signal:controller.signal});
 };
 const reject=async upstream=>{
  await upstream.body?.cancel();
  const released=rejected.has(upstream.status);
  await settle(released?'released':'uncertain');
  return {status:upstream.status===429?429:502,code:released?'AI_MODEL_REJECTED':'AI_USAGE_UNCERTAIN'};
 };
 if(!input.stream){
  try{
   const upstream=await dispatch();
   if(!upstream.ok){const error=await reject(upstream);return failure(error.status,error.code);}
   if(!upstream.body)throw Error('AI_MODEL_RESPONSE_INVALID');
   const reader=upstream.body.getReader(),chunks=[];let size=0;
   try{
    for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>1048576)throw Error('AI_MODEL_RESPONSE_INVALID');chunks.push(value);}
   }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
   const bytes=new Uint8Array(size);let pos=0;
   for(const chunk of chunks){bytes.set(chunk,pos);pos+=chunk.length;}
   const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
   observed=usageOf(value);
   if(!observed||typeof value.response!=='string'||value.tool_calls?.length)throw Error('AI_MODEL_RESPONSE_INVALID');
   await settle('settled',observed);
   return reply(200,{id:run.id,object:'chat.completion',model:'ddli',choices:[{index:0,message:{role:'assistant',content:value.response},finish_reason:'stop'}],usage:{prompt_tokens:observed.inputTokens,completion_tokens:observed.outputTokens,total_tokens:observed.inputTokens+observed.outputTokens}});
  }catch{
   try{await finishFailure();return failure(502,'AI_USAGE_UNCERTAIN');}catch{return failure(502,'AI_SETTLEMENT_FAILED');}
  }finally{clean();}
 }
 let cancelled=false;
 const stream=new ReadableStream({
  async start(output){
   let reader,summary=null;
   const decoder=new TextDecoder('utf-8',{fatal:true});let buffer='',size=0,doneFrame=false;
   const send=data=>{if(!cancelled)output.enqueue(encoder.encode('data: '+(typeof data==='string'?data:JSON.stringify(data))+'\n\n'));};
   const chunk=delta=>({id:run.id,object:'chat.completion.chunk',model:'ddli',choices:[{index:0,delta,finish_reason:null}]});
   const heartbeat=setInterval(()=>{if(!cancelled)output.enqueue(encoder.encode(': ping\n\n'));},5000);
   const frame=raw=>{
    const lines=raw.split(/\r?\n/).filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trimStart());
    if(!lines.length)return;
    const text=lines.join('\n');
    if(text==='[DONE]'){doneFrame=true;return;}
    const value=JSON.parse(text);
    if(value.error||value.tool_calls?.length||value.response!==undefined&&typeof value.response!=='string')throw Error('AI_MODEL_RESPONSE_INVALID');
    // Workers AI includes both native `response` and OpenAI `choices` on some
    // models. Emit native text once, never both representations.
    if(value.response){summary=null;send(chunk({content:value.response}));}
    // Chunk usage is incremental, not the final bill. Only a summary frame
    // followed by [DONE] can release the reservation and settle exact usage.
    const usage=usageOf(value);
    if(usage&&usage.inputTokens>0&&(!value.choices||Array.isArray(value.choices)&&!value.choices.length))summary=usage;
   };
   try{
    const upstream=await dispatch();
    if(!upstream.ok){const error=await reject(upstream);send({error:{message:error.code,type:'ddli_ai_error',code:error.code}});return;}
    if(!upstream.body||!upstream.headers.get('content-type')?.includes('text/event-stream')){await upstream.body?.cancel();throw Error('AI_MODEL_RESPONSE_INVALID');}
    send(chunk({role:'assistant'}));
    reader=upstream.body.getReader();
    for(;;){
     const {done,value}=await reader.read();
     if(done){buffer+=decoder.decode();break;}
     size+=value.length;if(size>1048576)throw Error('AI_MODEL_RESPONSE_INVALID');
     buffer+=decoder.decode(value,{stream:true});
     let match;
     while(!doneFrame&&(match=/\r?\n\r?\n/.exec(buffer))){frame(buffer.slice(0,match.index));buffer=buffer.slice(match.index+match[0].length);}
     if(doneFrame)break;
     if(buffer.length>131072)throw Error('AI_MODEL_RESPONSE_INVALID');
    }
    if(!doneFrame&&buffer.trim())frame(buffer);
    if(!doneFrame||!summary)throw Error('AI_USAGE_UNCERTAIN');
    observed=summary;
    await settle('settled',observed);
    send({id:run.id,object:'chat.completion.chunk',model:'ddli',choices:[{index:0,delta:{},finish_reason:'stop'}]});
    send({id:run.id,object:'chat.completion.chunk',model:'ddli',choices:[],usage:{prompt_tokens:observed.inputTokens,completion_tokens:observed.outputTokens,total_tokens:observed.inputTokens+observed.outputTokens}});
    send('[DONE]');
   }catch{
    try{await finishFailure();send({error:{message:'AI_USAGE_UNCERTAIN',type:'ddli_ai_error',code:'AI_USAGE_UNCERTAIN'}});}
    catch{send({error:{message:'AI_SETTLEMENT_FAILED',type:'ddli_ai_error',code:'AI_SETTLEMENT_FAILED'}});}
   }finally{
    clearInterval(heartbeat);clean();
    if(reader){await reader.cancel().catch(()=>{});reader.releaseLock();}
    if(!cancelled)output.close();
   }
  },
  cancel(){cancelled=true;controller.abort();}
 });
 return new Response(stream,{headers:{'content-type':'text/event-stream; charset=utf-8','cache-control':'no-cache, no-store','x-accel-buffering':'no'}});
}
