import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile,unlink} from 'node:fs/promises';
import {randomUUID,createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {prepareItab2331} from '../../../../tools/prepare-itab-2331.mjs';
import {loadItab2331Delivery} from '../src/itab-2331-delivery.mjs';
const root=new URL('../../../../',import.meta.url);
test('export reader serves native bytes and rejects changed, forged, missing, duplicate and extra files',async()=>{
  const result=await prepareItab2331('native-2331-reader-'+randomUUID());
  const options={directory:result.output,sourceDirectory:fileURLToPath(new URL('source/vendor/itab-2.3.31',root)),
    inventory:JSON.parse(await readFile(new URL('artifacts/itab-2.3.31/original-inventory.json',root),'utf8')),origin:'http://127.0.0.1:18148'};
  const handle=await loadItab2331Delivery(options);
  assert.equal(await handle(new Request(options.origin+'/')).text(),await readFile(path.join(result.output,'public/newtab.html'),'utf8'));
  assert.equal(handle(new Request('https://other.invalid/')).status,403);
  assert.equal(handle(new Request(options.origin+'/',{method:'POST'})).status,405);
  assert.equal(await handle(new Request(options.origin+'/',{method:'HEAD'})).text(),'');
  for(const route of ['/dtab/auth/login','/admin/','/manifest.json','/background.js','/missing','/__ddli/duo-photos.mjs','/__ddli/duo-photos.css'])assert.equal(handle(new Request(options.origin+route)).status,404);
  const manifestPath=path.join(result.output,'native-delivery.json'),original=await readFile(manifestPath);
  const target=path.join(result.output,'public/__ddli/session-client.mjs'),originalScript=await readFile(target);
  try {
    const changed=Buffer.from('// forged session client');await writeFile(target,changed);
    await assert.rejects(loadItab2331Delivery(options),/DELIVERY_REJECTED/);
    const forged=JSON.parse(original),item=forged.files.find(f=>f.path==='public/__ddli/session-client.mjs');
    item.bytes=changed.length;item.sha256=createHash('sha256').update(changed).digest('hex');
    await writeFile(manifestPath,JSON.stringify(forged));
    await assert.rejects(loadItab2331Delivery(options),/DELIVERY_REJECTED/);
  } finally {await writeFile(target,originalScript);await writeFile(manifestPath,original);}
  for(const mutate of [m=>m.files.pop(),m=>m.files[1]=m.files[0],m=>m.files[0].path='public/../../runtime/secret',m=>m.originalInventorySHA256='0'.repeat(64),m=>m.deploymentReady=true]) {
    try {const m=JSON.parse(original);mutate(m);await writeFile(manifestPath,JSON.stringify(m));await assert.rejects(loadItab2331Delivery(options),/DELIVERY_REJECTED/);}
    finally {await writeFile(manifestPath,original);}
  }
  const extra=path.join(result.output,'public/unlisted-test.js');await writeFile(extra,'// unexpected',{flag:'wx'});
  try {await assert.rejects(loadItab2331Delivery(options),/DELIVERY_REJECTED/);}finally {await unlink(extra);}
  await loadItab2331Delivery(options);
});
