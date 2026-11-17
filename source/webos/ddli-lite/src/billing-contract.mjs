export const POINT_SCALE=1000000;
export const POINTS_PER_YUAN=10;
export const billingFailure=(status,message='账单请求被拒绝')=>Object.assign(new Error(message),{status});
export function integer(value,{min=0,max=Number.MAX_SAFE_INTEGER}={}){
 if(!Number.isSafeInteger(value)||value<min||value>max)throw billingFailure(400,'无效整数');
 return value;
}
export function requestId(value){
 if(typeof value!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value))throw billingFailure(400,'无效请求编号');
 return value.toLowerCase();
}
export function rechargeUnits(amountMinor){
 const result=BigInt(integer(amountMinor))*100000n;
 if(result>BigInt(Number.MAX_SAFE_INTEGER))throw billingFailure(400,'金额超出范围');
 return Number(result);
}
export function aiCost(inputTokens,outputTokens,inputRate,outputRate){
 const numerator=BigInt(integer(inputTokens))*BigInt(integer(inputRate))+BigInt(integer(outputTokens))*BigInt(integer(outputRate));
 const result=(numerator+999999n)/1000000n;
 if(result>BigInt(Number.MAX_SAFE_INTEGER))throw billingFailure(400,'金额超出范围');
 return Number(result);
}
