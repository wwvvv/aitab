import {createHash} from 'node:crypto'
import {signServiceRequest,serviceForwardHeaders} from './service-auth.mjs'
import {AI_INTERNAL_PATHS} from './ai-contract.mjs'

const jsonHeaders={'content-type':'application/json; charset=utf-8','cache-control':'no-store'}
const encoder=new TextEncoder()
const rejectedStatuses=new Set([400,401,403,404,405,413,415,422,429])
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const failure=(status,code)=>new Response(JSON.stringify({error:{message:code,type:'ddli_ai_error',code}}),{status,headers:jsonHeaders})
const errorCode=e=>e?.message==='AI_SETTLEMENT_FAILED'?'AI_SETTLEMENT_FAILED':'AI_USAGE_UNCERTAIN'

function configuration(env,allowLocal){
  const origin=env.DDLI_LITE_ORIGIN
  const api=env.DDLI_API_ORIGIN||'https://tabapi.ddli.cn'
  const validOrigin=value=>{try{const u=new URL(value);return u.origin===value&&!u.username&&!u.password&&(u.protocol==='https:'||allowLocal&&u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname))}catch{return false}}
  if(!validOrigin(origin)||!validOrigin(api)||!/^[a-f0-9]{64}$/.test(env.DDLI_SERVICE_KEY||''))throw Error('AI_SERVICE_CONFIG_INVALID')
  const key=env.AI_GATEWAY_API_KEY,model=env.AI_GATEWAY_MODEL,base=env.AI_GATEWAY_BASE_URL
  let configured=false
  try{const u=new URL(base);configured=!!key&&typeof model==='string'&&model.trim().length>0&&model.length<=160&&!u.username&&!u.password&&!u.search&&!u.hash&&u.protocol==='https:'&&u.hostname==='ai-gateway.edgeone.link'&&/^\/[a-zA-Z0-9/_-]*$/.test(u.pathname)}catch{}
  return {origin,api,key,model,base:configured?base.replace(/\/+$/,''):null,configured}
}

async function bodyObject(request){
  if(!(request instanceof Request))return request.body
  const reader=request.body?.getReader();if(!reader)return null
  const parts=[];let size=0
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>65536){await reader.cancel();throw Error('AI_REQUEST_TOO_LARGE')}parts.push(value)}}finally{reader.releaseLock()}
  return JSON.parse(Buffer.concat(parts).toString('utf8'))
}
function validate(body){
  if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['model','messages','stream','temperature','requestId','maxCostUnits'].includes(k))||!uuid.test(body.requestId||'')||!Number.isSafeInteger(body.maxCostUnits)||body.maxCostUnits<0)throw Error('AI_REQUEST_INVALID')
  if(body.model!=='ddli'||typeof body.stream!=='boolean'||body.temperature!==undefined&&(!Number.isFinite(body.temperature)||body.temperature<0||body.temperature>2))throw Error('AI_REQUEST_INVALID')
  if(!Array.isArray(body.messages)||!body.messages.length||body.messages.length>64)throw Error('AI_MESSAGES_INVALID')
  let length=0
  for(const message of body.messages){if(!message||Object.keys(message).some(k=>!['role','content'].includes(k))||!['system','user','assistant'].includes(message.role)||typeof message.content!=='string')throw Error('AI_MESSAGES_INVALID');length+=message.content.length}
  const bytes=encoder.encode(JSON.stringify(body)).length
  if(length>24000||bytes>65536)throw Error('AI_REQUEST_TOO_LARGE')
  if(!body.messages.some(m=>m.role==='user'&&m.content.trim()))throw Error('AI_MESSAGES_INVALID')
  return {estimatedTokens:encoder.encode(JSON.stringify(body.messages)).length+4096,messages:body.messages,stream:body.stream,temperature:body.temperature??0.6,requestId:body.requestId,maxCostUnits:body.maxCostUnits}
}
function usageOf(value){
  const u=value?.usage;if(!u||![u.prompt_tokens,u.completion_tokens].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000))return null
  if(u.total_tokens!==undefined&&u.total_tokens!==u.prompt_tokens+u.completion_tokens)return null
  return {inputTokens:u.prompt_tokens,outputTokens:u.completion_tokens}
}

// No browser-provided tool definitions, model keys, settlement amounts or stores.
export function createAiGateway({serviceFetch=fetch,modelFetch=fetch,callService,allowLocal=false,timeoutMs=90000}={}){
  return async context=>{
    const request=context.request,env=context.env||{},headers=new Headers(request.headers),signal=request.signal
    let config;try{config=configuration(env,allowLocal)}catch{return failure(503,'AI_SERVICE_CONFIG_INVALID')}
    const url=new URL(request.url,config.origin),method=request.method||'POST'
    if(url.origin!==config.origin||url.search||url.hash||!['/ddli-ai/v1/status','/ddli-ai/v1/chat/completions'].includes(url.pathname))return failure(404,'AI_ROUTE_NOT_FOUND')
    if(headers.get('origin')&&headers.get('origin')!==config.origin||headers.get('sec-fetch-site')==='cross-site')return failure(403,'AI_ORIGIN_REJECTED')
    if(method!==(url.pathname.endsWith('/status')?'GET':'POST'))return failure(405,'AI_METHOD_NOT_ALLOWED')
    const service=async(path,body,{settlement=false}={})=>{
      const forwarded=new Headers()
      for(const name of serviceForwardHeaders){const value=headers.get(name);if(value)forwarded.set(name,value)}
      forwarded.set('origin',config.origin)
      if(body!==undefined)forwarded.set('content-type','application/json')
      const bytes=body===undefined?Buffer.alloc(0):Buffer.from(JSON.stringify(body)),serviceMethod=body===undefined?'GET':'POST'
      const serviceSignal=settlement?AbortSignal.timeout(12000):signal
      if(callService)return callService(new Request(config.origin+path,{method:serviceMethod,headers:forwarded,body:body===undefined?undefined:bytes,signal:serviceSignal}))
      for(const [name,value] of Object.entries(signServiceRequest({key:env.DDLI_SERVICE_KEY,method:serviceMethod,target:path,headers:forwarded,body:bytes})))forwarded.set(name,value)
      const timeout=AbortSignal.timeout(12000),combined=serviceSignal?AbortSignal.any([serviceSignal,timeout]):timeout
      return serviceFetch(config.api+path,{method:serviceMethod,headers:forwarded,body:body===undefined?undefined:bytes,redirect:'manual',signal:combined})
    }
    if(method==='GET'){
      try{const response=await service('/dtab/ai/status');if(!response.ok)return response;const value=await response.json();return new Response(JSON.stringify({...value,data:{...value.data,enabled:config.configured&&value.data?.enabled===true,model:'ddli',...(!config.configured?{reason:'AI_NOT_CONFIGURED'}:{})}}),{headers:jsonHeaders})}catch{return failure(502,'AI_AUTHORITY_UNAVAILABLE')}
    }
    if(headers.get('origin')!==config.origin||headers.get('x-dtab-client')!=='newtab-v1'||!headers.get('x-dtab-csrf'))return failure(403,'AI_CSRF_REQUIRED')
    if(!config.configured)return failure(503,'AI_NOT_CONFIGURED')
    const conversationId=headers.get('x-ddli-conversation-id')||headers.get('makers-conversation-id')||context.conversation_id
    if(!uuid.test(conversationId||'')||context.conversation_id&&context.conversation_id!==conversationId||headers.get('x-ddli-component')!=='reader')return failure(400,'AI_CONVERSATION_INVALID')
    let input
    try{input=validate(await bodyObject(request))}catch(e){return failure(e.message==='AI_REQUEST_TOO_LARGE'?413:400,e.message?.startsWith('AI_')?e.message:'AI_REQUEST_INVALID')}
    const runId=input.requestId,requestHash=createHash('sha256').update(JSON.stringify({messages:input.messages,model:config.model,conversationId,temperature:input.temperature,stream:input.stream})).digest('hex')
    let reservation
    try{const response=await service(AI_INTERNAL_PATHS.reserve,{runId,conversationId,component:'reader',requestHash,estimatedTokens:input.estimatedTokens,model:config.model,maxCostUnits:input.maxCostUnits,extendedContext:input.messages.length>32});if(!response.ok)return response;reservation=(await response.json()).data;if(!reservation?.settlementToken||!reservation.owner)throw Error('AI_RESERVATION_INVALID')}catch{return failure(502,'AI_AUTHORITY_UNAVAILABLE')}
    const controller=new AbortController(),abort=()=>controller.abort(signal?.reason),timer=setTimeout(()=>controller.abort(),timeoutMs)
    signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort()
    let dispatched=false,settled=false,observedUsage=null
    const settle=async(outcome,usage)=>{
      const response=await service(AI_INTERNAL_PATHS.settle,{runId,owner:reservation.owner,settlementToken:reservation.settlementToken,outcome,...(usage?{usage}:{})},{settlement:true})
      if(!response.ok)throw Error('AI_SETTLEMENT_FAILED')
      settled=true
    }
    const clean=()=>{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
    const finishFailure=async()=>{if(!settled)await settle(observedUsage?'settled':dispatched?'uncertain':'released',observedUsage||undefined)}
    const dispatch=async()=>{
      if(controller.signal.aborted)throw Error('AI_CANCELLED')
      dispatched=true
      return modelFetch(config.base+'/chat/completions',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+config.key},body:JSON.stringify({model:config.model,messages:input.messages,stream:input.stream,...(input.stream?{stream_options:{include_usage:true}}:{}),max_tokens:2048,temperature:input.temperature}),signal:controller.signal,redirect:'manual'})
    }
    if(!input.stream){
      try{
        const upstream=await dispatch()
        if(!upstream.ok){await upstream.body?.cancel();await settle(rejectedStatuses.has(upstream.status)?'released':'uncertain');clean();return failure(upstream.status===429?429:502,rejectedStatuses.has(upstream.status)?'AI_MODEL_REJECTED':'AI_USAGE_UNCERTAIN')}
        const reader=upstream.body.getReader(),parts=[];let size=0
        try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>1048576)throw Error('AI_MODEL_RESPONSE_INVALID');parts.push(value)}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
        const value=JSON.parse(Buffer.concat(parts).toString('utf8'));observedUsage=usageOf(value)
        const content=value.choices?.[0]?.message?.content
        if(!observedUsage||typeof content!=='string'||value.choices?.[0]?.message?.tool_calls)throw Error('AI_MODEL_RESPONSE_INVALID')
        await settle('settled',observedUsage);clean()
        return new Response(JSON.stringify({id:runId,object:'chat.completion',model:'ddli',choices:[{index:0,message:{role:'assistant',content},finish_reason:'stop'}],usage:{prompt_tokens:observedUsage.inputTokens,completion_tokens:observedUsage.outputTokens,total_tokens:observedUsage.inputTokens+observedUsage.outputTokens}}),{headers:jsonHeaders})
      }catch(e){try{await finishFailure()}catch{clean();return failure(502,'AI_SETTLEMENT_FAILED')}clean();return failure(502,errorCode(e))}
    }
    let cancelled=false
    const stream=new ReadableStream({
      async start(output){
        let reader
        const decoder=new TextDecoder('utf-8',{fatal:true});let buffer='',size=0,doneFrame=false
        const send=data=>{if(!cancelled)output.enqueue(encoder.encode('data: '+(typeof data==='string'?data:JSON.stringify(data))+'\n\n'))}
        const heartbeat=setInterval(()=>{if(!cancelled)output.enqueue(encoder.encode(': ping\n\n'))},5000)
        const frame=raw=>{
          const lines=raw.split(/\r?\n/).filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trimStart());if(!lines.length)return
          const text=lines.join('\n');if(text==='[DONE]'){doneFrame=true;return}
          const value=JSON.parse(text);if(value.error)throw Error('AI_MODEL_RESPONSE_INVALID')
          const usage=usageOf(value);if(usage)observedUsage=usage
          const choice=value.choices?.[0],delta=choice?.delta
          if(delta?.tool_calls||delta?.function_call)throw Error('AI_MODEL_RESPONSE_INVALID')
          if(delta?.content!==undefined&&typeof delta.content!=='string')throw Error('AI_MODEL_RESPONSE_INVALID')
          if(choice)send({id:runId,object:'chat.completion.chunk',model:'ddli',choices:[{index:0,delta:{...(delta?.role?{role:'assistant'}:{}),...(delta?.content!==undefined?{content:delta.content}:{})},finish_reason:choice.finish_reason??null}]})
        }
        try{
          const upstream=await dispatch()
          if(!upstream.ok){await upstream.body?.cancel();await settle(rejectedStatuses.has(upstream.status)?'released':'uncertain');send({error:{message:rejectedStatuses.has(upstream.status)?'AI_MODEL_REJECTED':'AI_USAGE_UNCERTAIN',type:'ddli_ai_error',code:rejectedStatuses.has(upstream.status)?'AI_MODEL_REJECTED':'AI_USAGE_UNCERTAIN'}});return}
          if(!upstream.headers.get('content-type')?.includes('text/event-stream')){await upstream.body?.cancel();throw Error('AI_MODEL_RESPONSE_INVALID')}
          reader=upstream.body.getReader()
          for(;;){const {done,value}=await reader.read();if(done){buffer+=decoder.decode();break}size+=value.length;if(size>1048576)throw Error('AI_MODEL_RESPONSE_INVALID');buffer+=decoder.decode(value,{stream:true});let match;while(!doneFrame&&(match=/\r?\n\r?\n/.exec(buffer))){frame(buffer.slice(0,match.index));buffer=buffer.slice(match.index+match[0].length)}if(doneFrame)break;if(buffer.length>131072)throw Error('AI_MODEL_RESPONSE_INVALID')}
          if(!doneFrame&&buffer.trim())frame(buffer)
          if(!doneFrame||!observedUsage)throw Error('AI_USAGE_UNCERTAIN')
          await settle('settled',observedUsage)
          send({id:runId,object:'chat.completion.chunk',model:'ddli',choices:[],usage:{prompt_tokens:observedUsage.inputTokens,completion_tokens:observedUsage.outputTokens,total_tokens:observedUsage.inputTokens+observedUsage.outputTokens}})
          send('[DONE]')
        }catch(e){try{await finishFailure();send({error:{message:errorCode(e),type:'ddli_ai_error',code:errorCode(e)}})}catch{send({error:{message:'AI_SETTLEMENT_FAILED',type:'ddli_ai_error',code:'AI_SETTLEMENT_FAILED'}})}}
        finally{clearInterval(heartbeat);clean();if(reader){await reader.cancel().catch(()=>{});reader.releaseLock()}if(!cancelled)output.close()}
      },
      cancel(){cancelled=true;controller.abort()}
    })
    return new Response(stream,{headers:{'content-type':'text/event-stream; charset=utf-8','cache-control':'no-cache, no-store','connection':'keep-alive','x-accel-buffering':'no'}})
  }
}
