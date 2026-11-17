import {createHash,randomUUID} from 'node:crypto';
import {createSessionTransaction} from './documents.mjs';
import {POINT_SCALE,POINTS_PER_YUAN,billingFailure as fail,integer,requestId,rechargeUnits,aiCost} from './billing-contract.mjs';

const hash=value=>createHash('sha256').update(value).digest('hex');
const now=()=>Date.now();
const num=value=>Number(value);
const text=(value,max=200)=>{if(typeof value!=='string'||!value.trim()||value.length>max||/[\x00-\x1f\x7f]/.test(value))throw fail(400);return value.trim();};
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
const json=value=>JSON.stringify(value);
function legacyRemainder(row){
 const value=BigInt(row.reserved_tokens)+BigInt(row.used_tokens)-BigInt(row.input_tokens||0)-BigInt(row.output_tokens||0);
 if(value<=0n)return 0;if(value>BigInt(Number.MAX_SAFE_INTEGER))throw fail(409,'旧额度超出范围');return Number(value);
}
const walletDto=row=>({availableUnits:num(row.available_units),frozenUnits:num(row.frozen_units),scale:POINT_SCALE,pointsPerYuan:POINTS_PER_YUAN,rechargeEnabled:false});
const entitlementDto=r=>({id:r.id,appId:r.app_id,feature:r.feature,kind:r.kind,expiresAt:r.expires_at===null?null:num(r.expires_at),remaining:r.remaining===null?null:num(r.remaining),orderId:r.order_id});
const orderDto=r=>({id:r.id,kind:r.kind,state:r.state,appId:r.app_id,name:r.name,priceUnits:num(r.price_units),amountMinor:num(r.amount_minor),createdAt:num(r.created_at)});
const ledgerDto=r=>({id:r.id,createdAt:num(r.created_at),type:r.type,deltaUnits:num(r.delta_units),frozenDeltaUnits:num(r.frozen_delta_units),balanceUnits:num(r.balance_units),referenceId:r.reference_id,appId:r.app_id,reason:r.reason});
const columns={products:'product', 'recharge-packages':'recharge', 'ai-prices':'ai'};
function validateConfig(kind,b,version){
 const id=text(b.id,160),name=kind==='ai'?undefined:text(b.name,160);
 if(typeof b.published!=='boolean')throw fail(400);
 if(kind==='product'){
  const appId=text(b.appId,160),feature=text(b.feature,160),type=b.kind;
  if(!['subscription','quota','permanent'].includes(type))throw fail(400);
  const priceUnits=integer(b.priceUnits),durationDays=type==='subscription'?integer(b.durationDays,{min:1}):null,quantity=type==='quota'?integer(b.quantity,{min:1}):null,validDays=type==='quota'&&b.validDays!=null?integer(b.validDays,{min:1}):null;
  if(type==='subscription'&&![30,365].includes(durationDays))throw fail(400);
  if(type==='permanent'&&b.published)throw fail(400);
  if(b.published&&(appId!=='reader'||!(type==='quota'&&feature==='ai'||type==='subscription'&&feature==='ai-context')))throw fail(400,'不支持的付费能力');
  if(b.policy!=null&&(typeof b.policy!=='string'||b.policy.length>4000))throw fail(400);
  return {id,version,appId,feature,name,kind:type,priceUnits,durationDays,quantity,validDays,policy:b.policy||'',published:b.published};
 }
 if(kind==='recharge'){const amountMinor=integer(b.amountMinor,{min:1});return {id,version,name,amountMinor,creditUnits:rechargeUnits(amountMinor),published:b.published};}
 return {id,version,model:text(b.model,160),unitsPerMillionInputTokens:integer(b.unitsPerMillionInputTokens),unitsPerMillionOutputTokens:integer(b.unitsPerMillionOutputTokens),maxCostUnits:integer(b.maxCostUnits,{min:1}),published:b.published};
}
export function createBilling({pool}){
 if(!pool||typeof pool.connect!=='function')throw Error('Database pool required');
 const session=createSessionTransaction(pool);
 async function transact(fn){const db=await pool.connect();try{await db.query('BEGIN');const result=await fn(db);await db.query('COMMIT');return result;}catch(e){await db.query('ROLLBACK').catch(()=>{});throw e;}finally{db.release();}}
 async function wallet(db,owner){await db.query('INSERT INTO itab_lite.billing_wallets(owner_id) VALUES($1) ON CONFLICT DO NOTHING',[owner]);return (await db.query('SELECT * FROM itab_lite.billing_wallets WHERE owner_id=$1 FOR UPDATE',[owner])).rows[0];}
 async function change(db,owner,delta,frozen,type,ref,app,reason){
  const row=await wallet(db,owner),available=BigInt(row.available_units)+BigInt(delta),held=BigInt(row.frozen_units)+BigInt(frozen),max=BigInt(Number.MAX_SAFE_INTEGER);
  if(available<0n||held<0n||available>max||held>max||available+held>max)throw fail(409,'余额不足或超出范围');
  await db.query('UPDATE itab_lite.billing_wallets SET available_units=$2,frozen_units=$3 WHERE owner_id=$1',[owner,String(available),String(held)]);
  await db.query('INSERT INTO itab_lite.billing_ledger(id,owner_id,created_at,type,delta_units,frozen_delta_units,balance_units,reference_id,app_id,reason) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',[randomUUID(),owner,now(),type,delta,frozen,String(available),ref||null,app||null,reason||null]);
  return walletDto({available_units:available,frozen_units:held});
 }
 async function config(db,kind,id,version,onlyPublished=true){
  await db.query('SELECT pg_advisory_xact_lock(hashtext($1),hashtext($2))',[kind,id]);
  const row=(await db.query('SELECT data FROM itab_lite.billing_configs WHERE kind=$1 AND id=$2 ORDER BY version DESC LIMIT 1',[kind,id])).rows[0];
  if(!row||version!==undefined&&row.data.version!==version||onlyPublished&&!row.data.published)throw fail(409,'商品或价格版本不可用');return row.data;
 }
 async function price(db,model){return (await db.query(`SELECT data FROM (SELECT DISTINCT ON (id) id,data,published FROM itab_lite.billing_configs WHERE kind='ai' ORDER BY id,version DESC) x WHERE published AND data->>'model'=$1 ORDER BY id LIMIT 1`,[model])).rows[0]?.data||null;}
 async function receipt(db,owner,body,scope,operation){
  const id=requestId(body?.requestId),digest=hash(json(canonical({scope,body})));await wallet(db,owner);
  const previous=(await db.query('SELECT request_hash,result FROM itab_lite.billing_requests WHERE owner_id=$1 AND request_id=$2',[owner,id])).rows[0];
  if(previous){if(previous.request_hash!==digest)throw fail(409,'请求编号已用于其他操作');return previous.result;}
  const result=await operation();await db.query('INSERT INTO itab_lite.billing_requests(owner_id,request_id,request_hash,result,created_at) VALUES($1,$2,$3,$4::jsonb,$5)',[owner,id,digest,json(result),now()]);return result;
 }
 async function list(db,table,owner,query,map){
  const limit=integer(Number(query?.get('limit')||30),{min:1,max:100}),cursor=query?.get('cursor');let stamp=Number.MAX_SAFE_INTEGER,id='\uffff';
  if(cursor){try{const decoded=JSON.parse(Buffer.from(cursor,'base64url').toString());stamp=integer(decoded[0]);id=text(decoded[1],200);}catch{throw fail(400);}}
  const source=table==='billing_all_ai_usage'?`(SELECT id,owner_id,app_id,model,status,input_tokens,output_tokens,cost_units,price,feature_usage_id,created_at,false AS legacy FROM itab_lite.billing_ai_usage UNION ALL SELECT id::text,owner_id,component,model,status,input_tokens,output_tokens,NULL::bigint,NULL::jsonb,NULL::text,(extract(epoch FROM created_at)*1000)::bigint,true FROM itab_lite.ai_runs) AS usage`: `itab_lite.${table}`;
  const rows=(await db.query(`SELECT * FROM ${source} WHERE ($1::text IS NULL OR owner_id=$1) AND (created_at,id)<($2,$3) ORDER BY created_at DESC,id DESC LIMIT $4`,[owner||null,stamp,id,limit+1])).rows;
  const more=rows.length>limit;if(more)rows.pop();const last=rows.at(-1);return {items:rows.map(map),nextCursor:more?Buffer.from(json([num(last.created_at),last.id])).toString('base64url'):null};
 }
 async function settleAiIn(db,run,outcome,usage,reason){
  await wallet(db,run.owner);
  const row=(await db.query('SELECT * FROM itab_lite.billing_ai_usage WHERE id=$1 AND owner_id=$2 FOR UPDATE',[run.id,run.owner])).rows[0];if(!row)throw fail(404);
  if(!['settled','released','uncertain'].includes(outcome))throw fail(400);
  const input=outcome==='settled'?integer(usage?.inputTokens):null,output=outcome==='settled'?integer(usage?.outputTokens):null;
  if(['settled','released'].includes(row.status)){if(row.status!==outcome||outcome==='settled'&&(num(row.input_tokens)!==input||num(row.output_tokens)!==output))throw fail(409);return {id:row.id,outcome:row.status};}
  if(outcome==='uncertain'){
   if(row.status!=='uncertain')await db.query("UPDATE itab_lite.billing_ai_usage SET status='uncertain',reason=$2 WHERE id=$1",[row.id,reason||null]);
   for(const featureId of [row.feature_usage_id,row.context_usage_id].filter(Boolean))await db.query("UPDATE itab_lite.billing_feature_usage SET status='uncertain' WHERE id=$1 AND status='reserved'",[featureId]);
   return {id:row.id,outcome};
  }
  const held=num(row.reserved_units);let cost=0;
  if(outcome==='settled'){
   if(input>num(row.input_limit)||output>num(row.output_limit))throw fail(409,'用量超过授权');
   if(!row.feature_usage_id){cost=aiCost(input,output,row.price.unitsPerMillionInputTokens,row.price.unitsPerMillionOutputTokens);if(cost>held)throw fail(409,'费用超过授权');}
  }
  if(row.feature_usage_id){
   const feature=(await db.query('SELECT * FROM itab_lite.billing_feature_usage WHERE id=$1 FOR UPDATE',[row.feature_usage_id])).rows[0];
   if(!feature||!['reserved','uncertain'].includes(feature.status))throw fail(409);
   if(outcome==='released')await db.query('UPDATE itab_lite.billing_entitlements SET remaining=remaining+1 WHERE id=$1',[feature.entitlement_id]);
   await db.query('UPDATE itab_lite.billing_feature_usage SET status=$2 WHERE id=$1',[feature.id,outcome]);
  }else await change(db,row.owner_id,held-cost,-held,outcome==='settled'?'ai_settlement':'ai_release',row.id,row.app_id,reason);
  if(row.context_usage_id)await db.query('UPDATE itab_lite.billing_feature_usage SET status=$2 WHERE id=$1',[row.context_usage_id,outcome]);
  await db.query('UPDATE itab_lite.billing_ai_usage SET status=$2,input_tokens=$3,output_tokens=$4,cost_units=$5,reason=$6 WHERE id=$1',[row.id,outcome,input,output,cost,reason||null]);return {id:row.id,outcome,costUnits:cost};
 }
 async function preview(db,owner,model){
  text(owner,200);text(model,200);
  const migration=(await db.query('SELECT * FROM itab_lite.billing_legacy_migrations WHERE owner_id=$1',[owner])).rows[0];
  if(migration){
   if(migration.model!==model)throw fail(409,'必须使用首次迁移的模型');
   const rows=(await db.query("SELECT m.reserved_tokens,m.used_tokens,r.status,r.input_tokens,r.output_tokens FROM itab_lite.billing_legacy_migration_runs m JOIN itab_lite.ai_runs r ON r.id=m.run_id WHERE m.owner_id=$1 AND m.reconciled_at IS NULL",[owner])).rows;
   let remaining=0,credit=0,frozen=0;
   for(const row of rows){const reserved=num(row.reserved_tokens);if(!['settled','released'].includes(row.status)){frozen+=reserved;continue;}const left=legacyRemainder(row);remaining+=left;credit+=aiCost(left,0,num(migration.rate),0);integer(remaining);integer(credit);}
   return {ownerId:owner,model,priceId:migration.price_id,priceVersion:num(migration.price_version),remainingTokens:remaining,reservedTokens:frozen,frozenTokens:frozen,creditUnits:credit,eligible:rows.some(r=>['settled','released'].includes(r.status)),migrated:true};
  }
  const account=(await db.query('SELECT token_limit,used,reserved FROM itab_lite.ai_accounts WHERE owner_id=$1',[owner])).rows[0],p=await price(db,model);
  const remaining=account?Math.max(0,num(account.token_limit)-num(account.used)-num(account.reserved)):0,reserved=account?num(account.reserved):0;
  return {ownerId:owner,model,priceId:p?.id??null,priceVersion:p?.version??null,remainingTokens:remaining,reservedTokens:reserved,frozenTokens:reserved,creditUnits:p?aiCost(remaining,0,Math.max(p.unitsPerMillionInputTokens,p.unitsPerMillionOutputTokens),0):0,eligible:Boolean(account&&p&&BigInt(account.used)+BigInt(account.reserved)<=BigInt(account.token_limit)),migrated:false};
 }
 async function handle(token,{admin=false,method,path,query=new URLSearchParams(),body=null}){
  return session(token,async(db,owner)=>{
   if(admin&&!(await db.query('SELECT 1 FROM itab_lite.administrators WHERE member_id=$1',[owner])).rowCount)throw fail(403);
   if(method==='GET'){
    const target=admin?(query.get('ownerId')||null):owner;
    if(path==='/wallet'&&!admin)return walletDto(await wallet(db,owner));
    if(path==='/wallets'&&admin){const rows=(await db.query('SELECT * FROM itab_lite.billing_wallets WHERE ($1::text IS NULL OR owner_id=$1) ORDER BY owner_id LIMIT 100',[target])).rows;return {items:rows.map(r=>({ownerId:r.owner_id,...walletDto(r)})),nextCursor:null};}
    if(path==='/ledger')return list(db,'billing_ledger',target,query,ledgerDto);
    if(path==='/orders')return list(db,'billing_orders',target,query,orderDto);
    if(path==='/ai-usage')return list(db,admin?'billing_all_ai_usage':'billing_ai_usage',target,query,r=>({id:r.id,...(admin?{ownerId:r.owner_id}:{}),appId:r.app_id,model:r.model,state:r.status,source:r.legacy?'legacy':r.feature_usage_id?'quota':'wallet',inputTokens:r.input_tokens===null?null:num(r.input_tokens),outputTokens:r.output_tokens===null?null:num(r.output_tokens),costUnits:r.cost_units===null?null:num(r.cost_units),priceVersion:r.price?.version??null,maxCostUnits:r.price?.maxCostUnits??null,createdAt:num(r.created_at)}));
    if(path==='/entitlements'){const rows=(await db.query("SELECT * FROM itab_lite.billing_entitlements WHERE ($1::text IS NULL OR owner_id=$1) AND state='active' ORDER BY created_at DESC LIMIT 100",[target])).rows;return {items:rows.map(entitlementDto)};}
    if(path==='/overview'&&admin){const row=(await db.query("SELECT (SELECT count(*) FROM itab_lite.billing_wallets) wallets,(SELECT count(*) FROM itab_lite.billing_orders) orders,((SELECT count(*) FROM itab_lite.billing_ai_usage WHERE status='uncertain')+(SELECT count(*) FROM itab_lite.ai_runs WHERE status='uncertain' OR status='reserved' AND lease_until<=clock_timestamp())) uncertain")).rows[0];return {wallets:num(row.wallets),orders:num(row.orders),uncertain:num(row.uncertain)};}
    if(path==='/legacy-preview'&&admin)return preview(db,text(query.get('ownerId')),text(query.get('model'),160));
    const kind=columns[path.slice(1)];if(kind&&(admin||kind!=='ai')){const rows=(await db.query('SELECT DISTINCT ON (id) data FROM itab_lite.billing_configs WHERE kind=$1 ORDER BY id,version DESC',[kind])).rows;return {items:rows.map(r=>r.data).filter(x=>(admin||x.published)&&(!query.get('appId')||x.appId===query.get('appId'))),...(kind==='recharge'?{enabled:false}:{})};}
    throw fail(404);
   }
   if(method!=='POST')throw fail(405);
   return receipt(db,owner,body,`${admin?'admin:':''}${path}`,async()=>{
    const kind=columns[path.slice(1)];
    if(admin&&kind){const id=text(body.id,160),expected=integer(body.expectedVersion);await db.query('SELECT pg_advisory_xact_lock(hashtext($1),hashtext($2))',[kind,id]);const old=(await db.query('SELECT version FROM itab_lite.billing_configs WHERE kind=$1 AND id=$2 ORDER BY version DESC LIMIT 1',[kind,id])).rows[0];if(num(old?.version||0)!==expected)throw fail(409);const data=validateConfig(kind,body,expected+1);const saved=await db.query('INSERT INTO itab_lite.billing_configs(kind,id,version,published,data,created_at) VALUES($1,$2,$3,$4,$5::jsonb,$6) ON CONFLICT DO NOTHING RETURNING id',[kind,id,data.version,data.published,json(data),now()]);if(!saved.rowCount)throw fail(409);return data;}
    if(!admin&&path==='/recharge-orders'){
     const p=await config(db,'recharge',text(body.packageId,160),integer(body.version,{min:1})),id=randomUUID(),created=now();
     const r=(await db.query("INSERT INTO itab_lite.billing_orders(id,owner_id,kind,state,name,amount_minor,created_at,data) VALUES($1,$2,'recharge','pending_channel',$3,$4,$5,$6::jsonb) RETURNING *",[id,owner,p.name,p.amountMinor,created,json(p)])).rows[0];return orderDto(r);
    }
    if(!admin&&path==='/purchases'){
     const p=await config(db,'product',text(body.productId,160),integer(body.version,{min:1}));if(p.kind==='permanent')throw fail(409);const id=randomUUID(),created=now();
     const updated=await change(db,owner,-p.priceUnits,0,'purchase',id,p.appId,p.name);
     const order=(await db.query("INSERT INTO itab_lite.billing_orders(id,owner_id,kind,state,app_id,name,price_units,created_at,data) VALUES($1,$2,'purchase','completed',$3,$4,$5,$6,$7::jsonb) RETURNING *",[id,owner,p.appId,p.name,p.priceUnits,created,json(p)])).rows[0];
     let expires=null;if(p.kind==='subscription'){const latest=(await db.query("SELECT max(expires_at) expires FROM itab_lite.billing_entitlements WHERE owner_id=$1 AND app_id=$2 AND feature=$3 AND kind='subscription' AND state='active'",[owner,p.appId,p.feature])).rows[0];expires=Math.max(created,num(latest.expires||0))+p.durationDays*86400000;}else if(p.validDays)expires=created+p.validDays*86400000;
     integer(expires??0);const entitlement=(await db.query('INSERT INTO itab_lite.billing_entitlements(id,owner_id,app_id,feature,kind,expires_at,remaining,order_id,initial_quantity,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$7,$9) RETURNING *',[randomUUID(),owner,p.appId,p.feature,p.kind,expires,p.quantity,id,created])).rows[0];return {order:orderDto(order),wallet:updated,entitlement:entitlementDto(entitlement)};
    }
    if(admin&&path==='/adjustments'){const target=text(body.ownerId),delta=integer(Math.abs(body.deltaUnits),{min:1});if(!Number.isSafeInteger(body.deltaUnits))throw fail(400);const reason=text(body.reason,1000),id=randomUUID();const w=await change(db,target,Math.sign(body.deltaUnits)*delta,0,'adjustment',id,null,reason);return {id,wallet:w};}
    if(admin&&path==='/refunds'){
     const id=text(body.orderId),reason=text(body.reason,1000),order=(await db.query('SELECT * FROM itab_lite.billing_orders WHERE id=$1 FOR UPDATE',[id])).rows[0];if(!order)throw fail(404);if(order.kind!=='purchase'||order.state!=='completed')throw fail(409);
     await wallet(db,order.owner_id);const ent=(await db.query('SELECT * FROM itab_lite.billing_entitlements WHERE order_id=$1 FOR UPDATE',[id])).rows[0];if(!ent||ent.state!=='active'||ent.kind==='quota'&&num(ent.remaining)!==num(ent.initial_quantity)||(await db.query("SELECT 1 FROM itab_lite.billing_feature_usage WHERE entitlement_id=$1 AND status<>'released' LIMIT 1",[ent.id])).rowCount)throw fail(409,'权益已使用，需人工处理');
     if(ent.kind==='subscription'&&num(ent.expires_at)-order.data.durationDays*86400000<now())throw fail(409,'订阅已开始，需人工处理');
     if(ent.kind==='subscription'&&(await db.query("SELECT 1 FROM itab_lite.billing_entitlements WHERE owner_id=$1 AND app_id=$2 AND feature=$3 AND kind='subscription' AND state='active' AND expires_at>$4 LIMIT 1",[order.owner_id,ent.app_id,ent.feature,ent.expires_at])).rowCount)throw fail(409,'存在后续续订，需人工处理');
     await db.query("UPDATE itab_lite.billing_entitlements SET state='refunded' WHERE id=$1",[ent.id]);await db.query("UPDATE itab_lite.billing_orders SET state='refunded' WHERE id=$1",[id]);const refundId=randomUUID(),created=now();await db.query("INSERT INTO itab_lite.billing_orders(id,owner_id,kind,state,app_id,name,price_units,created_at,data) VALUES($1,$2,'refund','completed',$3,$4,$5,$6,$7::jsonb)",[refundId,order.owner_id,order.app_id,order.name,order.price_units,created,json({orderId:id,reason})]);const w=await change(db,order.owner_id,num(order.price_units),0,'refund',refundId,order.app_id,reason);return {id:refundId,wallet:w};
    }
    if(admin&&path==='/ai-resolutions'){
     const reason=text(body.reason,1000),id=requestId(body.usageId);
     if(!['released','settled'].includes(body.outcome))throw fail(400);
     const row=(await db.query('SELECT owner_id,status FROM itab_lite.billing_ai_usage WHERE id=$1',[id])).rows[0];
     if(row){if(row.status!=='uncertain')throw fail(409);return settleAiIn(db,{id,owner:row.owner_id},body.outcome,body,reason);}
     const legacy=(await db.query('SELECT owner_id,used_tokens FROM itab_lite.billing_legacy_migration_runs WHERE run_id=$1',[id])).rows[0];if(!legacy)throw fail(404);
     await wallet(db,legacy.owner_id);
     const account=(await db.query('SELECT * FROM itab_lite.ai_accounts WHERE owner_id=$1 FOR UPDATE',[legacy.owner_id])).rows[0];
     const run=(await db.query('SELECT *,lease_until<=clock_timestamp() AS expired FROM itab_lite.ai_runs WHERE id=$1 AND owner_id=$2 FOR UPDATE',[id,legacy.owner_id])).rows[0];
     if(!account||!run||!(run.status==='uncertain'||run.status==='reserved'&&run.expired))throw fail(409);
     const input=body.outcome==='settled'?integer(body.inputTokens):0,output=body.outcome==='settled'?integer(body.outputTokens):0;
     const prior=run.settled_at?BigInt(run.input_tokens||0)+BigInt(run.output_tokens||0):0n;
     const used=BigInt(account.used)-prior+BigInt(input)+BigInt(output),reserved=BigInt(account.reserved)-BigInt(run.reserved_tokens),max=BigInt(Number.MAX_SAFE_INTEGER);
     if(used<0n||used>max||reserved<0n||reserved>max)throw fail(409,'旧额度状态已变化');
     const excess=BigInt(input)+BigInt(output)-BigInt(run.reserved_tokens)-BigInt(legacy.used_tokens);
     if(excess>0n){
      if(excess>max)throw fail(409,'旧用量超出范围');
      const migration=(await db.query('SELECT rate FROM itab_lite.billing_legacy_migrations WHERE owner_id=$1',[legacy.owner_id])).rows[0];
      await change(db,legacy.owner_id,-aiCost(Number(excess),0,num(migration.rate),0),0,'legacy_excess',id,null,reason);
     }
     await db.query('UPDATE itab_lite.ai_accounts SET used=$2,reserved=$3 WHERE owner_id=$1',[legacy.owner_id,String(used),String(reserved)]);
     await db.query('UPDATE itab_lite.ai_runs SET status=$2,input_tokens=$3,output_tokens=$4,settled_at=clock_timestamp() WHERE id=$1',[id,body.outcome,input,output]);
     await db.query('UPDATE itab_lite.billing_legacy_migration_runs SET resolution_reason=$2 WHERE run_id=$1',[id,reason]);
     return {id,outcome:body.outcome};
    }
    if(admin&&path==='/legacy-migrations'){
     const target=text(body.ownerId),model=text(body.model,200),reason=text(body.reason,1000);await wallet(db,target);await db.query('SELECT owner_id FROM itab_lite.ai_accounts WHERE owner_id=$1 FOR UPDATE',[target]);const p=await preview(db,target,model);if(!p.eligible||p.priceVersion!==integer(body.priceVersion,{min:1})||p.remainingTokens!==integer(body.expectedRemainingTokens))throw fail(409,'旧额度状态已变化');
     let w;
     if(!p.migrated){
      const rateData=await config(db,'ai',p.priceId,p.priceVersion),rate=Math.max(rateData.unitsPerMillionInputTokens,rateData.unitsPerMillionOutputTokens);
      await db.query('INSERT INTO itab_lite.billing_legacy_migrations(owner_id,model,price_id,price_version,remaining_tokens,credited_units,rate,reason,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',[target,model,p.priceId,p.priceVersion,p.remainingTokens,p.creditUnits,rate,reason,now()]);
      await db.query("INSERT INTO itab_lite.billing_legacy_migration_runs(run_id,owner_id,reserved_tokens,used_tokens) SELECT id,owner_id,reserved_tokens,CASE WHEN settled_at IS NULL THEN 0 ELSE COALESCE(input_tokens,0)+COALESCE(output_tokens,0) END FROM itab_lite.ai_runs WHERE owner_id=$1 AND status IN ('reserved','uncertain')",[target]);
      w=await change(db,target,p.creditUnits,0,'legacy_migration',target,null,reason);
     }else{
      const migration=(await db.query('SELECT rate FROM itab_lite.billing_legacy_migrations WHERE owner_id=$1',[target])).rows[0];
      const rows=(await db.query("SELECT m.run_id,m.reserved_tokens,m.used_tokens,r.input_tokens,r.output_tokens FROM itab_lite.billing_legacy_migration_runs m JOIN itab_lite.ai_runs r ON r.id=m.run_id WHERE m.owner_id=$1 AND m.reconciled_at IS NULL AND r.status IN ('released','settled') FOR UPDATE OF m",[target])).rows;
      for(const run of rows){const left=legacyRemainder(run),credit=aiCost(left,0,num(migration.rate),0);await db.query('UPDATE itab_lite.billing_legacy_migration_runs SET credited_units=$2,reconciled_at=$3 WHERE run_id=$1',[run.run_id,credit,now()]);w=await change(db,target,credit,0,'legacy_reconciliation',run.run_id,null,reason);}
     }
     return {...p,migrated:true,eligible:false,wallet:w};
    }
    throw fail(404);
   });
  });
 }
 return Object.freeze({handle,
  aiStatus:(token,{model}={})=>session(token,async(db,owner)=>{const p=model?await price(db,text(model,200)):null;return {wallet:walletDto(await wallet(db,owner)),price:p,enabled:Boolean(p)};}),
  reserveAi:(token,input)=>session(token,async(db,owner)=>{
   const id=requestId(input.requestId),app=text(input.appId,120),model=text(input.model,200),inputLimit=integer(input.inputTokenLimit),outputLimit=integer(input.outputTokenLimit),cap=integer(input.maxCostUnits),requestHash=text(input.requestHash,64);
   if(!/^[a-f0-9]{64}$/.test(requestHash))throw fail(400);
   await wallet(db,owner);if((await db.query('SELECT 1 FROM itab_lite.billing_ai_usage WHERE id=$1',[id])).rowCount)throw fail(409,'请求已存在');
   const p=await price(db,model);if(!p)throw fail(409,'模型未配置价格');
   if(input.extendedContext!==undefined&&typeof input.extendedContext!=='boolean')throw fail(400);
   let contextId=null;
   if(input.extendedContext){
    if(app!=='reader')throw fail(400);
    const controlled=(await db.query("SELECT 1 FROM (SELECT DISTINCT ON (id) data,published FROM itab_lite.billing_configs WHERE kind='product' ORDER BY id,version DESC) x WHERE published AND data->>'appId'='reader' AND data->>'feature'='ai-context' LIMIT 1")).rowCount;
    let subscription=null;
    if(controlled){
     subscription=(await db.query("SELECT * FROM itab_lite.billing_entitlements WHERE owner_id=$1 AND app_id='reader' AND feature='ai-context' AND kind='subscription' AND state='active' AND expires_at>$2 ORDER BY expires_at,created_at FOR UPDATE LIMIT 1",[owner,now()])).rows[0];
     if(!subscription)throw fail(403,'需要购买权益');
    }
    contextId=randomUUID();
    await db.query("INSERT INTO itab_lite.billing_feature_usage(id,owner_id,app_id,feature,entitlement_id,source,status,created_at) VALUES($1,$2,'reader','ai-context',$3,$4,'reserved',$5)",[contextId,owner,subscription?.id||null,subscription?'subscription':'free',now()]);
   }
   const estimated=aiCost(inputLimit,outputLimit,p.unitsPerMillionInputTokens,p.unitsPerMillionOutputTokens);
   const quota=app==='reader'?(await db.query("SELECT * FROM itab_lite.billing_entitlements WHERE owner_id=$1 AND app_id='reader' AND feature='ai' AND kind='quota' AND state='active' AND remaining>0 AND (expires_at IS NULL OR expires_at>$2) ORDER BY expires_at NULLS LAST,created_at FOR UPDATE LIMIT 1",[owner,now()])).rows[0]:null;
   let cost=estimated;
   if(quota){
    cost=0;await db.query('UPDATE itab_lite.billing_entitlements SET remaining=remaining-1 WHERE id=$1',[quota.id]);
    await db.query("INSERT INTO itab_lite.billing_feature_usage(id,owner_id,app_id,feature,entitlement_id,source,status,created_at) VALUES($1,$2,$3,'ai',$4,'quota','reserved',$5)",[id,owner,app,quota.id,now()]);
   }else{
    if(cost>cap||cost>p.maxCostUnits)throw fail(409,'费用超过授权');
    await change(db,owner,-cost,cost,'ai_reserve',id,app,model);
   }
   await db.query("INSERT INTO itab_lite.billing_ai_usage(id,owner_id,app_id,model,request_hash,status,reserved_units,price,input_limit,output_limit,created_at,feature_usage_id,context_usage_id) VALUES($1,$2,$3,$4,$5,'reserved',$6,$7::jsonb,$8,$9,$10,$11,$12)",[id,owner,app,model,requestHash,cost,json(p),inputLimit,outputLimit,now(),quota?id:null,contextId]);
   return {id,owner};
  }),
  settleAi:(run,outcome,usage)=>transact(db=>settleAiIn(db,run,outcome,usage)),
  async confirmRecharge({orderId,externalId,amountMinor,currency,evidence}){text(orderId);text(externalId,200);text(evidence,2000);integer(amountMinor,{min:1});if(currency!=='CNY')throw fail(400);return transact(async db=>{const row=(await db.query('SELECT * FROM itab_lite.billing_orders WHERE id=$1 FOR UPDATE',[orderId])).rows[0];if(!row||row.kind!=='recharge')throw fail(404);if(row.state==='completed'){if(row.external_id!==externalId||num(row.amount_minor)!==amountMinor)throw fail(409);return orderDto(row);}if(row.state!=='pending_channel'||num(row.amount_minor)!==amountMinor)throw fail(409);await wallet(db,row.owner_id);const updated=(await db.query("UPDATE itab_lite.billing_orders SET state='completed',external_id=$2,data=data||$3::jsonb WHERE id=$1 RETURNING *",[orderId,externalId,json({evidence,currency})])).rows[0];await change(db,row.owner_id,integer(row.data.creditUnits),0,'recharge',orderId,null,evidence);return orderDto(updated);});},
  authorizeFeature:(token,input)=>session(token,async(db,owner)=>{const id=requestId(input.requestId),app=text(input.appId,160),feature=text(input.feature,160);await wallet(db,owner);if((await db.query('SELECT 1 FROM itab_lite.billing_feature_usage WHERE id=$1',[id])).rowCount)throw fail(409);const controlled=(await db.query("SELECT 1 FROM (SELECT DISTINCT ON (id) data,published FROM itab_lite.billing_configs WHERE kind='product' ORDER BY id,version DESC) x WHERE published AND data->>'appId'=$1 AND data->>'feature'=$2 LIMIT 1",[app,feature])).rowCount;let source='free',ent=null;if(controlled){ent=(await db.query("SELECT * FROM itab_lite.billing_entitlements WHERE owner_id=$1 AND app_id=$2 AND feature=$3 AND state='active' AND (expires_at IS NULL OR expires_at>$4) AND (kind='subscription' OR kind='quota' AND remaining>0) ORDER BY CASE WHEN kind='subscription' THEN 0 ELSE 1 END,expires_at NULLS LAST,created_at FOR UPDATE LIMIT 1",[owner,app,feature,now()])).rows[0];if(!ent)throw fail(403,'需要购买权益');source=ent.kind;if(source==='quota')await db.query('UPDATE itab_lite.billing_entitlements SET remaining=remaining-1 WHERE id=$1',[ent.id]);}await db.query("INSERT INTO itab_lite.billing_feature_usage(id,owner_id,app_id,feature,entitlement_id,source,status,created_at) VALUES($1,$2,$3,$4,$5,$6,'reserved',$7)",[id,owner,app,feature,ent?.id||null,source,now()]);return {id,owner,source};}),
  settleFeature:(run,outcome)=>transact(async db=>{if(!['settled','released','uncertain'].includes(outcome))throw fail(400);const r=(await db.query('SELECT * FROM itab_lite.billing_feature_usage WHERE id=$1 AND owner_id=$2 FOR UPDATE',[run.id,run.owner])).rows[0];if(!r)throw fail(404);if(['settled','released'].includes(r.status)){if(r.status!==outcome)throw fail(409);return {id:r.id,outcome};}if(outcome==='released'&&r.source==='quota')await db.query('UPDATE itab_lite.billing_entitlements SET remaining=remaining+1 WHERE id=$1',[r.entitlement_id]);await db.query('UPDATE itab_lite.billing_feature_usage SET status=$2 WHERE id=$1',[r.id,outcome]);return {id:r.id,outcome};})
 });
}
