import {createHash} from 'node:crypto';
export const accountModulePath='/chunks/account-5-zCwDl6.js';
export const backupModulePath='/chunks/backup-BCGNMKgB.js';
function replaceOnce(source,before,after){if(source.split(before).length!==2)throw Error('ITAB_ACCOUNT_SEAM_CHANGED');return source.replace(before,after);}
export function adaptItabAccountModule(bytes){
 if(createHash('sha256').update(bytes).digest('hex')!=='c787881ea40e1c5256b9fbca1386a7bf95485823c11c080fd5c809886728ce57')throw Error('ITAB_ACCOUNT_MODULE_CHANGED');
 return Buffer.from(`import {y as M,az as defineAsyncComponent} from '/chunks/vendor-vue-Nq1w0RH7.js';
import {u as useUser} from '/chunks/stocksCache-Bg9B71aN.js';
import {L as messageBox,e as ElButton} from '/chunks/vendor-element-plus-n6HoeMX0.js';
import {D as AccountTabs} from '/chunks/d-tabs-x-CSsMOzdF.js';
import {createWalletComponent as ddliCreateWallet} from '/__ddli/account-wallet.mjs';
import {createProfileComponent} from '/__ddli/account-profile.mjs';
import {createLoginRecoveryComponent} from '/__ddli/login-selection.mjs';
import {nativeBridge as ddliBridge} from '/__ddli/native-bridge.mjs';
const Profile=createProfileComponent(M),Wallet=ddliCreateWallet(M),Recovery=createLoginRecoveryComponent(M);
const Backup=defineAsyncComponent(()=>import('${backupModulePath}'));
const accountSections=[{id:'account',name:'账户与安全'},{id:'sync',name:'同步与备份'},{id:'wallet',name:'钱包与权益'}];
const ddliTools={
 props:{identity:String},
 data(){return {state:'loading',operations:[],retentionSeconds:0,generation:0}},
 mounted(){this.refresh()},
 beforeUnmount(){this.generation++},
 watch:{identity(){this.refresh()}},
 methods:{
  async refresh(){
   const generation=++this.generation,identity=this.identity;
   this.state='loading';this.operations=[];this.retentionSeconds=0;
   try{
    const response=await ddliBridge.component('/status');
    if(generation!==this.generation||identity!==this.identity)return;
    this.operations=Array.isArray(response.data?.operations)?response.data.operations:[];
    this.retentionSeconds=response.data?.limits?.retentionSeconds||0;
    this.state='ready';
   }catch{
    if(generation===this.generation&&identity===this.identity)this.state='error';
   }
  }
 },
 render(){
  const labels={'image-ocr':'图片 OCR','images-to-pdf':'图片转 PDF','pdf-to-images':'PDF 转图片','merge-pdf':'PDF 合并','split-pdf':'PDF 拆分','pdf-to-word':'PDF 转 Word（文字）','pdf-to-excel':'PDF 转 Excel（文字）','pdf-to-ppt':'PDF 转 PPT（页面图片）'};
  const available=Object.entries(labels).filter(([key])=>this.operations.includes(key)).map(([,name])=>name);
  return M('section',{class:'setting-panel lh24 mt-5 ddli-account-section'},[
   M('div',{class:'d-main ddli-settings-card-title'},'免费工具'),
   M('p',{class:'d-sub ddli-settings-card-desc',role:'status'},this.state==='loading'?'正在读取状态…':this.state==='error'?'状态读取失败':available.length?available.join('、'):'暂未启用'),
   this.state==='ready'&&this.retentionSeconds>0?M('p',{class:'d-sub ddli-settings-card-desc'},'文件及历史保留 '+Math.ceil(this.retentionSeconds/60)+' 分钟。'):null,
   this.state==='error'?M('div',{class:'ddli-settings-actions'},[M('button',{type:'button',class:'ddli-settings-action',onClick:this.refresh},'重试')]):null
  ]);
 }
};
export default {
 setup(){return {user:useUser()}},
 data(){return {loggingOut:false,error:'',section:'account'}},
 watch:{'user._id'(){this.section='account'}},
 methods:{
  async login(){try{const module=await import('/chunks/create_login-dQijezXJ.js');module.default('login')}catch{this.error='登录窗口加载失败，请重试'}},
  async logout(){
   if(this.loggingOut)return;
   try{await messageBox.confirm('退出后清除本机个人缓存，服务端数据保留。','退出登录',{confirmButtonText:'退出登录',cancelButtonText:'取消',type:'warning'})}catch{return}
   this.loggingOut=true;this.error='';
   try{const {logoutWithPendingSaves}=await import('/__ddli/history-ui.mjs');await logoutWithPendingSaves();location.reload()}
   catch(error){this.error=error.message||'退出未完成，请重试';this.loggingOut=false}
  },
 },
 render(){
  const signed=!!this.user?._id;
  return M('div',{class:'account-card'},[
   this.error?M('p',{role:'alert',class:'ddli-settings-card-desc'},this.error):null,
   signed?M('div',null,[
    M(AccountTabs,{modelValue:this.section,data:accountSections,'onUpdate:modelValue':value=>{this.section=value},'aria-label':'账户分区',style:{marginBottom:'16px'}},{row:({row})=>M(ElButton,{link:true,type:this.section===row.id?'primary':'default','aria-pressed':this.section===row.id,style:{minHeight:'44px',whiteSpace:'normal',maxWidth:'100%'}},()=>row.name)}),
    M('section',{'aria-label':'账户与安全',style:{display:this.section==='account'?'':'none'}},[
    M(Profile,{identity:this.user._id,onUpdated:user=>{Object.assign(this.user,user,{_id:user.userId})}}),
    M('section',{class:'setting-panel ddli-settings-row-card'},[
     M('div',{class:'ddli-settings-row-copy'},[M('h3',{class:'ddli-settings-card-title'},'退出当前账号')]),
     M('button',{type:'button',class:'ddli-settings-action ddli-settings-danger',disabled:this.loggingOut,onClick:this.logout},this.loggingOut?'正在保存…':'退出登录')
    ])]),
    M('section',{'aria-label':'同步与备份',style:{display:this.section==='sync'?'':'none'}},[M(Backup),M(Recovery,{identity:this.user._id})]),
    M('section',{'aria-label':'钱包与权益',style:{display:this.section==='wallet'?'':'none'}},[M(Wallet,{identity:this.user._id}),M(ddliTools,{identity:this.user._id})])
   ]):M('section',{class:'setting-panel ddli-settings-card'},[
    M('h3',{class:'ddli-settings-card-title'},'未登录'),
    M('p',{class:'ddli-settings-card-desc'},'登录后同步桌面、管理个人资料与恢复点。'),
    M('button',{type:'button',class:'ddli-settings-action ddli-settings-primary',onClick:this.login},'登录 / 注册')
   ])
  ]);
 }
};
`);
}
export function adaptItabBackupModule(bytes){
 if(createHash('sha256').update(bytes).digest('hex')!=='7968a0424c70a87b81644f506e8895d53f222afd6b1750cb54e67ecb9592644d')throw Error('ITAB_BACKUP_MODULE_CHANGED');
 let source=bytes.toString();
 // A manual point must exist even when ordinary sync has no changed modules.
 source=replaceOnce(source,'const s=l.service({lock:!0,text:"数据同步中",background:"rgba(0, 0, 0, 0.7)"});setTimeout(()=>{s.close()},500),"backup"==a?_(null,100,"manua"):p(','if("backup"===a)return ddliCreateHistory().catch(ddliHistoryError);const s=l.service({lock:!0,text:"数据同步中",background:"rgba(0, 0, 0, 0.7)"});setTimeout(()=>{s.close()},500),p(');
 source=replaceOnce(source,'import{SAVE_CONFIG as _}from"./save_config-C9LmUyD5.js";','');
 const begin=source.indexOf('function p(){v()'),end=source.indexOf('return p(),b(),(e,l)=>',begin);
 if(begin<0||end<begin)throw Error('ITAB_HISTORY_SEAM_CHANGED');
 source=source.slice(0,begin)+`async function ddliReadHistory(){const data=await ddliListHistory();i.value=data.snapshots.map(row=>({...row,_id:row.snapshotId,createTime:row.createdAt}));n.value=i.value[0]?.createTime??null;}
 async function p(){if(!v()||u.value)return;u.value=true;try{await ddliReadHistory()}catch(error){await ddliHistoryError(error)}finally{u.value=false}}
 async function b(){try{r.value=(await ddliListLocalHistory()).map(row=>({...row,ct:row.timestamp}))}catch(error){await ddliHistoryError(error)}}
 function v(){return!!U.get("token")}
 function P(){return t.alert("本站自动保留最近10个云端恢复点。","历史保留规则")}
 async function L(id){if(u.value)return;u.value=true;try{await ddliRestoreHistory(id)}catch(error){await ddliHistoryError(error)}finally{u.value=false}}
 async function ddliCreate(){if(u.value)return;u.value=true;try{await ddliCreateHistory();await ddliReadHistory()}catch(error){await ddliHistoryError(error)}finally{u.value=false}}
 `+source.slice(end);
 source=replaceOnce(source,'t.confirm("将本地数据备份到云端?","备份数据",{center:!0,type:"warning"}).then(()=>{_(null,100,"manua"),setTimeout(()=>{p()},200)})','void ddliCreate()');
 source=replaceOnce(source,'x("span",{onClick:l[0]||(l[0]=e=>{void ddliCreate()}),class:"d-pointer d-main"},[x("i",Z,[T(w(X))]),l[2]||(l[2]=C("立即备份 "))])','x("button",{type:"button",disabled:u.value,"aria-busy":u.value,onClick:l[0]||(l[0]=e=>{void ddliCreate()}),class:"ddli-settings-action ddli-settings-action-sm ddli-settings-primary",style:{opacity:u.value?0.5:1,cursor:u.value?"wait":"pointer"}},[x("i",Z,[T(w(X))]),l[2]||(l[2]=C("立即备份 "))],12,["disabled","aria-busy"])');
 source=replaceOnce(source,'x("span",{class:"d-main d-pointer d-hover",onClick:a=>L(e._id)},[x("i",le,[T(w(z))]),l[4]||(l[4]=C("从此节点恢复 "))],8,te)','x("button",{type:"button",disabled:u.value,"aria-busy":u.value,class:"ddli-settings-action ddli-settings-action-sm",onClick:a=>L(e._id),style:{opacity:u.value?0.5:1,cursor:u.value?"wait":"pointer"}},[x("i",le,[T(w(z))]),l[4]||(l[4]=C("从此节点恢复 "))],12,["onClick","disabled","aria-busy"])');
 source=replaceOnce(source,'data:[{name:"云端历史备份",id:"cloud"},{name:"本机历史备份",id:"local"}]','data:[{name:"云端恢复点",id:"cloud"},{name:"本机历史",id:"local"}]');
 source=replaceOnce(source,'onClick:a=>{return s=e.ct,void t.confirm("此操作将会覆盖本地数据, 是否继续?","恢复数据",{center:!0,type:"warning"}).then(()=>{let e=r.value.find(e=>e.ct===s);f(E(e.data)),o({showClose:!0,message:"恢复成功",type:"success"})});var s}','onClick:()=>ddliRestoreLocalHistory(e.id).catch(ddliHistoryError)');
 source=replaceOnce(source,'onClick:a=>{return s=e.ct,void t.confirm("此操作将会删除本地历史备份数据, 是否继续?","删除数据",{center:!0,type:"warning"}).then(()=>{let e=r.value.findIndex(e=>e.ct===s);r.value.splice(e,1),S.set("configHistory",E(r.value))});var s}','onClick:()=>ddliDeleteLocalHistory(e.id).then(b).catch(ddliHistoryError)');
 source=replaceOnce(source,'x("i",{onClick:a=>P(e._id),title:"删除当前备份",class:"ml5 d-icon f16 d-pointer d-hover",style:{"vertical-align":"-3px"}},[T(w($))],8,oe)','D("",!0)');
 source=source.replace('我们为您保留云端和本机各5个备份节点，云端历史备份需要登录后手动备份','自动保留10个云端恢复点，本机保留当前及最近20个历史节点').replace('数据修复请联系开发者微信：xdlumia','恢复后会同步至云端，恢复前会保存当前内容').replace('云端历史备份节点','云端恢复点');
 source=source.replaceAll('立即备份','保存恢复点');
 source=replaceOnce(source,'x("p",{class:"setting-panel lh24 my-5",onClick:a[0]||(a[0]=e=>E("async"))},a[7]||(a[7]=[x("a",{class:"link"},"同步到本地",-1)])),w(t).itabAsyncTime?(g(),M("h2",fe," 上次备份: "+V(w(m)(w(t).itabAsyncTime.baseConfig,"YYYY-MM-DD HH:mm:ss")),1)):D("",!0),x("div",be,[x("p",{onClick:a[1]||(a[1]=e=>E("backup"))},a[8]||(a[8]=[x("a",{class:"link"},"保存恢复点",-1)])),x("p",{onClick:Y},a[9]||(a[9]=[x("a",{class:"link"},"恢复历史数据",-1)]))]),a[14]||(a[14]=x("br",null,null,-1)),x("div",ve,[x("p",{onClick:a[2]||(a[2]=e=>w(A).exportVisible=!0)},a[10]||(a[10]=[x("a",{class:"link"},"导出本地数据",-1)])),T(w(i),{action:"/","show-file-list":!1,multiple:!1,"auto-upload":!1,"on-change":R,class:"backup-import"},{default:h(()=>a[11]||(a[11]=[x("a",{class:"link"},"导入备份数据",-1)])),_:1,__:[11]})])','x("div",{class:"setting-panel ddli-settings-card"},[x("h3",{class:"ddli-settings-card-title"},"即时同步"),x("p",{class:"ddli-settings-card-desc"},w(t).itabAsyncTime?"服务端桌面版本："+V(w(t).ddliDesktopRevision??"未读取"):"登录后可将服务端桌面状态同步到本机。"),x("div",{class:"ddli-settings-actions"},[x("button",{type:"button",class:"ddli-settings-action",onClick:a[0]||(a[0]=e=>E("async"))},"同步到本地")])]),x("div",{class:"setting-panel ddli-settings-card"},[x("h3",{class:"ddli-settings-card-title"},"服务端恢复点"),x("p",{class:"ddli-settings-card-desc"},"手工保存桌面、便签和待办恢复点，每账号保留最近 5 个。"),x("div",{class:"ddli-settings-actions"},[x("button",{type:"button",class:"ddli-settings-action ddli-settings-primary",onClick:a[1]||(a[1]=e=>E("backup"))},"保存恢复点"),x("button",{type:"button",class:"ddli-settings-action",onClick:Y},"查看恢复点")])]),x("div",{class:"setting-panel ddli-settings-card"},[x("h3",{class:"ddli-settings-card-title"},"文件备份"),x("p",{class:"ddli-settings-card-desc"},"导出本地 .itabdata 备份文件，或从备份文件导入恢复。"),x("div",{class:"ddli-settings-actions"},[x("button",{type:"button",class:"ddli-settings-action",onClick:a[2]||(a[2]=e=>w(A).exportVisible=!0)},"导出文件"),T(w(i),{action:"/","show-file-list":!1,multiple:!1,"auto-upload":!1,"on-change":R,class:"backup-import"},{default:h(()=>[x("span",{class:"ddli-settings-action"},"导入文件")]),_:1})])])');
 source=replaceOnce(source,'"上次备份时间："+V(w(m)(n.value,"YYYY年MM月DD日 HH:mm:ss"))','"上次备份时间："+(n.value?V(w(m)(n.value,"YYYY年MM月DD日 HH:mm:ss")):"暂无")');
 source=source.replace('手工保存桌面、便签和待办恢复点，每账号保留最近 5 个。','修改后自动同步，云端保留10个恢复点，本机保留当前及20个历史节点。');
 return Buffer.from(`import {listHistory as ddliListHistory,createHistoryPoint as ddliCreateHistory,restoreHistoryPoint as ddliRestoreHistory,historyError as ddliHistoryError,listLocalHistory as ddliListLocalHistory,restoreLocalHistory as ddliRestoreLocalHistory,deleteLocalHistory as ddliDeleteLocalHistory} from '/__ddli/history-ui.mjs';\n`+source);
}
