import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseWallpaper,parseWallpaperQuery,wallpaperCategories} from '../src/wallpaper-contract.mjs';
import {adaptItabWallpaperPanel} from '../src/itab-2331-wallpapers.mjs';
import {createPublic} from '../src/public.mjs';
const value={name:'',raw:'https://files.itab.link/x.jpg?x-oss-process=image/resize,w_2560',thumb:'',categories:['nature','art'],published:false};
test('wallpaper fields preserve original URL parameters and multiple categories',()=>{
 assert.deepEqual(parseWallpaper(value),value);assert.equal(wallpaperCategories.length,9);
 for(const v of [{...value,raw:'javascript:1'},{...value,categories:['nature','nature']},{...value,categories:['unknown']},{...value,hotRank:1},{...value,published:1}])assert.throws(()=>parseWallpaper(v),{status:400});
 assert.deepEqual(parseWallpaper({...value,categories:[]}).categories,[]);
});
test('wallpaper list defaults to native 16 and admin 20 with bounded filters',()=>{
 assert.equal(parseWallpaperQuery().size,16);assert.equal(parseWallpaperQuery(undefined,true).size,20);
 for(const q of ['size=101','category=invalid','sortKey=invalid','page=0','_t=foo'])assert.throws(()=>parseWallpaperQuery(new URLSearchParams(q)),{status:400});
 assert.equal(parseWallpaperQuery(new URLSearchParams('sortKey=random&_t=1793609407159')).seed,'1793609407159');
});
test('official wallpaper adapter changes caches only, preserving original rendered UI and other providers',async()=>{
 const original=await readFile(new URL('../../../vendor/itab-2.3.31/chunks/index-CEPrUn3D.js',import.meta.url));
 const before=original.toString(),after=adaptItabWallpaperPanel(original).toString();
 assert.throws(()=>adaptItabWallpaperPanel(Buffer.from('changed')),/CHANGED/);
 assert.ok(after.includes('url:"wallpaper/list",params:D(l),cache:!1'));
 assert.ok(after.includes('"random"===l.sortKey?l._t=Date.now():delete l._t'));
 assert.equal(after.slice(after.indexOf('to={class:"w-full h-full"}')),before.slice(before.indexOf('to={class:"w-full h-full"}')));
 assert.deepEqual([...after.matchAll(/class:"[^"]*"/g)].map(m=>m[0]),[...before.matchAll(/class:"[^"]*"/g)].map(m=>m[0]));
 assert.ok(!after.includes('t.set(lo,a,432e6)'));
});
test('public catalog dispatch retains native categories route and rejects invalid requests without fetching upstream',async()=>{
 const calls=[],wallpapers={categories:()=>({code:200,data:wallpaperCategories}),listPublic:async q=>{calls.push(q.toString());return {code:200,data:[]};},random:()=>({code:200,data:'',thumb:''})};
 const p=createPublic({origin:'http://127.0.0.1:18149',wallpapers,fetchImpl:()=>{throw Error('No upstream');}});
 const get=(path,method='GET')=>p.handle(new Request('http://127.0.0.1:18149'+path,{method}));
 assert.equal((await get('/wallpaper/main-category')).status,200);
 assert.equal((await get('/wallpaper/list?category=nature')).status,200);assert.equal(calls.length,1);
 assert.equal((await get('/wallpaper/list?category=bad')).status,400);assert.equal(calls.length,1);
 assert.equal((await get('/wallpaper/list','POST')).status,405);
 assert.equal((await get('/wallpaper/main-category?token=x')).status,400);
});

