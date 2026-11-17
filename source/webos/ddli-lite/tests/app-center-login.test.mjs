import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {appCenterLoginKey,setAppCenterLoginKey} from '../src/browser/app-center-login.mjs';

const key='widget-0123456789abcdef01234567';
const app={key,kind:'native',row:{component:'reader'}};
const source=(await readFile(new URL('../src/browser/app-center-content.mjs',import.meta.url),'utf8')).replace(/^import .*;\n/gm,'').replace('export default','return');
const makeComponent=new Function('h','appCenterThemeCss','loadAppCenterProducts',source);
function harness(load){
 const component=makeComponent((tag,props,children)=>({tag,props,children}),'',load);
 return Object.assign(component.data(),component.methods);
}
function nodes(value){
 if(Array.isArray(value))return value.flatMap(nodes);
 if(!value||typeof value!=='object')return [];
 return [value,...nodes(value.children)];
}
const buttons=view=>nodes(view).filter(node=>node.tag==='button');

test('login return retains the detail without replacing unrelated URL or history state',()=>{
 const location={href:'https://example.test/app.html?component=appcenter#section'};
 const state={scroll:42};
 const history={state,replaceState(next,unused,href){assert.equal(next,state);location.href=href;}};
 setAppCenterLoginKey(key,{location,history});
 assert.equal(appCenterLoginKey(location.href),key);
 assert.equal(new URL(location.href).searchParams.get('component'),'appcenter');
 assert.equal(new URL(location.href).hash,'#section');
 setAppCenterLoginKey(null,{location,history});
 assert.equal(location.href,'https://example.test/app.html?component=appcenter#section');
 assert.equal(appCenterLoginKey('https://example.test/?appCenterDetail=https://other.test'),null);
 assert.throws(()=>setAppCenterLoginKey('https://other.test',{location,history}),/无效应用/);
});

test('401 offers login rather than retry; permission failures do not offer login',async()=>{
 let status=401;
 const vm=harness(async()=>{throw Object.assign(Error('Authentication required'),{status});});
 await vm.refreshProducts(app);
 let view=vm.productSection(app);
 assert.deepEqual(buttons(view).map(node=>node.children),['登录']);
 assert.equal(nodes(view).some(node=>node.props?.role==='alert'),false);
 assert.doesNotMatch(JSON.stringify(view),/Authentication required/);
 status=403;await vm.refreshProducts(app);view=vm.productSection(app);
 assert.deepEqual(buttons(view).map(node=>node.children),['重试']);
 assert.equal(vm.productsNeedLogin,false);
 assert.equal(vm.productsError,'暂无查看权限');
});

test('network failure remains retryable and successful retry shows the real product',async()=>{
 let failed=true;
 const product={id:'p',appId:'reader',published:true,kind:'quota',name:'阅读次数',feature:'ai',quantity:10,priceUnits:1000000,version:1};
 const vm=harness(async()=>{if(failed)throw new TypeError('Failed to fetch');return {items:[product]};});
 await vm.refreshProducts(app);
 const retry=buttons(vm.productSection(app))[0];
 assert.equal(retry.children,'重试');assert.equal(vm.productsNeedLogin,false);
 assert.equal(vm.productsError,'商品加载失败，请重试');
 failed=false;await retry.props.onClick();
 assert.equal(vm.productsError,'');assert.equal(vm.products[0],product);
 assert.deepEqual(buttons(vm.productSection(app)).map(node=>node.children),['兑换']);
});

test('a late unauthorized result cannot replace a newer detail response',async()=>{
 let rejectOld;
 const vm=harness(id=>id==='reader'?new Promise((resolve,reject)=>{rejectOld=reject;}):Promise.resolve({items:[]}));
 const old=vm.refreshProducts(app);
 await vm.refreshProducts({kind:'native',row:{component:'todo'}});
 rejectOld(Object.assign(Error('expired'),{status:401}));await old;
 assert.equal(vm.productsNeedLogin,false);assert.equal(vm.productsError,'');assert.equal(vm.productsLoading,false);
});
