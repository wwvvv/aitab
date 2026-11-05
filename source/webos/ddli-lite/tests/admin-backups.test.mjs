import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile,readFile,rm,symlink} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createBackupArchive} from '../src/admin-backups.mjs';
import {createAdminHandler} from '../src/admin-handler.mjs';
import {spawnSync} from 'node:child_process';
async function fixture(t){
 const artifacts=fileURLToPath(new URL('../../../../artifacts/',import.meta.url));
 await mkdir(artifacts,{recursive:true});const root=await mkdtemp(path.join(artifacts,'admin-backup-test-'));
 t.after(async()=>{assert.ok(path.resolve(root).startsWith(path.resolve(artifacts)+path.sep));await rm(root,{recursive:true,force:true});});
 const directories={scheduled:path.join(root,'scheduled'),manual:path.join(root,'manual')};
 for(const dir of Object.values(directories))await mkdir(dir);
 return {root,directories,store:createBackupArchive(directories)};
}

test('backup catalog lists only completed dump files and separates missing success from unavailable directories',async t=>{
 const {root,directories,store}=await fixture(t);
 await writeFile(path.join(directories.scheduled,'scheduled-20261102T010000Z-1.dump'),'PGDMP synthetic archive');
 for(const name of ['unfinished.dump.part','archive.dump.list','archive.dump.sha256','private.json'])await writeFile(path.join(directories.scheduled,name),'not an archive');
 await mkdir(path.join(directories.scheduled,'directory.dump'));
 await writeFile(path.join(root,'outside.dump'),'outside');
 // Windows permits junctions without granting a new filesystem privilege.
 await symlink(root,path.join(directories.scheduled,'linked.dump'),'junction');
 const result=await store.list();assert.equal(result.items.length,1);assert.equal(result.items[0].source,'scheduled');
 assert.equal(result.items[0].name,'scheduled-20261102T010000Z-1.dump');assert.equal(result.items[0].size,23);
 assert.ok(Number.isFinite(Date.parse(result.items[0].modifiedAt)));assert.deepEqual(result.sources,{scheduled:{available:true},manual:{available:true}});
 assert.deepEqual(result.scheduledLastSuccess,{status:'missing',at:null});
 assert.deepEqual(result.scheduledLastRun,{status:'missing',at:null,stage:null,exitCode:null}); await writeFile(path.join(directories.scheduled,'last-success'),'1793589150\n');
 assert.deepEqual((await store.list()).scheduledLastSuccess,{status:'recorded',at:new Date(1793589150000).toISOString()});
 await writeFile(path.join(directories.scheduled,'last-success'),'bad timestamp');
 assert.equal((await store.list()).scheduledLastSuccess.status,'unavailable');
 const unavailable=await createBackupArchive({...directories,manual:path.join(root,'absent')}).list();
 assert.deepEqual(unavailable.sources.manual,{available:false});assert.equal(unavailable.items.length,1);
});

test('backup download streams exact bytes with attachment headers and refuses traversal, sidecars and indirect paths',async t=>{
 const {root,directories,store}=await fixture(t),bytes=Buffer.from('PGDMP\0test\xff','latin1');
 await writeFile(path.join(directories.manual,'checkpoint.dump'),bytes);
 const response=await store.download('manual','checkpoint.dump');
 assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'application/octet-stream');
 assert.equal(response.headers.get('content-length'),String(bytes.length));assert.match(response.headers.get('content-disposition'),/attachment/);
 assert.equal(response.headers.get('cache-control'),'no-store');assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes);
 for(const [source,name] of [['unknown','checkpoint.dump'],['manual','../outside.dump'],['manual','x\\outside.dump'],['manual','checkpoint.dump.sha256'],['manual','missing.dump']])await assert.rejects(store.download(source,name),{status:404});
 await symlink(root,path.join(directories.manual,'indirect.dump'),'junction');
 await assert.rejects(store.download('manual','indirect.dump'),{status:404});
});

test('backup routes authorize before file access, reject writes, handle unavailable service and retain binary responses',async()=>{
 const origin='http://127.0.0.1:18149';let accesses=0;
 const options={origin,csrfSecret:'s'.repeat(40),admin:{async authorize(token){if(token!=='a'.repeat(43))throw Object.assign(Error(),{status:403});}},backups:{async list(){accesses++;return {items:[]};},async download(source,name){accesses++;assert.equal(source,'manual');assert.equal(name,'file.dump');return new Response('exact bytes',{headers:{'Content-Disposition':'attachment'}});}}};
 const handle=createAdminHandler(options),request=(route,token,method='GET')=>new Request(origin+route,{method,headers:token?{Cookie:'ddli_web_token='+token}:{}});
 for(const route of ['/dtab/admin/backups','/dtab/admin/backups/manual/file.dump']){
  assert.equal((await handle(request(route))).status,401);
  assert.equal((await handle(request(route,'b'.repeat(43)))).status,403);
 }
 assert.equal(accesses,0);
 assert.equal((await handle(request('/dtab/admin/backups','a'.repeat(43)))).status,200);
 assert.equal(await (await handle(request('/dtab/admin/backups/manual/file.dump','a'.repeat(43)))).text(),'exact bytes');
 assert.equal((await handle(request('/dtab/admin/backups','a'.repeat(43),'POST'))).status,405);assert.equal(accesses,2);
 assert.equal((await createAdminHandler({...options,backups:null})(request('/dtab/admin/backups','a'.repeat(43)))).status,503);
});

test('only 18149 gets two read-only archive mounts and uses the existing backup non-root UID',async()=>{
 const compose=await readFile(new URL('../../../container/compose.history.yaml',import.meta.url),'utf8');
 assert.match(compose,/user: "999:999"/);
 assert.match(compose,/scheduled-backups:\/run\/ddlitab\/backups\/scheduled:ro/);
 assert.match(compose,/history2331\/backups:\/run\/ddlitab\/backups\/manual:ro/);
 assert.ok(!compose.includes('docker.sock'));
 const oldCompose=await readFile(new URL('../../../container/compose.yaml',import.meta.url),'utf8');
 assert.ok(!oldCompose.includes('/run/ddlitab/backups'));
});

test('latest backup run refuses malformed, oversized and indirect markers without exposing their content',async t=>{
 const {root,directories,store}=await fixture(t),file=path.join(directories.scheduled,'last-run.json');
 await writeFile(path.join(directories.scheduled,'last-success'),'1793589150\n');
 const valid={status:'failed',at:'2026-11-04T12:00:00Z',stage:'dump',exitCode:7};
 for(const value of ['not JSON','x'.repeat(513),JSON.stringify({...valid,rawError:'PRIVATE_FIXTURE_ERROR'}),
  JSON.stringify({...valid,exitCode:0}),JSON.stringify({...valid,stage:'raw command'}),
  JSON.stringify({...valid,at:'2026-02-30T12:00:00Z'}),JSON.stringify({...valid,status:'success',exitCode:0})]){
  await writeFile(file,value);
  const result=await store.list();
  assert.deepEqual(result.scheduledLastRun,{status:'unavailable',at:null,stage:null,exitCode:null});
  assert.equal(result.scheduledLastSuccess.status,'recorded');
  assert.ok(!JSON.stringify(result).includes('PRIVATE_FIXTURE_ERROR'));
 }
 await rm(file);
 await symlink(root,file,'junction');
 assert.equal((await store.list()).scheduledLastRun.status,'unavailable');
});

test('actual backup script records one isolated success and one later failure while keeping the successful archive',async t=>{
 const {root,directories,store}=await fixture(t);
 const shell=process.platform==='win32'?'C:/Program Files/Git/bin/bash.exe':'/bin/sh';
 const posix=value=>process.platform==='win32'?value.replaceAll('\\','/').replace(/^([a-z]):/i,(_,drive)=>'/'+drive.toLowerCase()):value;
 const quote=value=>"'"+value.replaceAll("'","'\\''")+"'";
 const bin=path.join(root,'bin'),failed=path.join(root,'fail-dump');
 await mkdir(bin);
 // Only the disposable script copy uses fixture paths. The Docker, lock and
 // host-UID boundaries are stubbed; it never talks to a real database or service.
 const docker=[
  '#!/bin/sh',
  'case "$1" in',
  ' inspect) case "$*" in',
  '  *Config.Image*) printf "postgres:18.6-alpine\\n" ;;',
  '  *) printf "ddli-remote-pg18-data\\n" ;;',
  ' esac ;;',
  ' exec) case " $* " in',
  '  *" pg_dump "*)',
  '   if [ -f '+quote(posix(failed))+' ]; then printf "PGDMP partial fixture"; printf "PRIVATE_FIXTURE_ERROR\\n" >&2; exit 7; fi',
  '   printf "PGDMP isolated fixture archive" ;;',
  '  *" pg_restore "*) cat >/dev/null; printf "SCHEMA itab_lite\\n" ;;',
  '  *) exit 91 ;;',
  ' esac ;;',
  ' *) exit 92 ;;',
  'esac',
 ].join('\n')+'\n';
 await writeFile(path.join(bin,'docker'),docker,{mode:0o755});
 for(const name of ['flock','chown'])await writeFile(path.join(bin,name),'#!/bin/sh\nexit 0\n',{mode:0o755});
 let script=await readFile(new URL('../../../../tools/backup-existing-api.sh',import.meta.url),'utf8');
 for(const [before,after] of [
  ['backup_dir=/opt/ddli-api/backups/scheduled','backup_dir='+quote(posix(directories.scheduled))],
  ['exec 9>/run/lock/ddlitab-api-backup.lock','exec 9>'+quote(posix(path.join(root,'backup.lock')))],
 ]){
  assert.equal(script.split(before).length,2,'BACKUP_FIXTURE_SEAM_CHANGED');script=script.replace(before,after);
 }
 const file=path.join(root,'run-backup.sh');await writeFile(file,script,{mode:0o700});
 const run=()=>spawnSync(shell,['-c','export PATH='+quote(posix(bin))+':/usr/bin:/bin\nexec /bin/sh '+quote(posix(file))],
  {cwd:root,encoding:'utf8',windowsHide:true,timeout:20000,maxBuffer:32768});
 const first=run();assert.equal(first.status,0,first.stderr);assert.equal(JSON.parse(first.stdout.trim()).passed,true);
 const success=await store.list(),marker=await readFile(path.join(directories.scheduled,'last-success'));
 assert.equal(success.items.length,1);assert.equal(success.scheduledLastRun.status,'success');
 assert.equal(success.scheduledLastRun.stage,'complete');assert.equal(success.scheduledLastRun.exitCode,0);
 assert.equal(success.scheduledLastSuccess.status,'recorded');assert.ok(Number.isFinite(Date.parse(success.scheduledLastRun.at)));
 const archive=await readFile(path.join(directories.scheduled,success.items[0].name));
 await writeFile(failed,'isolated failure switch');
 const second=run();assert.equal(second.status,7);assert.match(second.stderr,/PRIVATE_FIXTURE_ERROR/);
 const failure=await store.list(),raw=await readFile(path.join(directories.scheduled,'last-run.json'),'utf8');
 assert.equal(failure.scheduledLastRun.status,'failed');assert.equal(failure.scheduledLastRun.stage,'dump');
 assert.equal(failure.scheduledLastRun.exitCode,7);assert.ok(Number.isFinite(Date.parse(failure.scheduledLastRun.at)));
 assert.deepEqual(Object.keys(JSON.parse(raw)).sort(),['at','exitCode','stage','status']);
 assert.ok(!raw.includes('PRIVATE_FIXTURE_ERROR'));assert.ok(Buffer.byteLength(raw)<=512);
 assert.deepEqual(failure.scheduledLastSuccess,success.scheduledLastSuccess);
 assert.deepEqual(await readFile(path.join(directories.scheduled,'last-success')),marker);
 assert.deepEqual(failure.items,success.items);
 assert.deepEqual(await readFile(path.join(directories.scheduled,success.items[0].name)),archive);
});
