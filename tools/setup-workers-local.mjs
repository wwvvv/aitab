import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import {randomBytes,randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(new URL('../source/workers/package.json',import.meta.url)),bcrypt=require('bcryptjs');
const root=new URL('../',import.meta.url),privateDir=new URL('runtime/workers/',root);
await mkdir(privateDir,{recursive:true});
const exists=async url=>{try{await stat(url);return true;}catch(e){if(e.code==='ENOENT')return false;throw e;}};
const config=JSON.parse(await readFile(new URL('source/workers/wrangler.jsonc',root),'utf8'));
config.main='../../source/workers/src/index.mjs';config.assets.directory='../../artifacts/workers/public';config.d1_databases[0].migrations_dir='../../source/workers/migrations';
// Local desktop tests must start without remote credentials or cloud usage.
delete config.ai;
await writeFile(new URL('wrangler.local.jsonc',privateDir),JSON.stringify(config,null,2)+'\n',{mode:0o600});
if(!await exists(new URL('.dev.vars',privateDir)))await writeFile(new URL('.dev.vars',privateDir),'CSRF_SECRET="'+randomBytes(32).toString('hex')+'"\n',{mode:0o600,flag:'wx'});
if(!await exists(new URL('bootstrap.sql',privateDir))){
 const id=randomUUID(),hash=await bcrypt.hash('admin123',12),now=Date.now();
 const sql=`INSERT INTO members(id,username,password_hash,nickname,created_at) SELECT '${id}','admin','${hash}','admin',${now} WHERE NOT EXISTS(SELECT 1 FROM members);\nINSERT OR IGNORE INTO administrators(member_id) SELECT id FROM members WHERE id='${id}';\n`;
 await writeFile(new URL('bootstrap.sql',privateDir),sql,{mode:0o600,flag:'wx'});
}
console.log(JSON.stringify({configured:true,localOnly:true,origin:config.vars.APP_ORIGIN,administrator:'admin',credential:'explicit local-development account; not used by cloud configuration'}));
