import {createHash} from 'node:crypto';
import {dedicatedDesktopLayouts} from './itab-2331-native-apps.mjs';
import {nativeIconComponents} from './app-icons.mjs';

// Apply to the original desktop grid after the other main chunk adapters.
export function adaptItabDesktopLaunchers(bytes){
  let s=bytes.toString();
  const props=(item,active='true')=>`...DDLI_desktopLauncher(${item},${active})`;
  s=once(s,'onContextmenu:X(e=>Ie(e,t),["prevent","stop"]),onClick:e=>Ae(e,t),onMouseup:e=>we(e,t)}',
    `${props('t')},onContextmenu:X(e=>Ie(e,t),["prevent","stop"]),onClick:e=>Ae(e,t),onMouseup:e=>we(e,t)}`);
  s=once(s,'onContextmenu:X(e=>Ie(e,t.app),["prevent","stop"]),onClick:e=>Ae(e,t.app),onMouseup:e=>we(e,t.app)}',
    `${props('t.app','f.value==="still"||f.value==="pop"')},onContextmenu:X(e=>Ie(e,t.app),["prevent","stop"]),onClick:e=>Ae(e,t.app),onMouseup:e=>we(e,t.app)}`);
  s=once(s,'],42,Mt),Y("p",Kt','],16),Y("p",Kt');
  s=once(s,'],42,Ft),Y("p",Wt','],16),Y("p",Wt');
  const helper=`const DDLI_desktopDedicated=new Set(${JSON.stringify(dedicatedDesktopLayouts)}),DDLI_desktopIcons=new Set(${JSON.stringify(nativeIconComponents)});
function DDLI_desktopLauncher(item,active){
 const compact=!item.size||item.size==="mini"||item.size==="1x1";
 const launcher=item.type==="icon"||item.type==="text"||(item.type==="component"&&compact&&(DDLI_desktopIcons.has(item.component)||!DDLI_desktopDedicated.has(item.component)));
 if(!launcher||!active)return {};
 return {role:"button",tabindex:0,"aria-label":String(item.url||"").includes("itab://add")?"添加图标":item.config?.name||item.name||"打开应用",onKeydown:event=>{if(event.target!==event.currentTarget||event.repeat)return;if(event.key==="Enter"||event.key===" "){event.preventDefault();event.currentTarget.click()}}};
}
`;
  return Buffer.from(helper+s);
}
export const componentTransportModulePath='/chunks/subscription-DxsGWDR8.js';
const expected='19e31bd0ae2fbf1b8d35842d4471f66bae90dfd0ff85b3dd9e3a7a13517afeb7';
export const componentBarModulePath='/chunks/bar-79tjJJ6X.js';
export const componentContentModulePath='/chunks/Content-B_zHcnaO.js';
export const componentSettingsModulePath='/chunks/subscription-BlhkbPyB.js';
export function adaptItabComponentSettings(bytes){
  if(createHash('sha256').update(bytes).digest('hex')!=='ebad37bf10b1f3a984c097befae1fb8179c3d40106e7bc405f4ee6dc731e2945')throw Error('ITAB_COMPONENT_SETTINGS_CHANGED');
  let s=bytes.toString();
  s=once(s,'async function S(){w.value&&(P.value=(await l()).data)}',`async function S(){
    P.value=[];if(!w.value)return;
    try{const response=await __ddliBridge.component('/status');
      if(!w.value)return;
      const labels={'image-ocr':'图片OCR（中英文）','images-to-pdf':'图片转PDF','pdf-to-images':'PDF转图片','merge-pdf':'PDF合并','split-pdf':'PDF拆分','pdf-to-word':'PDF转Word（文字）','pdf-to-excel':'PDF转Excel（文字）','pdf-to-ppt':'PDF转PPT（页面图片）'};
      const available=Array.isArray(response.data?.operations)?response.data.operations:[];
      P.value=Object.entries(labels).filter(([key])=>available.includes(key)).map(([,name])=>({memberTypeName:name,availableTimes:'免费可用'}));
      if(!P.value.length)P.value=[{memberTypeName:'工具服务',availableTimes:'暂无已就绪能力'}];
    }catch{if(w.value)P.value=[{memberTypeName:'工具服务',availableTimes:'状态读取失败，请稍后重试'}]}
  }`);
  s=once(s,'"我的权益"','"AiTab 免费工具"');
  s=once(s,'_(e.availableTimes)+"/"+_(e.maxTimes)','_(e.availableTimes)');
  s=once(s,'(d(!0),u(c,null,j(P.value',
    'v("p",{class:"d-sub mt-2"},"第一版免费，无需购买。文件与转换历史仅保留15分钟，服务重启后清空，请及时下载。"),(d(!0),u(c,null,j(P.value');
  s=once(s,'登录后订阅更多功能','登录后查看 AiTab 免费工具状态');
  return Buffer.from('import {nativeBridge as __ddliBridge} from "/__ddli/native-bridge.mjs";\n'+s);
}
function once(source,before,after){
  if(source.split(before).length!==2)throw Error('ITAB_COMPONENT_SEAM_CHANGED');
  return source.replace(before,after);
}
export function adaptItabComponentBar(bytes){
  if(createHash('sha256').update(bytes).digest('hex')!=='18374fdc918f70b8c87b887f33c771e406104234111885ec1c69c99eaa9e8890')throw Error('ITAB_COMPONENT_BAR_CHANGED');
  let s=bytes.toString();
  s=once(s,'const ae=()=>{j.visible=!0,j.active=2}','const ae=event=>{window.__ddliSettingsTrigger=event?.currentTarget||document.activeElement;j.active=1;j.visible=!0}');
  s=once(s,'d("div",{onClick:ae,class:"subscription-more flex items-center mt-2"}','d("button",{type:"button",onClick:ae,class:"subscription-more flex items-center mt-2",style:{width:"100%",border:0,background:"transparent",color:"inherit",font:"inherit",cursor:"pointer",minHeight:"44px"}}');
  s=once(s,' 订阅中心 ',' 个人信息 ');
  s=once(s,'async function se(){if(!W.value)return;let e={membershipCode:N.type};const a=(await C(e)).data;K.value.subscribed=!!(null==a?void 0:a.id),K.value.subscribed&&(K.value.endTime=a.endTime),K.value.times=a.availableTimes,K.value.name=a.membershipName,K.value.usedTimes=a.maxTimes-a.availableTimes,K.value.maxTimes=a.maxTimes}',
    'async function se(){K.value.operations=[];if(!W.value)return;try{const a=(await C({membershipCode:N.type})).data;K.value={...K.value,subscribed:!1,name:"免费工具",operations:Array.isArray(a.operations)?a.operations:[]}}catch{K.value.operations=[]}}');
  s=once(s,'canUse:function(){return!(K.value.times<=0)}','canUse:function(){return W.value&&K.value.operations?.length>0}');
  s=once(s,'" 已使用 "+g(K.value.usedTimes)+"/"+g(K.value.maxTimes)','" 免费使用；文件与历史保留15分钟，重启即清空 "');
  s=once(s,'登录得免费次数','登录使用免费工具');
  s=once(s,'"立即购买"','"工具状态"');
  s=once(s,'"解锁更多"+g(K.value.name)+"次数"','"查看免费工具状态"');
  // Keep the native setting entry, but never open the upstream purchase dialog.
  if(s.split('X.value=!0').length!==6)throw Error('ITAB_COMPONENT_SEAM_CHANGED');
  s=s.split('X.value=!0').join('ae()');
  return Buffer.from(s);
}
export function adaptItabComponentContent(bytes){
  if(createHash('sha256').update(bytes).digest('hex')!=='d5a55e6b714ed3781528f2af9f20553d6256d75ace9a7ea2488fb49c4d857c0f')throw Error('ITAB_COMPONENT_CONTENT_CHANGED');
  let s=bytes.toString();
  s=once(s,'i.value._id?"phone"===t.checkType?','i.value._id?false?');
  s=once(s,'const e=await hl(t.id);','const e=await Promise.resolve().then(()=>hl(t.id)).catch(()=>({code:503}));');
  s=once(s,'e.data.postConversionAddress.split(".").pop()','(e.data.type===2?"txt":e.data.content?.split(".").pop()||"bin")');
  s=once(s,'(null==(l=e.postConversionAddress)?void 0:l.split(".").pop())||','e.content?.split(".").pop()||');
  s=once(s,'仅保留近30天数据','仅保留15分钟；服务重启后清空，请及时下载');
  s=once(s,'P(H,{value:1,label:"布局优先"}),P(H,{value:2,label:"编辑优先"})','P(H,{value:1,label:"文字提取（不还原版式）"})');
  s=once(s,'subtitle:e.subtitle||"将你的"+e.name.replace(" 转 ","转换为")',
    'subtitle:e.subtitle||(!e.toPdf&&["word","excel"].includes(e.type)?"提取文字内容，不还原原版式或表格；扫描件暂不支持OCR":!e.toPdf&&e.type==="ppt"?"每页生成幻灯片图片，不是可编辑文字":"将你的"+e.name.replace(" 转 ","转换为"))');
  if(s.split('l>50').length!==6||s.split('50MB').length!==12)throw Error('ITAB_COMPONENT_SEAM_CHANGED');
  s=s.split('l>50').join('l>15').split('50MB').join('15MiB');
  if(s.split('请开通会员解锁更多次数').length!==7)throw Error('ITAB_COMPONENT_SEAM_CHANGED');
  s=s.split('请开通会员解锁更多次数').join('请先登录，并确认工具服务已就绪');
  return Buffer.from(s);
}
const routes={
  '/api/member/getMemberInfo':'/subscriptions',
  '/api/membership-subscription/getCurrentSubscriptionInfo':'/status',
  '/api/membership-plan/getMemberShipList':'/subscriptions',
  '/api/payment-order/api/status':'/orders',
  '/api/payment-order/getCurrentUserOrder':'/orders',
  '/api/file/uploadFile':'/uploadFile','/api/file/downloadFile':'/downloadFile',
  '/api/doc-conversion-records/getPage':'/records/getPage',
  '/api/doc-conversion-records/delete':'/records/delete',
  ...Object.fromEntries(['pdfConversion','pdfConversionImage','imageToPdfConversion','wordConversion','excelConversion','pptConversion','mergeMorePdf','splitPdf','pdfEncrypt','pdfDecrypt','getCovertStatus'].map(n=>['/api/pdfbox/'+n,'/pdf/'+n])),
  '/api/ocr-tool/ocrImage':'/pdf/ocrImage',
};
export function adaptItabComponentTransport(bytes) {
  if(createHash('sha256').update(bytes).digest('hex')!==expected)throw Error('ITAB_COMPONENT_TRANSPORT_CHANGED');
  return Buffer.from(`import {nativeBridge} from '/__ddli/native-bridge.mjs';
const routes=${JSON.stringify(routes)};
async function transport(config){
  const route=Object.hasOwn(routes,config.url)?routes[config.url]:null;
  if(!route)throw Error('此接口未开放；本站第一版免费，不提供购买或支付');
  let body=config.data;
  const multipart=Object.entries(config.headers||{}).some(([key,value])=>key.toLowerCase()==='content-type'&&String(value).toLowerCase().startsWith('multipart/form-data'));
  if(multipart&&!(body instanceof FormData)){
    const form=new FormData();
    for(const [key,value]of Object.entries(body||{}))if(value!==undefined&&value!==null)
      for(const item of Array.isArray(value)?value:[value])form.append(key,item);
    body=form;
  }
  return nativeBridge.component(route,{method:(config.method||'GET').toUpperCase(),body,params:route==='/orders'?{}:config.params});
}
const m=Object.assign(transport,{
  get:(url,config={})=>transport({...config,url,method:'GET'}),
  post:(url,data,config={})=>transport({...config,url,data,method:'POST'}),
  delete:(url,config={})=>transport({...config,url,method:'DELETE'}),
});
const unavailable=()=>Promise.reject(Error('本站第一版免费，不提供购买或支付'));
const f=params=>m.get('/api/membership-subscription/getCurrentSubscriptionInfo',{params});
const g=membershipCode=>m.get('/api/membership-plan/getMemberShipList',{params:{membershipCode}});
const b=orderNo=>m.get('/api/payment-order/api/status',{params:{orderNo}});
const h=params=>m.get('/api/payment-order/getCurrentUserOrder',{params});
const l=()=>m.get('/api/member/getMemberInfo');
export{f as a,unavailable as b,b as c,unavailable as d,h as e,l as f,g,m,unavailable as p};
`);
}
