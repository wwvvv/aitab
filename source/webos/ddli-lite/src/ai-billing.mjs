import {createHmac,timingSafeEqual} from 'node:crypto';

// The service transport is authenticated separately. This capability also binds
// settlement to the reserved owner/run after a browser session has expired.
export function createAiBilling({billing,model,secret}){
 if(typeof secret!=='string'||secret.length<32)throw Error('AI billing secret required');
 const capability=(id,owner)=>createHmac('sha256',secret).update(JSON.stringify(['ai-wallet-v1',id,owner])).digest('base64url');
 return {
  async status(token){return billing.aiStatus(token,{model});},
  async reserve(token,input){
   const run=await billing.reserveAi(token,{requestId:input.runId,appId:input.component,model:input.model,requestHash:input.requestHash,inputTokenLimit:input.estimatedTokens-2048,outputTokenLimit:2048,maxCostUnits:input.maxCostUnits,extendedContext:input.extendedContext});
   return {...run,runId:run.id,settlementToken:capability(run.id,run.owner)};
  },
  async settle(input){
   const expected=Buffer.from(capability(input.runId,input.owner)),actual=Buffer.from(input.settlementToken);
   if(expected.length!==actual.length||!timingSafeEqual(expected,actual))throw Object.assign(Error('Invalid AI settlement capability'),{status:403});
   return billing.settleAi({id:input.runId,owner:input.owner},input.outcome,input.usage);
  },
 };
}
