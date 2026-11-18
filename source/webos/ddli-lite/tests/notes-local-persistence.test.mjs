import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {adaptItabNotesStore} from '../src/itab-2331-notes.mjs';
const source=adaptItabNotesStore(await readFile(new URL('../../../vendor/itab-2.3.31/chunks/store-CuC1e9UV.js',import.meta.url))).toString();
function seam(start,end){const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a);return source.slice(a,b);}
function fixture(){
  let rows=[],fail=false;const stamps=[];
  const store={async toArray(){return structuredClone(rows);},async clear(){rows=[];},async bulkPut(values){rows.push(...structuredClone(values));},async put(value){rows.push(structuredClone(value));},db:{async transaction(mode,table,fn){assert.equal(mode,'rw');assert.equal(table,store);const before=structuredClone(rows);try{await fn();if(fail){fail=false;throw Error('disk failure');}}catch(error){rows=before;throw error;}}}};
  let nextId=0;
  const context=vm.createContext({y:{value:[]},P:{value:0},m:'sync-meta',v:'change-stamp',Q:0,J:0,x:()=>true,u:()=>`replica-${++nextId}`,et(){},A:()=>0,k:async()=>store,o:{set:(key,value)=>stamps.push([key,value])},i:value=>Array.isArray(value)?value:[],Date});
  context.$=values=>{context.y.value=structuredClone(values);};
  vm.runInContext(seam('function h(','function w(')+seam('function p(','const y=')+seam('function E(','function A(')+seam('let z=Promise.resolve();','function K('),context);
  return {context,persist:()=>vm.runInContext('H()',context),decode:()=>{context.persisted=structuredClone(rows);return JSON.parse(JSON.stringify(vm.runInContext('E(persisted)',context)));},rows:()=>structuredClone(rows),stamps,failNext(){fail=true;}};
}
test('actual original persistence code retains dirty edits, deletion metadata and cursor for reload',async()=>{
  const f=fixture();const pending=[{id:'edit',title:'离线',content:'未发送正文',is_dirty:true,clientSeq:8,version:3,lut:123,deleted:false},{id:'delete',is_dirty:true,clientSeq:4,version:2,deleted:true}];
  f.context.y.value=structuredClone(pending);f.context.P.value=42;
  await f.persist();f.context.y.value=[];f.context.P.value=0;
  assert.deepEqual(f.decode(),{notes:pending,since:42});assert.equal(f.stamps.length,1);
});
test('actual persistence queue recovers after a rejected transaction without signaling false success',async()=>{
  const f=fixture();f.context.y.value=[{id:'n',content:'before',is_dirty:true}];await f.persist();
  const previous=f.rows();f.context.y.value=[{id:'n',content:'after',is_dirty:true,clientSeq:2}];f.failNext();
  await assert.rejects(f.persist(),/disk failure/);assert.deepEqual(f.rows(),previous);assert.equal(f.stamps.length,1);
  await f.persist();assert.equal(f.decode().notes[0].content,'after');assert.equal(f.decode().notes[0].is_dirty,true);assert.equal(f.stamps.length,2);
});

test('an initialized empty list at cursor zero stays empty instead of restoring demo notes',async()=>{
 const context=vm.createContext({L:{value:false},F:null,J:0,C:false,P:{value:0},m:'__itabNotesMeta__',g:[{id:'demo',content:'example'}],ddliNotesRecovery:[],ddliNotesDisk:[],
  k:async()=>({toArray:async()=>[{id:'__itabNotesMeta__',_meta:'sync',since:0}]}),
  localStorage:{length:0},i:value=>value||[],h:value=>structuredClone(value),ddliRecoverNotes:value=>value,
  $:value=>{context.accepted=structuredClone(value);return false;},H:async()=>{throw Error('Unexpected overwrite');},Y:()=>{},queueMicrotask});
 vm.runInContext(seam('function p(','const y=')+seam('function E(','function A(')+seam('async function ot()','function rt('),context);
 await vm.runInContext('ot()',context);
 assert.deepEqual(context.accepted,[]);assert.equal(context.L.value,true);assert.equal(context.P.value,0);
});
