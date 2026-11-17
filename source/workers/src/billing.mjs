import {createHash,randomUUID} from 'node:crypto';
import {session,guardedBatch,fail} from './security.mjs';
import {POINT_SCALE,POINTS_PER_YUAN,integer,requestId,aiCost} from '../../webos/ddli-lite/src/billing-contract.mjs';
import {createBillingAdmin} from './billing-admin.mjs';

export function createBilling({db}){
 const stmt=(sql,...args)=>db.prepare(sql).bind(...args);
 const walletDto=row=>({availableUnits:Number(row?.available_units||0),frozenUnits:Number(row?.frozen_units||0),scale:POINT_SCALE,pointsPerYuan:POINTS_PER_YUAN,rechargeEnabled:false});
 const priceDto=row=>row?{id:row.id,version:row.version,model:row.model,unitsPerMillionInputTokens:row.input_rate,unitsPerMillionOutputTokens:row.output_rate,maxCostUnits:row.max_cost_units,published:Boolean(row.published)}:null;
 const getPrice=model=>stmt(`SELECT * FROM billing_ai_prices p WHERE model=? AND published=1 AND version=(SELECT MAX(version) FROM billing_ai_prices WHERE id=p.id) ORDER BY version DESC,id LIMIT 1`,model).first();
 const wallet=async owner=>walletDto(await stmt('SELECT * FROM billing_wallets WHERE owner_id=?',owner).first());
 const guard=(sql,...args)=>stmt(`INSERT INTO billing_guards(valid) SELECT 0 WHERE NOT (${sql})`,...args);
 const mapError=error=>{if(/BILLING_BALANCE_CONFLICT|billing_guard(?:s|_check)|CHECK constraint|UNIQUE constraint/i.test(String(error?.message)))throw fail(409,'余额不足或账单状态已变化');throw error;};
 const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
 const hash=value=>createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
 const requestRecord=async(owner,id,operation,body)=>{
  const digest=hash(body),row=await stmt('SELECT * FROM billing_requests WHERE owner_id=? AND request_id=?',owner,id).first();
  if(row){if(row.operation!==operation||row.body_hash!==digest)throw fail(409,'请求编号已用于其他交易');return {digest,result:JSON.parse(row.result)};}
  return {digest,result:null};
 };
 const saveRequest=(owner,id,operation,digest,result)=>stmt('INSERT INTO billing_requests(owner_id,request_id,operation,body_hash,result) VALUES(?,?,?,?,?)',owner,id,operation,digest,JSON.stringify(result));
 const orderDto=r=>({id:r.id,kind:r.kind,state:r.state,appId:r.app_id,name:r.name,priceUnits:r.price_units,amountMinor:r.amount_minor,createdAt:r.created_at});
 const entitlementDto=r=>({id:r.id,appId:r.app_id,feature:r.feature,kind:r.kind,expiresAt:r.expires_at,remaining:r.remaining,orderId:r.order_id});
 function page(query){
  const limit=query.get('limit')===null?50:Number(query.get('limit'));integer(limit,{min:1,max:100});
  const raw=query.get('cursor');let cursor=null;
  if(raw!==null){const match=/^([0-9]{1,16}):([A-Za-z0-9_-]{1,120})$/.exec(raw);if(!match)throw fail(400);cursor={createdAt:integer(Number(match[1])),id:match[2]};}
  return {limit,cursor};
 }
 const handleAdmin=createBillingAdmin({db,stmt,guard,guardedBatch,session,wallet,guardError:mapError,requestRecord,saveRequest,hash,settleAi});
 async function aiStatus(token,{model}){
  const actor=await session(db,token);if(model==null||model==='')return {wallet:await wallet(actor.id),price:null,enabled:false};
  if(typeof model!=='string'||model.length>200)throw fail(400);
  const price=priceDto(await getPrice(model));return {wallet:await wallet(actor.id),price,enabled:Boolean(price)};
 }
 async function reserveAi(token,input){
  const actor=await session(db,token);const id=requestId(input.requestId);
  if(typeof input.appId!=='string'||!input.appId||input.appId.length>120||typeof input.model!=='string'||!input.model||input.model.length>200||typeof input.requestHash!=='string'||!/^[a-f0-9]{64}$/.test(input.requestHash))throw fail(400);
  const inLimit=integer(input.inputTokenLimit),outLimit=integer(input.outputTokenLimit),authorized=integer(input.maxCostUnits);
  const price=await getPrice(input.model);if(!price)throw fail(409,'模型未配置价格');
  const now=Date.now();
  const quota=input.appId==='reader'?await stmt("SELECT id FROM billing_entitlements WHERE owner_id=? AND app_id='reader' AND feature='ai' AND kind='quota' AND revoked=0 AND remaining>0 AND (expires_at IS NULL OR expires_at>?) ORDER BY expires_at IS NULL,expires_at,id LIMIT 1",actor.id,now).first():null;
  if(input.extendedContext!==undefined&&typeof input.extendedContext!=='boolean')throw fail(400);
  if(input.extendedContext&&input.appId!=='reader')throw fail(400);
  const context=input.extendedContext?await stmt("SELECT id FROM billing_entitlements WHERE owner_id=? AND app_id='reader' AND feature='ai-context' AND kind='subscription' AND revoked=0 AND expires_at>? ORDER BY expires_at DESC LIMIT 1",actor.id,now).first():null;
  if(input.extendedContext&&!context)throw fail(403,'扩展上下文需要有效订阅');
  const cap=quota?0:aiCost(inLimit,outLimit,price.input_rate,price.output_rate);
  if(cap>authorized||cap>price.max_cost_units)throw fail(409,'授权额度不足');
  const statements=[
   stmt('INSERT INTO billing_wallets(owner_id) VALUES(?) ON CONFLICT(owner_id) DO NOTHING',actor.id),
   guard('EXISTS(SELECT 1 FROM billing_ai_prices p WHERE p.id=? AND p.version=? AND p.published=1 AND p.version=(SELECT MAX(version) FROM billing_ai_prices WHERE id=p.id))',price.id,price.version),
   ...(!quota&&input.appId==='reader'?[guard("NOT EXISTS(SELECT 1 FROM billing_entitlements WHERE owner_id=? AND app_id='reader' AND feature='ai' AND kind='quota' AND revoked=0 AND remaining>0 AND (expires_at IS NULL OR expires_at>?))",actor.id,now)]:[]),
   ...(quota?[guard("EXISTS(SELECT 1 FROM billing_entitlements WHERE id=? AND owner_id=? AND revoked=0 AND remaining>0 AND (expires_at IS NULL OR expires_at>?))",quota.id,actor.id,now),stmt('UPDATE billing_entitlements SET remaining=remaining-1 WHERE id=? AND owner_id=?',quota.id,actor.id)]:[]),
   stmt("INSERT INTO billing_ai_usage(id,owner_id,request_hash,app_id,model,price_id,price_version,input_rate,output_rate,max_cost_units,input_limit,output_limit,state,source,entitlement_id,context_entitlement_id,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?, 'reserved',?,?,?,?)",id,actor.id,input.requestHash,input.appId,input.model,price.id,price.version,price.input_rate,price.output_rate,cap,inLimit,outLimit,quota?'quota':'wallet',quota?.id||null,context?.id||null,now),
   ...(context?[guard("EXISTS(SELECT 1 FROM billing_entitlements WHERE id=? AND owner_id=? AND revoked=0 AND expires_at>?)",context.id,actor.id,now),stmt("INSERT INTO billing_feature_runs(id,owner_id,request_hash,entitlement_id,state,created_at) VALUES(?,?,?,?,'reserved',?)",id,actor.id,input.requestHash,context.id,now)]:[])
  ];
  if(!quota)statements.push(stmt("INSERT INTO billing_ledger(id,owner_id,created_at,type,delta_units,frozen_delta_units,balance_units,reference_id,app_id) SELECT ?,owner_id,?,'ai_reserve',-?, ?,available_units-?, ?,? FROM billing_wallets WHERE owner_id=?",randomUUID(),now,cap,cap,cap,id,input.appId,actor.id));
  try{await guardedBatch(db,token,statements);}catch(error){mapError(error);}
  return {id,owner:actor.id};
 }
 async function settleAi(run,outcome,usage){
  if(!run||typeof run.id!=='string'||typeof run.owner!=='string'||!['settled','released','uncertain'].includes(outcome))throw fail(400);
  const row=await stmt('SELECT * FROM billing_ai_usage WHERE id=? AND owner_id=?',run.id,run.owner).first();if(!row)throw fail(404);
  if(!['reserved','uncertain'].includes(row.state))throw fail(409,'账单已结算');
  let input=null,output=null,cost=0;
  if(outcome==='settled'){
   input=integer(usage?.inputTokens);output=integer(usage?.outputTokens);
   if(input>row.input_limit||output>row.output_limit)throw fail(409,'用量超出授权');
   if(row.source==='wallet'){cost=aiCost(input,output,row.input_rate,row.output_rate);if(cost>row.max_cost_units)throw fail(409,'费用超出授权');}
  }
  const now=Date.now(),statements=[guard("EXISTS(SELECT 1 FROM billing_ai_usage WHERE id=? AND owner_id=? AND state IN ('reserved','uncertain'))",run.id,run.owner),stmt('UPDATE billing_ai_usage SET state=?,input_tokens=?,output_tokens=?,cost_units=?,settled_at=? WHERE id=? AND owner_id=?',outcome,input,output,outcome==='settled'?cost:null,outcome==='uncertain'?null:now,run.id,run.owner)];
  if(outcome!=='uncertain'&&row.source==='wallet')statements.push(stmt("INSERT INTO billing_ledger(id,owner_id,created_at,type,delta_units,frozen_delta_units,balance_units,reference_id,app_id) SELECT ?,owner_id,?,'ai_settle',?, -?,available_units+?, ?,? FROM billing_wallets WHERE owner_id=?",randomUUID(),now,row.max_cost_units-cost,row.max_cost_units,row.max_cost_units-cost,run.id,row.app_id,run.owner));
  if(outcome==='released'&&row.source==='quota')statements.push(stmt('UPDATE billing_entitlements SET remaining=remaining+1 WHERE id=? AND owner_id=?',row.entitlement_id,run.owner));
  if(row.context_entitlement_id)statements.push(guard("EXISTS(SELECT 1 FROM billing_feature_runs WHERE id=? AND owner_id=? AND state IN ('reserved','uncertain'))",run.id,run.owner),stmt('UPDATE billing_feature_runs SET state=? WHERE id=? AND owner_id=?',outcome,run.id,run.owner));
  try{await db.batch(statements);}catch(error){mapError(error);}
  return {id:run.id,state:outcome,costUnits:outcome==='settled'?cost:null,wallet:await wallet(run.owner)};
 }
 async function purchase(token,actor,body){
  const id=requestId(body?.requestId);if(typeof body.productId!=='string'||!body.productId||body.productId.length>120)throw fail(400);
  integer(body.version,{min:1});const record=await requestRecord(actor.id,id,'purchase',body);if(record.result)return record.result;
  const product=await stmt('SELECT * FROM billing_products WHERE id=? AND version=? AND published=1 AND version=(SELECT MAX(version) FROM billing_products WHERE id=?)',body.productId,body.version,body.productId).first();
  if(!product||product.kind==='permanent')throw fail(409,'商品不可购买');
  if(product.app_id!=='reader'||!((product.kind==='quota'&&product.feature==='ai')||(product.kind==='subscription'&&product.feature==='ai-context')))throw fail(409,'商品未连接受控能力');
  if(product.kind==='quota')integer(product.quantity,{min:1});else if(![30,365].includes(product.duration_days))throw fail(409,'订阅周期无效');
  const now=Date.now(),balance=await wallet(actor.id);
  if(balance.availableUnits<product.price_units)throw fail(409,'积分不足');
  const previous=product.kind==='subscription'?await stmt("SELECT MAX(expires_at) AS expires FROM billing_entitlements WHERE owner_id=? AND app_id=? AND feature=? AND kind='subscription' AND revoked=0",actor.id,product.app_id,product.feature).first():null;
  const expires=product.kind==='subscription'?Math.max(now,previous?.expires||0)+product.duration_days*86400000:product.valid_days?now+product.valid_days*86400000:null;
  integer(expires??0);const entitlementId=randomUUID(),orderId=randomUUID();
  const order={id:orderId,kind:'purchase',state:'completed',appId:product.app_id,name:product.name,priceUnits:product.price_units,amountMinor:null,createdAt:now};
  const entitlement={id:entitlementId,appId:product.app_id,feature:product.feature,kind:product.kind,expiresAt:expires,remaining:product.kind==='quota'?product.quantity:null,orderId};
  const result={order,wallet:{...balance,availableUnits:balance.availableUnits-product.price_units},entitlement};
  const statements=[
   stmt('INSERT INTO billing_wallets(owner_id) VALUES(?) ON CONFLICT(owner_id) DO NOTHING',actor.id),
   guard('EXISTS(SELECT 1 FROM billing_products p WHERE p.id=? AND p.version=? AND p.published=1 AND p.version=(SELECT MAX(version) FROM billing_products WHERE id=p.id))',product.id,product.version),
   guard('EXISTS(SELECT 1 FROM billing_wallets WHERE owner_id=? AND available_units=? AND frozen_units=?)',actor.id,balance.availableUnits,balance.frozenUnits),
   ...(product.kind==='subscription'?[guard("COALESCE((SELECT MAX(expires_at) FROM billing_entitlements WHERE owner_id=? AND app_id=? AND feature=? AND kind='subscription' AND revoked=0),0)=?",actor.id,product.app_id,product.feature,previous?.expires||0)]:[]),
   stmt("INSERT INTO billing_orders(id,owner_id,kind,state,app_id,name,price_units,product_id,product_version,created_at) VALUES(?,?,'purchase','completed',?,?,?,?,?,?)",orderId,actor.id,product.app_id,product.name,product.price_units,product.id,product.version,now),
   stmt("INSERT INTO billing_ledger(id,owner_id,created_at,type,delta_units,frozen_delta_units,balance_units,reference_id,app_id) VALUES(?,?,?,'purchase',?,0,?,?,?)",randomUUID(),actor.id,now,-product.price_units,result.wallet.availableUnits,orderId,product.app_id),
   stmt('INSERT INTO billing_entitlements(id,owner_id,app_id,feature,kind,expires_at,remaining,initial_quantity,order_id) VALUES(?,?,?,?,?,?,?,?,?)',entitlementId,actor.id,product.app_id,product.feature,product.kind,expires,entitlement.remaining,entitlement.remaining,orderId),
   saveRequest(actor.id,id,'purchase',record.digest,result)
  ];
  try{await guardedBatch(db,token,statements);}catch(error){const replay=await requestRecord(actor.id,id,'purchase',body);if(replay.result)return replay.result;mapError(error);}
  return result;
 }
 async function rechargeOrder(token,actor,body){
  const id=requestId(body?.requestId);if(typeof body.packageId!=='string'||!body.packageId||body.packageId.length>120)throw fail(400);integer(body.version,{min:1});
  const record=await requestRecord(actor.id,id,'recharge',body);if(record.result)return record.result;
  const item=await stmt('SELECT * FROM billing_packages p WHERE id=? AND version=? AND published=1 AND version=(SELECT MAX(version) FROM billing_packages WHERE id=p.id)',body.packageId,body.version).first();
  if(!item)throw fail(409,'充值套餐不可用');
  const now=Date.now(),order={id:randomUUID(),kind:'recharge',state:'pending_channel',appId:null,name:item.name,priceUnits:item.credit_units,amountMinor:item.amount_minor,createdAt:now};
  try{await guardedBatch(db,token,[
   guard('EXISTS(SELECT 1 FROM billing_packages p WHERE p.id=? AND p.version=? AND p.published=1 AND p.version=(SELECT MAX(version) FROM billing_packages WHERE id=p.id))',item.id,item.version),
   stmt("INSERT INTO billing_orders(id,owner_id,kind,state,name,price_units,amount_minor,credit_units,product_id,product_version,created_at) VALUES(?,?,'recharge','pending_channel',?,?,?,?,?,?,?)",order.id,actor.id,item.name,item.credit_units,item.amount_minor,item.credit_units,item.id,item.version,now),
   saveRequest(actor.id,id,'recharge',record.digest,order)
  ]);}catch(error){const replay=await requestRecord(actor.id,id,'recharge',body);if(replay.result)return replay.result;mapError(error);}
  return order;
 }
 async function confirmRecharge({orderId,externalId,amountMinor,currency,evidence}){
  if(typeof orderId!=='string'||typeof externalId!=='string'||!externalId||externalId.length>200||currency!=='CNY'||typeof evidence!=='string'||!evidence.trim()||evidence.length>2000)throw fail(400);
  integer(amountMinor,{min:1});const row=await stmt("SELECT * FROM billing_orders WHERE id=? AND kind='recharge'",orderId).first();
  if(!row)throw fail(404);if(row.amount_minor!==amountMinor)throw fail(409,'付款金额不符');
  if(row.state==='completed'){if(row.external_id!==externalId)throw fail(409);return orderDto(row);}
  const now=Date.now();
  try{await db.batch([
   guard("EXISTS(SELECT 1 FROM billing_orders WHERE id=? AND state='pending_channel' AND amount_minor=?)",orderId,amountMinor),
   stmt('INSERT INTO billing_wallets(owner_id) VALUES(?) ON CONFLICT(owner_id) DO NOTHING',row.owner_id),
   stmt("UPDATE billing_orders SET state='completed',external_id=?,reason=? WHERE id=?",externalId,evidence,orderId),
   stmt("INSERT INTO billing_ledger(id,owner_id,created_at,type,delta_units,frozen_delta_units,balance_units,reference_id,reason) SELECT ?,owner_id,?,'recharge',?,0,available_units+?,?,? FROM billing_wallets WHERE owner_id=?",randomUUID(),now,row.credit_units,row.credit_units,orderId,evidence,row.owner_id)
  ]);}catch(error){const current=await stmt('SELECT * FROM billing_orders WHERE id=?',orderId).first();if(current?.state==='completed'&&current.external_id===externalId)return orderDto(current);mapError(error);}
  return orderDto({...row,state:'completed'});
 }
 async function authorizeFeature(token,{appId,feature,requestId:id}){
  const actor=await session(db,token);id=requestId(id);
  if(typeof appId!=='string'||typeof feature!=='string'||!appId||!feature)throw fail(400);
  if(appId!=='reader'||feature!=='ai-context')return {id,owner:actor.id,source:'free'};
  const now=Date.now(),row=await stmt("SELECT id,expires_at FROM billing_entitlements WHERE owner_id=? AND app_id=? AND feature=? AND kind='subscription' AND revoked=0 AND expires_at>? ORDER BY expires_at DESC LIMIT 1",actor.id,appId,feature,now).first();
  if(!row)throw fail(403,'该功能需要有效订阅');
  try{await guardedBatch(db,token,[
   guard("EXISTS(SELECT 1 FROM billing_entitlements WHERE id=? AND owner_id=? AND revoked=0 AND expires_at>?)",row.id,actor.id,now),
   stmt("INSERT INTO billing_feature_runs(id,owner_id,request_hash,entitlement_id,state,created_at) VALUES(?,?,?,?,'reserved',?)",id,actor.id,hash({appId,feature}),row.id,now)
  ]);}catch(error){mapError(error);}
  return {id,owner:actor.id,source:'subscription',entitlementId:row.id,expiresAt:row.expires_at};
 }
 async function settleFeature(run,outcome){
  if(!run||!['free','subscription'].includes(run.source)||!['settled','released','uncertain'].includes(outcome))throw fail(400);
  if(run.source==='subscription')try{await db.batch([
   guard("EXISTS(SELECT 1 FROM billing_feature_runs WHERE id=? AND owner_id=? AND state IN ('reserved','uncertain'))",run.id,run.owner),
   stmt('UPDATE billing_feature_runs SET state=? WHERE id=? AND owner_id=?',outcome,run.id,run.owner)
  ]);}catch(error){mapError(error);}
  return {id:run.id,state:outcome};
 }
 async function handle(token,{admin,method,path,query=new URLSearchParams(),body}){
  const actor=await session(db,token,{admin});
  if(admin)return handleAdmin(token,{method,path,query,body});
  if(!admin&&method==='GET'&&path==='/wallet')return wallet(actor.id);
  if(!admin&&method==='POST'&&path==='/purchases')return purchase(token,actor,body);
  if(!admin&&method==='POST'&&path==='/recharge-orders')return rechargeOrder(token,actor,body);
  if(!admin&&method==='GET'&&path==='/entitlements'){
   const rows=(await stmt('SELECT * FROM billing_entitlements WHERE owner_id=? AND revoked=0 ORDER BY id',actor.id).all()).results;
   return {items:rows.map(entitlementDto)};
  }
  if(!admin&&method==='GET'&&(path==='/ledger'||path==='/orders')){
   const {limit,cursor}=page(query),table=path==='/ledger'?'billing_ledger':'billing_orders';
   const rows=(await stmt(`SELECT * FROM ${table} WHERE owner_id=? AND (? IS NULL OR created_at<? OR (created_at=? AND id<?)) ORDER BY created_at DESC,id DESC LIMIT ?`,actor.id,cursor?.createdAt??null,cursor?.createdAt??null,cursor?.createdAt??null,cursor?.id??null,limit+1).all()).results;
   const nextCursor=rows.length>limit?`${rows[limit-1].created_at}:${rows[limit-1].id}`:null,items=rows.slice(0,limit);
   return {items:path==='/orders'?items.map(orderDto):items.map(r=>({id:r.id,createdAt:r.created_at,type:r.type,deltaUnits:r.delta_units,frozenDeltaUnits:r.frozen_delta_units,balanceUnits:r.balance_units,referenceId:r.reference_id,appId:r.app_id,reason:r.reason})),nextCursor};
  }
  if(method==='GET'&&path==='/ai-usage'){
   const {limit,cursor}=page(query);
   const rows=(await stmt('SELECT * FROM billing_ai_usage WHERE owner_id=? AND (? IS NULL OR created_at<? OR (created_at=? AND id<?)) ORDER BY created_at DESC,id DESC LIMIT ?',actor.id,cursor?.createdAt??null,cursor?.createdAt??null,cursor?.createdAt??null,cursor?.id??null,limit+1).all()).results;
   return {items:rows.slice(0,limit).map(r=>({id:r.id,appId:r.app_id,model:r.model,state:r.state,source:r.source,inputTokens:r.input_tokens,outputTokens:r.output_tokens,costUnits:r.cost_units,priceVersion:r.price_version,maxCostUnits:r.max_cost_units,createdAt:r.created_at})),nextCursor:rows.length>limit?`${rows[limit-1].created_at}:${rows[limit-1].id}`:null};
  }
  if(!admin&&method==='GET'&&path==='/recharge-packages'){
   const rows=(await stmt('SELECT * FROM billing_packages p WHERE published=1 AND version=(SELECT MAX(version) FROM billing_packages WHERE id=p.id) ORDER BY id').all()).results;
   return {items:rows.map(r=>({id:r.id,version:r.version,name:r.name,amountMinor:r.amount_minor,creditUnits:r.credit_units,published:true})),enabled:false};
  }
  if(!admin&&method==='GET'&&path==='/products'){
   const appId=query.get('appId');const rows=(await stmt('SELECT * FROM billing_products p WHERE published=1 AND version=(SELECT MAX(version) FROM billing_products WHERE id=p.id) AND (? IS NULL OR app_id=?) ORDER BY id',appId,appId).all()).results;
   return {items:rows.map(r=>({id:r.id,version:r.version,appId:r.app_id,feature:r.feature,name:r.name,kind:r.kind,priceUnits:r.price_units,durationDays:r.duration_days,quantity:r.quantity,validDays:r.valid_days,policy:JSON.parse(r.policy),published:true}))};
  }
  throw fail(404,'接口不存在');
 }
 return {handle,aiStatus,reserveAi,settleAi,authorizeFeature,settleFeature,confirmRecharge};
}
