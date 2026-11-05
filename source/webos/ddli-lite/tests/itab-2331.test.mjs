import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { loadItab2331 } from '../src/itab-2331.mjs';
const root = new URL('../../../../', import.meta.url);
const inventory = JSON.parse(await readFile(new URL('artifacts/itab-2.3.31/original-inventory.json', root), 'utf8'));
const options = { directory:fileURLToPath(new URL('source/vendor/itab-2.3.31', root)), inventory, origin:'http://127.0.0.1:18138' };
test('real 2.3.31 assets: exact entry, methods and route isolation', async () => {
  const handle = await loadItab2331(options);
  const get = (p, method='GET') => handle(new Request(options.origin+p,{method}));
  assert.match(await get('/').text(), /__ddli\/start\/newtab.mjs/);
  const startup=await get('/__ddli/start/newtab.mjs').text();
  assert.ok(startup.indexOf('await prepare()') < startup.indexOf('await import('));
  assert.match(startup, /main-Cgoff0cd/);
  const original=await readFile(new URL('source/vendor/itab-2.3.31/newtab.html',root),'utf8');
  const scripts=[...original.matchAll(/<script type="module" crossorigin src="([^"]+)"><\/script>/g)].map(m=>m[1]);
  let previous=-1;
  for(const src of scripts){const position=startup.indexOf('await import('+JSON.stringify(src)+')');assert.ok(position>previous,src);previous=position;}
  const expectedHtml=original.replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/g,'').replace('<head>','<head><script src="/__ddli/web-compat.js"></script><script type="module" src="/__ddli/start/newtab.mjs"></script>')
    .replace('<link rel="apple-touch-icon" href="logo/logo.svg">','<link rel="apple-touch-icon" href="/icon/icon_192.png">').replace('<link rel="mask-icon" href="logo/logo.svg" color="#00aba9">','');
  assert.equal(await get('/').text(),expectedHtml);
  assert.ok(!expectedHtml.includes('logo/logo.svg'));
  const icon=await get('/icon/icon_192.png');assert.equal(icon.status,200);assert.equal(icon.headers.get('content-type'),'image/png');
  assert.deepEqual(Buffer.from(await icon.arrayBuffer()),await readFile(new URL('source/vendor/itab-2.3.31/icon/icon_192.png',root)));
  assert.equal(get('/chunks/main-Cgoff0cd.js').status,200);
  assert.match(get('/chunks/main-Cgoff0cd.js').headers.get('content-type'), /javascript/);
  assert.equal(await get('/','HEAD').text(),'');
  for (const p of ['/dtab/auth/login','/api/unknown','/missing','/manifest.json','/_metadata/verified_contents.json']) assert.equal(get(p).status,404);
  assert.equal(get('/','POST').status,405);
  assert.equal(handle(new Request('http://evil.invalid/')).status,403);
});
test('reject changed digest, missing inventory entry and wrong version', async () => {
  for (const mutate of [x => x.files[0].sha256='0'.repeat(64), x => x.files.pop(), x => x.version='2.3.13']) {
    const changed=structuredClone(inventory); mutate(changed);
    await assert.rejects(loadItab2331({...options,inventory:changed}), /ITAB_2331_INPUT_REJECTED/);
  }
});

// Execute the generated module with a fake Axios transport: no network or UI.
test('request adapter is same-origin and strips upstream identity', async () => {
  const { adaptItabRequestModule } = await import('../src/itab-2331-request.mjs');
  const { runInNewContext } = await import('node:vm');
  const bytes = await readFile(new URL('source/vendor/itab-2.3.31/chunks/baseRequest-mqkMfu3t.js',root));
  assert.throws(() => adaptItabRequestModule(Buffer.from('changed')), /ITAB_REQUEST_MODULE_CHANGED/);
  let requestHook, responseHook;
  const client={interceptors:{request:{use:fn=>requestHook=fn},response:{use:fn=>responseHook=fn}}};
  const script=adaptItabRequestModule(bytes).toString().replace(/^import[^\n]+\n/gm,'').replace('export {client as b};','');
  runInNewContext(script, {nativeBridge:{handles:p=>p.startsWith('/user/')},axios:{create:config=>{assert.equal(config.baseURL,options.origin);return client;}},location:{origin:options.origin},URL});
  const request=requestHook({url:'/api/getWeather',headers:{token:'old',signaturekey:'old',fp:'old',authorization:'old'}});
  assert.equal(request.baseURL,options.origin);
  assert.equal(Object.keys(request.headers).length,0);
  assert.throws(()=>requestHook({url:'https://base.itab.link/user/login',headers:{}}),/DDLI_SAME_ORIGIN_REQUIRED/);
  assert.throws(()=>requestHook({url:'/user/login?password=test',headers:{}}),/DDLI_ACCOUNT_QUERY_REJECTED/);
  assert.equal(responseHook({data:{code:200,data:'ok'}}).data,'ok');
  await assert.rejects(responseHook({data:{code:401,msg:'denied'}}),/denied/);
});

test('native login preserves component and switches to username/password only', async () => {
  const { adaptItabLoginModule } = await import('../src/itab-2331-login.mjs');
  const bytes = await readFile(new URL('source/vendor/itab-2.3.31/chunks/create_login-dQijezXJ.js',root));
  const source = adaptItabLoginModule(bytes).toString();
  assert.match(source,/c=p\("email"\)/);
  assert.match(source,/e.username=f.email,e.password=f.password/);
  assert.ok(source.includes('data:[{name:"密码登录",id:"email",icon:"IconKey"}]'));
  assert.ok(source.includes('class:"login-dialog"'));
  assert.ok(source.includes('placeholder:g.registering?"注册密码至少8个字符，最多72字节":"请输入密码"'));
  assert.ok(source.includes('["prefix-icon","modelValue","placeholder"]'));
  assert.ok(!source.includes('x(t(Te,{onLoginThird:_}'));
  assert.ok(!source.includes('登录和注册都代表同意iTab的'));
  assert.throws(()=>adaptItabLoginModule(Buffer.from('changed')),/ITAB_LOGIN_MODULE_CHANGED/);
});

test('web-compat reports install reason to suppress extension-only shortcut upgrade modal', async () => {
  const { runInNewContext } = await import('node:vm');
  const script = await readFile(new URL('../src/browser/web-compat.js', import.meta.url), 'utf8');
  const context = { location: { origin: options.origin }, URL, queueMicrotask, structuredClone };
  context.globalThis = context;
  runInNewContext(script, context);
  let callbackReason = null;
  const returned = await context.chrome.runtime.sendMessage({ type: 'getInstallReason' }, r => { callbackReason = r; });
  assert.equal(returned, 'install');
  assert.equal(callbackReason, context.chrome.runtime.OnInstalledReason.INSTALL);
});




