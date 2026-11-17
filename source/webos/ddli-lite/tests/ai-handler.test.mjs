import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {csrfFor} from '../../ddli-api/src/lib/contracts.mjs';
import {createAiHandler} from '../src/ai-handler.mjs';
import {AI_INTERNAL_PATHS,parseAiReserve,parseAiSettle} from '../src/ai-contract.mjs';
const origin='https://ai.example.invalid',csrfSecret='fixture-secret-'.repeat(4),token='a'.repeat(43);
const valid=()=>({runId:randomUUID(),conversationId:randomUUID(),component:'reader',requestHash:'a'.repeat(64),estimatedTokens:3000,model:'example',maxCostUnits:100000,extendedContext:false});
const request=(path,method='GET',input,headers={})=>new Request(origin+path,{method,headers:{origin,'x-dtab-client':'newtab-v1','x-dtab-csrf':csrfFor(token,csrfSecret),cookie:'ddli_web_token='+token,'content-type':'application/json',...headers},...(input===undefined?{}:{body:JSON.stringify(input)})});
test('AI contract rejects unknown fields and invalid bounds',()=>{
 const input=valid();assert.deepEqual(parseAiReserve(input),input);
 for(const patch of [{ownerId:'other'},{component:'other'},{estimatedTokens:0},{estimatedTokens:100001},{estimatedTokens:1.5},{requestHash:'A'.repeat(64)},{model:''}])assert.throws(()=>parseAiReserve({...input,...patch}),{status:400});
 const settled={runId:input.runId,owner:'fixture-owner',settlementToken:'a'.repeat(43),outcome:'settled',usage:{inputTokens:1,outputTokens:2}};
 assert.deepEqual(parseAiSettle(settled),settled);
 for(const patch of [{outcome:'released'},{usage:{inputTokens:-1,outputTokens:1}},{usage:{inputTokens:1,outputTokens:2,extra:3}},{settlementToken:'wrong'},{ownerId:'x'}])assert.throws(()=>parseAiSettle({...settled,...patch}),{status:400});
});
test('AI endpoints require service trust, browser identity and strict payloads',async()=>{
 let calls=0;const ai={status:async()=>{calls++;return {enabled:true,wallet:{availableUnits:100000,frozenUnits:0,scale:1000000}}},reserve:async()=>{calls++;throw Object.assign(Error('sensitive'),{status:429})},settle:async()=>{calls++;return {outcome:'released'}}};
 const handle=createAiHandler({ai,origin,csrfSecret}),input=valid();
 for(const headers of [{origin:'https://evil.invalid'},{'x-dtab-client':'bad'},{'x-dtab-csrf':'bad'},{cookie:''}])assert.equal((await handle(request('/dtab/ai/status','GET',undefined,headers))).status,headers.cookie===''?401:403);
 assert.equal((await handle(request(AI_INTERNAL_PATHS.reserve,'POST',input))).status,403);
 assert.equal((await handle(request(AI_INTERNAL_PATHS.settle,'POST',{runId:input.runId,settlementToken:'a'.repeat(43),outcome:'released'}))).status,403);
 assert.equal(calls,0);
 assert.equal((await handle(request(AI_INTERNAL_PATHS.reserve,'POST',{...input,ownerId:'x'}),{serviceAuthenticated:true})).status,400);
 const status=await handle(request('/dtab/ai/status'));assert.equal(status.status,200);assert.equal((await status.json()).data.wallet.availableUnits,100000);
 const denied=await handle(request(AI_INTERNAL_PATHS.reserve,'POST',input),{serviceAuthenticated:true});assert.equal(denied.status,429);assert.ok(!(await denied.text()).includes('sensitive'));
 assert.equal((await handle(request(AI_INTERNAL_PATHS.settle,'POST',{runId:input.runId,owner:'fixture-owner',settlementToken:'a'.repeat(43),outcome:'released'},{cookie:'',origin:''}),{serviceAuthenticated:true})).status,200);
});
