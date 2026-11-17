import {createHash} from 'node:crypto';
export const accountModulePath='/chunks/account-5-zCwDl6.js';
export const backupModulePath='/chunks/backup-BCGNMKgB.js';
function replaceOnce(source,before,after){if(source.split(before).length!==2)throw Error('ITAB_ACCOUNT_SEAM_CHANGED');return source.replace(before,after);}
export function adaptItabAccountModule(bytes){
 if(createHash('sha256').update(bytes).digest('hex')!=='c787881ea40e1c5256b9fbca1386a7bf95485823c11c080fd5c809886728ce57')throw Error('ITAB_ACCOUNT_MODULE_CHANGED');
 let source=bytes.toString();
 const start=source.indexOf('b("li",dl,[',source.indexOf('zl=ve(')),end=source.indexOf('])}}},[["__scopeId","data-v-c15825e1"]])',start);
 if(start<0||end<start)throw Error('ITAB_ACCOUNT_ROWS_CHANGED');
 // Retain native row classes and rendering. No upstream credential/profile editors.
 source=source.slice(0,start)+'b("li",ml,[z(" 用户名： "),b("p",vl,F(a.value.username),1)]),b("li",xl,[z(" 密码： "),b("p",null,"已设置；需要重置请联系管理员")])'+source.slice(end);
 source=replaceOnce(source,'M(c,{modelValue:r.value,"onUpdate:modelValue":e=>{r.value=e}},()=>M("span","清除本地数据"))','M("p","退出后会清除本机个人缓存，服务端数据保留。")');
 source=replaceOnce(source,'r.value&&y("icon"),g()','g()');
 source=replaceOnce(source,'p.confirm("","退出登录？",{center:!0,type:"warning",','p.confirm("","退出登录？",{center:!0,type:"warning",confirmButtonText:"退出登录",cancelButtonText:"取消",');
 source=replaceOnce(source,'退出登录将会失去数据备份、多端同步等功能, 是否继续?','退出当前账号？重新登录后可继续使用已保存的数据。');
 return Buffer.from(source);
}
export function adaptItabBackupModule(bytes){
 if(createHash('sha256').update(bytes).digest('hex')!=='7968a0424c70a87b81644f506e8895d53f222afd6b1750cb54e67ecb9592644d')throw Error('ITAB_BACKUP_MODULE_CHANGED');
 let source=bytes.toString();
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
 source=replaceOnce(source,'x("span",{onClick:l[0]||(l[0]=e=>{void ddliCreate()}),class:"d-pointer d-main"},[x("i",Z,[T(w(X))]),l[2]||(l[2]=C("立即备份 "))])','x("button",{type:"button",disabled:u.value,"aria-busy":u.value,onClick:l[0]||(l[0]=e=>{void ddliCreate()}),class:"d-pointer d-main",style:{background:"none",border:0,padding:0,font:"inherit",opacity:u.value?0.5:1,cursor:u.value?"wait":"pointer"}},[x("i",Z,[T(w(X))]),l[2]||(l[2]=C("立即备份 "))],12,["disabled","aria-busy"])');
  source=replaceOnce(source,'x("span",{class:"d-main d-pointer d-hover",onClick:a=>L(e._id)},[x("i",le,[T(w(z))]),l[4]||(l[4]=C("从此节点恢复 "))],8,te)','x("button",{type:"button",disabled:u.value,"aria-busy":u.value,class:"d-main d-pointer d-hover",onClick:a=>L(e._id),style:{background:"none",border:0,padding:0,font:"inherit",opacity:u.value?0.5:1,cursor:u.value?"wait":"pointer"}},[x("i",le,[T(w(z))]),l[4]||(l[4]=C("从此节点恢复 "))],12,["onClick","disabled","aria-busy"])');
  source=replaceOnce(source,'data:[{name:"云端历史备份",id:"cloud"},{name:"本机历史备份",id:"local"}]','data:[{name:"DDLI 历史恢复点",id:"cloud"}]');
 source=replaceOnce(source,'x("i",{onClick:a=>P(e._id),title:"删除当前备份",class:"ml5 d-icon f16 d-pointer d-hover",style:{"vertical-align":"-3px"}},[T(w($))],8,oe)','D("",!0)');
 source=source.replace('我们为您保留云端和本机各5个备份节点，云端历史备份需要登录后手动备份','手动保存桌面、便签和待办，每账号保留最近5个恢复点').replace('数据修复请联系开发者微信：xdlumia','恢复时可分别选择；恢复前会自动保存当前内容').replace('云端历史备份节点','DDLI 历史恢复点');
 source=source.replaceAll('立即备份','保存桌面、便签和待办');
 source=replaceOnce(source,'" 上次备份: "+V(w(m)(w(t).itabAsyncTime.baseConfig,"YYYY-MM-DD HH:mm:ss"))','" 服务端桌面版本: "+V(w(t).ddliDesktopRevision??"未读取")');
 return Buffer.from(`import {listHistory as ddliListHistory,createHistoryPoint as ddliCreateHistory,restoreHistoryPoint as ddliRestoreHistory,historyError as ddliHistoryError} from '/__ddli/history-ui.mjs';\n`+source);
}
