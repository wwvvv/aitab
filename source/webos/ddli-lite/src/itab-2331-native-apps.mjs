// Native apps added to the original 2.3.31 "add icon" catalogue. Each entry is
// data; the adapter below registers every entry through the same six seams, so
// a new built-in app needs no new adapter. Applied only after the complete
// original inventory has been verified; disk originals stay intact.
//
// Layout contract (browser and Node must resolve imports identically):
//   src/browser/<modules>        served at /__ddli/<module>
//   src/browser/<id>/<pages>     served at /__ddli/apps/<id>/<page>
//   src/<shared>                 served at /__ddli/<shared>
//   vendor/<vendor>/             served at /__ddli/apps/<id>/vendor/<file>
// A page file importing '../../x.mjs' therefore means src/x.mjs on disk and
// /__ddli/x.mjs when served; tests walk the import graph to keep this true.
import {retiredComponents} from './retired-components.mjs';
import {nativeIconComponents} from './app-icons.mjs';

// These original components contain live desktop content, rather than just an
// application launcher. Everything else uses the catalog's current icon.
export const dedicatedDesktopLayouts=Object.freeze(['calculator','calendar','clock','countdown','daysMatter','drinkWater','eat','exchangerate','habit','mediaBox','movieCalendar','muyu','notes','sport','stock','todayEnglish','todayShici','todo','tomato','topsearch','translate','vgn','wallpaper','weather','worldClock','xiayigejiaqi','yiyan']);
const dedicated=new Set(dedicatedDesktopLayouts);
const retired=new Set(retiredComponents);
const generatedIcons=new Set(nativeIconComponents);
const fallbackUrl='/__ddli/desktop-icon.mjs';

function adaptOriginalIcons(source,surface,path){
 if(surface.kind!=='icon'&&surface.kind!=='iconMap')return source;
 const base=surface.base.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const pattern=new RegExp('("'+base+'([^/"]+)/icon/icon\\.vue":)'+(surface.kind==='iconMap'?'[A-Za-z_$][\\w$]*(?=[,}])':'\\(\\)=>[A-Za-z_$][\\w$]*\\(\\(\\)=>import\\("\\.\\/[^"\\n]+"\\)(?:\\.then\\([A-Za-z_$][\\w$]*=>[A-Za-z_$][\\w$]*\\.[A-Za-z_$][\\w$]*\\))?,__vite__mapDeps\\(\\[[\\d,]*\\]\\)\\)(?=[,}])'),'g');
 source=source.replace(pattern,(entry,key,id)=>{
  if(retired.has(id))return entry;
  if(dedicated.has(id)){
   if(!generatedIcons.has(id))return entry;
   const value=entry.slice(key.length);
   return key+(surface.kind==='iconMap'
    ?'{default:DDLI_WRAP_ICON('+value+'.default,'+JSON.stringify(id)+')}'
    :value+'.then(m=>({__esModule:true,default:DDLI_WRAP_ICON(m.default,'+JSON.stringify(id)+')}))');
  }
  return key+(surface.kind==='iconMap'?'{default:DDLI_WRAP_ICON(null,'+JSON.stringify(id)+')}':'()=>import("'+fallbackUrl+'").then(m=>({__esModule:true,default:m.wrapDesktopIcon(null,'+JSON.stringify(id)+')}))');
 });
 source='import {wrapDesktopIcon as DDLI_WRAP_ICON} from "'+fallbackUrl+'";\n'+source;
 if(path==='/chunks/widget-icon-item-B0VcAN_r.js'){
  const before='d({key:0,size:a.size},i.$attrs)',after='d({key:0,size:a.size},i.$attrs,{data:{...a.row,...i.$attrs.data}})';
  if(source.split(before).length!==2)throw Error('DESKTOP_ICON_PREVIEW_CHANGED');
  source=source.replace(before,after);
 }
 return source;
}

export const desktopIconFile=Object.freeze(['/__ddli/desktop-icon.mjs','./browser/desktop-icon.mjs']);

const name=/^[a-z0-9-]+\.mjs$/,page=/^[a-z0-9-]+\.(?:mjs|html)$/;
export const nativeApps=Object.freeze([Object.freeze({
 id:'reader',
 card:'reader-card.mjs',
 dialog:'reader-dialog.mjs',
 content:'lightread-content.mjs',
 // The first-party reader stays reachable for existing account and guest books; no data migration.
 legacyContent:'reader-content.mjs',
 modules:Object.freeze(['reader-card.mjs','reader-dialog.mjs','reader-content.mjs','lightread-host.mjs','lightread-content.mjs']),
 pages:Object.freeze(['index.html','reader-page.mjs','reader-api.mjs','reader-text.mjs','reader-guest.mjs']),
 shared:Object.freeze(['reader-contract.mjs']),
 vendor:'reader',
 // Documented entry point kept working after pages moved under /__ddli/apps/<id>/.
 legacyUrls:Object.freeze({'/__ddli/reader/index.html':'/__ddli/apps/reader/index.html'}),
}),Object.freeze({
 id:'appcenter',
 card:'app-center-card.mjs',
 dialog:'app-center-dialog.mjs',
 content:'app-center-content.mjs',
 modules:Object.freeze(['app-center-card.mjs','app-center-dialog.mjs','app-center-content.mjs','app-center-host.mjs','app-center-service.mjs','app-center-theme.mjs','app-center-catalog-store.mjs']),
 shared:Object.freeze(['app-center-catalog.mjs','app-center-contract.mjs','app-center-listing.mjs','external-iframe-components.mjs','app-center-games-cutover.mjs','app-cover-art.mjs','app-icons.mjs']),
 pages:Object.freeze([]),
}),Object.freeze({
 id:'gallery',
 card:'gallery-card.mjs',
 dialog:'gallery-dialog.mjs',
 content:'gallery-content.mjs',
 modules:Object.freeze(['gallery-card.mjs','gallery-dialog.mjs','gallery-content.mjs']),
 shared:Object.freeze([]),
 pages:Object.freeze([]),
}),Object.freeze({
 id:'appcenterapp',
 card:'app-center-app-card.mjs',
 dialog:'app-center-app-dialog.mjs',
 content:'app-center-app-content.mjs',
 modules:Object.freeze(['app-center-app-card.mjs','app-center-app-dialog.mjs','app-center-app-content.mjs','app-center-catalog-store.mjs']),
 shared:Object.freeze(['app-center-contract.mjs']),
 pages:Object.freeze([]),
})]);
// Each seam is an existing registration of the original PDF app; new keys are
// inserted next to it, never replacing it.
const surfaces=Object.freeze({
 '/chunks/main-Cgoff0cd.js':{kind:'icon',anchor:'../DialogApp/app/pdfConvert/icon/icon.vue',base:'../DialogApp/app/'},
 '/chunks/index-CaxvhvYs.js':{kind:'icon',anchor:'../DialogApp/app/pdfConvert/icon/icon.vue',base:'../DialogApp/app/'},
 // The global icon plugin is an eager module map, unlike the async component loaders.
 '/chunks/staleAssetReload.lazy-DfOSkU9D.js':{kind:'iconMap',anchor:'./app/pdfConvert/icon/icon.vue',base:'./app/'},
 '/chunks/widget-icon-item-B0VcAN_r.js':{kind:'icon',anchor:'../../DialogApp/app/pdfConvert/icon/icon.vue',base:'../../DialogApp/app/'},
 '/chunks/index-DVIbFOB3.js':{kind:'dialog',anchor:'./app/pdfConvert/index.vue',base:'./app/'},
 '/chunks/app-BFeJIycl.js':{kind:'content',anchor:'../src/views/DialogApp/app/pdfConvert/Content.vue',base:'../src/views/DialogApp/app/'},
});
export const nativeAppRegistryPaths=Object.freeze(Object.keys(surfaces));
export function validateNativeApps(apps){
 const ids=new Set(),urls=new Map();
 for(const app of apps){
  if(!/^[a-z][a-z0-9]{1,31}$/.test(app.id)||ids.has(app.id))throw Error('NATIVE_APP_INVALID');
  if(app.vendor&&!/^[a-z][a-z0-9-]*$/.test(app.vendor))throw Error('NATIVE_APP_INVALID');
  ids.add(app.id);
  const files=[app.card,app.dialog,app.content,app.legacyContent,...app.modules,...app.shared].filter(Boolean);
  if(!files.every(file=>name.test(file))||!app.pages.every(file=>page.test(file)))throw Error('NATIVE_APP_INVALID');
  for(const file of [app.card,app.dialog,app.content,app.legacyContent].filter(Boolean))if(!app.modules.includes(file))throw Error('NATIVE_APP_INVALID');
  for(const [url,file] of nativeAppFiles(app)){
   if(urls.has(url)&&urls.get(url)!==file)throw Error('NATIVE_APP_ASSET_COLLISION');
   urls.set(url,file);
  }
 }
 return apps;
}
const iconName=id=>'DDLI_'+id.toUpperCase()+'_ICON';
const served=file=>'/__ddli/'+file;
function entries(kind,base,app){
 const key=suffix=>JSON.stringify(base+app.id+suffix);
 if(kind==='icon')return key('/icon/icon.vue')+':()=>import("'+served(app.card)+'"),';
 if(kind==='iconMap')return key('/icon/icon.vue')+':{default:'+iconName(app.id)+'},';
 if(kind==='dialog')return key('/index.vue')+':()=>import("'+served(app.dialog)+'"),';
 const legacy=app.legacyContent?JSON.stringify(base+app.id+'Legacy/Content.vue')+':()=>import("'+served(app.legacyContent)+'"),':'';
 return legacy+key('/Content.vue')+':()=>import("'+served(app.content)+'"),';
}
export function adaptNativeAppRegistry(path,bytes,apps=nativeApps){
 const surface=surfaces[path];if(!surface)throw Error('NATIVE_APP_REGISTRY_PATH');
 validateNativeApps(apps);
 const source=bytes.toString(),seam=JSON.stringify(surface.anchor)+':';
 if(source.split(seam).length!==2)throw Error('NATIVE_APP_REGISTRY_CHANGED');
 for(const app of apps){
  const suffix=surface.kind==='dialog'?'/index.vue':surface.kind==='content'?'/Content.vue':'/icon/icon.vue';
  if(source.includes(JSON.stringify(surface.base+app.id+suffix)+':')||
    (surface.kind==='content'&&app.legacyContent&&source.includes(JSON.stringify(surface.base+app.id+'Legacy/Content.vue')+':')))throw Error('NATIVE_APP_REGISTRY_COLLISION');
 }
 const insert=apps.map(app=>entries(surface.kind,surface.base,app)).join('');
 const imports=surface.kind==='iconMap'?apps.map(app=>'import '+iconName(app.id)+' from "'+served(app.card)+'";\n').join(''):'';
 return Buffer.from(imports+adaptOriginalIcons(source.replace(seam,()=>insert+seam),surface,path));
}
// Every file an app serves, as [url, location relative to this module's directory].
export function nativeAppFiles(app){
 return [
  ...app.modules.map(file=>[served(file),'./browser/'+file]),
  ...app.pages.map(file=>['/__ddli/apps/'+app.id+'/'+file,'./browser/'+app.id+'/'+file]),
  ...app.shared.map(file=>[served(file),'./'+file]),
 ];
}
export const nativeAppVendorUrl=(app,file)=>'/__ddli/apps/'+app.id+'/vendor/'+file;
