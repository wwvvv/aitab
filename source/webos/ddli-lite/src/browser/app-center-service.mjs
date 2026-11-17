import {identityGuard} from './identity-guard.mjs';

async function json(path, options={}) {
  const response=await fetch(path,{credentials:'same-origin',cache:'no-store',...options});
  const body=await response.json();
  if(!response.ok||body.code!==200)throw Object.assign(new Error(body.msg||'应用中心请求失败'),{status:response.status});
  return body.data;
}
export const loadAppCenterStats=()=>json('/dtab/app-center/stats');
export const reportAppCenterAdd=key=>json('/dtab/app-center/adds',{method:'POST',headers:{'Content-Type':'application/json','X-Dtab-Client':'newtab-v1'},body:JSON.stringify({key})});
export async function rateAppCenterApp(key,rating){
  const session=await json('/dtab/auth/session');
  return json('/dtab/app-center/rating',{method:'PUT',headers:{'Content-Type':'application/json','X-Dtab-Client':'newtab-v1','X-Dtab-CSRF':session.csrfToken},body:JSON.stringify({key,rating})});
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
export function ensureWidgetPreviewStyles(){
  const href='/assets/widget-icon-item-Qu36cq7q.css';
  if(document.querySelector('link[data-ddli-widget-preview]'))return;
  const link=document.createElement('link');link.rel='stylesheet';link.href=href;link.dataset.ddliWidgetPreview='';document.head.append(link);
}
