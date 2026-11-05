import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import pg from 'pg'
import {buildConfig} from './config.mjs'
export const catalogTables=Object.freeze(['public_websites','public_wallpapers','public_widgets','site_settings'])
const initialSiteBasics={"name":"DDLI Tab","icon":"","description":"DDLI Tab 个性化新标签页","helpUrl":"","contactUrl":""}
const keys={
 public_websites:['id','name','url','icon','category','description','sort_order','published','categories','background_color'],
 public_wallpapers:['id','name','raw','thumb','categories','published','latest_rank','hot_rank','first_published_at'],
 public_widgets:['id','original','name','description','icon','categories','sort_order','published','recommended','review_note'],
 site_settings:['singleton','registration_open','default_desktop','revision','site_basics'],
}
const fail=code=>{throw Object.assign(Error(code),{code})}
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value
const checksum=tables=>createHash('sha256').update(JSON.stringify(canonical(tables))).digest('hex')
const ordered=tables=>Object.fromEntries(catalogTables.map(table=>[table,[...tables[table]].sort((a,b)=>String(a.id??'')<String(b.id??'')?-1:String(a.id??'')>String(b.id??'')?1:0)]))
export function validateCatalogArchive(archive){
 if(!archive||archive.format!=='ddli-public-catalog-v1'||!archive.tables||Object.keys(archive.tables).length!==4||Object.keys(archive.tables).some(table=>!catalogTables.includes(table)))fail('CATALOG_ARCHIVE_INVALID')
 for(const table of catalogTables){
  const rows=archive.tables[table]
  if(!Array.isArray(rows)||rows.length>(table==='site_settings'?1:100000)||rows.some(row=>!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).length!==keys[table].length||Object.keys(row).some(key=>!keys[table].includes(key))))fail('CATALOG_ARCHIVE_INVALID')
 }
 if(archive.tables.site_settings.length!==1||archive.tables.site_settings[0].singleton!==true)fail('CATALOG_SETTINGS_INVALID')
 if(checksum(archive.tables)!==archive.sha256)fail('CATALOG_CHECKSUM_MISMATCH')
 return archive
}
async function snapshot(client){
 const tables={}
 for(const table of catalogTables)tables[table]=(await client.query('SELECT to_jsonb(t) AS row FROM itab_lite.'+table+' t')).rows.map(result=>result.row)
 return ordered(tables)
}
export async function exportPublicCatalog(pool){
 const client=await pool.connect()
 try{
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
  await client.query("SET LOCAL TIME ZONE 'UTC'")
  const tables=await snapshot(client)
  const archive={format:'ddli-public-catalog-v1',exportedAt:new Date().toISOString(),tables,sha256:checksum(tables)}
  validateCatalogArchive(archive);await client.query('COMMIT');return archive
 }catch(error){await client.query('ROLLBACK').catch(()=>{});throw error}finally{client.release()}
}
export async function importPublicCatalog(pool,input){
 const archive=validateCatalogArchive(input),tables=structuredClone(archive.tables)
 // Cloud preview starts with self-registration closed regardless of the source setting.
 tables.site_settings[0].registration_open=false
 const expected=checksum(ordered(tables)),client=await pool.connect()
 try{
  await client.query('BEGIN')
  await client.query("SET LOCAL TIME ZONE 'UTC'")
  await client.query("SELECT pg_advisory_xact_lock(hashtext('ddli-public-catalog-v1'))")
  await client.query('LOCK TABLE '+catalogTables.map(table=>'itab_lite.'+table).join(',')+' IN SHARE ROW EXCLUSIVE MODE')
  const before=await snapshot(client)
  if(checksum(before)===expected){await client.query('COMMIT');return {imported:false,alreadyPresent:true,sha256:expected}}
  const settings=before.site_settings[0]
  if(catalogTables.slice(0,3).some(table=>before[table].length)||!settings||settings.registration_open||settings.default_desktop!==null||Number(settings.revision)!==1||JSON.stringify(canonical(settings.site_basics))!==JSON.stringify(canonical(initialSiteBasics)))fail('CATALOG_TARGET_NOT_EMPTY')
  for(const table of catalogTables.slice(0,3)){
   await client.query('INSERT INTO itab_lite.'+table+' SELECT * FROM jsonb_populate_recordset(NULL::itab_lite.'+table+',$1::jsonb)',[JSON.stringify(tables[table])])
  }
  const site=tables.site_settings[0]
  await client.query('UPDATE itab_lite.site_settings SET registration_open=false,default_desktop=$1::jsonb,revision=$2,site_basics=$3::jsonb WHERE singleton',[site.default_desktop===null?null:JSON.stringify(site.default_desktop),site.revision,JSON.stringify(site.site_basics)])
  if(checksum(await snapshot(client))!==expected)fail('CATALOG_IMPORT_MISMATCH')
  await client.query('COMMIT')
  return {imported:true,alreadyPresent:false,counts:Object.fromEntries(catalogTables.map(table=>[table,tables[table].length])),registrationOpen:false,sha256:expected}
 }catch(error){await client.query('ROLLBACK').catch(()=>{});throw error}finally{client.release()}
}
export async function runCatalogCli(argv=process.argv.slice(2),{Pool=pg.Pool,stdout=console.log,stderr=console.error}={}){
 let pool
 try{
  const [operation,flag,configFile,fileFlag,file]=argv
  if(argv.length!==5||!['export','import'].includes(operation)||flag!=='--config'||fileFlag!==(operation==='export'?'--out':'--file'))fail('CATALOG_ARGUMENTS_INVALID')
  const config=buildConfig(JSON.parse(await readFile(configFile,'utf8')))
  if(operation==='import'&&config.mode!=='api')fail('CATALOG_API_TARGET_REQUIRED')
  if(['postgres','root'].includes(config.poolOptions.user))fail('CATALOG_RUNTIME_ROLE_REQUIRED')
  const archive=operation==='import'?validateCatalogArchive(JSON.parse(await readFile(file,'utf8'))):null
  pool=new Pool(config.poolOptions)
  if(operation==='export'){
   const exported=await exportPublicCatalog(pool);await writeFile(file,JSON.stringify(exported,null,2)+'\n',{flag:'wx',mode:0o600})
   stdout(JSON.stringify({exported:true,counts:Object.fromEntries(catalogTables.map(table=>[table,exported.tables[table].length])),sha256:exported.sha256,privateTablesExported:false}))
  }else stdout(JSON.stringify(await importPublicCatalog(pool,archive)))
  return 0
 }catch(error){stderr(JSON.stringify({passed:false,reason:/^CATALOG_[A-Z_]+$/.test(error.code||'')?error.code:'CATALOG_OPERATION_FAILED'}));return 1}
 finally{if(pool)await pool.end()}
}
