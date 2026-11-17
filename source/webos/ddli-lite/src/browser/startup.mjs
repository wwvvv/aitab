import {identityGuard,watchIdentity} from './identity-guard.mjs';
import {waitForLoginTransition} from './login-selection.mjs';
// Run before any native store initializes: never display a former account's cache.
export const ownerKey='ddli2331-cache-owner';
export async function prepareNativeSession({fetchImpl=fetch,storage=localStorage,clearCache}){
 const response=await fetchImpl('/dtab/auth/session',{credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'X-Dtab-Client':'newtab-v1'}});
 const body=await response.json();
 if(response.status!==401&&(!response.ok||body.code!==200))throw Error('无法确认登录状态，请刷新重试');
 const user=response.status===401?null:body.data?.user;
 if(response.status!==401&&(!body.data?.authenticated||!user?.userId))throw Error('登录状态响应不完整');
 const owner=storage.getItem(ownerKey),next=user?.userId||null;
 if(owner!==next || (!next&&storage.getItem('token')))await clearCache();
 if(next){storage.setItem(ownerKey,next);storage.setItem('token',JSON.stringify('ddli-cookie-session'));}
 else{storage.removeItem(ownerKey);storage.removeItem('token');}
 return user;
}
export async function prepare(){
 await waitForLoginTransition();
 await prepareSiteSettings();
 const [{default:database},{appStoreNotes:notesTable},{clearPersonalCache}]=await Promise.all([
  import('/chunks/indexdb-WNwWzq2q.js'),import('/chunks/indexdbAppStore-DQsLbYMY.js'),import('./personal-cache.mjs')]);
 const user=await prepareNativeSession({clearCache:()=>clearPersonalCache({storage:localStorage,database,notesTable})});
 await prepareNotesMode({user,storage:localStorage});
 identityGuard.bind(user);watchIdentity();
 if(!user)await seedGuestTemplate({storage:localStorage});
 const [{retireMiniGamesNav},{removeRetiredNav,removedComponents}]=await Promise.all([
  import('/__ddli/app-center-games-cutover.mjs'),import('/__ddli/retired-components.mjs')]);
 migrateStoredComponents(localStorage,{retireMiniGamesNav,removeRetiredNav,removedComponents});
 return user;
}
export function migrateStoredComponents(storage,{retireMiniGamesNav,removeRetiredNav,removedComponents}){
 const savedNav=storage.getItem('navConfig');
 if(savedNav){const previous=JSON.parse(savedNav),next=removeRetiredNav(retireMiniGamesNav(previous));if(next!==previous)storage.setItem('navConfig',JSON.stringify(next));}
 storage.removeItem('app-games');
 for(const id of removedComponents)storage.removeItem(`app-${id}`);
}
export async function prepareNotesMode({user,storage,fetchImpl=fetch}){
 if(!user)return;
 const response=await fetchImpl('/dtab/apps',{credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'X-Dtab-Client':'newtab-v1'}});
 const body=await response.json();
 if(!response.ok||body.code!==200||!body.data?.apps)throw Error('无法确认便签同步状态，请刷新重试');
 // Presence of the boolean advertises V2 protocol availability, not migration
 // completion. Native probe/upgrade UI decides whether this account needs migration.
 if(typeof body.data.notesV2==='boolean')storage.setItem('notesEnableV2','true');
}
export async function seedGuestTemplate({fetchImpl=fetch,storage}){
 // Retain guest edits; only initialize a fresh or identity-cleared desktop.
 if(storage.getItem('navConfig'))return false;
 const response=await fetchImpl('/catalog/desktop-template',{credentials:'same-origin',cache:'no-store',redirect:'error'});
 const body=await response.json(),value=body.data;
 if(!response.ok||body.code!==200||!Array.isArray(value?.navConfig)||!value.baseConfig||typeof value.baseConfig!=='object')throw Error('默认桌面加载失败');
 storage.setItem('baseConfig',JSON.stringify(value.baseConfig));
 storage.setItem('navConfig',JSON.stringify(value.navConfig));
 storage.setItem('unionConfig',JSON.stringify(value.unionConfig||[]));
 return true;
}

// Public metadata only: no changes to the native body, desktop or personal cache.
export async function prepareSiteSettings({fetchImpl=fetch,document=globalThis.document,scope=globalThis}={}){
 let basics={name:'AiTab',icon:'',description:'AiTab 个性化新标签页',helpUrl:'',contactUrl:''};
 try{
  const response=await fetchImpl('/dtab/site-settings',{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000)});
  const body=await response.json(),value=body.data;
  if(response.ok&&body.code===200&&value&&Object.keys(basics).every(k=>typeof value[k]==='string')&&value.name.trim())basics=value;
 }catch{/* A metadata outage must not prevent the personal desktop from loading. */}
 scope.__DDLI_SITE_BASICS__=Object.freeze(basics);
 document.title=basics.name;
 document.querySelector('meta[name="description"]')?.setAttribute('content',basics.description);
 document.querySelector('link[rel="icon"]')?.setAttribute('href',basics.icon||'/__ddli/brand/aitab.svg');
 document.querySelector('link[rel="apple-touch-icon"]')?.setAttribute('href',basics.icon||'/__ddli/brand/aitab-180.png');
 return basics;
}

