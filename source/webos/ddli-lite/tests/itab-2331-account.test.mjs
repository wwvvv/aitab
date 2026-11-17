import test from 'node:test';import assert from 'node:assert/strict';import {readFile,writeFile} from 'node:fs/promises';import {spawnSync} from 'node:child_process';
import {adaptItabAccountModule,adaptItabBackupModule} from '../src/itab-2331-account.mjs';
const root=new URL('../../../../',import.meta.url);
test('account keeps original row layout without upstream credential controls; generated modules parse',async()=>{
 for(const [file,adapt] of [['account-5-zCwDl6.js',adaptItabAccountModule],['backup-BCGNMKgB.js',adaptItabBackupModule]]){
  const original=await readFile(new URL('source/vendor/itab-2.3.31/chunks/'+file,root));const output=adapt(original).toString();
  assert.throws(()=>adapt(Buffer.from('modified')),/MODULE_CHANGED/);
  if(file.startsWith('account')){
   const rows=output.slice(output.indexOf('zl=ve('),output.indexOf('Fl={class:"account-card"}'));
   assert.ok(rows.includes('用户名：'));assert.ok(rows.includes('联系管理员'));assert.ok(!rows.includes(' 邮箱： '));assert.ok(!rows.includes(' 手机： '));assert.ok(!rows.includes(' 微信： '));assert.ok(!rows.includes('k(Re,'));
   assert.ok(output.includes('confirmButtonText:"退出登录",cancelButtonText:"取消"'));
   assert.ok(output.includes('重新登录后可继续使用已保存的数据'));
  }else{assert.ok(output.includes('服务端桌面版本'));assert.ok(!output.includes('" 上次备份: "'));}
  const target=new URL('artifacts/itab-2.3.31/adapted-'+file.replace('.js','.mjs'),root);await writeFile(target,output);
  const check=spawnSync(process.execPath,['--check',target.pathname.replace(/^\/([A-Z]:)/,'$1')],{encoding:'utf8'});assert.equal(check.status,0,check.stderr);
 }
});
import {readFile} from 'node:fs/promises';

async function toolsComponent(bridge){
 const bytes=await readFile(new URL('../../../vendor/itab-2.3.31/chunks/account-5-zCwDl6.js',import.meta.url));
 const source=adaptItabAccountModule(bytes).toString(),begin=source.indexOf('const ddliTools='),end=source.indexOf('\n};',begin)+3;
 return new Function('M','ddliBridge',source.slice(begin,end)+';return ddliTools;')(
  (tag,props,children)=>({tag,props,children}),bridge);
}

test('tool status shows actual availability and only the advertised retention',async()=>{
 for(const [status,expected,retention] of [
  [{operations:[],limits:{retentionSeconds:0}},'暂未启用',null],
  [{operations:['image-ocr','merge-pdf'],limits:{retentionSeconds:900}},'图片 OCR、PDF 合并','文件及历史保留 15 分钟。'],
 ]){
  const component=await toolsComponent({component:async()=>({data:status})});
  const state={...component.data(),...component.methods,identity:'member'};
  await state.refresh();
  const view=component.render.call(state).children;
  assert.equal(view[1].children,expected);
  assert.equal(view[2]?.children??null,retention);
 }
});

test('old account tool status cannot replace the new account result',async()=>{
 let finishOld,calls=0;
 const component=await toolsComponent({component:()=>++calls===1?new Promise(resolve=>{finishOld=resolve}):Promise.resolve({data:{operations:['image-ocr'],limits:{retentionSeconds:900}}})});
 const state={...component.data(),...component.methods,identity:'old'};
 const pending=state.refresh();
 state.identity='new';await state.refresh();
 finishOld({data:{operations:[],limits:{retentionSeconds:0}}});await pending;
 const view=component.render.call(state).children;
 assert.equal(view[1].children,'图片 OCR');
 assert.equal(view[2].children,'文件及历史保留 15 分钟。');
});

});

test('old account tool status cannot replace the new account result',async()=>{
 let finishOld,calls=0;
 const component=await toolsComponent({component:()=>++calls===1?new Promise(resolve=>{finishOld=resolve}):Promise.resolve({data:{operations:['image-ocr'],limits:{retentionSeconds:900}}})});
 const state={...component.data(),...component.methods,identity:'old'};
 const pending=state.refresh();
 state.identity='new';await state.refresh();
 finishOld({data:{operations:[],limits:{retentionSeconds:0}}});await pending;
 const view=component.render.call(state).children;
 assert.equal(view[1].children,'图片 OCR');
 assert.equal(view[2].children,'文件及历史保留 15 分钟。');
});
