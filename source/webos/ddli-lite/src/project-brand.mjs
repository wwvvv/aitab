import {readFile} from 'node:fs/promises';
const output=new URL('../../../../artifacts/branding/',import.meta.url);
const original=await readFile(new URL('../../../branding/AiTab-Folded-Cat.original.svg',import.meta.url),'utf8');
export const projectBrandMark=original.replace(/  <style>[\s\S]*?<\/style>\n/,'').replace('class="logo"','fill="currentColor"').replace('Change --logo-color to recolor.','AiTab system brand mark.');
export const projectBrandIcon=projectBrandMark.replace('fill="currentColor"','fill="#ffffff"').replace('  <!-- One scalable silhouette','  <defs><linearGradient id="brand" x2="0.8" y2="1"><stop stop-color="#6487FF"/><stop offset="1" stop-color="#3554D8"/></linearGradient></defs><rect width="1024" height="1024" rx="224" fill="url(#brand)"/><!-- One scalable silhouette');
export const projectSettingsAboutIcon=projectBrandMark.replace('viewBox="0 0 1024 1024"','viewBox="-180 -180 1384 1384"').replace('fill="currentColor"','fill="#ffffff"');
export async function projectBrandAssets(){
 const assets=new Map(),svg=await readFile(new URL('aitab.svg',output)),ico=await readFile(new URL('favicon.ico',output));
 for(const path of ['/__ddli/brand/aitab.svg','/favicon.svg','/icon/logo.svg','/icon/logo2.svg','/logo/logo.svg'])assets.set(path,svg);
 assets.set('/setting/icon_about.svg',Buffer.from(projectSettingsAboutIcon));
 for(const size of [16,32,48,64,128,180,192,256,512]){const png=await readFile(new URL('aitab-'+size+'.png',output));assets.set('/__ddli/brand/aitab-'+size+'.png',png);assets.set('/icon/icon_'+size+'.png',png);}
 return assets;
}
