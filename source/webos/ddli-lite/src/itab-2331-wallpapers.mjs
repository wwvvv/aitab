import {createHash} from 'node:crypto';
export const wallpaperPanelModulePath='/chunks/index-CEPrUn3D.js';
export function adaptItabWallpaperPanel(bytes){
 if(createHash('sha256').update(bytes).digest('hex')!=='1d4cbf20676b420944e8bf25ab4cab5fde09ae9b590a02027a40edea3d8ab057')throw Error('ITAB_WALLPAPER_PANEL_CHANGED');
 let source=bytes.toString();
 const replacements=[
  ['const e=await t.getItem(lo),a=Array.isArray(null==e?void 0:e.data)?e.data:[];','const e=null,a=[];'],
  ['a.length&&(s.value=a,t.set(lo,a,432e6))','a.length&&(s.value=a)'],
  ['url:"wallpaper/list",params:D(l),cache:"random"!=D(l).sortKey','url:"wallpaper/list",params:D(l),cache:!1'],
 ];
 // Only the official catalog caches change; native DOM and personal caches stay.
 for(const [before,after]of replacements){if(source.split(before).length!==2)throw Error('ITAB_WALLPAPER_PANEL_SEAM_CHANGED');source=source.replace(before,after);}
 return Buffer.from(source);
}
