import {createHash} from 'node:crypto';

export const todoContentModulePath='/chunks/Content-BTdy6W5b.js';
export function adaptItabTodoContent(bytes){
 if(createHash('sha256').update(bytes).digest('hex')!=='cb1c91acc9997014126aa52bf872d53505199cf268246b7db62ecc6f1465bef1')throw Error('ITAB_TODO_CONTENT_CHANGED');
 let source=bytes.toString();
 for(const [before,after] of [
  ['he=["onClick"]','he=["onClick","aria-label","aria-checked"]'],
  ['f("button",{class:v(["todo-check size-4 cursor-pointer rounded relative",{done:t.isDone}])',
   'f("button",{type:"button",role:"checkbox","aria-label":e.content||"未命名任务","aria-checked":t.isDone,class:v(["todo-check size-4 cursor-pointer rounded relative",{done:t.isDone}])'],
  ['type:"textarea",size:"small",modelValue:e.content','type:"textarea",size:"small","aria-label":"任务内容",modelValue:e.content'],
 ]){
  if(source.split(before).length!==2)throw Error('ITAB_TODO_CONTENT_SEAM_CHANGED');
  source=source.replace(before,after);
 }
 return Buffer.from(source);
}
