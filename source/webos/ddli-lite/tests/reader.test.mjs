import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {readerBookId,readerMetadata,readerProgress,readerRoute,READER_MAX_FILE_BYTES,READER_UPLOAD_LIMIT} from '../src/reader-contract.mjs';
import {createReaderHandler} from '../src/reader-handler.mjs';
import {csrfFor} from '../../ddli-api/src/lib/contracts.mjs';
import {transportMethods,requestBodyLimit,responseBodyLimit} from '../src/cloud-routes.mjs';
import {decodeReaderText,readerTextChapters} from '../src/browser/reader/reader-text.mjs';
import {adaptReaderRegistry,readerRegistryPaths} from '../src/itab-2331-reader.mjs';
const origin='https://reader.test',token='a'.repeat(43),secret='s'.repeat(40),id='12345678-1234-4123-8123-123456789abc';
const progress={location:'epubcfi(/6/2!/4/1:0)',percentage:.25,chapter:'第一章',fontSize:20,theme:'sepia'};
function fixture(){
 const calls=[];
 const reader={list:async t=>{calls.push(['list',t]);return {books:[{id,title:'原书'}]};},importBook:async(t,x)=>{calls.push(['import',t,x]);return {book:{id,title:x.title}};},file:async(t,b)=>{calls.push(['file',t,b]);return {bytes:Buffer.from('PKtest'),format:'epub',title:'Book'};},saveProgress:async(t,b,x)=>{calls.push(['progress',t,b,x]);return {book:{id:b,progress:readerProgress(x)}};},remove:async(t,b)=>{calls.push(['remove',t,b]);return {deleted:true};}};
 const handler=createReaderHandler({reader,origin,csrfSecret:secret});
 const request=(path='',method='GET',body,headers={})=>handler(new Request(origin+'/dtab/reader/books'+path,{method,headers:{Cookie:'ddli_web_token='+token,Origin:origin,'X-Dtab-Client':'newtab-v1','X-Dtab-CSRF':csrfFor(token,secret),...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{}),...headers},...(body===undefined?{}:{body:body instanceof FormData?body:JSON.stringify(body)})}));
 return {calls,handler,request,reader};
}
test('reader contract bounds book metadata, UUIDs and exact progress',()=>{
 assert.equal(readerBookId(id),id);assert.throws(()=>readerBookId('../book'));
 assert.deepEqual(readerMetadata({title:' 中文书 ',author:' 作者 ',format:'txt'}),{title:'中文书',author:'作者',format:'txt'});
 assert.deepEqual(readerProgress(progress),progress);
 for(const bad of [{...progress,ownerId:'other'},{...progress,percentage:1.1},{...progress,fontSize:99},{...progress,theme:'script'},{...progress,location:'x'.repeat(2049)}])assert.throws(()=>readerProgress(bad));
 assert.throws(()=>readerMetadata({title:'x',format:'pdf'}));
});
test('reader transport supports only its methods and bounded upload/download',()=>{
 assert.deepEqual(transportMethods('/dtab/reader/books'),['GET','POST']);
 assert.deepEqual(transportMethods('/dtab/reader/books/'+id+'/progress'),['PUT']);
 assert.deepEqual(transportMethods('/dtab/reader/books/'+id+'/file'),['GET']);
 assert.equal(readerRoute('/dtab/reader/books/nope'),null);
 assert.equal(requestBodyLimit('/dtab/reader/books',new Headers()),READER_UPLOAD_LIMIT);
 assert.ok(responseBodyLimit('/dtab/reader/books/'+id+'/file',new Response('x',{headers:{'content-type':'application/epub+zip'}}))>=READER_MAX_FILE_BYTES);
});
test('reader authentication and write CSRF gates precede service access',async()=>{
 const f=fixture();
 assert.equal((await f.request('','GET',undefined,{Cookie:''})).status,401);
 assert.equal((await f.request('/'+id,'DELETE',undefined,{'X-Dtab-CSRF':'wrong'})).status,403);
 assert.equal((await f.request('/'+id,'DELETE',undefined,{Origin:'https://other.test'})).status,403);
 assert.equal((await f.request('','PATCH')).status,405);assert.equal(f.calls.length,0);
 const r=await f.request();assert.equal(r.status,200);assert.deepEqual((await r.json()).data.books,[{id,title:'原书'}]);
});
test('reader multipart import and progress preserve original bytes and existing account token',async()=>{
 const f=fixture(),form=new FormData();form.set('file',new File(['第一章\n这是正文'],'原书.txt'));form.set('title','原书');form.set('author','作者');
 assert.equal((await f.request('','POST',form)).status,200);assert.equal(f.calls[0][1],token);assert.equal(f.calls[0][2].bytes.toString(),'第一章\n这是正文');assert.equal(f.calls[0][2].format,'txt');
 assert.equal((await f.request('/'+id+'/progress','PUT',progress)).status,200);
 assert.deepEqual(f.calls[1][3],progress);
 const bad=new FormData();bad.set('file',new File(['bad'],'evil.html'));assert.equal((await f.request('','POST',bad)).status,400);
 const oversized=await f.handler(new Request(origin+'/dtab/reader/books',{method:'POST',headers:{Cookie:'ddli_web_token='+token,Origin:origin,'X-Dtab-Client':'newtab-v1','X-Dtab-CSRF':csrfFor(token,secret),'Content-Type':'multipart/form-data; boundary=x','Content-Length':String(READER_UPLOAD_LIMIT+1)},body:'x'}));assert.equal(oversized.status,413);
});
test('reader binary download and failures do not expose internal errors',async()=>{
 const f=fixture(),r=await f.request('/'+id+'/file');assert.equal(r.status,200);assert.equal(await r.text(),'PKtest');assert.equal(r.headers.get('cache-control'),'no-store');assert.match(r.headers.get('content-disposition'),/^attachment/);
 f.reader.list=async()=>{throw Error('database-private-password');};const failed=await f.request();assert.equal(failed.status,502);assert.ok(!(await failed.text()).includes('password'));
 f.reader.list=async()=>{throw Object.assign(Error('missing table'),{code:'42P01'});};assert.equal((await f.request()).status,503);
});
test('TXT UTF-8 and GB18030 decoding, chapter detection and text preservation',()=>{
 const sample='书名\n第一章 开始\n<script>not executed</script>\n第二章 旅程\n中文正文';
 const decoded=decodeReaderText(new TextEncoder().encode('\uFEFF'+sample.replaceAll('\n','\r\n')));assert.equal(decoded.text,sample);
 const parts=readerTextChapters(decoded.text);assert.deepEqual(parts.map(p=>p.label),['前言','第一章 开始','第二章 旅程']);
 assert.equal(parts.map(c=>sample.slice(c.start,c.end)).join(''),sample);
 assert.equal(decodeReaderText(new Uint8Array([0xd6,0xd0,0xce,0xc4])).text,'中文');
 assert.deepEqual(readerTextChapters('第一章 开始\n第1章第1段：这是一句正文。\n第二章：旅程\n下一行正文。').map(x=>x.label),['第一章 开始','第二章：旅程']);
 assert.throws(()=>decodeReaderText(new Uint8Array()));assert.throws(()=>decodeReaderText(new Uint8Array([0])));
 const long='正文'.repeat(20000);assert.ok(readerTextChapters(long).every(c=>c.end-c.start<=16000));
});
test('native reader registry adds new factories without replacing existing components',async()=>{
 for(const path of readerRegistryPaths){const bytes=await readFile(new URL('../../../vendor/itab-2.3.31'+path,import.meta.url));const original=bytes.toString(),adapted=adaptReaderRegistry(path,bytes).toString();assert.ok(adapted.includes('app/reader/'));assert.ok(adapted.includes('/pdfConvert/'));if(path.includes('staleAssetReload')){assert.ok(adapted.includes('import DDLI_READER_ICON from "/__ddli/reader-card.mjs"'));assert.ok(adapted.includes('"./app/reader/icon/icon.vue":{default:DDLI_READER_ICON}'));}else assert.ok(adapted.includes('import("/__ddli/reader-'));assert.ok(adapted.length>original.length);assert.throws(()=>adaptReaderRegistry(path,Buffer.from('changed')));}
});
