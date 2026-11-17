import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {createAiGateway} from '../src/ai-gateway.mjs'
import {createHttpsProxy} from '../src/https-proxy.mjs'
import {createServiceVerifier} from '../src/service-auth.mjs'

const origin='https://reader.example.invalid',key='a'.repeat(64)
const env={DDLI_LITE_ORIGIN:origin,DDLI_SERVICE_KEY:key,AI_GATEWAY_API_KEY:'private-model-fixture',AI_GATEWAY_BASE_URL:'https://ai-gateway.edgeone.link/v1',AI_GATEWAY_MODEL:'byok-fixture'}
const body={model:'ddli',messages:[{role:'user',content:'Explain only this selected text.'}],stream:true,requestId:randomUUID(),maxCostUnits:100000}
function request(input=body,{headers={},signal}={}){return new Request(origin+'/ddli-ai/v1/chat/completions',{method:'POST',headers:{origin,'x-dtab-client':'newtab-v1','x-dtab-csrf':'fixture-csrf','x-ddli-component':'reader','makers-conversation-id':randomUUID(),cookie:'ddli_web_token=fixture','content-type':'application/json',...headers},body:JSON.stringify(input),signal})}
const chunk=value=>'data: '+JSON.stringify(value)+'\n\n'
const tokens={prompt_tokens:31,completion_tokens:7,total_tokens:38}
function fixture({modelFetch,settlementStatus=200,reserveStatus=200,serviceFetch}={}){
 const runs=[],settlements=[]
 let notifySettlement
 const finalized=new Promise(resolve=>{notifySettlement=resolve})
 const gateway=createAiGateway({modelFetch:modelFetch||(async()=>new Response(chunk({choices:[{delta:{content:'Selected explanation'},finish_reason:null}]})+chunk({choices:[],usage:tokens})+'data: [DONE]',{headers:{'content-type':'text/event-stream'}})),...(serviceFetch?{serviceFetch}:{callService:async req=>{
  const path=new URL(req.url).pathname
  if(path==='/internal/ai/reserve'){runs.push(await req.json());return Response.json(reserveStatus===200?{code:200,data:{runId:runs.at(-1).runId,owner:'fixture-owner',settlementToken:'s'.repeat(43)}}:{code:reserveStatus},{status:reserveStatus})}
  if(path==='/internal/ai/settle'){settlements.push(await req.json());notifySettlement();return Response.json({code:settlementStatus},{status:settlementStatus})}
  return Response.json({code:200,data:{enabled:true,wallet:{availableUnits:100000,frozenUnits:0,scale:1000000}}})
 }})})
 return {gateway,runs,settlements,finalized}
}
test('stream completion waits for actual usage settlement and hides service credentials',async()=>{
 const f=fixture(),response=await f.gateway({request:request(),env}),text=await response.text()
 assert.equal(response.headers.get('x-accel-buffering'),'no')
 assert.ok(text.includes('Selected explanation'));assert.ok(text.endsWith('data: [DONE]\n\n'))
 assert.deepEqual(f.settlements[0].usage,{inputTokens:31,outputTokens:7})
 assert.equal(f.settlements[0].outcome,'settled')
 assert.ok(!text.includes('s'.repeat(43)));assert.ok(!text.includes(env.AI_GATEWAY_API_KEY))
})
test('cross-origin, tool injection and changed model cannot reserve or invoke inference',async()=>{
 let models=0;const f=fixture({modelFetch:async()=>{models++;throw Error('should not dispatch')}})
 for(const [req,status] of [[request(body,{headers:{origin:'https://evil.invalid'}}),403],[request({...body,tools:[{}]}),400],[request({...body,model:'@makers/trial'}),400],[request({...body,messages:[{role:'tool',content:'x'}]}),400],[request({...body,messages:[{role:'user',content:'a'.repeat(24001)}]}),413]])assert.equal((await f.gateway({request:req,env})).status,status)
 assert.equal(models,0);assert.equal(f.runs.length,0)
})
test('budget rejection never dispatches the model',async()=>{
 let models=0;const f=fixture({reserveStatus:429,modelFetch:async()=>{models++;throw Error('unexpected')}})
 assert.equal((await f.gateway({request:request(),env})).status,429);assert.equal(models,0)
})
test('truncated stream keeps its reservation and never reports successful completion',async()=>{
 const f=fixture({modelFetch:async()=>new Response(chunk({choices:[{delta:{content:'partial'}}]}),{headers:{'content-type':'text/event-stream'}})})
 const text=await(await f.gateway({request:request(),env})).text()
 assert.ok(text.includes('AI_USAGE_UNCERTAIN'));assert.ok(!text.includes('[DONE]'))
 assert.equal(f.settlements[0].outcome,'uncertain');assert.equal(f.settlements[0].usage,undefined)
})
test('observed usage is charged even when the terminal model frame is lost',async()=>{
 const f=fixture({modelFetch:async()=>new Response(chunk({choices:[],usage:tokens}),{headers:{'content-type':'text/event-stream'}})})
 const text=await(await f.gateway({request:request(),env})).text()
 assert.ok(!text.includes('[DONE]'));assert.equal(f.settlements[0].outcome,'settled')
 assert.deepEqual(f.settlements[0].usage,{inputTokens:31,outputTokens:7})
})
test('failed VPS settlement cannot turn a generated reply into success',async()=>{
 const f=fixture({settlementStatus:503}),text=await(await f.gateway({request:request(),env})).text()
 assert.ok(text.includes('AI_SETTLEMENT_FAILED'));assert.ok(!text.includes('[DONE]'))
})
test('consumer cancellation aborts inference but independently records unknown usage',async()=>{
 let aborted=false,notify
 const finalized=new Promise(resolve=>{notify=resolve})
 const f=fixture({modelFetch:async(_url,{signal})=>new Response(new ReadableStream({start(controller){controller.enqueue(new TextEncoder().encode(chunk({choices:[{delta:{content:'partial'}}]})));signal.addEventListener('abort',()=>{aborted=true;controller.error(new DOMException('Aborted','AbortError'));notify()},{once:true})}}),{headers:{'content-type':'text/event-stream'}})})
 const response=await f.gateway({request:request(),env}),reader=response.body.getReader()
 await reader.read();await reader.cancel();await finalized
 await f.finalized
 assert.equal(aborted,true);assert.equal(f.settlements[0].outcome,'uncertain')
})
test('rejected inference releases quota, while successful JSON charges actual tokens',async()=>{
 const reject=fixture({modelFetch:async()=>new Response('private provider detail',{status:401})})
 const failed=await reject.gateway({request:request({...body,stream:false}),env})
 assert.equal(failed.status,502);assert.equal(reject.settlements[0].outcome,'released');assert.ok(!(await failed.text()).includes('private provider'))
 const success=fixture({modelFetch:async()=>Response.json({choices:[{message:{content:'Answer'}}],usage:tokens})})
 const response=await success.gateway({request:request({...body,stream:false}),env})
 assert.equal((await response.json()).choices[0].message.content,'Answer');assert.equal(success.settlements[0].outcome,'settled')
})
test('missing gateway configuration and untrusted upstreams fail closed',async()=>{
 const f=fixture()
 for(const patch of [{AI_GATEWAY_API_KEY:''},{AI_GATEWAY_MODEL:''},{AI_GATEWAY_BASE_URL:'https://evil.invalid/v1'}])assert.equal((await f.gateway({request:request(),env:{...env,...patch}})).status,503)
 assert.equal(f.runs.length,0)
})
test('configured Makers models can complete and settle through the managed interface',async()=>{
 const f=fixture(),response=await f.gateway({request:request(),env:{...env,AI_GATEWAY_MODEL:'@makers/deepseek-v4-flash'}})
 assert.equal(response.status,200)
 const text=await response.text()
 assert.ok(text.includes('Selected explanation'));assert.ok(text.endsWith('data: [DONE]\n\n'))
 assert.equal(f.settlements[0].outcome,'settled')
 assert.deepEqual(f.settlements[0].usage,{inputTokens:31,outputTokens:7})
})
test('only server-side gateway traffic can sign reservation and settlement paths',async()=>{
 const verify=createServiceVerifier({key});let signed=0
 const f=fixture({serviceFetch:async(url,options)=>{
  const target=new URL(url).pathname
  assert.equal(verify({method:options.method,target,headers:options.headers,body:options.body}),true);signed++
  return Response.json({code:200,data:target.endsWith('/reserve')?{owner:'fixture-owner',settlementToken:'s'.repeat(43)}:{}})
 }})
 await(await f.gateway({request:request(),env})).text();assert.equal(signed,2)
 const proxy=createHttpsProxy({origin,key,upstream:'https://tabapi.ddli.cn',fetcher:async()=>{throw Error('must not proxy')},writes:true})
 for(const path of ['/internal/ai/reserve','/internal/ai/settle'])assert.equal((await proxy(new Request(origin+path,{method:'POST',headers:{origin},body:'{}'}))).status,404)
})
