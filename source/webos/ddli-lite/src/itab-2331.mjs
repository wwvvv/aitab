import {readerRegistryPaths,adaptReaderRegistry} from './itab-2331-reader.mjs';
import {notesSyncModulePath,adaptItabNotesSync} from './itab-2331-notes-sync.mjs';
import {websitePanelModulePath,adaptItabWebsitePanel} from './itab-2331-websites.mjs';
import {settingsPanelPaths,adaptItabSettingsPanel} from './itab-2331-panels.mjs';
import {wallpaperPanelModulePath,adaptItabWallpaperPanel} from './itab-2331-wallpapers.mjs';
import {wallpaperGuardModulePath,adaptItabWallpaperGuard} from './itab-2331-wallpaper-guard.mjs';
import {siteModulePaths,adaptItabSiteModule} from './itab-2331-site.mjs';
import {linkModulePath,adaptItabLinks} from './itab-2331-links.mjs';
import {resetModulePath,resetConfigModulePath,adaptItabResetModule,adaptItabResetConfig} from './itab-2331-reset.mjs';
import {unionModulePath,adaptItabUnionModule} from './itab-2331-union.mjs';
import {accountModulePath,backupModulePath,adaptItabAccountModule,adaptItabBackupModule} from './itab-2331-account.mjs';
import {syncModulePath,adaptItabSyncModule,statisticsModulePath,adaptItabStatisticsModule} from './itab-2331-sync.mjs';
import {groupsModulePath,adaptItabGroupsModule} from './itab-2331-groups.mjs';
import {saveModulePath,adaptItabSaveModule} from './itab-2331-save.mjs';
import {notesStoreModulePath,adaptItabNotesStore,notesContentModulePath,adaptItabNotesContent} from './itab-2331-notes.mjs';
import {todoContentModulePath,adaptItabTodoContent,todoStoreModulePath,adaptItabTodoStore} from './itab-2331-todo.mjs';
import {verifyItab2331Inventory} from './itab-2331-inventory.mjs';
import {componentSettingsModulePath,adaptItabComponentSettings,adaptItabDesktopLaunchers} from './itab-2331-components.mjs';
import {stockFeedbackChunkPaths,adaptStockFeedbackChunk} from './itab-2331-stock-feedback.mjs';
import {componentTransportModulePath,adaptItabComponentTransport,componentBarModulePath,adaptItabComponentBar,componentContentModulePath,adaptItabComponentContent} from './itab-2331-components.mjs';
// Version-specific native asset loader. Originals are read-only; no legacy build dependency.
import { readFile, readdir, realpath, lstat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import {identityModulePath,adaptItabIdentityModule} from './itab-2331-identity.mjs';
import { loginModulePath, adaptItabLoginModule } from './itab-2331-login.mjs';
import { requestModulePath, adaptItabRequestModule } from './itab-2331-request.mjs';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const types = { '.txt':'text/plain; charset=utf-8', '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.ico':'image/x-icon', '.woff':'font/woff', '.woff2':'font/woff2', '.mp3':'audio/mpeg', '.wav':'audio/wav' };
function requireValid(ok) { if (!ok) throw Error('ITAB_2331_INPUT_REJECTED'); }
function webpDimensions(bytes) {
  if(bytes.length<30||bytes.toString('ascii',0,4)!=='RIFF'||bytes.readUInt32LE(4)!==bytes.length-8||bytes.toString('ascii',8,12)!=='WEBP')return null;
  const kind=bytes.toString('ascii',12,16);
  if(kind==='VP8X')return [1+bytes.readUIntLE(24,3),1+bytes.readUIntLE(27,3)];
  if(kind==='VP8L'&&bytes[20]===0x2f){const bits=bytes.readUInt32LE(21);return [(bits&0x3fff)+1,((bits>>>14)&0x3fff)+1];}
  if(kind==='VP8 '&&bytes[23]===0x9d&&bytes[24]===0x01&&bytes[25]===0x2a)return [bytes.readUInt16LE(26)&0x3fff,bytes.readUInt16LE(28)&0x3fff];
  return null;
}
async function list(root, prefix = '') {
  const result = [];
  for (const entry of await readdir(path.join(root, prefix), { withFileTypes:true })) {
    requireValid(!entry.isSymbolicLink());
    const name = prefix + entry.name;
    if (entry.isDirectory()) result.push(...await list(root, name + '/'));
    else { requireValid(entry.isFile()); result.push(name); }
  }
  return result;
}
export async function buildItab2331Assets({ directory, inventory }) {
  inventory = verifyItab2331Inventory(inventory);
  const root = await realpath(directory);
  requireValid(inventory?.version === '2.3.31' && inventory.entry === 'newtab.html' && Array.isArray(inventory.files));
  requireValid(inventory.files.length > 0 && inventory.files.length <= 2048);
  const assets = new Map(); let total = 0;
  for (const item of inventory.files) {
    requireValid(typeof item.path === 'string' && !/[\\:%?#\x00-\x1f]/.test(item.path) && item.path.split('/').every(p => p && p !== '.' && p !== '..'));
    requireValid(!assets.has('/' + item.path) && /^[a-f0-9]{64}$/.test(item.sha256));
    const file = path.resolve(root, item.path);
    requireValid(file.startsWith(root + path.sep) && await realpath(file) === file);
    const stat = await lstat(file); requireValid(stat.isFile() && stat.size <= 8_000_000);
    const bytes = await readFile(file); total += bytes.length;
    requireValid(total <= 64_000_000 && bytes.length === item.bytes && hash(bytes) === item.sha256);
    assets.set('/' + item.path, bytes);
  }
  requireValid(JSON.stringify((await list(root)).sort()) === JSON.stringify(inventory.files.map(f => f.path).sort()));
  const manifest = JSON.parse(assets.get('/manifest.json')?.toString() || '{}');
  requireValid(manifest.version === '2.3.31' && manifest.chrome_url_overrides?.newtab === inventory.entry && assets.has('/newtab.html'));
  // Adapt in memory only after the complete original package is verified.
  for(const name of siteModulePaths)assets.set(name,adaptItabSiteModule(name,assets.get(name)));
  for(const name of settingsPanelPaths)assets.set(name,adaptItabSettingsPanel(name,assets.get(name)));
  assets.set(websitePanelModulePath,adaptItabWebsitePanel(assets.get(websitePanelModulePath)));
  assets.set(wallpaperPanelModulePath,adaptItabWallpaperPanel(assets.get(wallpaperPanelModulePath)));
  assets.set(wallpaperGuardModulePath,adaptItabWallpaperGuard(assets.get(wallpaperGuardModulePath)));
  assets.set(linkModulePath,adaptItabLinks(assets.get(linkModulePath)));
  assets.set(componentTransportModulePath,adaptItabComponentTransport(assets.get(componentTransportModulePath)));
  assets.set(componentBarModulePath,adaptItabComponentBar(assets.get(componentBarModulePath)));
  assets.set(componentContentModulePath,adaptItabComponentContent(assets.get(componentContentModulePath)));
  assets.set(componentSettingsModulePath,adaptItabComponentSettings(assets.get(componentSettingsModulePath)));
  assets.set(requestModulePath, adaptItabRequestModule(assets.get(requestModulePath)));
  assets.set(accountModulePath,adaptItabAccountModule(assets.get(accountModulePath)));
  assets.set(backupModulePath,adaptItabBackupModule(assets.get(backupModulePath)));
  assets.set(resetModulePath,adaptItabResetModule(assets.get(resetModulePath)));
  assets.set(resetConfigModulePath,adaptItabResetConfig(assets.get(resetConfigModulePath)));
  assets.set(unionModulePath,adaptItabUnionModule(assets.get(unionModulePath)));
  assets.set(syncModulePath,adaptItabSyncModule(assets.get(syncModulePath)));
  assets.set(statisticsModulePath,adaptItabStatisticsModule(assets.get(statisticsModulePath)));
  assets.set(groupsModulePath,adaptItabGroupsModule(assets.get(groupsModulePath)));
  assets.set(saveModulePath,adaptItabSaveModule(assets.get(saveModulePath)));
  assets.set(notesSyncModulePath,adaptItabNotesSync(assets.get(notesSyncModulePath)));
  assets.set(notesStoreModulePath,adaptItabNotesStore(assets.get(notesStoreModulePath)));
  assets.set(notesContentModulePath,adaptItabNotesContent(assets.get(notesContentModulePath)));
  assets.set(todoContentModulePath,adaptItabTodoContent(assets.get(todoContentModulePath)));
  assets.set(todoStoreModulePath,adaptItabTodoStore(assets.get(todoStoreModulePath)));
  assets.set(identityModulePath,adaptItabIdentityModule(assets.get(identityModulePath)));
  assets.set(loginModulePath, adaptItabLoginModule(assets.get(loginModulePath)));
  for(const name of readerRegistryPaths)assets.set(name,adaptReaderRegistry(name,assets.get(name)));
  for(const name of ['reader-card.mjs','reader-dialog.mjs','reader-content.mjs','lightread-host.mjs','lightread-content.mjs'])assets.set('/__ddli/'+name,await readFile(new URL('./browser/'+name,import.meta.url)));
  for(const name of ['index.html','reader-page.mjs','reader-api.mjs','reader-text.mjs','reader-guest.mjs'])assets.set('/__ddli/reader/'+name,await readFile(new URL('./browser/reader/'+name,import.meta.url)));
  assets.set('/__ddli/reader-contract.mjs',await readFile(new URL('./reader-contract.mjs',import.meta.url)));
  const readerVendor=JSON.parse(await readFile(new URL('../vendor/reader/provenance.json',import.meta.url),'utf8'));
  for(const entry of readerVendor.files){
    requireValid(/^[A-Za-z0-9._-]+$/.test(entry.file));
    const bytes=await readFile(new URL('../vendor/reader/'+entry.file,import.meta.url));
    requireValid(bytes.length===entry.bytes&&hash(bytes)===entry.sha256);
    assets.set('/__ddli/reader/vendor/'+entry.file,bytes);
  }
  for (const name of ['session-client.mjs','native-bridge.mjs','web-compat.js','personal-cache.mjs','startup.mjs','registration.mjs','identity-guard.mjs','save-scheduler.mjs','desktop-reset.mjs','history-controller.mjs','history-ui.mjs']) assets.set('/__ddli/' + name, await readFile(new URL('./browser/' + name, import.meta.url)));
  for (const name of ['/newtab.html','/index.html','/app.html']) {
    if (!assets.has(name)) continue;
    const modules=[];
    let html=assets.get(name).toString().replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/g,(_,src)=>{requireValid(src.startsWith('/chunks/')&&assets.has(src));modules.push(src);return '';});
    // The original archive omits logo/logo.svg. Reuse its supplied PNG for
    // Apple touch icons; omit the unsupported SVG mask rather than invent one.
    requireValid(assets.has('/icon/icon_192.png'));
    html=html.replace('<link rel="apple-touch-icon" href="logo/logo.svg">','<link rel="apple-touch-icon" href="/icon/icon_192.png">')
      .replace('<link rel="mask-icon" href="logo/logo.svg" color="#00aba9">','');
    requireValid(modules.length>0);
    const entry='/__ddli/start'+name.replace('.html','.mjs');
    assets.set(entry,Buffer.from('import {prepare} from "/__ddli/startup.mjs";\ntry{await prepare();\n'+modules.map(src=>'await import('+JSON.stringify(src)+');').join('\n')+'\n}catch(error){console.error(error);document.body.textContent="页面加载未完成，请刷新重试。";}'));
    html=html.replace('<head>','<head><script src="/__ddli/web-compat.js"></script><script type="module" src="'+entry+'"></script>');
    assets.set(entry,Buffer.from('import {prepare} from "/__ddli/startup.mjs";\nimport {installWindowViewport} from "/__ddli/window-viewport.mjs";\ninstallWindowViewport();\ntry{await prepare();\n'+modules.map(src=>'await import('+JSON.stringify(src)+');').join('\n')+'\nconst {installCloudSync}=await import("/__ddli/sync-local.mjs");const {nativeBridge}=await import("/__ddli/native-bridge.mjs");installCloudSync(nativeBridge);\nconst {restoreAppCenterLogin}=await import("/__ddli/app-center-login.mjs");await restoreAppCenterLogin();\n}catch(error){console.error(error);document.body.textContent="页面加载未完成，请刷新重试。";}'));
    assets.set(name,Buffer.from(html));
  }
  return assets;
}
export function isItab2331PublicAsset(name) {
  return !(/^\/(?:_metadata|_locales|dtab|api|admin)(?:\/|$)/.test(name) || ['/manifest.json','/background.js','/CNAME'].includes(name));
}
export async function loadItab2331({ directory, inventory, origin, icons = null }) {
  requireValid(new URL(origin).origin === origin);
  const assets = await buildItab2331Assets({directory,inventory});
  return createItab2331AssetHandler(icons ? icons.rewriteAssets(assets) : assets,origin);
}
export function createItab2331AssetHandler(assets,origin) {
  requireValid(new URL(origin).origin === origin);
  return request => {
    const url = new URL(request.url);
    const headers = { 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'no-referrer' };
    if (url.origin !== origin) return new Response(null, {status:403, headers});
    if (!['GET','HEAD'].includes(request.method)) return new Response(null, {status:405, headers:{...headers,Allow:'GET, HEAD'}});
    const name = url.pathname === '/' ? '/newtab.html' : url.pathname;
    // Extension metadata and implementation scripts are not public web routes.
    if (!isItab2331PublicAsset(name)) return new Response(null, {status:404, headers});
    const bytes = assets.get(name);
    if (!bytes) return new Response(null, {status:404, headers});
    return new Response(request.method === 'HEAD' ? null : new Uint8Array(bytes), { headers:{...headers,'Content-Type':types[path.extname(name)] || 'application/octet-stream'} });
  };
}









