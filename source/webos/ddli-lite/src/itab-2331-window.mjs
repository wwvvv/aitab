export const windowModulePath='/chunks/d-dialog-BK8MwWUY.js';

// Patch the shared native dialog, not individual applications. Fail closed if the
// verified upstream bundle changes rather than silently restoring mobile dragging.
export function adaptItabWindow(bytes){
 const source=bytes.toString();
 const replacements=[
  ['M(window,"resize",oe)}),F({close:te})','M(window,"resize",oe),mobileQuery.removeEventListener("change",mobileChanged)}),F({close:te})'],
  ['const q=a(null),ee=a(!1);','const mobileQuery=window.matchMedia("(max-width: 759px), (pointer: coarse) and (max-height: 759px)"),mobile=a(mobileQuery.matches),mobileChanged=e=>{mobile.value=e.matches};mobileQuery.addEventListener("change",mobileChanged);const q=a(null),ee=a(!1);'],
  ['draggable:"",center:""','draggable:!mobile.value,center:""'],
  ['p("span",{class:"close-window",onClick:s[2]||(s[2]=e=>te()),title:"关闭"}','p("span",{class:"close-window",role:"button",tabindex:"0",onKeydown:e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();te()}},onClick:s[2]||(s[2]=e=>te()),title:"关闭","aria-label":"关闭"}'],
  ['p("span",{class:"close-window",title:"关闭",onClick:s[5]||(s[5]=e=>te())}','p("span",{class:"close-window",role:"button",tabindex:"0",onKeydown:e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();te()}},title:"关闭","aria-label":"关闭",onClick:s[5]||(s[5]=e=>te())}'],
  ['C(e.$slots,"default",{},()=>[s[7]||(s[7]=x("应用功能区"))])','Y&&Y.component?g(__ddliAppGate,{row:Y.row,component:Y.component},{default:()=>[C(e.$slots,"default",{},()=>[s[7]||(s[7]=x("应用功能区"))])]}):C(e.$slots,"default",{},()=>[s[7]||(s[7]=x("应用功能区"))])']
 ];
 let result=source;
 for(const [before,after] of replacements){
  if(result.split(before).length!==2)throw Error('ITAB_2331_WINDOW_INPUT_REJECTED');
  result=result.replace(before,after);
 }
 return Buffer.from('import __ddliAppGate from "/__ddli/app-login-gate.mjs";\n'+result);
}

export function adaptItabStandaloneGate(bytes){
 let source=bytes.toString();
 const before='u.value||E.value?(t(),c(v(d.value),{key:0,style:{height:"calc(100% - 60px)"},class:"app-fullscreen-page",modelValue:!0,"open-delay":0,fullscreen:!0,row:C.value,isEdit:!!u.value},null,8,["row","isEdit"])):i("",!0)';
 const after='u.value||E.value?n(__ddliAppGate,{row:C.value,component:E.value||C.value?.component},{default:()=>[(t(),c(v(d.value),{key:0,style:{height:"calc(100% - 60px)"},class:"app-fullscreen-page",modelValue:!0,"open-delay":0,fullscreen:!0,row:C.value,isEdit:!!u.value},null,8,["row","isEdit"]))]}):i("",!0)';
 if(source.split(before).length!==2)throw Error('ITAB_STANDALONE_GATE_INPUT_REJECTED');
 return Buffer.from('import __ddliAppGate from "/__ddli/app-login-gate.mjs";\n'+source.replace(before,after));
}
