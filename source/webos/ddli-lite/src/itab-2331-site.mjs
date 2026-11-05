import {createHash} from 'node:crypto';
const pins=new Map([
 ['/chunks/about-BwJDPa92.js','a9943a783d455c98b832ae16d924bee3aefd1f0a5097499be3e51a91c4ded9f8'],
 ['/chunks/openFeedback-CGLRfGbN.js','2c31146c30c03ac2c94f85393c96f689472bad5e9d2c7339590288e7aec2d432'],
 ['/chunks/staleAssetReload.lazy-DfOSkU9D.js','d95eea6627d67f6270759d9663a0fb014a97823dae1f1dff98155da49b53e2d5'],
]);
export const siteModulePaths=[...pins.keys()];
function once(source,before,after){if(source.split(before).length!==2)throw Error('ITAB_SITE_SEAM_CHANGED');return source.replace(before,after);}
export function adaptItabSiteModule(path,bytes){
 if(!pins.has(path)||createHash('sha256').update(bytes).digest('hex')!==pins.get(path))throw Error('ITAB_SITE_MODULE_CHANGED');
 let source=bytes.toString();
 if(path.includes('/about-')){
  source=once(source,'href="https://itab.link/?from=itab"','href="/dtab/site/help"');
  source=once(source,'> 应用官网 </a>','> 使用帮助 </a>');
  // Weather data is licensed CC BY 4.0 and must be credited where users can see it.
  source=once(source,'免责声明</a>','免责声明</a><a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" data-v-52d0bc7d> 🌤 天气数据 Open-Meteo </a>');
  source=once(source,'href="https://itab.link/about/about.html"','href="/dtab/site/contact"');
  source=once(source,'"❤️ 给iTab一个好评"','"❤️ 给DTab一个好评"');
  source=source.replaceAll('iTab致力于','DTab致力于').replaceAll('与此同时，iTab若要','与此同时，DTab若要').replaceAll('如果iTab对您有价值','如果DTab对您有价值');
  source=once(source,'alt="itab"','alt="dtab"');
 }else if(path.includes('/openFeedback-')){
  // Existing feedback slots now use the site's contact link, with no identity handoff.
  source='function n(){return "/dtab/site/contact"}function r(){window.open(n(),"_blank","noopener,noreferrer")}export{n as b,r as o};';
 }else{
  source=once(source,'document.title="新标签页"','document.title=(globalThis.__DDLI_SITE_BASICS__?.name||"新标签页")');
  // Keep the movie card's existing blank background while its picture loads.
  source=once(source,'style:Y(`background-image:url(${n.value.mov_pic});color:#${n.value.color||"fff"}`)','style:Y(`background-image:${typeof n.value.mov_pic==="string"&&n.value.mov_pic.trim()?"url("+n.value.mov_pic+")":"none"};color:#${n.value.color||"fff"}`)');
  // Do not show a fictitious 0°C or empty AQI while the weather is loading.
  source=once(source,'const Ip={location:{},now:{tmp:0},daily_forecast:[{}],air_now_city:{},sun:{},rain:{},lifestyle:[]};','const Ip={location:{name:"加载中"},now:{tmp:"--"},daily_forecast:[{tmp_max:"--",tmp_min:"--"}],air_now_city:{qlty:"--",aqi:"--"},sun:{},rain:{},lifestyle:[]};');
  source=once(source,'now:e.now||{tmp:0}','now:e.now||{tmp:"--"}');
 }
 return Buffer.from(source);
}
