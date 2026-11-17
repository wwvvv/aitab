export const restoredToolFrameModulePath='/__ddli/restored-tool-frame.mjs';
export const restoredToolFrameChunkPaths=Object.freeze(['/chunks/index-DVIbFOB3.js','/chunks/app-BFeJIycl.js','/chunks/main-Cgoff0cd.js']);
const ids=Object.freeze(['imgCompress','timestamp','chinaedu','qwertyLearner','encryptionTools','colorAvatar','relationship','webGradients','ip','uppercase','xiayigejiaqi','multiavatar']);

function replaceUnique(source,needle,replacement){
 const at=source.indexOf(needle);
 if(at<0||source.indexOf(needle,at+needle.length)!==-1)throw Error('RESTORED_TOOL_FRAME_SEAM_CHANGED');
 return source.slice(0,at)+replacement+source.slice(at+needle.length);
}

const iframeSeam='const L=["src"],D={__name:"IframeBody",props:{component:String},setup(e){const _=i(),n=r(""),a=r(null);function o(){var e;let _=null==(e=a.value)?void 0:e.contentWindow;_&&(_.postMessage({iframeKey:"Nod9_Jeg9}Hoc3"},"*"),_.focus())}const d=p.get("token"),t=_.value.theme.mode;return n.value=`token=${d}&theme=${t}`,u(()=>{var e,_;null==(_=null==(e=a.value)?void 0:e.contentWindow)||_.focus()}),(_,i)=>(x(),E("iframe",{onLoad:o,scrolling:"no",ref_key:"dialogIframeRef",ref:a,class:"w-full h-full",src:`https://widget.itab.link/${e.component}/index.html?sdk_from=itab&${n.value}`},null,40,L))}},c={name:"dialogApp"}';
const contentSeam='Object.assign({"../src/views/DialogApp/app/aibot/Content.vue":';
const identitySeam='C("getUserInfo",()=>e(()=>import("./stocksCache-Bg9B71aN.js").then(e=>e.a2),__vite__mapDeps([22,1,2,23,9,10,24,8])).then(e=>E(e.useUserInfo().value)))';
const desktopIdentitySeam='ye("getUserInfo",()=>o(()=>import("./stocksCache-Bg9B71aN.js").then(e=>e.a2),__vite__mapDeps([14,15,1,16,8,9,17,4])).then(e=>q(e.useUserInfo().value)))';

export function adaptRestoredToolFrames(path,bytes){
 let source=bytes.toString();
 if(path===restoredToolFrameChunkPaths[0]){
  source=replaceUnique(source,'j(n).iframeSrc?(x(),A(d,{key:0,modalClass:"dialog-app",','j(n).iframeSrc&&j(n).visible?(x(),A(d,{key:0,modalClass:"dialog-app",');
  source=replaceUnique(source,'O(D,{component:j(n).component},null,8,["component"])','O(D,{component:j(n).component,iframeSrc:j(n).iframeSrc},null,8,["component","iframeSrc"])');
  source=replaceUnique(source,iframeSeam,'const D=__ddliRestoredToolFrame,c={name:"dialogApp"}');
  source=`import __ddliRestoredToolFrame from "${restoredToolFrameModulePath}";\n`+source;
 }else if(path===restoredToolFrameChunkPaths[1]){
  const entries=ids.map(id=>JSON.stringify(`../src/views/DialogApp/app/${id}/Content.vue`)+`:()=>import("${restoredToolFrameModulePath}")`).join(',');
  source=replaceUnique(source,contentSeam,`Object.assign({${entries},"../src/views/DialogApp/app/aibot/Content.vue":`);
  source=replaceUnique(source,identitySeam,'C("getUserInfo",()=>({}))');
 }else if(path===restoredToolFrameChunkPaths[2]){
  source=replaceUnique(source,desktopIdentitySeam,'ye("getUserInfo",()=>({}))');
 }else throw Error('RESTORED_TOOL_FRAME_PATH');
 return Buffer.from(source);
}
