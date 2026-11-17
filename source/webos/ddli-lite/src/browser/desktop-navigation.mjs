// Input adapter only. Group state and selection remain owned by the native store.
export function nativeDragAction(pointer,event,action,interactable){
 const kind=pointer.pointerType||event.pointerType;
 interactable.options.drag.hold=kind==='touch'||kind==='pen'||event.type.startsWith('touch')?350:0;
 return action;
}

export function installDesktopNavigation({groups,current,select,blocked=()=>false,doc=document,win=window}){
 const compact=win.matchMedia('(max-width: 900px)');
 let gesture=null,clickRoot=null,clickTimer=null;
 const reset=()=>{gesture=null;};
 const overlayOpen=()=>[...doc.querySelectorAll('.el-overlay,.el-modal-dialog,.el-popper,.d-contextmenu,.v-contextmenu')].some(node=>node.getClientRects().length>0&&win.getComputedStyle(node).visibility!=='hidden');
 function ignored(target,root){
  if(target.closest('input,textarea,select,[contenteditable="true"],[role="slider"],[role="spinbutton"],[role="checkbox"],canvas,video,iframe,.app-search-box'))return true;
  const control=target.closest('button,a,[role="button"]');
  if(control&&!control.matches('.app-item-icon[role="button"]'))return true;
  for(let node=target;node&&node!==root;node=node.parentElement){
   const style=win.getComputedStyle(node);
   if(/auto|scroll/.test(style.overflowX)&&node.scrollWidth>node.clientWidth+1)return true;
  }
  return false;
 }
 function start(event){
  if(event.isPrimary===false){reset();return;}
  if(!compact.matches||!['touch','pen'].includes(event.pointerType)||blocked()||overlayOpen())return;
  const target=event.target,root=target.closest?.('#app-main');
  // Leave screen-edge system/browser navigation and pinch zoom to the platform.
  if(!root||event.clientX<24||event.clientX>win.innerWidth-24||ignored(target,root))return;
  gesture={root,x:event.clientX,y:event.clientY,time:event.timeStamp,id:event.pointerId,group:current()};
 }
 function move(event){
  if(!gesture||gesture.id!==event.pointerId)return;
  const dx=Math.abs(event.clientX-gesture.x),dy=Math.abs(event.clientY-gesture.y);
  if(blocked()||event.timeStamp-gesture.time>450||dy>12&&dy>dx)reset();
 }
 function end(event){
  const swipe=gesture;reset();
  if(!swipe||event.pointerId!==swipe.id||!compact.matches||blocked()||overlayOpen()||current()!==swipe.group)return;
  const dx=event.clientX-swipe.x,dy=event.clientY-swipe.y;
  if(event.timeStamp-swipe.time>450||Math.abs(dx)<56||Math.abs(dx)<Math.abs(dy)*1.5)return;
  const rows=groups(),index=rows.findIndex(row=>row.id===swipe.group),next=index+(dx<0?1:-1);
  if(index<0||next<0||next>=rows.length)return;
  if(event.cancelable)event.preventDefault();
  // The compatibility click follows pointerup in the same task. Do not eat a
  // later intentional tap if the browser suppresses that compatibility click.
  clickRoot=swipe.root;win.clearTimeout(clickTimer);clickTimer=win.setTimeout(()=>{clickRoot=null;},0);
  select(rows[next].id);
 }
 function click(event){
  if(!clickRoot||event.detail===0||!clickRoot.contains(event.target))return;
  clickRoot=null;event.preventDefault();event.stopImmediatePropagation();
 }
 function key(event){
  if(!compact.matches||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||blocked()||overlayOpen())return;
  if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
  const target=event.target,root=doc.querySelector('#app-main');
  if(!root||target!==doc.body&&!root.contains(target)||target!==doc.body&&target!==root&&ignored(target,root))return;
  const rows=groups(),index=rows.findIndex(row=>row.id===current()),next=index+(event.key==='ArrowRight'?1:-1);
  if(index<0||next<0||next>=rows.length)return;
  event.preventDefault();select(rows[next].id);
 }
 doc.addEventListener('pointerdown',start,true);
 doc.addEventListener('pointermove',move,{capture:true,passive:true});
 doc.addEventListener('pointerup',end,true);
 doc.addEventListener('pointercancel',reset,true);
 doc.addEventListener('click',click,true);
 doc.addEventListener('keydown',key);
 win.addEventListener('resize',reset);
 win.addEventListener('blur',reset);
 return ()=>{
  reset();win.clearTimeout(clickTimer);
  doc.removeEventListener('pointerdown',start,true);doc.removeEventListener('pointermove',move,true);
  doc.removeEventListener('pointerup',end,true);doc.removeEventListener('pointercancel',reset,true);
  doc.removeEventListener('click',click,true);doc.removeEventListener('keydown',key);
  win.removeEventListener('resize',reset);win.removeEventListener('blur',reset);
 };
}
