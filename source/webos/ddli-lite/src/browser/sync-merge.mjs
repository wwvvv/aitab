// Union without tombstones: an item deleted on only one side can reappear.
const idOf=value=>value?.id==null?null:String(value.id);
function mergeRows(primary,secondary){
 const result=structuredClone(primary||[]),ids=new Set(result.map(idOf).filter(id=>id!==null));
 for(const row of secondary||[]){const id=idOf(row);if(id!==null&&ids.has(id))continue;result.push(structuredClone(row));if(id!==null)ids.add(id);}
 return result;
}
function mergeNav(primary,secondary){
 const result=structuredClone(primary||[]),groups=new Map(),cards=new Map();
 function indexCards(items){for(const item of items||[]){const id=idOf(item);if(id!==null&&!cards.has(id))cards.set(id,item);indexCards(item?.children);}}
 for(const group of result){const id=idOf(group);if(id!==null&&!groups.has(id))groups.set(id,group);indexCards(group?.children);}
 function appendCards(target,items){
  for(const item of items||[]){
   const id=idOf(item),existing=id===null?null:cards.get(id);
   if(existing){if(Array.isArray(item.children)){if(!Array.isArray(existing.children))existing.children=[];appendCards(existing.children,item.children);}continue;}
   const copy=structuredClone(item),children=copy?.children;if(Array.isArray(children))copy.children=[];
   target.push(copy);if(id!==null)cards.set(id,copy);if(Array.isArray(children))appendCards(copy.children,children);
  }
 }
 for(const group of secondary||[]){
  const id=idOf(group);let existing=id===null?null:groups.get(id);
  if(!existing){existing=structuredClone(group);if(Array.isArray(existing.children))existing.children=[];result.push(existing);if(id!==null)groups.set(id,existing);}
  if(Array.isArray(group.children)){if(!Array.isArray(existing.children))existing.children=[];appendCards(existing.children,group.children);}
 }
 return result;
}
export function mergeSyncData(local,cloud,priority,{notesEnabled}={}){
 if(priority!=='local'&&priority!=='cloud')throw Error('请选择合并优先版本');
 const first=priority==='local'?local:cloud,second=priority==='local'?cloud:local;
 const desktop={...structuredClone(first.desktop),navConfig:mergeNav(first.desktop.navConfig,second.desktop.navConfig)};
 const notes=mergeRows(first.notes,second.notes);
 const apps={...structuredClone(first.apps),todo:mergeRows(first.apps.todo,second.apps.todo),todoFolder:mergeRows(first.apps.todoFolder,second.apps.todoFolder)};
 // V2 notes are written through their separate transaction, not apps.notes.
 apps.notes=notesEnabled?structuredClone(cloud.apps.notes||[]):structuredClone(notes);
 return {desktop,apps,notes};
}
