import {createHash} from 'node:crypto';
export const accountModulePath='/chunks/account-5-zCwDl6.js';
export const backupModulePath='/chunks/backup-BCGNMKgB.js';
function replaceOnce(source,before,after){if(source.split(before).length!==2)throw Error('ITAB_ACCOUNT_SEAM_CHANGED');return source.replace(before,after);}
export function adaptItabAccountModule(bytes){
 if(createHash('sha256').update(bytes).digest('hex')!=='c787881ea40e1c5256b9fbca1386a7bf95485823c11c080fd5c809886728ce57')throw Error('ITAB_ACCOUNT_MODULE_CHANGED');
 return Buffer.from(`import {y as M} from '/chunks/vendor-vue-Nq1w0RH7.js';
import {u as useUser} from '/chunks/stocksCache-Bg9B71aN.js';
import {L as messageBox,e as ElButton,a as ElInput} from '/chunks/vendor-element-plus-n6HoeMX0.js';
import {D as AccountTabs} from '/chunks/d-tabs-x-CSsMOzdF.js';
import {createWalletComponent as ddliCreateWallet} from '/__ddli/account-wallet.mjs';
import {createProfileComponent} from '/__ddli/account-profile.mjs';
import {nativeBridge as ddliBridge} from '/__ddli/native-bridge.mjs';
const Profile=createProfileComponent(M,ElButton,ElInput),Wallet=ddliCreateWallet(M);
const accountSections=[{id:'account',name:'账号资料'},{id:'wallet',name:'钱包与权益'}];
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
    M(AccountTabs,{class:'ddli-account-tabs',modelValue:this.section,data:accountSections,'onUpdate:modelValue':value=>{this.section=value},'aria-label':'个人信息分区'},{row:({row})=>M(ElButton,{text:true,'aria-pressed':this.section===row.id,class:'ddli-account-tab'},()=>row.name)}),
    M('section',{'aria-label':'账号资料',style:{display:this.section==='account'?'':'none'}},[
     M(Profile,{identity:this.user._id,onUpdated:user=>{Object.assign(this.user,user,{_id:user.userId})}}),
     M('div',{class:'ddli-account-logout'},[M(ElButton,{text:true,type:'danger',disabled:this.loggingOut,onClick:this.logout},()=>this.loggingOut?'正在保存…':'退出登录')])
    ]),
    M('section',{'aria-label':'钱包与权益',style:{display:this.section==='wallet'?'':'none'}},[M(Wallet,{identity:this.user._id}),M(ddliTools,{identity:this.user._id})])
   ]):M('section',{class:'setting-panel ddli-settings-card'},[
    M('h3',{class:'ddli-settings-card-title'},'未登录'),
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
 source=replaceOnce(source,'"上次备份时间："+V(w(m)(n.value,"YYYY年MM月DD日 HH:mm:ss"))','"上次备份时间："+(n.value?V(w(m)(n.value,"YYYY年MM月DD日 HH:mm:ss")):"暂无")');
 source=replaceOnce(source,'__name:"backup",setup(a){const t=O()','__name:"backup",setup(a){const ddliUser=ddliUseUser(),t=O()');
 source=replaceOnce(source,'backupVisible:!1,exportVisible:!1,exportCheck:','backupVisible:!1,exportVisible:!1,recoveryVisible:!1,exportCheck:');
 const panelBegin=source.indexOf('x("p",{class:"setting-panel lh24 my-5",onClick:a[0]||(a[0]=e=>E("async"))}');
 const panelEnd=source.indexOf('w(A).backupVisible?',panelBegin);
 if(panelBegin<0||panelEnd<panelBegin)throw Error('ITAB_BACKUP_PANEL_SEAM_CHANGED');
 source=source.slice(0,panelBegin)+`
 x("div",{class:"setting-panel ddli-settings-card ddli-settings-row-card"},[x("h3",{class:"ddli-settings-card-title"},"桌面同步"),
  x("button",{type:"button",class:"ddli-settings-action ddli-settings-primary",onClick:a[0]||(a[0]=()=>{if(!U.get("token"))return E("async");ddliConfirm.confirm("云端数据将覆盖本机对应内容。","从云端同步",{type:"warning",confirmButtonText:"同步",cancelButtonText:"取消"}).then(()=>E("async"),()=>{})})},"从云端同步")]),
 x("div",{class:"setting-panel ddli-settings-card"},[x("h3",{class:"ddli-settings-card-title"},"恢复点"),x("div",{class:"ddli-settings-actions"},[
  x("button",{type:"button",class:"ddli-settings-action",onClick:a[1]||(a[1]=()=>E("backup"))},"保存恢复点"),
  x("button",{type:"button",class:"ddli-settings-action",onClick:Y},"查看恢复点"),
  w(ddliUser)._id?(g(),M("button",{key:0,type:"button",class:"ddli-settings-action","aria-expanded":w(A).recoveryVisible,onClick:()=>w(A).recoveryVisible=!w(A).recoveryVisible},"登录前本机副本",8,["aria-expanded"])):D("",!0)])]),
 w(ddliUser)._id&&w(A).recoveryVisible?(g(),y(ddliRecovery,{key:"login-recovery",identity:w(ddliUser)._id},null,8,["identity"])):D("",!0),
 x("div",{class:"setting-panel ddli-settings-card"},[x("h3",{class:"ddli-settings-card-title"},"备份文件"),x("div",{class:"ddli-settings-actions"},[
  x("button",{type:"button",class:"ddli-settings-action",onClick:a[2]||(a[2]=()=>w(A).exportVisible=!0)},"导出文件"),
  T(w(i),{action:"/","show-file-list":!1,multiple:!1,"auto-upload":!1,"on-change":R,class:"backup-import"},{default:h(()=>[x("span",{class:"ddli-settings-action"},"导入文件")]),_:1})])]),`+source.slice(panelEnd);
 return Buffer.from(`import {y as ddliH} from '/chunks/vendor-vue-Nq1w0RH7.js';\nimport {u as ddliUseUser} from '/chunks/stocksCache-Bg9B71aN.js';\nimport {L as ddliConfirm} from '/chunks/vendor-element-plus-n6HoeMX0.js';\nimport {createLoginRecoveryComponent} from '/__ddli/login-selection.mjs';\nimport {listHistory as ddliListHistory,createHistoryPoint as ddliCreateHistory,restoreHistoryPoint as ddliRestoreHistory,historyError as ddliHistoryError,listLocalHistory as ddliListLocalHistory,restoreLocalHistory as ddliRestoreLocalHistory,deleteLocalHistory as ddliDeleteLocalHistory} from '/__ddli/history-ui.mjs';\nconst ddliRecovery=createLoginRecoveryComponent(ddliH);\n`+source);
}
