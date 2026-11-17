import {buildAppCenterItems,sortAppCenterItems,isItemInstalled,isAvailableWidget,previewMedia,coverFor,visibleCover,pixelColor,coverGradient,itemCoverGradient} from '../src/app-center-listing.mjs';
test('preview images take precedence over legacy covers and leave remaining media available',()=>{
 const row={...widgets[0],src:'/icon.png',cover_image:'/__ddli/app-covers/reader.svg',media:['/icon.png','/__ddli/app-covers/reader.svg','https://youtu.be/abcdefghijk','/first.png','/second.png']};
 const [item]=buildAppCenterItems({widgets:[row]});
 assert.equal(item.cover,'/first.png');
 assert.deepEqual(previewMedia(row,row.src),['/first.png','/second.png']);
 assert.equal(visibleCover(item,{}),'/first.png');
 assert.equal(visibleCover(item,{'/first.png':true}),'/__ddli/app-covers/reader.webp');
 assert.equal(visibleCover(item,{'/first.png':true,'/__ddli/app-covers/reader.webp':true}),'');
 assert.ok(item.media.includes('/second.png'));
 assert.ok(!item.media.includes('/__ddli/app-covers/reader.svg'));
 const cleared={...row,media:[]};
 assert.equal(buildAppCenterItems({widgets:[cleared]})[0].cover,'');
 assert.equal(coverFor(cleared,row.src,{}),'/__ddli/app-covers/reader.webp');
 assert.equal(coverFor({...cleared,media:['/new.png']},row.src,{}),'/new.png');
 assert.equal(buildAppCenterItems({widgets:[{...row,media:[],screenshots:['/screen.webp']} ]})[0].cover,'/screen.webp');
 assert.deepEqual(previewMedia({cover:'/real-preview.png',cover_image:'/real-preview.png',media:['/real-preview.png']}),['/real-preview.png']);
});
test('sampled icon colors determine gradients and a changed icon gets its own color',async()=>{
 const oldWindow=globalThis.window,oldDocument=globalThis.document,oldImage=globalThis.Image;
 let requests=0;
 globalThis.window={location:{href:'https://example.test/',origin:'https://example.test'}};
 globalThis.Image=class {set src(value){requests++;this.url=value;queueMicrotask(()=>this.onload());}};
 globalThis.document={createElement:()=>({getContext:()=>({drawImage(image){this.image=image;},getImageData(){return {data:this.image.url.endsWith('blue.png')?[0,0,240,255,0,0,240,255]:[240,0,0,255,240,0,0,255]};}})})};
 try {
  const owner={coverColors:{}};
  assert.equal(itemCoverGradient(owner,'/red.png'),coverGradient(null));
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(itemCoverGradient(owner,'/red.png'),coverGradient([240,0,0]));
  assert.equal(itemCoverGradient(owner,'/blue.png'),coverGradient(null));
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(itemCoverGradient(owner,'/blue.png'),coverGradient([0,0,240]));
  itemCoverGradient(owner,'/red.png');
  assert.equal(requests,2);
  assert.deepEqual(pixelColor([10,20,30,0]),null);
  assert.deepEqual(pixelColor([248,235,213,255,248,235,213,255,16,170,76,255]),[16,170,76]);
 } finally {globalThis.window=oldWindow;globalThis.document=oldDocument;globalThis.Image=oldImage;}
});

test('preview images take precedence over legacy covers and leave remaining media available',()=>{
 const row={...widgets[0],src:'/icon.png',cover_image:'/__ddli/app-covers/reader.svg',media:['/icon.png','/__ddli/app-covers/reader.svg','https://youtu.be/abcdefghijk','/first.png','/second.png']};
 const [item]=buildAppCenterItems({widgets:[row]});
 assert.equal(item.cover,'/first.png');
 assert.deepEqual(previewMedia(row,row.src),['/first.png','/second.png']);
 assert.equal(visibleCover(item,{}),'/first.png');
 assert.equal(visibleCover(item,{'/first.png':true}),'/__ddli/app-covers/reader.webp');
 assert.equal(visibleCover(item,{'/first.png':true,'/__ddli/app-covers/reader.webp':true}),'');
 assert.ok(item.media.includes('/second.png'));
 assert.ok(!item.media.includes('/__ddli/app-covers/reader.svg'));
 const cleared={...row,media:[]};
 assert.equal(buildAppCenterItems({widgets:[cleared]})[0].cover,'');
 assert.equal(coverFor(cleared,row.src,{}),'/__ddli/app-covers/reader.webp');
 assert.equal(coverFor({...cleared,media:['/new.png']},row.src,{}),'/new.png');
 assert.equal(buildAppCenterItems({widgets:[{...row,media:[],screenshots:['/screen.webp']} ]})[0].cover,'/screen.webp');
 assert.deepEqual(previewMedia({cover:'/real-preview.png',cover_image:'/real-preview.png',media:['/real-preview.png']}),['/real-preview.png']);
});
test('sampled icon colors determine gradients and a changed icon gets its own color',async()=>{
 const oldWindow=globalThis.window,oldDocument=globalThis.document,oldImage=globalThis.Image;
 let requests=0;
 globalThis.window={location:{href:'https://example.test/',origin:'https://example.test'}};
 globalThis.Image=class {set src(value){requests++;this.url=value;queueMicrotask(()=>this.onload());}};
 globalThis.document={createElement:()=>({getContext:()=>({drawImage(image){this.image=image;},getImageData(){return {data:this.image.url.endsWith('blue.png')?[0,0,240,255,0,0,240,255]:[240,0,0,255,240,0,0,255]};}})})};
 try {
  const owner={coverColors:{}};
  assert.equal(itemCoverGradient(owner,'/red.png'),coverGradient(null));
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(itemCoverGradient(owner,'/red.png'),coverGradient([240,0,0]));
  assert.equal(itemCoverGradient(owner,'/blue.png'),coverGradient(null));
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(itemCoverGradient(owner,'/blue.png'),coverGradient([0,0,240]));
  itemCoverGradient(owner,'/red.png');
  assert.equal(requests,2);
  assert.deepEqual(pixelColor([10,20,30,0]),null);
  assert.deepEqual(pixelColor([248,235,213,255,248,235,213,255,16,170,76,255]),[16,170,76]);
 } finally {globalThis.window=oldWindow;globalThis.document=oldDocument;globalThis.Image=oldImage;}
});

