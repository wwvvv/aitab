// Applied after the complete original inventory verification; disk originals stay intact.
export const readerRegistryPaths=['/chunks/main-Cgoff0cd.js','/chunks/index-CaxvhvYs.js','/chunks/staleAssetReload.lazy-DfOSkU9D.js','/chunks/widget-icon-item-B0VcAN_r.js','/chunks/index-DVIbFOB3.js','/chunks/app-BFeJIycl.js'];
export function adaptReaderRegistry(path,bytes){
 const keys={
  '/chunks/main-Cgoff0cd.js':['../DialogApp/app/pdfConvert/icon/icon.vue','../DialogApp/app/reader/icon/icon.vue','reader-card.mjs'],
  '/chunks/index-CaxvhvYs.js':['../DialogApp/app/pdfConvert/icon/icon.vue','../DialogApp/app/reader/icon/icon.vue','reader-card.mjs'],
  '/chunks/staleAssetReload.lazy-DfOSkU9D.js':['./app/pdfConvert/icon/icon.vue','./app/reader/icon/icon.vue','reader-card.mjs'],
  '/chunks/widget-icon-item-B0VcAN_r.js':['../../DialogApp/app/pdfConvert/icon/icon.vue','../../DialogApp/app/reader/icon/icon.vue','reader-card.mjs'],
  '/chunks/index-DVIbFOB3.js':['./app/pdfConvert/index.vue','./app/reader/index.vue','reader-dialog.mjs'],
  '/chunks/app-BFeJIycl.js':['../src/views/DialogApp/app/pdfConvert/Content.vue','../src/views/DialogApp/app/reader/Content.vue','lightread-content.mjs']
 };
 const entry=keys[path];if(!entry)throw Error('READER_REGISTRY_PATH');
 const [anchor,key,module]=entry,source=bytes.toString(),seam=JSON.stringify(anchor)+':';
 if(source.split(seam).length!==2)throw Error('READER_NATIVE_REGISTRY_CHANGED');
 // Preserve the first-party reader for existing account and guest books; no data migration.
 if(path==='/chunks/app-BFeJIycl.js')return Buffer.from(source.replace(seam,JSON.stringify('../src/views/DialogApp/app/readerLegacy/Content.vue')+':()=>import("/__ddli/reader-content.mjs"),'+JSON.stringify(key)+':()=>import("/__ddli/'+module+'"),'+seam));
 // The global icon plugin is an eager module map, unlike the async component loaders.
 if(path==='/chunks/staleAssetReload.lazy-DfOSkU9D.js')return Buffer.from('import DDLI_READER_ICON from "/__ddli/reader-card.mjs";\n'+source.replace(seam,JSON.stringify(key)+':{default:DDLI_READER_ICON},'+seam));
 return Buffer.from(source.replace(seam,JSON.stringify(key)+':()=>import("/__ddli/'+module+'"),'+seam));
}
