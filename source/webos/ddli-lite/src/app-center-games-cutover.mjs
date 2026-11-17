import {appCenterCatalog} from './app-center-catalog.mjs';

const gamesByUrl=new Map(appCenterCatalog.filter(app=>app.source==='itab-mini-games').map(app=>[app.url,app]));

// Copy only changed branches. Preserve desktop IDs, dimensions, positions and
// unrelated settings; old hub slots become App Center instead of disappearing.
export function retireMiniGamesNav(entries){
 if(!Array.isArray(entries))return entries;
 let next=entries;
 for(let index=0;index<entries.length;index++){
  const entry=entries[index];
  if(!entry||typeof entry!=='object')continue;
  const children=retireMiniGamesNav(entry.children);
  let result=children===entry.children?entry:{...entry,children};
  if(entry.component==='games'){
   const {component,link,title,bgColor,color,...rest}=result;
   const game=gamesByUrl.get(link);
   if(game)result={...rest,type:'component',component:'appcenterapp',insetType:'',name:game.name,src:game.icon_url,backgroundColor:'',config:{appId:game.id}};
   else if(typeof link==='string'&&link)result={...rest,type:'icon',insetType:'',url:link,name:entry.name||title||'游戏'};
   else result={...rest,type:'component',component:'appcenter',insetType:'',name:'App Center',src:'',backgroundColor:'',config:{}};
  }
  if(result!==entry){if(next===entries)next=entries.slice();next[index]=result;}
 }
 return next;
}

export function retireMiniGamesDesktop(desktop){
 if(!desktop||typeof desktop!=='object')return desktop;
 const navConfig=retireMiniGamesNav(desktop.navConfig);
 return navConfig===desktop.navConfig?desktop:{...desktop,navConfig};
}
