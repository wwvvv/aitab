import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const browser=new URL('../src/browser/',import.meta.url);
const storeSource=(await readFile(new URL('app-center-catalog-store.mjs',browser),'utf8')).replace(/^import .*;$/m,'const reactive=value=>value;');
const storeUrl='data:text/javascript;base64,'+Buffer.from(storeSource).toString('base64');
const {appCenterCatalogState:state}=await import(storeUrl);
const source=await readFile(new URL('app-center-content.mjs',browser),'utf8');
const loaded=source.replace(/^import .*;$/gm,line=>{
 if(line.includes('vendor-vue-'))return 'const h=(tag,props,children)=>({tag,props,children});';
 if(line.includes('app-center-catalog-store'))return `import {appCenterCatalogState,loadAppCenterCatalog} from ${JSON.stringify(storeUrl)};`;
 if(line.includes('app-center-contract'))return 'const collectAppCenterIds=()=>new Set(),collectAppCenterComponents=()=>new Set();';
 if(line.includes('app-center-host'))return 'const useNavConfig=()=>[],addAppCenterApp=()=>{},addAppCenterWidget=()=>{},openAppCenterWidget=()=>{};';
 if(line.includes('app-center-app-card'))return 'const AppCenterAppIcon="icon";';
 if(line.includes('app-center-listing'))return `import {buildAppCenterItems,sortAppCenterItems,itemStats,isItemInstalled,APP_CENTER_SORTS,itemCoverGradient,visibleCover} from ${JSON.stringify(new URL('../src/app-center-listing.mjs',import.meta.url).href)};`;
 if(line.includes('app-center-service'))return 'const loadAppCenterStats=()=>{},rateAppCenterApp=()=>{},ensureWidgetPreviewStyles=()=>{},loadAppCenterProducts=()=>{},loadAppCenterWallet=()=>{},purchaseAppCenterProduct=()=>{};';
 if(line.includes('widget-icon-item'))return 'const WidgetIconItem="widget";';
 if(line.includes('app-center-theme'))return 'const appCenterThemeCss="";';
 if(line.includes('index-DVIb'))return 'const nativeDialogHost={};';
 if(line.includes('app-center-login'))return 'const appCenterLoginKey=()=>null,setAppCenterLoginKey=()=>{};';
 throw Error('Unmapped browser import: '+line);
});
const {default:component}=await import('data:text/javascript;base64,'+Buffer.from(loaded).toString('base64'));
function owner(){
 const vm={...component.data(),navConfig:[],...component.methods};
 for(const [name,get] of Object.entries(component.computed))Object.defineProperty(vm,name,{get:()=>get.call(vm)});
 return vm;
}
function flatten(node){
 if(node==null)return [];
 if(Array.isArray(node))return node.flatMap(flatten);
 if(typeof node!=='object')return [node];
 return [node,...flatten(node.children)];
}
function button(tree,label){return flatten(tree).find(node=>node?.tag==='button'&&node.children===label);}

test('catalog failure exposes retry rather than empty-result actions and preserves filters',async()=>{
 const previousFetch=globalThis.fetch,previousWindow=globalThis.window;
 let fail=true,calls=0;
 globalThis.window={};
 globalThis.fetch=async(url,options)=>{
  assert.equal(url,'/dtab/app-center/catalog');assert.equal(options.credentials,'same-origin');calls++;
  return fail?{ok:false,json:async()=>({code:502,msg:'服务不可用'})}:{ok:true,json:async()=>({code:200,data:{catalog:[],widgets:[{_id:'1'.repeat(24),component:'reader',name:'Reader',type:'component',tags:['education']}]}})};
 };
 try{
  const vm=owner();vm.category='installed';vm.query='missing';
  await vm.refreshCatalog();
  let tree=component.render.call(vm),nodes=flatten(tree);
  assert.ok(nodes.some(n=>n?.props?.role==='alert'&&flatten(n).some(x=>typeof x==='string'&&x.includes('服务不可用'))));
  assert.ok(button(tree,'重试'));
  assert.ok(!button(tree,'清空搜索'));
  assert.ok(!button(tree,'查看全部应用'));
  fail=false;await button(tree,'重试').props.onClick();
  assert.equal(calls,2);assert.equal(vm.category,'installed');
  tree=component.render.call(vm);nodes=flatten(tree);
  assert.equal(nodes.find(n=>n?.tag==='input'&&n.props?.type==='search').props.value,'missing');
  assert.ok(!nodes.some(n=>n?.props?.role==='alert'));
  button(tree,'清空搜索').props.onClick();
  tree=component.render.call(vm);
  button(tree,'查看全部应用').props.onClick();
  tree=component.render.call(vm);
  assert.ok(flatten(tree).some(n=>n?.tag==='article'&&n.props?.['aria-label']==='Reader'));
 }finally{globalThis.fetch=previousFetch;globalThis.window=previousWindow;}
});

test('refresh failure hides cached cards and recovery clears an unavailable category',async()=>{
 const previousFetch=globalThis.fetch,previousWindow=globalThis.window;
 let fail=false;
 globalThis.window={};
 globalThis.fetch=async()=>fail?{ok:false,json:async()=>({code:502,msg:'服务不可用'})}:{ok:true,json:async()=>({code:200,data:{catalog:[],widgets:[{_id:'2'.repeat(24),component:'reader',name:'Reader',type:'component',tags:['utility']}]}})};
 try{
  const vm=owner();vm.category='utility';vm.query='Reader';
  await vm.refreshCatalog();
  let tree=component.render.call(vm);
  assert.ok(flatten(tree).some(n=>n?.tag==='article'&&n.props?.['aria-label']==='Reader'));
  fail=true;await vm.refreshCatalog();
  tree=component.render.call(vm);
  assert.ok(flatten(tree).some(n=>n?.props?.role==='alert'));
  assert.ok(!flatten(tree).some(n=>n?.tag==='article'));
  globalThis.fetch=async()=>({ok:true,json:async()=>({code:200,data:{catalog:[],widgets:[]}})});
  await button(tree,'重试').props.onClick();
  assert.equal(vm.category,'all');
  tree=component.render.call(vm);
  assert.equal(flatten(tree).find(n=>n?.tag==='input'&&n.props?.type==='search').props.value,'Reader');
  assert.ok(!button(tree,'重试'));
 }finally{globalThis.fetch=previousFetch;globalThis.window=previousWindow;}
});
