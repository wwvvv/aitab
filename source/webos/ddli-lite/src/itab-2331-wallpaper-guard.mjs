import {createHash} from 'node:crypto';
export const wallpaperGuardModulePath='/chunks/main-Cgoff0cd.js';
// The default wallpaper address below is mirrored and rewritten like any other mirrored address.
const fallback='https://files.itab.link/itab/defaultWallpaper/defaultWallpaper.webp';
const before='function Qe(e,t){if(0==t.type||1==t.type||4==t.type)e.style=`background-image:url(${t.src})`,e.firstChild&&e.removeChild(e.firstChild);';
// An external image that cannot be loaded would leave an empty background. Probe the same
// address once; if it fails and the wallpaper has not been changed since, show the default.
const after=`const ddliWallpaperFallback="${fallback}";function ddliWallpaperGuard(e,t){const s=t.src;if("string"!=typeof s||!/^https?:\\/\\//.test(s)||s===ddliWallpaperFallback)return;const k=e.__ddliWall,p=new window.Image;p.onerror=()=>{e.__ddliWall===k&&(e.style.backgroundImage=\`url(\${ddliWallpaperFallback})\`)},p.src=s}function Qe(e,t){e.__ddliWall=t.type+"|"+t.src;if(0==t.type||1==t.type||4==t.type)e.style=\`background-image:url(\${t.src})\`,ddliWallpaperGuard(e,t),e.firstChild&&e.removeChild(e.firstChild);`;
export function adaptItabWallpaperGuard(bytes){
 if(createHash('sha256').update(bytes).digest('hex')!=='b9fb7551937f9161c2d27b469b5a8bc2ae7ff00b4f6e6b4fb4d0006c88815a40')throw Error('ITAB_WALLPAPER_GUARD_CHANGED');
 const source=bytes.toString();
 if(source.split(before).length!==2)throw Error('ITAB_WALLPAPER_GUARD_SEAM_CHANGED');
 return Buffer.from(source.replace(before,()=>after));
}
