import test from 'node:test';
import assert from 'node:assert/strict';
import {createWalletComponent} from '../src/browser/account-wallet.mjs';

const h=(tag,props,children)=>({tag,props,children});
const component=createWalletComponent(h);
const text=node=>typeof node==='string'?node:Array.isArray(node)?node.map(text).join(' '):node&&typeof node==='object'?text(node.children):'';
function instance(){
 const state={...component.data(),identity:'alice'};
 for(const [name,method] of Object.entries(component.methods))state[name]=method.bind(state);
 return state;
}

test('wallet displays six decimal point precision',()=>{
 const state=instance();state.loading=false;state.wallet={availableUnits:1000001,frozenUnits:1};
 state.packages=[{id:'p',version:1,name:'套餐',creditUnits:1000001,amountMinor:1,published:true}];
 const output=text(component.render.call(state));
 assert.match(output,/可用积分 1\.000001 冻结 0\.000001/);
 assert.match(output,/¥0\.01/);
});

test('identity change discards account data before refresh',()=>{
 const state=instance();state.wallet={availableUnits:10};state.orders=[{id:'old'}];state.pending={old:'id'};let called=false;
 state.refresh=()=>{called=true};component.watch.identity.call(state);
 assert.equal(state.wallet,null);assert.deepEqual(state.orders,[]);assert.deepEqual(state.pending,{});assert.equal(called,true);
});

test('only published recharge packages are offered',()=>{
 const state=instance();state.loading=false;state.packages=[{id:'hidden',version:1,name:'未发布套餐',published:false}];
 assert.doesNotMatch(text(component.render.call(state)),/未发布套餐/);
});

test('usage and expiring subscriptions show actual billing state',()=>{
 const state=instance();state.loading=false;
 state.usage=[{id:'u',appId:'reader',model:'model',state:'uncertain',source:'quota',priceVersion:2,inputTokens:12,outputTokens:3}];
 state.entitlements=[{id:'e',appId:'reader',feature:'ai-context',kind:'subscription',expiresAt:Date.now()+86400000}];
 const output=text(component.render.call(state));
 assert.match(output,/待核实/);assert.match(output,/冻结 1 次/);assert.match(output,/价格版本 2/);assert.match(output,/即将到期/);
 assert.doesNotMatch(output,/uncertain|subscription/);
});
