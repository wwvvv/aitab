import {stableSync} from './cloud-sync.mjs';
import {captureNativeChoice} from './login-selection.mjs';
import {hasSnapshotEdits} from './sync-snapshot-change.mjs';
const historyKey='ddli2331-sync-history-v1',clockKey='ddli2331-sync-clock-v1';
export function localSyncTimestamp(storage=localStorage){
 try{const value=JSON.parse(storage.getItem(clockKey)||'null');return value?.owner===(storage.getItem('ddli2331-cache-owner')||null)&&Number.isSafeInteger(value.timestamp)?value.timestamp:0;}catch{return 0;}
}
export function setLocalSyncTimestamp(timestamp=Date.now(),storage=localStorage){storage.setItem(clockKey,JSON.stringify({owner:storage.getItem('ddli2331-cache-owner')||null,timestamp}));}
async function database(){return (await import('/chunks/indexdb-WNwWzq2q.js')).default;}
let tail=Promise.resolve();
export async function recordLocalSnapshot(snapshot,owner=localStorage.getItem('ddli2331-cache-owner')){
 const save=async()=>{const db=await database(),rows=await db.get(historyKey)||[];
  if(!Array.isArray(rows))throw Error('本地同步历史格式异常');
  const own=rows.filter(row=>row.owner===owner);
  if(own.length&&stableSync(own.at(-1).snapshot)===stableSync(snapshot))return;
  const row={id:crypto.randomUUID(),owner,timestamp:Date.now(),snapshot};
  await db.set(historyKey,[...rows.filter(row=>row.owner!==owner),...own.slice(-20),row]);
  localStorage.setItem('ddli2331-sync-history-event',row.id);
 };
 const run=()=>navigator.locks?navigator.locks.request(historyKey,save):save();
 const job=tail.then(run,run);tail=job.catch(()=>{});return job;
}
export async function listLocalSnapshots(){const owner=localStorage.getItem('ddli2331-cache-owner'),rows=await (await database()).get(historyKey)||[];if(!Array.isArray(rows))throw Error('本地同步历史格式异常');return rows.filter(row=>row.owner===owner).reverse();}
export async function deleteLocalSnapshot(id){
 const owner=localStorage.getItem('ddli2331-cache-owner');
 const remove=async()=>{const db=await database(),rows=await db.get(historyKey)||[];if(!Array.isArray(rows))throw Error('本地同步历史格式异常');
  if(localStorage.getItem('ddli2331-cache-owner')!==owner)throw Error('账号已切换');
  await db.set(historyKey,rows.filter(row=>row.owner!==owner||row.id!==id));localStorage.setItem('ddli2331-sync-history-event',crypto.randomUUID());};
 const run=()=>navigator.locks?navigator.locks.request(historyKey,remove):remove();
 const job=tail.then(run,run);tail=job.catch(()=>{});return job;
}
export function installCloudSync(bridge){
 let timer=null,snapshotTimer=null,checking=false,previous=null,stopped=false;
 const status=document.createElement('span');status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.className='ddli-sync-status';
 status.style.cssText='position:fixed;right:12px;bottom:8px;z-index:10;font-size:12px;color:var(--d-main);pointer-events:none';document.body.append(status);
 const offlineText='离线 · 联网后同步';
 const offline=()=>{if(localStorage.getItem('token'))status.textContent=offlineText;};
 const check=async()=>{if(stopped||checking||document.visibilityState==='hidden'||!localStorage.getItem('token'))return;
  if(!navigator.onLine){offline();return;}checking=true;
  try{status.textContent='正在同步';await bridge.syncCheck();status.textContent=navigator.onLine?'已同步':offlineText;}
  catch(error){status.textContent=navigator.onLine?'同步暂停：'+error.message:offlineText;}
  finally{checking=false;}
 };
 const trigger=()=>{clearTimeout(timer);timer=setTimeout(check,120);};
 const checkpoint=()=>{clearTimeout(snapshotTimer);snapshotTimer=setTimeout(async()=>{
  try{const snapshot=await captureNativeChoice();if(previous===null||stableSync(previous)!==stableSync(snapshot)){if(previous!==null&&hasSnapshotEdits(previous,snapshot))setLocalSyncTimestamp();await recordLocalSnapshot(snapshot);previous=snapshot;}}
  catch(error){status.textContent='本地恢复点未保存：'+error.message;}
 },500);};
 const saved=()=>{previous=null;status.textContent=navigator.onLine?'已同步':offlineText;checkpoint();};
 const dirty=()=>{setLocalSyncTimestamp();if(localStorage.getItem('token'))status.textContent=navigator.onLine?'待同步':offlineText;checkpoint();};
 const failed=event=>{status.textContent=navigator.onLine?'同步暂停：'+(event.detail?.message||'保存失败'):offlineText;};
 for(const event of ['focus','online','pageshow'])window.addEventListener(event,trigger);
 document.addEventListener('visibilitychange',trigger);
 for(const event of ['input','change','drop','pointerup'])document.addEventListener(event,checkpoint);
 window.addEventListener('ddli-sync-saved',saved);
 window.addEventListener('ddli-sync-dirty',dirty);
 window.addEventListener('offline',offline);
 window.addEventListener('ddli-sync-error',failed);
 const storage=event=>{if(event.key==='ddli2331-sync-history-event')trigger();};window.addEventListener('storage',storage);
 checkpoint();trigger();
 return ()=>{stopped=true;clearTimeout(timer);clearTimeout(snapshotTimer);status.remove();for(const event of ['focus','online','pageshow'])window.removeEventListener(event,trigger);document.removeEventListener('visibilitychange',trigger);for(const event of ['input','change','drop','pointerup'])document.removeEventListener(event,checkpoint);window.removeEventListener('ddli-sync-saved',saved);window.removeEventListener('ddli-sync-dirty',dirty);window.removeEventListener('offline',offline);window.removeEventListener('ddli-sync-error',failed);window.removeEventListener('storage',storage);};
}
