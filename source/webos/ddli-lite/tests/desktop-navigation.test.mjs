import test from 'node:test';
import assert from 'node:assert/strict';
import {installDesktopNavigation,nativeDragAction} from '../src/browser/desktop-navigation.mjs';

function desktop(){
 const handlers=new Map(),root={contains:target=>target.inside!==false},body={};
 let active='b',locked=false;
 const compact={matches:true},selected=[];
 const target={parentElement:root,scrollWidth:10,clientWidth:10,closest:selector=>selector==='#app-main'?root:null,matches:()=>false};
 const doc={body,querySelector:()=>root,querySelectorAll:()=>[],addEventListener:(key,fn)=>handlers.set(key,fn),removeEventListener:()=>{}};
 const win={innerWidth:390,matchMedia:()=>compact,getComputedStyle:()=>({overflowX:'visible'}),addEventListener:()=>{},removeEventListener:()=>{},clearTimeout(){},setTimeout(){return 1;}};
 const stop=installDesktopNavigation({groups:()=>[{id:'a'},{id:'b'},{id:'c'}],current:()=>active,select:id=>{active=id;selected.push(id);},blocked:()=>locked,doc,win});
 const fire=(type,extra={})=>{const event={target,pointerType:'touch',pointerId:1,isPrimary:true,clientX:280,clientY:300,timeStamp:0,cancelable:true,preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;},...extra};handlers.get(type)(event);return event;};
 const swipe=(extra={})=>{fire('pointerdown',extra);fire('pointermove',{clientX:180,timeStamp:80});return fire('pointerup',{clientX:100,timeStamp:160});};
 return {fire,swipe,target,root,body,compact,selected,stop,set active(value){active=value;},set locked(value){locked=value;}};
}
test('horizontal swipe selects exactly the adjacent native group and suppresses its launcher click',()=>{
 const f=desktop();f.swipe();assert.deepEqual(f.selected,['c']);
 const click=f.fire('click',{detail:1});assert.equal(click.prevented,true);assert.equal(click.stopped,true);
 f.active='b';f.fire('pointerdown',{clientX:100});f.fire('pointerup',{clientX:280,timeStamp:100});assert.deepEqual(f.selected,['c','a']);
});
test('vertical scroll, long press, cancelled pointers and multitouch never switch groups',()=>{
 for(const [cancel,endTime] of [[f=>f.fire('pointermove',{clientY:360,timeStamp:80}),160],[f=>f.fire('pointermove',{timeStamp:501}),600],[f=>f.fire('pointercancel'),160],[f=>f.fire('pointerdown',{isPrimary:false,pointerId:2}),160]]){
  const f=desktop();f.fire('pointerdown');cancel(f);f.fire('pointerup',{clientX:100,timeStamp:endTime});assert.deepEqual(f.selected,[]);
 }
});
test('edge swipes, wide screens, active dragging and editable controls remain native',()=>{
 const cases=[f=>{f.target.closest=selector=>selector==='#app-main'?f.root:{};},f=>{f.compact.matches=false;},f=>{f.locked=true;}];
 for(const configure of cases){const f=desktop();configure(f);f.swipe();assert.deepEqual(f.selected,[]);}
 const edge=desktop();edge.swipe({clientX:10});assert.deepEqual(edge.selected,[]);
});
test('group boundaries do not wrap and an interrupted selection cannot skip a group',()=>{
 const f=desktop();f.active='c';f.swipe();assert.deepEqual(f.selected,[]);
 f.active='a';f.fire('pointerdown',{clientX:100});f.fire('pointerup',{clientX:280,timeStamp:100});assert.deepEqual(f.selected,[]);
 f.active='b';f.fire('pointerdown');f.active='a';f.fire('pointerup',{clientX:100,timeStamp:160});assert.deepEqual(f.selected,[]);
});
test('compact keyboard navigation is available without hijacking external controls',()=>{
 const f=desktop();f.fire('keydown',{target:f.body,key:'ArrowRight'});assert.deepEqual(f.selected,['c']);
 f.active='b';f.fire('keydown',{key:'ArrowLeft',target:{inside:false,closest:()=>null}});assert.deepEqual(f.selected,['c']);
});
test('native drag hold follows each pointer instead of the initial screen size',()=>{
 const native={options:{drag:{hold:0,inertia:false}}},action={name:'drag'};
 assert.equal(nativeDragAction({pointerType:'touch'},{type:'pointerdown'},action,native),action);
 assert.equal(native.options.drag.hold,350);
 nativeDragAction({pointerType:'mouse'},{type:'pointerdown'},action,native);assert.equal(native.options.drag.hold,0);
 nativeDragAction({pointerType:'pen'},{type:'pointerdown'},action,native);assert.equal(native.options.drag.hold,350);
 nativeDragAction({},{type:'touchstart'},action,native);assert.equal(native.options.drag.hold,350);
 assert.equal(native.options.drag.inertia,false);
});
