import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { readFile, unlink } from 'node:fs/promises'
import pg from 'pg'

// Own container only, new tmpfs data, random loopback port; never load .env.
const name='ddli-lite-test-'+randomBytes(6).toString('hex')
const password=randomBytes(32).toString('hex')
function docker(args,env=process.env){
  const result=spawnSync('docker',args,{encoding:'utf8',env,timeout:60000})
  if(result.status!==0)throw Error('Isolated Docker command failed: '+args[0])
  return result.stdout.trim()
}
let created=false,admin
try{
  docker(['run','--pull=never','-d','--name',name,'--label','io.ddli.scope=lite-disposable-test',
    '-p','127.0.0.1::5432','--tmpfs','/var/lib/postgresql:rw',
    '-e','POSTGRES_PASSWORD','-e','POSTGRES_DB=ddli_lite_fixture','postgres:18.6-alpine'],
    {...process.env,POSTGRES_PASSWORD:password})
  created=true
  const port=docker(['port',name,'5432/tcp']).match(/^127\.0\.0\.1:(\d+)$/)?.[1]
  if(!port)throw Error('Expected loopback binding')
  const adminUrl=`postgresql://postgres:${password}@127.0.0.1:${port}/ddli_lite_fixture`
  admin=new pg.Pool({connectionString:adminUrl,connectionTimeoutMillis:1000})
  let ready=false
  for(let i=0;i<40;i++){
    try{await admin.query('SELECT 1');ready=true;break}catch{await new Promise(r=>setTimeout(r,500))}
  }
  if(!ready)throw Error('Isolated PostgreSQL did not become ready')
  await admin.query(await readFile(new URL('../schema.sql',import.meta.url),'utf8'))
  // Random hex fixture password cannot contain SQL delimiters; never printed.
  await admin.query(`CREATE ROLE lite_runtime LOGIN PASSWORD '${password}'`)
  await admin.query(`GRANT USAGE ON SCHEMA itab_lite TO lite_runtime;
    GRANT SELECT ON ALL TABLES IN SCHEMA itab_lite TO lite_runtime;
    -- PostgreSQL row-locking SELECT requires UPDATE privilege on a column.
    -- Only the lifecycle flags are writable, not identity/expiry/token hashes.
    GRANT UPDATE(disabled) ON itab_lite.members TO lite_runtime;
    GRANT UPDATE(revoked) ON itab_lite.sessions TO lite_runtime;
    GRANT INSERT ON itab_lite.sessions TO lite_runtime;
    GRANT INSERT,UPDATE,DELETE ON itab_lite.login_buckets TO lite_runtime;
    GRANT INSERT,UPDATE ON itab_lite.documents TO lite_runtime`)
  const contracts=['tests/postgres.contract.mjs','tests/auth-postgres.contract.mjs','tests/runtime-postgres.contract.mjs']
  if(process.env.DDLI_LITE_TEST_NATIVE_STAGE) contracts.push('tests/native-postgres.contract.mjs')
  if(process.env.DDLI_LITE_FUNCTIONAL_NATIVE_STAGE) contracts.push('tests/functional-browser.contract.mjs')
  const result=spawnSync(process.execPath,process.env.DDLI_LITE_BROWSER_FIXTURE==='1'?['scripts/browser-fixture.mjs']:['--test','--test-concurrency=1',...contracts],{
    cwd:new URL('..',import.meta.url),stdio:'inherit',timeout:process.env.DDLI_LITE_BROWSER_FIXTURE==='1'?1900000:process.env.DDLI_LITE_FUNCTIONAL_NATIVE_STAGE?400000:120000,
    env:{...process.env,DDLI_LITE_TEST_DB:adminUrl.replace('postgres:','lite_runtime:'),DDLI_LITE_TEST_ADMIN:adminUrl},
  })
  process.exitCode=result.status===0?0:1
}catch{
  console.error('Isolated PostgreSQL verification failed; no existing database was used')
  process.exitCode=1
}finally{
  if(process.env.DDLI_LITE_BROWSER_FIXTURE==='1'){
    await unlink(new URL('../.artifacts/browser-password.local',import.meta.url)).catch(()=>{})
    await unlink(new URL('../.artifacts/browser-stop',import.meta.url)).catch(()=>{})
  }
  if(admin)await admin.end()
  if(created){
    try{docker(['rm','-f',name]);console.log('Disposable PG18 container removed; tmpfs data discarded')}
    catch{console.error('Cleanup failed for '+name);process.exitCode=1}
  }
}
