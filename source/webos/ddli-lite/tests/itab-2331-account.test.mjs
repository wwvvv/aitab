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
