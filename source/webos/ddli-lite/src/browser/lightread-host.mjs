// Theme tokens are read from the live DDLI UI, never from a second palette.
export const LIGHTREAD_URL='/lightread/';
export const LIGHTREAD_THEME_KEY='ddli-lightread-theme-v1';
export const LIGHTREAD_SUMMARY_KEY='ddli-lightread-summary-v2';
export const mobileReader=()=>matchMedia('(max-width: 720px)').matches;
export function captureLightReadTheme(element=document.documentElement){
 const cs=getComputedStyle(element),root=getComputedStyle(document.documentElement),read=(...names)=>names.map(n=>cs.getPropertyValue(n).trim()||root.getPropertyValue(n).trim()).find(Boolean)||'';
 let system=false;try{system=JSON.parse(localStorage.getItem('baseConfig')||'{}').theme?.system===true;}catch{}
 const mode=document.documentElement.classList.contains('dark')?'dark':'light';
 const values={
  '--bg':read('--d-bg-inset','--el-bg-color-page'),'--card':read('--d-bg-panel','--el-bg-color'),
  '--surface-2':read('--el-fill-color-light'),'--surface-3':read('--el-fill-color-darker'),
  '--text':read('--d-label','--el-text-color-primary'),'--text-2':read('--d-label-2','--el-text-color-regular'),'--text-3':read('--d-label-3','--el-text-color-secondary'),
  '--border':read('--d-card-border-color','--el-border-color'),'--border-strong':read('--el-border-color-darker'),
  '--brand':read('--primary-color','--el-color-primary'),'--brand-hover':'color-mix(in srgb, var(--brand) 85%, var(--text))','--brand-active':'color-mix(in srgb, var(--brand) 75%, var(--text))','--brand-light':'color-mix(in srgb, var(--brand) 15%, var(--card))','--on-brand':read('--el-color-white'),
  '--radius-xs':read('--el-border-radius-small'),'--radius-sm':read('--el-border-radius-small'),'--radius':read('--el-border-radius-base'),
  '--radius-lg':element.closest?.('.d-dialog')?getComputedStyle(element.closest('.d-dialog')).borderTopLeftRadius:read('--el-border-radius-base'),
  '--radius-xl':element.closest?.('.d-dialog')?getComputedStyle(element.closest('.d-dialog')).borderTopLeftRadius:read('--el-border-radius-base'),
 };
 const theme={mode,system,tokens:Object.fromEntries(Object.entries(values).filter(([,v])=>v))};
 localStorage.setItem(LIGHTREAD_THEME_KEY,JSON.stringify(theme));return theme;
}
export async function lightReadSummary(){
 const session=await fetch('/dtab/auth/session',{credentials:'same-origin',cache:'no-store'});
 const identity=session.status===401?null:(await session.json()).data?.user;
 if(!session.ok&&session.status!==401)return null;
 const scope=identity?.userId||'guest';let cached=null;
 try{cached=JSON.parse(localStorage.getItem(LIGHTREAD_SUMMARY_KEY+':'+scope)||(scope==='guest'?localStorage.getItem('ddli-lightread-summary-v1'):null)||'null')}catch{}
 if(scope==='guest')return cached;
 const result=await fetch('/dtab/reader/books',{credentials:'same-origin',cache:'no-store'});
 if(!result.ok)return null;
 const books=(await result.json()).data?.books||[],book=books[0];
 const check=await fetch('/dtab/auth/session',{credentials:'same-origin',cache:'no-store'});
 if(!check.ok||(await check.json()).data?.user?.userId!==scope)return null;
 if(cached?.localOnly&&cached.lastReadAt>(book?.lastReadAt?Date.parse(book.lastReadAt):0))return cached;
 return book?{scope,id:book.id,title:book.title,progress:book.progress?.lightread?.progress??book.progress?.percentage??0,count:books.length}:null;
}
