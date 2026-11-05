import test from 'node:test';
import assert from 'node:assert/strict';
import {parseWidget,parseWidgetQuery} from '../src/widget-contract.mjs';
import {createWidgets} from '../src/widgets.mjs';
import {createPublic} from '../src/public.mjs';
const value={name:'时钟',description:'说明',icon:'',categories:['tool','ideas'],sortOrder:1,published:true,recommended:true};
test('widget editor only accepts presentation fields, never component code or default personal config',()=>{
 assert.deepEqual(parseWidget(value),value);
 for(const v of [{...value,component:'arbitrary'},{...value,config:{}},{...value,icon:'javascript:1'},{...value,categories:['tool','tool']},{...value,sortOrder:-1}])assert.throws(()=>parseWidget(v),{status:400});
});
test('widget catalog uses native categories, public 12 and admin 20 pagination',()=>{
 assert.equal(parseWidgetQuery().size,12);assert.equal(parseWidgetQuery(undefined,true).size,20);
 assert.equal(parseWidgetQuery(new URLSearchParams('category=widget')).category,'');
 for(const q of ['page=0','size=51','category=unknown','sortKey=random'])assert.throws(()=>parseWidgetQuery(new URLSearchParams(q)),{status:400});
});
test('widget recommendations query only published recommended rows, six without replacement',async()=>{
 let sql;const service=createWidgets({pool:{query:async s=>{sql=s;return {rows:[]};}}});
 assert.deepEqual(await service.random(),{code:200,data:[]});assert.match(sql,/published AND recommended ORDER BY random\(\) LIMIT 6/);
});
test('widget public routes use local library without modifying unrelated providers',async()=>{
 let calls=0;const api=createPublic({origin:'http://127.0.0.1:18149',widgets:{listPublic:()=>{calls++;return {code:200,data:[]};},random:()=>({code:200,data:[]})}});
 const get=p=>api.handle(new Request('http://127.0.0.1:18149'+p));
 assert.equal((await get('/widget/list?category=tool')).status,200);assert.equal(calls,1);
 assert.equal((await get('/widget/list?category=invalid')).status,400);assert.equal(calls,1);
 assert.equal((await get('/widget/random')).status,200);assert.ok(api.paths.has('/wallpaper/video/list'));
});

test('native hidden exploration list uses discovery category alias',()=>{assert.equal(parseWidgetQuery(new URLSearchParams('category=discovery')).category,'');});
