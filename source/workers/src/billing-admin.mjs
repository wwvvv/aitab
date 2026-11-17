import {createHash,randomUUID} from 'node:crypto';
import {fail} from './security.mjs';
import {integer,requestId,aiCost,rechargeUnits} from '../../webos/ddli-lite/src/billing-contract.mjs';

const text=(value,max=200)=>{if(typeof value!=='string'||!value.trim()||value.length>max)throw fail(400,'无效文本');return value.trim();};
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
const digest=value=>createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
const product=r=>({id:r.id,version:r.version,appId:r.app_id,feature:r.feature,name:r.name,kind:r.kind,priceUnits:r.price_units,durationDays:r.duration_days,quantity:r.quantity,validDays:r.valid_days,policy:JSON.parse(r.policy),published:!!r.published});
const pack=r=>({id:r.id,version:r.version,name:r.name,amountMinor:r.amount_minor,creditUnits:r.credit_units,published:!!r.published});
const price=r=>({id:r.id,version:r.version,model:r.model,unitsPerMillionInputTokens:r.input_rate,unitsPerMillionOutputTokens:r.output_rate,maxCostUnits:r.max_cost_units,published:!!r.published});
const ledger=r=>({id:r.id,ownerId:r.owner_id,createdAt:r.created_at,type:r.type,deltaUnits:r.delta_units,frozenDeltaUnits:r.frozen_delta_units,balanceUnits:r.balance_units,referenceId:r.reference_id,appId:r.app_id,reason:r.reason});
const order=r=>({id:r.id,ownerId:r.owner_id,kind:r.kind,state:r.state,appId:r.app_id,name:r.name,priceUnits:r.price_units,amountMinor:r.amount_minor,createdAt:r.created_at});
const entitlement=r=>({id:r.id,ownerId:r.owner_id,appId:r.app_id,feature:r.feature,kind:r.kind,expiresAt:r.expires_at,remaining:r.remaining,orderId:r.order_id,revoked:!!r.revoked});
const usage=r=>({id:r.id,ownerId:r.owner_id,appId:r.app_id,model:r.model,priceId:r.price_id,priceVersion:r.price_version,state:r.state,source:r.source,inputTokens:r.input_tokens,outputTokens:r.output_tokens,costUnits:r.cost_units,maxCostUnits:r.max_cost_units,reason:r.reason,createdAt:r.created_at,settledAt:r.settled_at});

export function createBillingAdmin({db,stmt,guard,guardedBatch,session,wallet,guardError}){
 const all=async(sql,...args)=>(await stmt(sql,...args).all()).results;
 const latestPrice=model=>stmt('SELECT * FROM billing_ai_prices p WHERE model=? AND published=1 AND version=(SELECT MAX(version) FROM billing_ai_prices WHERE id=p.id) ORDER BY version DESC,id LIMIT 1',model).first();
 async function preview(ownerId,model){
  const account=await stmt('SELECT * FROM ai_accounts WHERE owner_id=?',ownerId).first(),migration=await stmt('SELECT * FROM billing_legacy_migrations WHERE owner_id=?',ownerId).first();
  const p=migration?await stmt('SELECT * FROM billing_ai_prices WHERE id=? AND version=? AND model=?',migration.price_id,migration.price_version,model).first():await latestPrice(model);
  const runs=migration?await all("SELECT m.*,r.status,r.input_tokens,r.output_tokens FROM billing_legacy_migration_runs m JOIN ai_runs r ON r.id=m.run_id AND r.owner_id=m.owner_id WHERE m.owner_id=? AND m.remaining_tokens IS NULL AND r.status IN ('settled','released') AND r.settled_at IS NOT NULL",ownerId):[];
  const remainingTokens=migration?runs.reduce((sum,r)=>sum+Math.max(0,r.frozen_tokens+r.used_tokens-(r.input_tokens??0)-(r.output_tokens??0)),0):account?Math.max(0,account.token_limit-account.used-account.reserved):0;
  const creditUnits=p?(migration?runs.reduce((sum,r)=>sum+aiCost(Math.max(0,r.frozen_tokens+r.used_tokens-(r.input_tokens??0)-(r.output_tokens??0)),0,Math.max(p.input_rate,p.output_rate),0),0):aiCost(remainingTokens,0,Math.max(p.input_rate,p.output_rate),0)):null;
  if(creditUnits!==null)integer(creditUnits);
  return {ownerId,model,eligible:!!account&&!!p&&(migration?runs.length>0:account.used+account.reserved<=account.token_limit),migrated:!!migration,remainingTokens,frozenTokens:account?.reserved??0,priceId:p?.id??null,priceVersion:p?.version??null,creditUnits};
 }
 async function replay(actor,id,operation,body){const row=await stmt('SELECT * FROM billing_requests WHERE owner_id=? AND request_id=?',actor,id).first();if(!row)return null;if(row.operation!==operation||row.body_hash!==digest(body))throw fail(409,'请求编号已用于其他交易');return JSON.parse(row.result);}
 async function commit(token,actor,id,operation,body,result,statements){
  const now=Date.now();
  try{await guardedBatch(db,token,[...statements,stmt('INSERT INTO billing_admin_audit(id,actor_id,request_id,operation,body,created_at) VALUES(?,?,?,?,?,?)',randomUUID(),actor,id,operation,JSON.stringify(body),now),stmt('INSERT INTO billing_requests(owner_id,request_id,operation,body_hash,result) VALUES(?,?,?,?,?)',actor,id,operation,digest(body),JSON.stringify(result))],{admin:true});}
  catch(error){await session(db,token,{admin:true});const old=await replay(actor,id,operation,body);if(old)return old;guardError(error);}
  return result;
 }
 async function handle(token,{path,method,query,body}){
  const actor=await session(db,token,{admin:true});
  if(method==='GET'){
   if(path==='/overview'){const r=await stmt("SELECT (SELECT COUNT(*) FROM billing_wallets) wallets,(SELECT COUNT(*) FROM billing_orders) orders,((SELECT COUNT(*) FROM billing_ai_usage WHERE state='uncertain')+(SELECT COUNT(*) FROM ai_runs WHERE status='uncertain' OR (status='reserved' AND lease_until<=CAST(unixepoch('subsec')*1000 AS INTEGER)))) uncertain").first();return r;}
   if(path==='/legacy-preview')return preview(text(query.get('ownerId')),text(query.get('model')));
   const configs={'/products':['billing_products',product],'/recharge-packages':['billing_packages',pack],'/ai-prices':['billing_ai_prices',price]};
   if(configs[path]){const [table,map]=configs[path];return {items:(await all(`SELECT * FROM ${table} p WHERE version=(SELECT MAX(version) FROM ${table} WHERE id=p.id) ORDER BY id`)).map(map)};}
   if(path==='/ai-usage'){
    const owner=query.get('ownerId')||null,cursor=query.get('cursor')||null,limit=query.get('limit')===null?50:integer(Number(query.get('limit')),{min:1,max:100});if(cursor&&cursor.length>200)throw fail(400);
    const rows=await all("SELECT * FROM (SELECT id,owner_id,app_id,model,price_id,price_version,state,source,input_tokens,output_tokens,cost_units,max_cost_units,reason,created_at,settled_at FROM billing_ai_usage UNION ALL SELECT r.id,r.owner_id,r.component,r.model,NULL,NULL,r.status,'legacy',r.input_tokens,r.output_tokens,NULL,NULL,NULL,r.created_at,r.settled_at FROM ai_runs r WHERE NOT EXISTS(SELECT 1 FROM billing_ai_usage u WHERE u.id=r.id)) WHERE (? IS NULL OR owner_id=?) AND (? IS NULL OR id>?) ORDER BY id LIMIT ?",owner,owner,cursor,cursor,limit+1);
    return {items:rows.slice(0,limit).map(usage),nextCursor:rows.length>limit?rows[limit-1].id:null};
   }
   const lists={'/wallets':['billing_wallets',r=>({ownerId:r.owner_id,availableUnits:r.available_units,frozenUnits:r.frozen_units})],'/ledger':['billing_ledger',ledger],'/orders':['billing_orders',order],'/entitlements':['billing_entitlements',entitlement]};
   if(lists[path]){const [table,map]=lists[path],owner=query.get('ownerId')||null,cursor=query.get('cursor')||null,limit=query.get('limit')===null?50:integer(Number(query.get('limit')),{min:1,max:100}),key=path==='/wallets'?'owner_id':'id';if(cursor&&cursor.length>200)throw fail(400);const rows=await all(`SELECT * FROM ${table} WHERE (? IS NULL OR owner_id=?) AND (? IS NULL OR ${key}>?) ORDER BY ${key} LIMIT ?`,owner,owner,cursor,cursor,limit+1);return {items:rows.slice(0,limit).map(map),nextCursor:rows.length>limit?rows[limit-1][key]:null};}
   throw fail(404);
  }
  if(method!=='POST'||!body||typeof body!=='object'||Array.isArray(body))throw fail(404);
  const id=requestId(body.requestId),operation=`admin${path}`,old=await replay(actor.id,id,operation,body);if(old)return old;
  const now=Date.now();
  if(['/products','/recharge-packages','/ai-prices'].includes(path)){
   const configId=text(body.id),expected=integer(body.expectedVersion),version=integer(expected+1,{min:1}),published=body.published;if(typeof published!=='boolean')throw fail(400);
   let table,insert,result;
   if(path==='/products'){
    const appId=text(body.appId),feature=text(body.feature),name=text(body.name),kind=text(body.kind),priceUnits=integer(body.priceUnits),policy=body.policy??'';
    if(typeof policy!=='string'||policy.length>2000||appId!=='reader'||!['subscription','quota','permanent'].includes(kind))throw fail(400);
    if(kind==='permanent'&&published)throw fail(400,'永久商品只能保存草稿');
    if(kind==='quota'&&feature!=='ai'||kind==='subscription'&&feature!=='ai-context'||kind==='permanent'&&!['ai','ai-context'].includes(feature))throw fail(400,'功能不可执行');
    const durationDays=body.durationDays??null,quantity=body.quantity??null,validDays=body.validDays??null;
    if(kind==='subscription'&&(![30,365].includes(durationDays)||quantity!==null||validDays!==null)||kind==='quota'&&(durationDays!==null||quantity===null)||kind==='permanent'&&(durationDays!==null||quantity!==null||validDays!==null))throw fail(400);
    if(quantity!==null)integer(quantity,{min:1});if(validDays!==null)integer(validDays,{min:1,max:36500});
    table='billing_products';result={id:configId,version,appId,feature,name,kind,priceUnits,durationDays,quantity,validDays,policy,published};insert=stmt('INSERT INTO billing_products(id,version,app_id,feature,name,kind,price_units,duration_days,quantity,valid_days,policy,published) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',configId,version,appId,feature,name,kind,priceUnits,durationDays,quantity,validDays,JSON.stringify(policy),+published);
   }else if(path==='/recharge-packages'){
    const name=text(body.name),amountMinor=integer(body.amountMinor,{min:1}),creditUnits=integer(body.creditUnits,{min:1});if(creditUnits!==rechargeUnits(amountMinor))throw fail(400,'充值积分与兑换比例不符');
    table='billing_packages';result={id:configId,version,name,amountMinor,creditUnits,published};insert=stmt('INSERT INTO billing_packages(id,version,name,amount_minor,credit_units,published) VALUES(?,?,?,?,?,?)',configId,version,name,amountMinor,creditUnits,+published);
   }else{
    const model=text(body.model),input=integer(body.unitsPerMillionInputTokens),output=integer(body.unitsPerMillionOutputTokens),max=integer(body.maxCostUnits,{min:1});
    table='billing_ai_prices';result={id:configId,version,model,unitsPerMillionInputTokens:input,unitsPerMillionOutputTokens:output,maxCostUnits:max,published};insert=stmt('INSERT INTO billing_ai_prices(id,version,model,input_rate,output_rate,max_cost_units,published) VALUES(?,?,?,?,?,?,?)',configId,version,model,input,output,max,+published);
   }
   return commit(token,actor.id,id,operation,body,result,[guard(`COALESCE((SELECT MAX(version) FROM ${table} WHERE id=?),0)=?`,configId,expected),insert]);
  }
  if(path==='/adjustments'){
   const owner=text(body.ownerId),delta=integer(body.deltaUnits,{min:-Number.MAX_SAFE_INTEGER}),reason=text(body.reason,1000);if(!delta)throw fail(400);
   const balance=await wallet(owner),next=balance.availableUnits+delta;if(!Number.isSafeInteger(next)||next<0)throw fail(409,'余额不足或超出范围');const result={ownerId:owner,deltaUnits:delta,wallet:{...balance,availableUnits:next}};
   return commit(token,actor.id,id,operation,body,result,[guard('EXISTS(SELECT 1 FROM members WHERE id=?)',owner),stmt('INSERT INTO billing_wallets(owner_id) VALUES(?) ON CONFLICT(owner_id) DO NOTHING',owner),guard('EXISTS(SELECT 1 FROM billing_wallets WHERE owner_id=? AND available_units=? AND frozen_units=?)',owner,balance.availableUnits,balance.frozenUnits),stmt("INSERT INTO billing_ledger(id,owner_id,created_at,type,delta_units,frozen_delta_units,balance_units,reference_id,reason) VALUES(?,?,?,'adjustment',?,0,?,?,?)",randomUUID(),owner,now,delta,next,id,reason)]);
  }
  if(path==='/refunds'){
   const orderId=text(body.orderId),reason=text(body.reason,1000),row=await stmt('SELECT * FROM billing_orders WHERE id=?',orderId).first();if(!row)throw fail(404);if(row.kind!=='purchase'||row.state!=='completed')throw fail(409,'仅支持站内商品退款，充值退款需渠道核实');
   const ent=await stmt('SELECT * FROM billing_entitlements WHERE order_id=?',orderId).first();if(!ent||ent.revoked)throw fail(409);if(ent.kind==='quota'&&ent.remaining!==ent.initial_quantity||ent.kind==='subscription'&&ent.expires_at-row.created_at<=0)throw fail(409,'权益已使用，需人工审核');
   const p=await stmt('SELECT * FROM billing_products WHERE id=? AND version=?',row.product_id,row.product_version).first();if(!p)throw fail(409);
   if(ent.kind==='subscription'&&ent.expires_at-p.duration_days*86400000<=now)throw fail(409,'订阅已生效，需人工审核');
   const refundId=randomUUID(),result={id:refundId,orderId,state:'completed',priceUnits:row.price_units};
   return commit(token,actor.id,id,operation,body,result,[guard("EXISTS(SELECT 1 FROM billing_orders WHERE id=? AND kind='purchase' AND state='completed')",orderId),guard('EXISTS(SELECT 1 FROM billing_entitlements WHERE id=? AND revoked=0 AND remaining IS ? AND expires_at IS ?)',ent.id,ent.remaining,ent.expires_at),guard("NOT EXISTS(SELECT 1 FROM billing_feature_runs WHERE entitlement_id=? AND state<>'released') AND NOT EXISTS(SELECT 1 FROM billing_ai_usage WHERE entitlement_id=? AND state<>'released')",ent.id,ent.id),...(ent.kind==='subscription'?[guard("NOT EXISTS(SELECT 1 FROM billing_entitlements WHERE owner_id=? AND app_id=? AND feature=? AND kind='subscription' AND revoked=0 AND expires_at>?)",ent.owner_id,ent.app_id,ent.feature,ent.expires_at),guard('?>?',ent.expires_at-p.duration_days*86400000,Date.now())]:[]),stmt('UPDATE billing_entitlements SET revoked=1 WHERE id=?',ent.id),stmt("UPDATE billing_orders SET state='refunded' WHERE id=?",orderId),stmt("INSERT INTO billing_orders(id,owner_id,kind,state,app_id,name,price_units,created_at,reason) VALUES(?,?,'refund','completed',?,?,?,?,?)",refundId,row.owner_id,row.app_id,row.name,row.price_units,now,reason),stmt("INSERT INTO billing_ledger(id,owner_id,created_at,type,delta_units,frozen_delta_units,balance_units,reference_id,app_id,reason) SELECT ?,owner_id,?,'refund',?,0,available_units+?,?,?,? FROM billing_wallets WHERE owner_id=?",randomUUID(),now,row.price_units,row.price_units,refundId,row.app_id,reason,row.owner_id)]);
  }
  if(path==='/ai-resolutions'){
   const usageId=text(body.usageId),reason=text(body.reason,1000),outcome=body.outcome,row=await stmt('SELECT * FROM billing_ai_usage WHERE id=?',usageId).first();if(!['settled','released'].includes(outcome))throw fail(400);
   if(!row){
    const legacy=await stmt('SELECT * FROM ai_runs WHERE id=?',usageId).first();if(!legacy)throw fail(404);if(legacy.status!=='uncertain'&&!(legacy.status==='reserved'&&legacy.lease_until<=Date.now()))throw fail(409);
    const input=outcome==='settled'?integer(body.inputTokens):null,output=outcome==='settled'?integer(body.outputTokens):null,total=(input??0)+(output??0);integer(total);
    const migrated=await stmt('SELECT r.used_tokens,m.price_id,m.price_version,p.input_rate,p.output_rate FROM billing_legacy_migration_runs r JOIN billing_legacy_migrations m ON m.owner_id=r.owner_id JOIN billing_ai_prices p ON p.id=m.price_id AND p.version=m.price_version WHERE r.owner_id=? AND r.run_id=?',legacy.owner_id,usageId).first();
    const oldTotal=(legacy.input_tokens??0)+(legacy.output_tokens??0),change=total-oldTotal;
    const statements=[guard("EXISTS(SELECT 1 FROM ai_runs WHERE id=? AND owner_id=? AND status=? AND (status='uncertain' OR lease_until<=CAST(unixepoch('subsec')*1000 AS INTEGER)) AND settled_at IS ? AND input_tokens IS ? AND output_tokens IS ?)",usageId,legacy.owner_id,legacy.status,legacy.settled_at,legacy.input_tokens,legacy.output_tokens),guard('EXISTS(SELECT 1 FROM ai_accounts WHERE owner_id=? AND reserved>=? AND used+? BETWEEN 0 AND 9007199254740991)',legacy.owner_id,legacy.reserved_tokens,legacy.settled_at===null?total:change)];
    if(total>legacy.reserved_tokens+(migrated?.used_tokens??0)){
     if(migrated){const excess=aiCost(total-legacy.reserved_tokens-migrated.used_tokens,0,Math.max(migrated.input_rate,migrated.output_rate),0);statements.push(stmt("INSERT INTO billing_ledger(id,owner_id,created_at,type,delta_units,frozen_delta_units,balance_units,reference_id,reason) SELECT ?,owner_id,?,'legacy_excess',?,0,available_units-?,?,? FROM billing_wallets WHERE owner_id=?",randomUUID(),now,-excess,excess,usageId,reason,legacy.owner_id));}
     else statements.push(guard('NOT EXISTS(SELECT 1 FROM billing_legacy_migration_runs WHERE owner_id=? AND run_id=?)',legacy.owner_id,usageId));
    }
    if(legacy.settled_at!==null)statements.push(stmt('UPDATE ai_accounts SET reserved=reserved-?,used=used+? WHERE owner_id=?',legacy.reserved_tokens,change,legacy.owner_id));
    statements.push(stmt('UPDATE ai_runs SET status=?,input_tokens=?,output_tokens=?,settled_at=? WHERE id=? AND owner_id=?',outcome,input,output,legacy.settled_at??now,usageId,legacy.owner_id));
    return commit(token,actor.id,id,operation,body,{id:usageId,state:outcome,legacy:true},statements);
   }
   if(row.state!=='uncertain')throw fail(409);
   let input=null,output=null,cost=0;if(outcome==='settled'){input=integer(body.inputTokens);output=integer(body.outputTokens);if(input>row.input_limit||output>row.output_limit)throw fail(409);if(row.source==='wallet'){cost=aiCost(input,output,row.input_rate,row.output_rate);if(cost>row.max_cost_units)throw fail(409);}}
   const result={id:usageId,state:outcome,costUnits:outcome==='settled'?cost:null};const statements=[guard("EXISTS(SELECT 1 FROM billing_ai_usage WHERE id=? AND state='uncertain')",usageId),stmt('UPDATE billing_ai_usage SET state=?,input_tokens=?,output_tokens=?,cost_units=?,reason=?,settled_at=? WHERE id=?',outcome,input,output,outcome==='settled'?cost:null,reason,now,usageId)];
   if(row.source==='wallet')statements.push(stmt("INSERT INTO billing_ledger(id,owner_id,created_at,type,delta_units,frozen_delta_units,balance_units,reference_id,app_id,reason) SELECT ?,owner_id,?,'ai_settle',?,-?,available_units+?,?,?,? FROM billing_wallets WHERE owner_id=?",randomUUID(),now,row.max_cost_units-cost,row.max_cost_units,row.max_cost_units-cost,usageId,row.app_id,reason,row.owner_id));
   else if(outcome==='released')statements.push(stmt('UPDATE billing_entitlements SET remaining=remaining+1 WHERE id=? AND owner_id=?',row.entitlement_id,row.owner_id));
   if(row.context_entitlement_id)statements.push(guard("EXISTS(SELECT 1 FROM billing_feature_runs WHERE id=? AND owner_id=? AND state IN ('reserved','uncertain'))",usageId,row.owner_id),stmt('UPDATE billing_feature_runs SET state=? WHERE id=? AND owner_id=?',outcome,usageId,row.owner_id));
   return commit(token,actor.id,id,operation,body,result,statements);
  }
  if(path==='/legacy-migrations'){
   const owner=text(body.ownerId),model=text(body.model),reason=text(body.reason,1000),version=integer(body.priceVersion,{min:1}),expected=integer(body.expectedRemainingTokens),account=await stmt('SELECT * FROM ai_accounts WHERE owner_id=?',owner).first(),migration=await stmt('SELECT * FROM billing_legacy_migrations WHERE owner_id=?',owner).first();
   const p=migration?await stmt('SELECT * FROM billing_ai_prices WHERE id=? AND version=? AND model=?',migration.price_id,migration.price_version,model).first():await latestPrice(model);if(!account||!p||p.version!==version)throw fail(409,'旧额度或费率不可用');
   if(migration){
    const runs=await all("SELECT m.*,r.status,r.input_tokens,r.output_tokens,r.settled_at FROM billing_legacy_migration_runs m JOIN ai_runs r ON r.id=m.run_id AND r.owner_id=m.owner_id WHERE m.owner_id=? AND m.remaining_tokens IS NULL AND r.status IN ('settled','released') AND r.settled_at IS NOT NULL",owner);
    if(!runs.length)throw fail(409,'没有可补记的冻结额度');let remaining=0,credit=0;const statements=[];
    for(const r of runs){const tokens=Math.max(0,r.frozen_tokens+r.used_tokens-(r.input_tokens??0)-(r.output_tokens??0)),units=aiCost(tokens,0,Math.max(p.input_rate,p.output_rate),0);remaining+=tokens;credit+=units;statements.push(guard("EXISTS(SELECT 1 FROM billing_legacy_migration_runs m JOIN ai_runs r ON r.id=m.run_id AND r.owner_id=m.owner_id WHERE m.owner_id=? AND m.run_id=? AND m.remaining_tokens IS NULL AND r.status=? AND r.input_tokens IS ? AND r.output_tokens IS ? AND r.settled_at IS ?)",owner,r.run_id,r.status,r.input_tokens,r.output_tokens,r.settled_at),stmt('UPDATE billing_legacy_migration_runs SET remaining_tokens=?,credit_units=? WHERE owner_id=? AND run_id=?',tokens,units,owner,r.run_id));}
    integer(remaining);integer(credit);if(remaining!==expected)throw fail(409,'可补记额度已变化');const result={ownerId:owner,model,priceId:p.id,priceVersion:version,remainingTokens:remaining,creditUnits:credit};
    statements.push(stmt("INSERT INTO billing_ledger(id,owner_id,created_at,type,delta_units,frozen_delta_units,balance_units,reference_id,reason) SELECT ?,owner_id,?,'legacy_reconciliation',?,0,available_units+?,?,? FROM billing_wallets WHERE owner_id=?",randomUUID(),now,credit,credit,id,reason,owner));
    return commit(token,actor.id,id,operation,body,result,statements);
   }
   if(account.used+account.reserved>account.token_limit)throw fail(409,'旧额度存在超支，须先人工核实');
   const remaining=Math.max(0,account.token_limit-account.used-account.reserved);if(remaining!==expected)throw fail(409,'旧额度已变化');const credit=aiCost(remaining,0,Math.max(p.input_rate,p.output_rate),0),result={ownerId:owner,model,priceId:p.id,priceVersion:version,remainingTokens:remaining,creditUnits:credit,frozenTokens:account.reserved};
   const frozen=await all("SELECT id,reserved_tokens,status,input_tokens,output_tokens,settled_at FROM ai_runs WHERE owner_id=? AND status IN ('reserved','uncertain')",owner);
   return commit(token,actor.id,id,operation,body,result,[guard('EXISTS(SELECT 1 FROM ai_accounts WHERE owner_id=? AND token_limit=? AND used=? AND reserved=?)',owner,account.token_limit,account.used,account.reserved),guard("(?=(SELECT COUNT(*) FROM ai_runs WHERE owner_id=? AND status IN ('reserved','uncertain')))",frozen.length,owner),...frozen.map(r=>guard('EXISTS(SELECT 1 FROM ai_runs WHERE owner_id=? AND id=? AND status=? AND reserved_tokens=? AND settled_at IS ? AND input_tokens IS ? AND output_tokens IS ?)',owner,r.id,r.status,r.reserved_tokens,r.settled_at,r.input_tokens,r.output_tokens)),guard('NOT EXISTS(SELECT 1 FROM billing_legacy_migrations WHERE owner_id=?)',owner),guard('EXISTS(SELECT 1 FROM billing_ai_prices p WHERE id=? AND version=? AND published=1 AND version=(SELECT MAX(version) FROM billing_ai_prices WHERE id=p.id))',p.id,version),stmt('INSERT INTO billing_wallets(owner_id) VALUES(?) ON CONFLICT(owner_id) DO NOTHING',owner),stmt('INSERT INTO billing_legacy_migrations(owner_id,price_id,price_version,remaining_tokens,credit_units,reason,created_at) VALUES(?,?,?,?,?,?,?)',owner,p.id,version,remaining,credit,reason,now),...frozen.map(r=>stmt('INSERT INTO billing_legacy_migration_runs(owner_id,run_id,frozen_tokens,used_tokens,remaining_tokens,credit_units) VALUES(?,?,?,?,NULL,NULL)',owner,r.id,r.reserved_tokens,r.settled_at===null?0:(r.input_tokens??0)+(r.output_tokens??0))),stmt("INSERT INTO billing_ledger(id,owner_id,created_at,type,delta_units,frozen_delta_units,balance_units,reference_id,reason) SELECT ?,owner_id,?,'legacy_migration',?,0,available_units+?,?,? FROM billing_wallets WHERE owner_id=?",randomUUID(),now,credit,credit,id,reason,owner)]);
  }
  throw fail(404);
 }
 return handle;
}
