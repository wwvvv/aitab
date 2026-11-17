export const addIconPanelModulePath='/chunks/index-C3xmfr-9.js';
export const homeContextMenuModulePath='/chunks/HomeContextmenu-DVuhJwhS.js';
export const addIconShortcutModulePath='/chunks/main-Cgoff0cd.js';

const appWindowsImport='import {a3 as DDLI_AppWindows} from "/chunks/stocksCache-Bg9B71aN.js";\n';
const openAppCenter='DDLI_AppWindows.setDialogApp({component:"appcenter",type:"component",name:"App Center",size:"2x2",config:{}})';
function replaceOnce(source,before,after,error){
 if(source.split(before).length!==2)throw Error(error);
 return source.replace(before,after);
}

// Run after the website adapter on the same inventory-verified chunk.
export function adaptItabAddIconPanel(bytes){
 let source=bytes.toString();
 const error='ITAB_ADD_ICON_PANEL_SEAM_CHANGED';
 const start='components:{WidgetList:{__name:"WidgetList",setup(e){';
 const end=',WebsiteIconList:Sa,CustomAdd:Y}}';
 for(const seam of [start,end])if(source.split(seam).length!==2)throw Error(error);
 const begin=source.indexOf(start),finish=source.indexOf(end);
 if(finish<=begin)throw Error(error);
 source=source.slice(0,begin)+'components:{WebsiteIconList:Sa,CustomAdd:Y}}'+source.slice(finish+end.length);
 source=replaceOnce(source,'{name:"小组件",id:"WidgetList",icon:Ke},','',error);
 const defaults='R.tab||"WidgetList"';
 if(source.split(defaults).length!==3)throw Error(error);
 return Buffer.from(source.split(defaults).join('(R.tab==="CustomAdd"?"CustomAdd":"WebsiteIconList")'));
}

export function adaptItabHomeContextMenu(bytes){
 let source=bytes.toString();
 const error='ITAB_HOME_CONTEXT_MENU_SEAM_CHANGED';
 const addIcon='{name:"添加图标",key:"add",icon:"IconPlus"}';
 source=replaceOnce(source,addIcon,'{name:"添加应用",key:"addApp",icon:"IconGridDots"},'+addIcon,error);
 source=replaceOnce(source,'if(R.value.close(),"add"==t)b();','if(R.value.close(),"addApp"==t)'+openAppCenter+';else if("add"==t)b();',error);
 source=replaceOnce(source,'e.splice(1,0,{name:"删除",key:"delAddIcon"','e.splice(2,0,{name:"删除",key:"delAddIcon"',error);
 return Buffer.from(appWindowsImport+source);
}

export function adaptItabAddIconShortcut(bytes){
 let source=bytes.toString();
 const error='ITAB_ADD_ICON_SHORTCUT_SEAM_CHANGED';
 source=replaceOnce(source,'e=>o("WidgetList")','e=>'+openAppCenter,error);
 source=replaceOnce(source,'"添加组件"','"添加应用"',error);
 return Buffer.from(appWindowsImport+source);
}
 
