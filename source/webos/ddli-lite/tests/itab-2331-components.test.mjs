import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import vm from 'node:vm';
import {adaptItabComponentTransport,adaptItabComponentBar,adaptItabComponentContent,adaptItabComponentSettings,adaptItabDesktopLaunchers} from '../src/itab-2331-components.mjs';
const file=new URL('../../../../source/vendor/itab-2.3.31/chunks/subscription-DxsGWDR8.js',import.meta.url);
test('actual 2.3.31 component module preserves exports and routes all requests through DDLI',async()=>{
  const original=await readFile(file),adapted=adaptItabComponentTransport(original).toString();
  assert.throws(()=>adaptItabComponentTransport(Buffer.concat([original,Buffer.from(' ')])),/TRANSPORT_CHANGED/);
  const parsed=spawnSync(process.execPath,['--check','--input-type=module'],{input:adapted,encoding:'utf8'});
  assert.equal(parsed.status,0,parsed.stderr);
  assert.ok(adapted.includes('export{f as a,unavailable as b,b as c,unavailable as d,h as e,l as f,g,m,unavailable as p}'));
  for(const secret of ['signaturekey','authorization','getClientId','stocksCache'])assert.ok(!adapted.includes(secret));
  const calls=[],context={FormData,nativeBridge:{component:(route,options)=>{calls.push({route,options});return {code:200,data:[]};}}};
  vm.runInNewContext(adapted.replace(/^import[^\n]*\n/,'').replace(/export\{[^}]+\};/,'')+'globalThis.transport=m;globalThis.pay=unavailable;',context);
  const fileBlob=new Blob(['test']);
  await context.transport.post('/api/pdfbox/pdfConversion',{file:fileBlob,type:'word',password:undefined},{headers:{'Content-Type':'multipart/form-data'}});
  assert.ok(calls[0].options.body instanceof FormData);
  assert.equal(await calls[0].options.body.get('file').text(),'test');
  assert.equal(calls[0].options.body.has('password'),false);
  const merge=[{fileUrl:'upload:fixture'}];await context.transport.post('/api/pdfbox/mergeMorePdf',merge);
  assert.equal(calls.at(-1).options.body,merge);
  await context.transport.delete('/api/doc-conversion-records/delete',{data:{id:'fixture'}});
  assert.equal(calls.at(-1).options.method,'DELETE');assert.equal(calls.at(-1).options.body.id,'fixture');
  await context.transport.get('/api/payment-order/getCurrentUserOrder',{params:{orderNo:'ignored'}});
  assert.equal(Object.keys(calls.at(-1).options.params).length,0);
  const before=calls.length;
  for(const route of ['https://api.itab.link/api/member/getMemberInfo','/api/membership-subscription/wxPay','toString'])await assert.rejects(context.transport.get(route),/未开放/);
  await assert.rejects(context.pay(),/不提供购买或支付/);assert.equal(calls.length,before);
  assert.deepEqual(await readFile(file),original);
});
test('current native free-tool bar and PDF module compile with pinned originals',async()=>{
  for(const [name,adapt] of [['bar-79tjJJ6X.js',adaptItabComponentBar],['Content-B_zHcnaO.js',adaptItabComponentContent]]){
    const original=await readFile(new URL(name,file));const source=adapt(original).toString();
    assert.throws(()=>adapt(Buffer.concat([original,Buffer.from(' ')])),/CHANGED/);
    const parsed=spawnSync(process.execPath,['--check','--input-type=module'],{input:source,encoding:'utf8'});
    assert.equal(parsed.status,0,parsed.stderr);
    if(name.startsWith('bar')){assert.ok(!source.includes('X.value=!0'));assert.ok(source.includes('operations?.length>0'));assert.ok(!source.includes('立即购买'));}
    else {assert.ok(!source.includes('请开通会员'));assert.ok(source.includes('i.value._id?false?'));assert.ok(!source.includes('仅保留近30天数据'));assert.ok(!source.includes('(null==(l=e.postConversionAddress)?void 0:l.split(".").pop())'));assert.ok(source.includes('e.content?.split(".").pop()||'));}
    assert.deepEqual(await readFile(new URL(name,file)),original);
    if(name.startsWith('Content')){
      assert.equal(source.split('l>15').length-1,5);
      assert.equal(source.split('15MiB').length-1,11);
      assert.ok(!source.includes('50MB'));
      assert.ok(!source.includes('布局优先'));
      assert.ok(source.includes('文字提取（不还原版式）'));
      assert.ok(source.includes('每页生成幻灯片图片，不是可编辑文字'));
    }
  }
});
test('real 2.3.31 polling ends loading on rejection/failure/completion and polls only pending tasks',async()=>{
  const source=adaptItabComponentContent(await readFile(new URL('Content-B_zHcnaO.js',file))).toString();
  const at=source.indexOf('const e=await Promise.resolve().then(()=>hl(t.id))');
  const start=source.lastIndexOf('async function c(){',at),end=source.indexOf('return H(()=>t.id',at);
  assert.ok(start>=0&&end>start);
  for(const mode of ['rejected','failed','completed','pending']){
    const state={},events=[],i={value:0},s={value:''};let scheduled=0;
    const context={t:{id:'test',state},p:null,i,s,n:(...args)=>events.push(args),clearTimeout(){},setTimeout(){scheduled++;return 1;},
      hl:()=>{if(mode==='rejected')throw Error('offline');return Promise.resolve(mode==='failed'?{code:422}:{code:200,data:mode==='pending'?0:{postConversionAddress:'result:opaque-id',sourceFileName:'sample.pdf',content:'sample.docx'}});}};
    vm.runInNewContext(source.slice(start,end)+'globalThis.poll=c;',context);await context.poll();
    if(mode==='pending'){assert.equal(state.loading,true);assert.equal(scheduled,1);assert.equal(events.length,0);}
    else{assert.equal(state.loading,false);assert.equal(scheduled,0);assert.equal(events[0][0],'end');assert.equal(state.error,mode!=='completed');if(mode==='completed')assert.equal(state.fileName,'sample.docx');}
  }
});
test('native settings lists only reported capabilities, clears stale rows and handles errors honestly',async()=>{
  const original=await readFile(new URL('subscription-BlhkbPyB.js',file));
  const source=adaptItabComponentSettings(original).toString();
  assert.throws(()=>adaptItabComponentSettings(Buffer.concat([original,Buffer.from(' ')])),/SETTINGS_CHANGED/);
  const parsed=spawnSync(process.execPath,['--check','--input-type=module'],{input:source,encoding:'utf8'});assert.equal(parsed.status,0,parsed.stderr);
  const start=source.indexOf('async function S(){'),end=source.indexOf('p(w,S)',start);assert.ok(start>0&&end>start);
  for(const mode of ['available','empty','error','guest']){
    let calls=0;const context={P:{value:[{memberTypeName:'stale'}]},w:{value:mode!=='guest'},__ddliBridge:{component:async route=>{calls++;assert.equal(route,'/status');if(mode==='error')throw Error('offline');return {data:{operations:mode==='available'?['pdf-to-word','unknown-operation']:[]}};}}};
    vm.runInNewContext(source.slice(start,end)+'globalThis.load=S;',context);await context.load();
    if(mode==='guest'){assert.equal(calls,0);assert.equal(context.P.value.length,0);}
    else {assert.equal(context.P.value.length,1);assert.equal(context.P.value[0].availableTimes,mode==='available'?'免费可用':mode==='empty'?'暂无已就绪能力':'状态读取失败，请稍后重试');}
  }
  assert.ok(source.includes('第一版免费，无需购买'));assert.ok(!source.includes('_(e.maxTimes)'));
  assert.deepEqual(await readFile(new URL('subscription-BlhkbPyB.js',file)),original);
});

test('desktop launcher keyboard activation uses the original click without intercepting child controls',async()=>{
  const source=adaptItabDesktopLaunchers(await readFile(new URL('main-Cgoff0cd.js',file))).toString();
  const end=source.indexOf('const __vite__mapDeps=');assert.ok(end>0);
  const helper=source.slice(0,end);
  for(const tail of [false,true]){
    const item=tail?'t.app':'t';
    const start=source.indexOf(`...DDLI_desktopLauncher(${item},`);
    const finish=source.indexOf('},[(V(),ee(ce,null,[C(xt,',start);
    assert.ok(start>0&&finish>start);
    const props=source.slice(start,finish);
    let clicks=0;
    const context={t:tail?{app:{type:'icon',name:'添加图标',url:'itab://add'}}:{type:'component',component:'weather',size:'1x1',name:'天气'},
      f:{value:'still'},X:fn=>fn,Ie(){},we(){},Ae(){clicks++;}};
    vm.runInNewContext(helper+`globalThis.props=({${props}});`,context);
    assert.equal(context.props.role,'button');assert.equal(context.props.tabindex,0);
    assert.equal(context.props['aria-label'],tail?'添加图标':'天气');
    let prevented=0;
    const target={click(){context.props.onClick({});}};
    for(const key of ['Enter',' ']){
      context.props.onKeydown({key,target,currentTarget:target,repeat:false,preventDefault(){prevented++;}});
    }
    assert.equal(clicks,2);assert.equal(prevented,2);
    context.props.onKeydown({key:'Enter',target,currentTarget:target,repeat:true,preventDefault(){prevented++;}});
    context.props.onKeydown({key:' ',target:{},currentTarget:target,repeat:false,preventDefault(){prevented++;}});
    assert.equal(clicks,2);assert.equal(prevented,2);
  }
  const context={};
  vm.runInNewContext(helper+'globalThis.props=DDLI_desktopLauncher({type:"component",component:"weather",size:"2x2"},true);',context);
  assert.equal(context.props.role,undefined);assert.equal(context.props.onKeydown,undefined);
});
