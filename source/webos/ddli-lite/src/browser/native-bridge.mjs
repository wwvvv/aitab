import {createIdentityGuard,identityGuard} from './identity-guard.mjs';
import { createSessionClient } from './session-client.mjs';
export function createNativeBridge({client = createSessionClient(), hydrate = async () => {}, clearCache = async () => {}, setNotesMode = async () => {}, rememberUser = () => {}, guard = createIdentityGuard(),requireLogoutPreflight=false} = {}) {
  let desktop, apps, tail = Promise.resolve(), epoch=0, transitioning=false, historyReloadRequired=false;
  const changed=()=>Object.assign(Error('账号正在切换，请等待完成后再操作'),{status:409,code:'DDLI_ACCOUNT_TRANSITION'});
  function enqueue(transition,task){
    if(transitioning)return Promise.reject(changed());
    if(transition){epoch++;transitioning=true;}
    const expected=epoch,check=()=>{if(expected!==epoch)throw changed();};
    const operation=tail.then(()=>{check();return task(check);}).finally(()=>{if(transition&&expected===epoch)transitioning=false;});
    tail=operation.catch(()=>{});return operation;
  }
  const fields = ['baseConfig','navConfig','notes','todo','todoFolder'];
  const result = data => ({code:200,msg:'ok',data});
  const snapshot = () => ({...desktop.desktop,...apps.apps});
  async function load() { desktop=await client.read('desktop'); apps=await client.read('apps'); if(typeof apps.notesV2==='boolean')await setNotesMode(true); }
  function nativeUser(user) {
    return {...user,_id:user.userId,username:user.username,nickname:user.nickname || user.username,
      ddliDesktopRevision:desktop.revision,itabAsyncTime:Object.fromEntries(fields.map(key=>[key,['baseConfig','navConfig'].includes(key)?desktop.revision+1:apps.revision+1]))};
  }
  async function execute(path, input = {}, check=()=>{}) {
    if (path === '/user/login' || path === '/user/register') {
      if(path==='/user/register')await client.register(input.username,input.password);
      desktop=apps=undefined;
      const user=await client.login(input.username,input.password);
      guard.bind(user);historyReloadRequired=false;
      await load(); await clearCache(); await setNotesMode(typeof apps.notesV2==='boolean'); await hydrate(snapshot()); rememberUser(user);
      // UI presence marker only. Authentication remains in the HttpOnly cookie.
      return {...result(nativeUser(user)),token:'ddli-cookie-session'};
    }
    const user=await client.refresh(); check(); guard.check(user);
    if (!user) { desktop=apps=undefined; throw Object.assign(Error('请先登录'),{status:401}); }
    if(historyReloadRequired && ['/itab/update','/itab/notes/push'].includes(path))throw Error('历史恢复后请重新打开页面，再继续编辑');
    if (path === '/itab/notes/sync' || path === '/itab/notes/push') {
      const operation=path.endsWith('/push')?'push':'sync';
      const data=await client.notes(operation,input);check();
      if(operation==='push'){if(apps)apps.notesV2=true;await setNotesMode(true);}
      return result(data);
    }
    if (path === '/user/info') { await load(); return result(nativeUser(user)); }
    if (path === '/itab/config') { await load(); return result(snapshot()); }
    if (path === '/itab/update') {
      if (!desktop || !apps) throw Error('请先加载账号数据');
      const keys=Object.keys(input);
      if (keys.some(k=>!fields.includes(k)&&k!=='saveType')) throw Error('尚未支持此配置类型');
      if (keys.some(k=>['navConfig','baseConfig'].includes(k))) {
        const next={...desktop.desktop};
        for(const key of ['navConfig','baseConfig'])if(Object.hasOwn(input,key))next[key]=input[key];
        const revision=await client.write('desktop',next); desktop={revision,desktop:next};
      }
      if (keys.some(k=>['notes','todo','todoFolder'].includes(k))) {
        const next={...apps.apps};
        for(const key of ['notes','todo','todoFolder'])if(Object.hasOwn(input,key))next[key]=input[key];
        const revision=await client.write('apps',next); apps={revision,apps:next};
      }
      return result({ddliDesktopRevision:desktop.revision});
    }
    if (path === '/user/update' && Object.keys(input).every(k=>k.startsWith('itabAsyncTime.'))) {
      // Native timestamps are informational. Server revisions own conflict checks.
      return result({});
    }
    throw Error('此账号功能尚未开放');
  }
  return { handles:path=>path.startsWith('/user/') || ['/itab/config','/itab/update','/itab/notes/sync','/itab/notes/push'].includes(path),
    previewDesktop() { return enqueue(false,async check=>{
      const user=await client.refresh();check();guard.check(user);
      if(!user)throw Object.assign(Error('请先登录'),{status:401});
      if(!desktop)throw Error('请先加载账号数据');
      return structuredClone({userId:user.userId,revision:desktop.revision,desktop:desktop.desktop});
    }); },
    resetDesktop(selection,expected) { return enqueue(false,async check=>{
      if(historyReloadRequired)throw Error('历史恢复后请重新打开页面');
      const user=await client.refresh();check();guard.check(user);
      if(!user)throw Object.assign(Error('请先登录'),{status:401});
      if(!desktop || expected?.userId!==user.userId || expected.revision!==desktop.revision ||
        JSON.stringify(expected.desktop)!==JSON.stringify(desktop.desktop))throw Error('预览期间账号或桌面已有变化，请重新预览');
      try {
        const value=await client.resetDesktop(selection,expected.revision);check();
        const after=await client.refresh();check();guard.check(after);
        if(!after||after.userId!==user.userId)throw changed();
        // Apply only the desktop; notes/todo and their caches are not reset.
        await hydrate(structuredClone(Object.fromEntries(['baseConfig','navConfig','unionConfig'].filter(key=>Object.hasOwn(value.desktop,key)).map(key=>[key,value.desktop[key]]))));check();
        desktop=value;
        return result({ddliDesktopRevision:value.revision});
      } catch(error) { desktop=undefined;throw error; }
    }); },
    history(action,input={},expectedUserId) { return enqueue(false,async check=>{
      if(historyReloadRequired)throw Error('历史恢复后请重新打开页面');
      const user=await client.refresh();check();guard.check(user);
      if(!user)throw Object.assign(Error('请先登录'),{status:401});
      if(action==='restore' && expectedUserId!==user.userId)throw Error('预览期间账号已有变化，请重新预览');
      try {
        const value=await client.history(action,input);
        if(action==='restore'){historyReloadRequired=true;desktop=apps=undefined;}
        check();
        const after=await client.refresh();check();guard.check(after);
        if(!after||after.userId!==user.userId)throw changed();
        if(action==='restore'){
          // Old native stores must never re-save their pre-restore contents.
          // UI will refresh through the current sync path after flushing edits.
          historyReloadRequired=true;desktop=apps=undefined;
        }
        return {...structuredClone(value),userId:user.userId};
      }catch(error){
        if(action==='restore' && ![400,401,403,404,409,413,415].includes(error.status)){
          historyReloadRequired=true;desktop=apps=undefined;
        }
        throw error;
      }
    }); },
    refreshAfterHistory(expectedUserId) { return enqueue(false,async check=>{
      if(!historyReloadRequired)throw Error('没有待刷新的历史恢复');
      const user=await client.refresh();check();guard.check(user);
      if(!user||user.userId!==expectedUserId)throw changed();
      // Read current server documents, never the historical snapshot itself.
      const nextDesktop=await client.read('desktop');check();
      const nextApps=await client.read('apps');check();
      const after=await client.refresh();check();guard.check(after);
      if(!after||after.userId!==user.userId)throw changed();
      const data={...nextDesktop.desktop,...nextApps.apps};
      if(nextApps.notesV2===true)delete data.notes;
      await hydrate(structuredClone(data));check();
      desktop=nextDesktop;apps=nextApps;
      // Keep save barrier until page reload; V2 is pulled by its own sync store.
      return {userId:user.userId,notesV2:nextApps.notesV2===true};
    }); },
    component(path,options) { return enqueue(false,async check=>{
      const user=await client.refresh();check();guard.check(user);
      if(!user)throw Object.assign(Error('请先登录'),{status:401});
      const value=await client.component(path,options);check();guard.check(client.user);return value;
    }); },
    logout({beforeRevoke}={}) { return enqueue(true,async()=>{
      const user=await client.refresh();guard.check(user);
      if(requireLogoutPreflight&&typeof beforeRevoke!=='function')throw Error('退出前尚未核对待保存内容');
      if(beforeRevoke!==undefined){
        if(typeof beforeRevoke!=='function')throw Error('无法核对待保存内容');
        await beforeRevoke();
        const after=await client.refresh();guard.check(after);
        if(!user?.userId||after?.userId!==user.userId)throw changed();
      }
      await client.logout();guard.bind(null);desktop=apps=undefined;await clearCache();
    }); },
    request(path,input) { return enqueue(path==='/user/login'||path==='/user/register',check=>execute(path,input,check)); } };
}
export const nativeBridge = createNativeBridge({guard:identityGuard,requireLogoutPreflight:true,setNotesMode:async enabled=>{
 const {B:mode}=await import('/chunks/stocksCache-Bg9B71aN.js');
 mode.enableV2=enabled;
 if(enabled)localStorage.setItem('notesEnableV2','true');else localStorage.removeItem('notesEnableV2');
},rememberUser:user=>localStorage.setItem('ddli2331-cache-owner',user.userId),clearCache:async()=>{
 const {clearPersonalCache}=await import('./personal-cache.mjs');
 const {default:database}=await import('/chunks/indexdb-WNwWzq2q.js');
 const {appStoreNotes:notesTable}=await import('/chunks/indexdbAppStore-DQsLbYMY.js');
 await clearPersonalCache({storage:localStorage,database,notesTable});
},hydrate:async data=>{
  const {w:apply} = await import('/chunks/public-api-DXJvg-5P.js');
  await apply(data);
}});





