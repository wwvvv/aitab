
const guests=new Set(['reader','readerLegacy','notes','appcenter']);
const protectedDefaults=new Set(['gallery','pdfConvert']);
export function appPolicy(row,component,widgets,external=[]){
 const id=component||row?.component;
 if(!id||external.includes(id)||guests.has(id)||(typeof row?.iframeSrc==='string'&&row.iframeSrc!==''&&!/^\/(?!\/)[^\\\x00-\x20\x7f]*$/.test(row.iframeSrc)))return {kind:'free'};
 const match=widgets?.find(item=>item.component===id);
 if(protectedDefaults.has(id)||row?.requiresLogin===true||match?.requiresLogin===true)return {kind:'protected',app:match||row};
 if(match&&typeof match.requiresLogin==='boolean')return {kind:'free'};
 return {kind:'unknown'};
}
export function createGateController({getApp,loadCatalog,session,update,external=[]}){
 let active=false, generation=0;
 async function refresh(){
  if(!active)return;
  const ticket=++generation, current=()=>active&&ticket===generation;
  try {
   const {row,component}=getApp();
   let policy=appPolicy(row,component,undefined,external);
   if(policy.kind==='unknown'||policy.kind==='protected'&&!policy.app?.name)policy=appPolicy(row,component,await loadCatalog(),external);
   if(!current())return;
   if(policy.kind==='unknown'){update({kind:'error'});return;}
   if(policy.kind==='free'){update({kind:'free'});return;}
   const user=await session();
   if(!current())return;
   const id=user?.userId||null;
   update(id?{kind:'ready',identity:id,app:policy.app}:{kind:'guest',app:policy.app});
  }catch{if(current())update({kind:'error'});}
 }
 return {start(){active=true;void refresh();},refresh,stop(){active=false;generation++;}};
}
export async function readCookieSession(fetchImpl=fetch){
 const response=await fetchImpl('/dtab/auth/session',{credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'X-Dtab-Client':'newtab-v1'}});
 if(response.status===401)return null;
 if(!response.ok)throw Error('session unavailable');
 const body=await response.json(),data=body?.data;
 if(body?.code!==200||!data?.authenticated||!data.user?.userId||!data.csrfToken)throw Error('invalid session');
 return data.user;
}
