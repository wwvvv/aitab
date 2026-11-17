import test from 'node:test';
import assert from 'node:assert/strict';
import {createBilling} from '../src/billing.mjs';

const token='a'.repeat(43),id='00000001-1111-4111-8111-111111111111';
function fixture({admin=false,usage=null}={}){
 const calls=[];
 const db={async query(sql,args=[]){
  calls.push({sql,args});
  if(sql.startsWith('SELECT member_id FROM itab_lite.sessions'))return {rows:[{member_id:'alice'}],rowCount:1};
  if(sql.startsWith('SELECT id FROM itab_lite.members'))return {rows:[{id:'alice'}],rowCount:1};
  if(sql.startsWith('SELECT 1 FROM itab_lite.sessions'))return {rows:[{}],rowCount:1};
  if(sql.startsWith('SELECT 1 FROM itab_lite.administrators'))return {rows:admin?[{}]:[],rowCount:admin?1:0};
  if(sql.startsWith('SELECT * FROM itab_lite.billing_wallets'))return {rows:[{available_units:'100',frozen_units:'50'}],rowCount:1};
  if(sql.startsWith('SELECT * FROM itab_lite.billing_ai_usage'))return {rows:usage?[usage]:[],rowCount:usage?1:0};
  return {rows:[],rowCount:0};
 },release(){}};
 return {calls,billing:createBilling({pool:{connect:async()=>db}})};
}
test('wallet is bound to the authenticated session and locks the wallet',async()=>{
 const {billing,calls}=fixture();const result=await billing.handle(token,{method:'GET',path:'/wallet'});
 assert.equal(result.availableUnits,100);assert.equal(result.frozenUnits,50);
 assert.ok(calls.some(c=>c.sql.includes('billing_wallets WHERE owner_id=$1 FOR UPDATE')&&c.args[0]==='alice'));
 assert.equal(calls.at(-1).sql,'COMMIT');
});
test('admin flag never substitutes for administrator membership',async()=>{
 const {billing,calls}=fixture();await assert.rejects(billing.handle(token,{admin:true,method:'GET',path:'/overview'}),{status:403});
 assert.equal(calls.at(-1).sql,'ROLLBACK');
});
test('uncertain AI keeps the frozen balance and repeated terminal settlement is idempotent',async()=>{
 const usage={id,owner_id:'alice',status:'reserved',reserved_units:'50',price:{unitsPerMillionInputTokens:1,unitsPerMillionOutputTokens:1},input_limit:'100',output_limit:'100',app_id:'reader',feature_usage_id:null};
 const f=fixture({usage});assert.equal((await f.billing.settleAi({id,owner:'alice'},'uncertain')).outcome,'uncertain');
 assert.ok(!f.calls.some(c=>c.sql.startsWith('UPDATE itab_lite.billing_wallets')));
 const done=fixture({usage:{...usage,status:'released'}});assert.equal((await done.billing.settleAi({id,owner:'alice'},'released')).outcome,'released');
 assert.ok(!done.calls.some(c=>c.sql.startsWith('UPDATE itab_lite.billing_wallets')));
 await assert.rejects(done.billing.settleAi({id,owner:'alice'},'settled',{inputTokens:1,outputTokens:1}),{status:409});
});
