export const AI_INTERNAL_PATHS=Object.freeze({reserve:'/internal/ai/reserve',settle:'/internal/ai/settle'});
export const AI_STATUS_PATH='/dtab/ai/status';
export const AI_MAX_ESTIMATED_TOKENS=100000;
export const aiFailure=status=>Object.assign(new Error('AI request rejected'),{status});
const fail=()=>{throw aiFailure(400)};
const only=(value,keys)=>{if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!keys.includes(key)))fail()};
const uuid=value=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const integer=(value,max)=>Number.isSafeInteger(value)&&value>=0&&value<=max;
export function parseAiReserve(input){
 only(input,['runId','conversationId','component','requestHash','estimatedTokens','model','maxCostUnits','extendedContext']);
 if(!uuid(input.runId)||!uuid(input.conversationId)||input.component!=='reader'||typeof input.requestHash!=='string'||!/^[a-f0-9]{64}$/.test(input.requestHash)||!integer(input.estimatedTokens,AI_MAX_ESTIMATED_TOKENS)||input.estimatedTokens<2048||!integer(input.maxCostUnits,Number.MAX_SAFE_INTEGER)||typeof input.model!=='string'||input.model.length<1||input.model.length>160||input.model.includes('\0'))fail();
 if(typeof input.extendedContext!=='boolean')fail();
 return {...input,runId:input.runId.toLowerCase(),conversationId:input.conversationId.toLowerCase()};
}
export function parseAiSettle(input){
 only(input,['runId','owner','settlementToken','outcome','usage']);
 if(!uuid(input.runId)||typeof input.owner!=='string'||!input.owner||input.owner.length>200||typeof input.settlementToken!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(input.settlementToken)||!['settled','released','uncertain'].includes(input.outcome))fail();
 if(input.outcome==='settled'){
  only(input.usage,['inputTokens','outputTokens']);
  if(!integer(input.usage.inputTokens,Number.MAX_SAFE_INTEGER)||!integer(input.usage.outputTokens,Number.MAX_SAFE_INTEGER)||!Number.isSafeInteger(input.usage.inputTokens+input.usage.outputTokens))fail();
 }else if(input.usage!==undefined)fail();
 return {...input,runId:input.runId.toLowerCase()};
}
