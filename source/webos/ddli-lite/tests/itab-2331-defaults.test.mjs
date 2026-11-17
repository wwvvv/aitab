import test from 'node:test';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
import {loadItab2331Defaults,stripItabDefaultPromotion} from '../src/itab-2331-defaults.mjs';
import {createTemplate} from '../src/template.mjs';import {createSiteTemplate} from '../src/site-template.mjs';
import {seedGuestTemplate} from '../src/browser/startup.mjs';
import {retiredComponents} from '../src/retired-components.mjs';
test('pinned 2.3.31 bundled defaults load and serialize as native template',async()=>{
 const d=await loadItab2331Defaults(fileURLToPath(new URL('../../../vendor/itab-2.3.31',import.meta.url)));
 assert.equal(d.navConfig.length,6);assert.equal(d.createdBy,'iTab 2.3.31 bundled defaults');assert.equal(d.baseConfig.time.size,70);assert.ok(createTemplate(d).snapshot().version);
 const visit=entries=>{for(const entry of entries||[]){assert.ok(!retiredComponents.includes(entry.component));visit(entry.children);}};visit(d.navConfig);
 const items=[];const collect=entries=>{for(const item of entries||[]){items.push(item);collect(item.children);}};collect(d.navConfig);
 const home=items.find(item=>item.id==='-GlRzTMT11');
 assert.equal(home.url,'itab://ddli-home');assert.equal(home.src,'/favicon.ico');
 const urls=items.map(item=>item.url).filter(Boolean);
 for(const url of urls)assert.equal(stripItabDefaultPromotion(url),url);
 for(const target of ['https://topd.tencent.com/ai','https://www.67tool.com/','https://rebang.today/','http://www.smzdm.com/','https://time.geekbang.org/'])assert.ok(urls.includes(target),target);
 assert.ok(urls.includes('https://pptgo.cn/?utm_source=referrals&_channel_track_key=tpxzQ4ud'));
 assert.ok(urls.includes('https://pptgo.cn?utm_source=referrals&_channel_track_key=d98KCRn9'));
});
test('bundled promotion cleanup preserves unrelated parameters, paths and fragments',()=>{
 assert.equal(stripItabDefaultPromotion('https://example.com/path?keep=a%20b&from=itab.link&x=1#section'),'https://example.com/path?keep=a%20b&x=1#section');
 assert.equal(stripItabDefaultPromotion('https://example.com/#/home?inviteCode=itab&keep=ok'),'https://example.com/#/home?keep=ok');
 assert.equal(stripItabDefaultPromotion('https://example.com/?source=partner&text=itab&utm_source=other'),'https://example.com/?source=partner&text=itab&utm_source=other');
 assert.equal(stripItabDefaultPromotion('itab://guide'),'itab://guide');
});
test('site default reads current setting without mutating fallback; version guards remain',async()=>{
 const original={schemaVersion:1,baseConfig:{theme:'initial'},navConfig:[]},fallback=createTemplate(original);let value=null;
 const service=createSiteTemplate({fallback,createTemplate,readDefault:async()=>value});
 const request=p=>new Request('http://127.0.0.1:18148'+p);
 const first=await (await service.handle(request('/catalog/desktop-template'))).json();
 value={...original,baseConfig:{theme:'updated'}};
 const second=await (await service.handle(request('/catalog/desktop-template'))).json();assert.equal(second.data.baseConfig.theme,'updated');assert.notEqual(first.templateVersion,second.templateVersion);
 assert.equal((await service.handle(request('/catalog/desktop-template?templateVersion='+first.templateVersion))).status,404);assert.equal(fallback.snapshot().baseConfig.theme,'initial');
});
test('fresh guest gets template but existing guest edits are never overwritten',async()=>{
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};let calls=0;
 const fetchImpl=async()=>{calls++;return {ok:true,json:async()=>({code:200,data:{navConfig:[{id:'group'}],baseConfig:{theme:'new'}}})}};
 assert.equal(await seedGuestTemplate({storage,fetchImpl}),true);assert.deepEqual(JSON.parse(data.get('navConfig')),[{id:'group'}]);
 data.set('navConfig','edited');assert.equal(await seedGuestTemplate({storage,fetchImpl}),false);assert.equal(calls,1);assert.equal(data.get('navConfig'),'edited');
});
