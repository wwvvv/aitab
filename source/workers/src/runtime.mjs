import initialDesktop from '../../../artifacts/workers/default-desktop.json';
import largeAssets from '../../../artifacts/workers/large-assets.json';
import {serveRuntimeAsset} from './runtime-assets.mjs';
import {createAuth} from './auth.mjs';
import {createAdmin} from './admin.mjs';
import {createSiteSettingsHandler} from './site-settings.mjs';
import {createPersonalServices} from './personal.mjs';
import {createCatalogServices} from './catalog.mjs';
import {createFileServices} from './files.mjs';
import {createReader} from './reader.mjs';
import {createStorage} from './storage.mjs';
import {createAiHandler} from './ai.mjs';
import {createBilling} from './billing.mjs';
import {createFeedbackHandler} from './feedback.mjs';
import {createBillingHandler} from '../../webos/ddli-lite/src/billing-handler.mjs';
import {session,fail} from './security.mjs';
import {createUserFiles} from './user-files.mjs';
import {createAppStorage} from './app-storage.mjs';
import {createStorageManagement} from './storage-management.mjs';
import {createGallery} from './gallery.mjs';
import {privacyPage} from './privacy.mjs';
import {readCookie,validCSRF} from '../../webos/ddli-api/src/lib/contracts.mjs';
import {createAuthHandler} from '../../webos/ddli-lite/src/auth-handler.mjs';
import {createAdminHandler} from '../../webos/ddli-lite/src/admin-handler.mjs';
import {createDocumentHandler} from '../../webos/ddli-lite/src/handler.mjs';
import {createNotesHandler} from '../../webos/ddli-lite/src/notes-v2-handler.mjs';
import {createHistoryHandler} from '../../webos/ddli-lite/src/history-handler.mjs';
import {createSyncHandler} from '../../webos/ddli-lite/src/sync-handler.mjs';
import {createReaderHandler} from '../../webos/ddli-lite/src/reader-handler.mjs';
import {createStorageHandler} from '../../webos/ddli-lite/src/storage-handler.mjs';
import {createAssetsHandler} from '../../webos/ddli-lite/src/assets-handler.mjs';
import {createAssetSettingsHandler} from '../../webos/ddli-lite/src/asset-settings-handler.mjs';
import {createTemplate,templatePaths} from '../../webos/ddli-lite/src/template.mjs';
import {createSiteTemplate} from '../../webos/ddli-lite/src/site-template.mjs';
import {createWeather} from '../../webos/ddli-lite/src/weather.mjs';
import {createRestoredTranslateHandler} from '../../webos/ddli-lite/src/itab-2331-restored-utilities.mjs';

const json=(status,data)=>Response.json(status===200?{code:200,data}:{code:status,msg:data},{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const runtimeAssets=new Map(Object.entries(largeAssets).flatMap(([path,asset])=>[[path,asset],['/'+asset.key,asset]]));
// Workerd rejects redirect:"error"; manual + explicit rejection keeps the same
// no-follow security boundary as the existing Node public-data clients.
const publicFetch=async(input,options)=>{
 try{
  const strict=options?.redirect==='error',response=await fetch(input,strict?{...options,redirect:'manual'}:options);
  if(strict&&[301,302,303,307,308].includes(response.status)){await response.body?.cancel();throw TypeError('PUBLIC_REDIRECT_REJECTED');}
  if(!response.ok)console.error('PUBLIC_FETCH_HTTP',new URL(input).hostname,response.status);return response;
 }catch(error){console.error('PUBLIC_FETCH_FAILED',new URL(input).hostname,error.message);throw error;}
};
let uploading=false;
export async function handleRequest(request,env,ctx){
 const origin=env.APP_ORIGIN,base=new URL(origin),url=new URL(request.url),path=url.pathname;
 const allowLocal=base.protocol==='http:'&&['127.0.0.1','localhost'].includes(base.hostname);
 if(base.origin!==origin||(!allowLocal&&base.protocol!=='https:')||typeof env.CSRF_SECRET!=='string'||env.CSRF_SECRET.length<32)throw Error('WORKER_CONFIGURATION_INVALID');
 const isCdn=!!env.PUBLIC_ASSET_ORIGIN&&url.origin===env.PUBLIC_ASSET_ORIGIN;
 if(url.origin!==origin&&!isCdn)return json(403,'请求来源不正确');
 if(path==='/privacy'&&!isCdn)return privacyPage({local:allowLocal});
 if(runtimeAssets.has(path))return serveRuntimeAsset(request,env,ctx,runtimeAssets.get(path));
 if(path==='/healthz')return json(200,{runtime:'workers',database:!!(await env.DB.prepare('SELECT 1 AS ready').first()),storage:!!env.PUBLIC_FILES&&!!env.PRIVATE_FILES});
 const db=env.DB,auth=createAuth({db}),options={origin,csrfSecret:env.CSRF_SECRET,cookieName:'ddli_web_token',allowLocal};
 const billing=createBilling({db});
 if(['/dtab/feedback','/dtab/feedback/challenge','/dtab/feedback/verify','/dtab/admin/feedback'].includes(path))return createFeedbackHandler({db,...options})(request);
 if(/^\/dtab\/(?:admin\/)?billing(?:\/|$)/.test(path))return createBillingHandler({billing,...options})(request);
 const fileServices=await createFileServices({db,env,origin});
 if(isCdn)return json(403,'用户文件仅支持登录后访问');
 if(path.startsWith('/file/'))return fileServices.serve(request);
 if(path==='/dtab/files'||path.startsWith('/dtab/files/')||path==='/dtab/admin/files'||path.startsWith('/dtab/admin/files/'))return createUserFiles({db,env}).handle(request);
 if(path.startsWith('/dtab/admin/app-storage/'))return createAppStorage({db,env}).handle(request);
 if(path.startsWith('/dtab/admin/storage/'))return createStorageManagement({db,env}).handle(request);
 if(path==='/dtab/admin/gallery/settings'||path==='/dtab/gallery'||path.startsWith('/dtab/gallery/'))return createGallery({db,env}).handle(request);
 const catalogs=createCatalogServices({db,auth,...options,weather:createWeather({fetchImpl:publicFetch}),fetchImpl:publicFetch}),admin=createAdmin({db,catalogs}),personal=createPersonalServices({db}),reader=createReader({db,env});
 const ai=createAiHandler({db,env,billing,...options});
 if(path.startsWith('/ddli-ai/')||path.startsWith('/dtab/ai/'))return ai(request);
 if(path==='/translate/text')return createRestoredTranslateHandler({fetcher:publicFetch})(request);
 if(['/dtab/site-settings','/dtab/site/help','/dtab/site/contact'].includes(path))return createSiteSettingsHandler({db,origin})(request);
 const template=createTemplate(initialDesktop),siteTemplate=createSiteTemplate({fallback:template,createTemplate,readDefault:async()=>{const row=await db.prepare('SELECT default_desktop FROM site_settings WHERE singleton=1').first();return row?.default_desktop?JSON.parse(row.default_desktop):null;}});
 if(path==='/dtab/sync')return createSyncHandler({sync:personal.createSync({initialDesktop:template.desktop}),...options})(request);
 if(templatePaths.has(path))return siteTemplate.handle(request);
 if(catalogs.publicApi.paths.has(path))return catalogs.publicApi.handle(request);
 if(path.startsWith('/dtab/auth/'))return createAuthHandler({auth,...options})(request);
 if(path==='/dtab/admin/assets/settings')return createAssetSettingsHandler({settings:fileServices.settings,...options})(request);
 if(path==='/dtab/admin/reader/cleanup'){
  if(request.method!=='POST')return json(405,'请求方式不支持');const token=readCookie(request.headers,options.cookieName);await session(db,token,{admin:true});if(request.headers.get('origin')!==origin||request.headers.get('x-dtab-client')!=='newtab-v1'||!validCSRF(request.headers.get('x-dtab-csrf'),token,options.csrfSecret))throw fail(403);return json(200,await reader.cleanup(token));
 }
 if(path.startsWith('/dtab/admin/')&&!path.startsWith('/dtab/admin/assets'))return createAdminHandler({admin,...options,notesV2:true,historyRestore:true})(request);
 if(path.startsWith('/dtab/notes/'))return createNotesHandler({notes:personal.notes,...options})(request);
 if(path.startsWith('/dtab/history/'))return createHistoryHandler({history:personal.history,...options})(request);
 if(path==='/dtab/storage')return createStorageHandler({storage:createStorage({db}),...options})(request);
 if(path.startsWith('/dtab/app-center/'))return catalogs.appCenterHandler(request);
 if(path.startsWith('/dtab/components/')){
  const token=readCookie(request.headers,options.cookieName);await session(db,token);
  if(path==='/dtab/components/status'&&request.method==='GET')return json(200,{billingEnabled:false,mode:'workers',operations:[],disabledReason:'PDF 转换和 OCR 已按开发期决定暂时停用',limits:{retentionSeconds:0}});
  if(['/dtab/components/subscriptions','/dtab/components/orders'].includes(path)&&request.method==='GET')return json(200,[]);
  return json(410,'PDF 转换和 OCR 暂时停用，不上传文件到第三方服务');
 }
 const upload=request.method==='POST'&&(path==='/dtab/assets'||path==='/dtab/reader/books');if(upload&&uploading)return json(429,'另一个文件正在处理，请稍后重试');
 if(upload)uploading=true;
 try{
  if(/^\/dtab\/(?:admin\/)?assets(?:\/|$)/.test(path))return await createAssetsHandler({assets:fileServices.assets,admin,...options})(request);
  if(path.startsWith('/dtab/reader/'))return await createReaderHandler({reader,...options})(request);
 }finally{if(upload)uploading=false;}
 if(path.startsWith('/dtab/'))return createDocumentHandler({loadTemplate:v=>siteTemplate.snapshot(v),documents:personal.documents,initialDesktop:template.desktop,...options})(request);
 if(path==='/')url.pathname='/newtab.html';
 if(path==='/admin')return Response.redirect(origin+'/admin/',308);
 if(path==='/lightread')return Response.redirect(origin+'/lightread/',308);
 if(path==='/memora')return Response.redirect(origin+'/memora/',308);
 if(path.startsWith('/memora/')&&!path.slice('/memora/'.length).split('/').some(part=>part.startsWith('_')||part.includes('.')))url.pathname='/memora/index.html';
 if(path==='/lightread/')url.pathname='/lightread/index.html';
 if(path==='/admin/')url.pathname='/admin/index.html';
 return env.ASSETS.fetch(new Request(url,request));
}
