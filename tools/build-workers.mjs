import {readFile,writeFile,mkdir,rename,cp} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {buildItab2331Assets,isItab2331PublicAsset} from '../source/webos/ddli-lite/src/itab-2331.mjs';
import {loadItab2331Defaults} from '../source/webos/ddli-lite/src/itab-2331-defaults.mjs';
import {buildAdminAssets} from '../source/webos/ddli-lite/src/admin-assets.mjs';
import {catalogSeedRows} from '../source/workers/src/catalog-seed.mjs';
import {productVersion} from '../source/webos/ddli-lite/src/product-version.mjs';
await import('./build-brand.mjs');
const root=fileURLToPath(new URL('../',import.meta.url)),out=path.join(root,'artifacts/workers'),stage=out+'-build-'+Date.now();
const json=async p=>JSON.parse(await readFile(path.join(root,p),'utf8'));
const directory=path.join(root,'source/vendor/itab-2.3.31'),inventory=await json('artifacts/itab-2.3.31/original-inventory.json');
const initialDesktop=await loadItab2331Defaults(directory),assets=await buildItab2331Assets({directory,inventory});
await mkdir(path.join(stage,'public'),{recursive:true});
const largeAssets={};
for(const [url,bytes] of assets){
 if(!isItab2331PublicAsset(url))continue;
 if(bytes.length>25*1024*1024){
  const sha256=createHash('sha256').update(bytes).digest('hex'),key='runtime/'+sha256+path.extname(url),file='r2-static/'+key;
  const target=path.join(stage,file);await mkdir(path.dirname(target),{recursive:true});await writeFile(target,bytes);
  largeAssets[url]={key,file,size:bytes.length,sha256,type:path.extname(url)==='.wasm'?'application/wasm':'application/octet-stream'};continue;
 }
 const target=path.join(stage,'public',url.slice(1));await mkdir(path.dirname(target),{recursive:true});await writeFile(target,bytes);
}
const adminSource=process.env.AITAB_ADMIN_ASSETS||path.join(root,'artifacts/admin-workers');
await buildAdminAssets(adminSource);await cp(adminSource,path.join(stage,'public/admin'),{recursive:true});
await cp(path.join(root,'artifacts/lightread-web'),path.join(stage,'public/lightread'),{recursive:true});
// The album surface is compiled from Memora's Vue SFCs, not the native host bridge.
const memoraSource=path.join(root,'artifacts/memora-web');
await readFile(path.join(memoraSource,'index.html'));
await cp(memoraSource,path.join(stage,'public/memora'),{recursive:true});
const current=await json('artifacts/itab-2.3.31/widget-import/current-snapshot.json');
if(!/^artifacts\/itab-2\.3\.31\/widget-import\/snapshot-\d+\/snapshot\.json$/.test(current.snapshot))throw Error('Invalid widget snapshot path');
const snapshot=await json(current.snapshot);
const extra={};
for(const [key,directory] of [['websites','website-import'],['wallpapers','wallpaper-import']]){
 const current=await json('artifacts/itab-2.3.31/'+directory+'/current-snapshot.json');
 if(typeof current.snapshot!=='string'||!current.snapshot.startsWith('artifacts/itab-2.3.31/'+directory+'/snapshot-')||!current.snapshot.endsWith('/snapshot.json'))throw Error('Invalid catalog snapshot path');
 extra[key]=await json(current.snapshot);
}
const rows=catalogSeedRows(initialDesktop,snapshot,extra);
const quote=v=>v===null?'NULL':typeof v==='boolean'?String(+v):typeof v==='number'?String(v):"'"+String(typeof v==='object'?JSON.stringify(v):v).replaceAll("'","''")+"'";
const insert=(table,rows)=>rows.map(row=>'INSERT OR IGNORE INTO '+table+'('+Object.keys(row).join(',')+') VALUES('+Object.values(row).map(quote).join(',')+');');
const seed=[...insert('public_widgets',rows.widgets),...insert('app_center_apps',rows.apps),...insert('public_websites',rows.websites||[]),...insert('public_wallpapers',rows.wallpapers||[]),"UPDATE site_settings SET default_desktop="+quote(initialDesktop)+' WHERE singleton=1 AND default_desktop IS NULL;'];
await writeFile(path.join(stage,'default-desktop.json'),JSON.stringify(initialDesktop));
// This public snapshot contains bundled defaults only, never a site's or user's desktop.
await writeFile(path.join(stage,'public/__ddli/bundled-default-desktop.json'),JSON.stringify({code:200,data:initialDesktop}));
await writeFile(path.join(stage,'public/__ddli/app-icons.mjs'),await readFile(path.join(root,'source/webos/ddli-lite/src/app-icons.mjs')));
await writeFile(path.join(stage,'large-assets.json'),JSON.stringify(largeAssets));
await writeFile(path.join(stage,'seed.sql'),seed.join('\n')+'\n');
await writeFile(path.join(stage,'public/_headers'),'/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n/admin/*\n  Cache-Control: no-store\n');
await writeFile(path.join(stage,'build.json'),JSON.stringify({builtAt:new Date().toISOString(),sourceVersion:'2.3.31',product:'AiTab',version:productVersion,widgets:rows.widgets.length,webApps:rows.apps.length,websites:rows.websites?.length||0,wallpapers:rows.wallpapers?.length||0,assets:assets.size},null,2));
try{await rename(out,out+'-previous-'+Date.now());}catch(error){if(error.code!=='ENOENT')throw error;}
await rename(stage,out);
console.log(JSON.stringify({built:true,output:'artifacts/workers',widgets:rows.widgets.length,webApps:rows.apps.length,websites:rows.websites?.length||0,wallpapers:rows.wallpapers?.length||0}));
