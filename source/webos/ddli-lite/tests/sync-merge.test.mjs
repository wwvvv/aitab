import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeSyncData} from '../src/browser/sync-merge.mjs';
import {chooseLoginData} from '../src/browser/login-selection.mjs';

const snapshot=(theme,nav,notes=[],todo=[],todoFolder=[])=>({desktop:{schemaVersion:1,baseConfig:{theme},navConfig:nav,unionConfig:[{theme}]},apps:{schemaVersion:1,notes,todo,todoFolder},notes});
const local=snapshot('local',[{id:'g1',name:'local',children:[{id:'folder',name:'local',children:[{id:'a',name:'local'}]},{id:'shared',name:'local'}]}],[{id:'n',content:'local'}],[{id:'t',folderId:'f',name:'local'}],[{id:'f',name:'local'}]);
const cloud=snapshot('cloud',[{id:'g1',name:'cloud',children:[{id:'folder',name:'cloud',children:[{id:'a',name:'cloud'},{id:'b'}]},{id:'c'}]},{id:'g2',children:[{id:'shared',name:'cloud'},{id:'d'}]}],[{id:'n',content:'cloud'},{id:'n2'}],[{id:'t',name:'cloud'},{id:'t2'}],[{id:'f',name:'cloud'},{id:'f2'}]);
test('merge preserves priority and recursively adds unique IDs across groups',()=>{
 const result=mergeSyncData(local,cloud,'local',{notesEnabled:false});
 assert.equal(result.desktop.baseConfig.theme,'local');assert.equal(result.desktop.navConfig[0].name,'local');
 assert.deepEqual(result.desktop.navConfig[0].children.map(x=>x.id),['folder','shared','c']);
 assert.deepEqual(result.desktop.navConfig[0].children[0].children.map(x=>x.id),['a','b']);
 assert.deepEqual(result.desktop.navConfig[1].children.map(x=>x.id),['d']);
 assert.deepEqual(result.notes.map(x=>x.id),['n','n2']);assert.equal(result.notes[0].content,'local');
 assert.deepEqual(result.apps.notes,result.notes);assert.deepEqual(result.apps.todo.map(x=>x.id),['t','t2']);assert.deepEqual(result.apps.todoFolder.map(x=>x.id),['f','f2']);
 assert.equal(local.desktop.navConfig[0].children[0].children.length,1);
});
test('cloud priority and notes V2 preserve legacy cloud notes',()=>{
 const result=mergeSyncData(local,cloud,'cloud',{notesEnabled:true});
 assert.equal(result.desktop.baseConfig.theme,'cloud');assert.equal(result.notes[0].content,'cloud');assert.deepEqual(result.apps.notes,cloud.apps.notes);
});
test('merge waits for backup before writing and returns fresh cloud',async()=>{
 const remote={...cloud,expected:{notesEnabled:false,desktopRevision:1,appsRevision:1,notesCursor:0},timestamp:1};let release;const gate=new Promise(resolve=>{release=resolve;});let wrote=false;
 const pending=chooseLoginData({local,localTimestamp:2,owner:null,user:{userId:'u'},read:async()=>remote,check:async()=>{},recapture:async()=>local,choose:async()=>({choice:'merge',priority:'local'}),backup:async()=>gate,replace:async value=>{wrote=true;assert.deepEqual(value.apps.notes,value.notes);assert.equal(value.expected.desktopRevision,1);assert.ok(value.requestId);}});
 await new Promise(resolve=>setTimeout(resolve,0));assert.equal(wrote,false);release();assert.equal(await pending,remote);assert.equal(wrote,true);
});
