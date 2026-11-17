import {W as h} from '/chunks/vendor-vue-Nq1w0RH7.js';
import {u as useUserInfo} from '/chunks/stocksCache-Bg9B71aN.js';
import {externalIframeComponents} from '/__ddli/external-iframe-components.mjs';
import {appCenterCatalogState,loadAppCenterCatalog} from '/__ddli/app-center-catalog-store.mjs';
import {createGateController,readCookieSession} from '/__ddli/app-login-logic.mjs';

export default {
 name:'AiTabAppLoginGate',props:{row:Object,component:String},
 data(){return {gate:{kind:'loading'}};},
 computed:{identityHint(){return useUserInfo().value?._id||'';}},
 watch:{identityHint(){if(this.gate.kind!=='free')this.gate={kind:'loading'};this.controller?.refresh();},row(){this.gate={kind:'loading'};this.controller?.refresh();},component(){this.gate={kind:'loading'};this.controller?.refresh();}},
 mounted(){
  this.controller=createGateController({getApp:()=>({row:this.row,component:this.component}),external:externalIframeComponents,session:readCookieSession,
   loadCatalog:async()=>{await loadAppCenterCatalog({refresh:!appCenterCatalogState.loaded});return appCenterCatalogState.widgets;},update:value=>{this.gate=value;}});
  this.recheck=()=>this.controller.refresh();window.addEventListener('focus',this.recheck);this.timer=setInterval(this.recheck,2000);this.controller.start();
 },
 beforeUnmount(){clearInterval(this.timer);window.removeEventListener('focus',this.recheck);this.controller.stop();},
 methods:{async login(){try{const {default:open}=await import('/chunks/create_login-dQijezXJ.js');open('login');}catch{this.gate={kind:'error'};}}},
 render(){
  const gate=this.gate;
  if(gate.kind==='free'||gate.kind==='ready')return h('div',{class:'ddli-app-gate-content',key:gate.identity||'guest'},this.$slots.default?.());
  const app=gate.app||this.row||{}, name=app.name||'应用', icon=app.src||app.icon||(this.component==='gallery'?'/__ddli/app-icons/gallery.png':'');
  return h('div',{class:'ddli-app-gate'},[h('div',{class:'ddli-app-gate-card'},[
   icon?h('img',{class:'ddli-app-gate-icon',src:icon,alt:''}):h('div',{class:'ddli-app-gate-icon ddli-app-gate-letter'},name.slice(0,1)),
   h('h2',null,name),
   gate.kind==='guest'?[
    h('p',{class:'ddli-app-gate-desc'},'登录 AiTab 账号后即可使用，个人数据将同步到当前账号。'),
    h('button',{type:'button',onClick:this.login},'登录 / 注册')
   ]:gate.kind==='error'?[
    h('p',{class:'ddli-app-gate-desc ddli-app-gate-error',role:'alert'},'应用状态读取失败，请检查网络后重试。'),
    h('button',{type:'button',onClick:this.recheck},'重试')
   ]:h('span',{class:'ddli-app-gate-loading',role:'status'},'正在验证账号状态…')
  ])]);
 }
};
