import {identityGuard} from './identity-guard.mjs';

async function billingSession(){
  const session=await json('/dtab/auth/session',{headers:{'X-Dtab-Client':'newtab-v1'}});
  if(!session?.authenticated||!session.user?.userId||!session.csrfToken)throw Object.assign(new Error('请先登录'),{status:401});
  identityGuard.check(session.user);
  return session;
}
async function billingRequest(path,body){
  const session=await billingSession(),headers={'X-Dtab-Client':'newtab-v1','X-Dtab-CSRF':session.csrfToken};
  if(body)headers['Content-Type']='application/json';
  const result=await json('/dtab/billing/'+path,{method:body?'POST':'GET',headers,...(body?{body:JSON.stringify(body)}:{})});
  const after=await billingSession();
  if(after.user.userId!==session.user.userId||after.csrfToken!==session.csrfToken)throw Object.assign(new Error('登录状态已变化，请重新打开应用中心'),{status:401});
  return result;
}
async function billingSession(){
  const session=await json('/dtab/auth/session',{headers:{'X-Dtab-Client':'newtab-v1'}});
  if(!session?.authenticated||!session.user?.userId||!session.csrfToken)throw Object.assign(new Error('请先登录'),{status:401});
  identityGuard.check(session.user);
  return session;
}
async function billingRequest(path,body){
  const session=await billingSession(),headers={'X-Dtab-Client':'newtab-v1','X-Dtab-CSRF':session.csrfToken};
  if(body)headers['Content-Type']='application/json';
  const result=await json('/dtab/billing/'+path,{method:body?'POST':'GET',headers,...(body?{body:JSON.stringify(body)}:{})});
  const after=await billingSession();
  if(after.user.userId!==session.user.userId||after.csrfToken!==session.csrfToken)throw Object.assign(new Error('登录状态已变化，请重新打开应用中心'),{status:401});
  return result;
}
export const loadAppCenterProducts=appId=>billingRequest('products?appId='+encodeURIComponent(appId));
export const loadAppCenterWallet=()=>billingRequest('wallet');
export const purchaseAppCenterProduct=(product,requestId)=>billingRequest('purchases',{requestId,productId:product.id,version:product.version});