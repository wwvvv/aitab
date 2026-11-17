// App Center presentation ported from dalios src/apps/AppCenter.jsx.
// MIT License, Copyright 2026 Amit Pathak; see ../../vendor/dalios/LICENSE.
// Keep the original marketplace presentation; installation and execution belong to iTab.
import {W as h} from '/chunks/vendor-vue-Nq1w0RH7.js';
import {appCenterCatalogState,loadAppCenterCatalog} from '/__ddli/app-center-catalog-store.mjs';
import {collectAppCenterIds,collectAppCenterComponents} from '/__ddli/app-center-contract.mjs';
import {useNavConfig,addAppCenterApp,addAppCenterWidget,openAppCenterWidget} from '/__ddli/app-center-host.mjs';
import {AppCenterAppIcon} from '/__ddli/app-center-app-card.mjs';
import {buildAppCenterItems,sortAppCenterItems,itemStats,isItemInstalled,APP_CENTER_SORTS,itemCoverGradient,visibleCover} from '/__ddli/app-center-listing.mjs';
import {loadAppCenterStats,rateAppCenterApp,ensureWidgetPreviewStyles,loadAppCenterProducts,loadAppCenterWallet,purchaseAppCenterProduct} from '/__ddli/app-center-service.mjs';
import {w as WidgetIconItem} from '/chunks/widget-icon-item-B0VcAN_r.js';
import {appCenterThemeCss} from '/__ddli/app-center-theme.mjs';
import {i as nativeDialogHost} from '/chunks/index-DVIbFOB3.js';
import {appCenterLoginKey,setAppCenterLoginKey} from '/__ddli/app-center-login.mjs';

const categories=[['all','发现','sparkles'],['game','游戏','game'],['productivity','效率办公','briefcase'],['cross-border-ecommerce','跨境电商','globe'],['design','设计','palette'],['developer','开发工具','code'],['education','教育','book'],['media','影音','tv'],['utility','实用工具','wrench'],['installed','我的应用','download']];
const labels=new Map(categories.map(([id,label])=>[id,label]));
const tags=app=>Array.isArray(app.tags)?app.tags:[];
const tagLabel=tag=>labels.get(tag)||tag;
const points=units=>{const value=String(units).padStart(7,'0');return value.slice(0,-6)+(value.slice(-6).replace(/0+$/,'')?'.'+value.slice(-6).replace(/0+$/,''):'');};
const billingAppId=app=>app.kind==='native'&&typeof app.row?.component==='string'?app.row.component:'';
const matchesCategory=(app,id)=>tags(app).some(tag=>tag.includes(id));
const iconPaths={
 sparkles:['m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2Z','M5 3v4M3 5h4M19 16v5M16.5 18.5h5'],
 game:['M6 12h4M8 10v4','M15 13h.01M18 11h.01','M6 7h12c2 0 3 2 3 4l1 7c0 2-2 3-3 1l-3-3H8l-3 3c-1 2-3 1-3-1l1-7c0-2 1-4 3-4Z'],
 briefcase:['M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2','M3 6h18v14H3zM3 11c5 4 13 4 18 0M10 12h4v3h-4z'],
 globe:['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0','M3 12h18M12 3a17 17 0 0 1 0 18 17 17 0 0 1 0-18'],
 palette:['M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1-3.7 1.5 1.5 0 0 1 1-2.8h2a4 4 0 0 0 4-4C21 6.4 17 3 12 3Z','M7.5 10h.01M10 6.5h.01M15 6.5h.01M17.5 10h.01'],
 code:['m8 6-6 6 6 6M16 6l6 6-6 6M14 4l-4 16'],
 book:['M12 7v14M3 3h4a5 5 0 0 1 5 4 5 5 0 0 1 5-4h4v16h-5a4 4 0 0 0-4 2 4 4 0 0 0-4-2H3Z'],
 tv:['m7 2 5 5 5-5M3 7h18v15H3z'],
 wrench:['M14.7 6.3a5.5 5.5 0 0 0-7-3l3.6 3.6-4.4 4.4L3.3 7.7a5.5 5.5 0 0 0 7 7L18 22l4-4-7.3-7.7a5.5 5.5 0 0 0 0-4Z'],
 download:['M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5'],
 open:['M7 17 17 7M7 7h10v10'],
 search:['M21 21l-4.4-4.4','M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0'],
 back:['M19 12H5m7-7-7 7 7 7'],
 x:['m18 6-12 12M6 6l12 12'],
 check:['m5 12 4 4L19 6']
};
function icon(name,size=13){return h('svg',{width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',class:'ac-line-icon'},(iconPaths[name]||iconPaths.globe).map((d,index)=>h('path',{key:index,d})));}
function inlineMd(text){
 const nodes=[],pattern=/\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`/g;let last=0,match;
 while((match=pattern.exec(text))){if(match.index>last)nodes.push(text.slice(last,match.index));nodes.push(h(match[1]?'strong':match[2]?'em':'code',null,match[1]||match[2]||match[3]));last=pattern.lastIndex;}
 if(last<text.length)nodes.push(text.slice(last));return nodes;
}
function description(text){
 if(!text)return [h('p',null,'暂无应用介绍。')];
 const lines=text.split('\n'),nodes=[];
 for(let i=0;i<lines.length;i++){
  const line=lines[i];
  if(/^#{1,6} /.test(line)){const match=line.match(/^(#{1,6}) (.*)$/);nodes.push(h('h'+Math.min(6,match[1].length+2),null,inlineMd(match[2])));}
  else if(/^[*-] /.test(line)){const items=[];while(i<lines.length&&/^[*-] /.test(lines[i]))items.push(h('li',null,inlineMd(lines[i++].slice(2))));i--;nodes.push(h('ul',null,items));}
  else if(line.trim())nodes.push(h('p',null,inlineMd(line)));
 }
 return nodes;
}
const css=appCenterThemeCss+`
.d-dialog-header.ddli-app-center-dialog-header { color:var(--ac-text); background:var(--ddli-app-material); backdrop-filter:none; font-family:var(--ddli-app-font); }
.d-dialog-header.ddli-app-center-dialog-header .d-dialog-title { color:inherit; }
.ddli-app-center { box-sizing:border-box; width:100%; height:100%; min-width:0; min-height:0; container-type:inline-size; color:var(--ac-text); background:var(--ac-bg); font-family:var(--ddli-app-font); font-size:13px; overflow:hidden; }
.ddli-app-center *, .ddli-app-center *::before, .ddli-app-center *::after { box-sizing:border-box; }
.ddli-app-center button, .ddli-app-center input { font:inherit; }
.ddli-app-center button { cursor:pointer; }
.ddli-app-center button:focus-visible, .ddli-app-center [role="button"]:focus-visible, .ddli-app-center a:focus-visible, .ddli-app-center .ac-search-field:focus-within { outline:2px solid var(--ac-primary); outline-offset:2px; }
.ddli-app-center button:disabled { cursor:not-allowed; }
.ddli-app-center button:not(:disabled):active { filter:brightness(.92); }
.ddli-app-center .ac-layout { display:flex; height:100%; min-height:0; overflow:hidden; }
.ddli-app-center .ac-line-icon { flex:none; vertical-align:middle; }
.ddli-app-center .ac-sidebar { display:flex; flex:0 0 184px; flex-direction:column; padding:20px 0 16px; overflow-y:auto; background:var(--ddli-app-material); backdrop-filter:none; border-right:1px solid var(--ac-line); }
.ddli-app-center .ac-brand { padding:0 16px; margin-bottom:20px; }
.ddli-app-center .ac-brand strong { display:block; font-size:16px; font-weight:700; letter-spacing:-.025em; line-height:1.25; color:var(--ac-text); }
.ddli-app-center .ac-brand small { display:block; color:var(--ac-muted); font-size:10.5px; margin-top:2px; }
.ddli-app-center .ac-nav { display:flex; flex-direction:column; gap:2px; padding:0 8px; }
.ddli-app-center .ac-category { display:flex; align-items:center; gap:10px; padding:8px 12px; border:1px solid transparent; border-radius:var(--ddli-app-radius-control); font-size:12.5px; text-align:left; color:var(--ac-muted); background:transparent; transition:background .15s,color .15s; }
.ddli-app-center .ac-category:hover { background:var(--ac-soft); color:var(--ac-text); }
.ddli-app-center .ac-category[aria-current="page"] { background:var(--ac-primary-soft); color:var(--ac-primary); border-color:var(--ac-primary-line); }
.ddli-app-center .ac-category-name { flex:1; min-width:0; white-space:nowrap; }
.ddli-app-center .ac-count { font-size:10px; padding:2px 6px; border-radius:999px; font-variant-numeric:tabular-nums; background:var(--ac-soft); color:var(--ac-muted); }
.ddli-app-center .ac-category[aria-current="page"] .ac-count { background:var(--ac-primary-soft); color:var(--ac-primary); }
.ddli-app-center .ac-main { display:flex; flex:1; min-width:0; min-height:0; flex-direction:column; overflow:hidden; }
.ddli-app-center .ac-search-header { position:relative; z-index:2; flex:none; padding:10px 16px 8px; border-bottom:1px solid var(--ac-line); background:var(--ddli-app-material); backdrop-filter:none; }
.ddli-app-center .ac-mobile-nav { display:none; }
.ddli-app-center .ac-search-wrap { position:relative; min-width:0; }
.ddli-app-center .ac-search-field { display:flex; align-items:center; gap:8px; padding:8px 12px; border:1px solid var(--ac-line); border-radius:var(--ddli-app-radius-control); background:var(--ac-inset); color:var(--ac-muted); }
.ddli-app-center .ac-search { flex:1; min-width:0; width:100%; padding:0; outline:none; border:0; background:transparent; color:var(--ac-text); font-size:13px; }
.ddli-app-center .ac-search::placeholder { color:var(--ac-muted); }
.ddli-app-center .ac-search::-webkit-search-cancel-button { display:none; }
.ddli-app-center .ac-clear { display:flex; align-items:center; justify-content:center; padding:0; border:0; background:none; color:var(--ac-muted); }
.ddli-app-center .ac-suggestions { position:absolute; z-index:5; top:calc(100% + 4px); left:0; right:0; border:1px solid var(--ac-line); border-radius:var(--ddli-app-radius-control); overflow:hidden; background:var(--ddli-app-material); backdrop-filter:none; box-shadow:var(--ac-shadow); }
.ddli-app-center .ac-suggestion { display:flex; width:100%; gap:10px; align-items:center; padding:8px 12px; text-align:left; border:0; background:transparent; color:var(--ac-text); font-size:12.5px; }
.ddli-app-center .ac-suggestion:hover { background:var(--ac-soft); }
.ddli-app-center .ac-suggestion-icon { width:24px; height:24px; flex:none; border-radius:8px; overflow:hidden; }
.ddli-app-center .ac-suggestion-name { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.ddli-app-center .ac-suggestion small { color:var(--ac-muted); font-size:10px; }
.ddli-app-center .ac-scroll { flex:1; min-height:0; overflow:auto; padding:20px 16px; background:var(--ac-bg); scrollbar-width:thin; scrollbar-color:var(--ac-line) transparent; }
.ddli-app-center .ac-section { margin-bottom:28px; }
.ddli-app-center .ac-section-featured { margin-bottom:32px; }
.ddli-app-center .ac-heading { display:flex; align-items:baseline; flex-wrap:wrap; gap:8px; min-width:0; margin:0 0 12px; padding:0 2px; font-size:15px; font-weight:700; color:var(--ac-text); overflow-wrap:anywhere; }
.ddli-app-center .ac-section-featured .ac-heading { font-size:17px; letter-spacing:-.025em; }
.ddli-app-center .ac-heading small { font-size:11px; font-weight:400; color:var(--ac-muted); }
.ddli-app-center .ac-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(158px,1fr)); gap:12px; }
.ddli-app-center .ac-featured-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
.ddli-app-center .ac-row { display:flex; gap:12px; overflow-x:auto; padding:4px 16px 6px; margin:-4px -16px 0; scrollbar-width:none; }
.ddli-app-center .ac-row::-webkit-scrollbar { display:none; }
.ddli-app-center .ac-item { min-width:0; overflow:hidden; cursor:pointer; border-radius:var(--ddli-app-radius-panel); border:1px solid var(--ac-line); background:var(--ac-panel); transition:transform .16s,box-shadow .16s; }
.ddli-app-center .ac-item:hover { transform:translateY(-3px); }
.ddli-app-center .ac-item:active { transform:scale(.975); }
.ddli-app-center .ac-card-grid { display:flex; flex-direction:column; }
.ddli-app-center .ac-cover-art { position:relative; height:88px; overflow:hidden; flex:none; }
.ddli-app-center .ac-cover-image { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; display:block; }
.ddli-app-center .ac-cover-shade { position:absolute; inset:0; background:linear-gradient(to bottom,transparent 35%,rgba(0,0,0,.55) 100%); }
.ddli-app-center .ac-mini-icon { position:absolute; bottom:8px; left:10px; width:34px; height:34px; border-radius:16px; box-shadow:0 0 0 1.5px rgba(255,255,255,.2); filter:drop-shadow(0 4px 10px rgba(0,0,0,.5)); }
.ddli-app-center .ac-installed-badge { position:absolute; top:8px; right:8px; display:flex; align-items:center; justify-content:center; width:20px; height:20px; border-radius:50%; color:#fff; background:var(--ac-primary); box-shadow:0 2px 8px var(--ac-primary-line); }
.ddli-app-center .ac-card-info { display:flex; flex-direction:column; flex:1; padding:10px 12px 0; }
.ddli-app-center .ac-name { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:12.5px; font-weight:600; line-height:1.25; color:var(--ac-text); }
.ddli-app-center .ac-item:hover .ac-name { color:var(--ac-primary); }
.ddli-app-center .ac-card-tags { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; margin-top:2px; color:var(--ac-muted); font-size:10.5px; }
.ddli-app-center .ac-summary { display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden; flex:1; margin:6px 0 0; color:var(--ac-muted); font-size:11px; line-height:1.375; overflow-wrap:anywhere; }
.ddli-app-center .ac-card-footer { flex:none; padding:10px 12px; }
.ddli-app-center .ac-action { display:inline-flex; justify-content:center; align-items:center; gap:6px; padding:6px 12px; border:1px solid var(--ac-primary-line); border-radius:var(--ddli-app-radius-control); background:var(--ac-primary-soft); color:var(--ac-primary); font-size:11px; font-weight:500; transition:background .15s,color .15s; }
.ddli-app-center .ac-action:hover:not(:disabled) { background:var(--ac-primary-hover); }
.ddli-app-center .ac-card-footer .ac-action { width:100%; }
.ddli-app-center .ac-action:disabled { color:var(--ac-muted); border-color:var(--ac-line); background:var(--ac-soft); }
.ddli-app-center .ac-card-hero { position:relative; flex:0 0 260px; width:260px; height:190px; display:flex; flex-direction:column; justify-content:flex-end; border-color:var(--ac-line); box-shadow:var(--ac-shadow); }
.ddli-app-center .ac-card-featured { position:relative; height:220px; display:flex; flex-direction:column; justify-content:flex-end; border-color:var(--ac-primary-line); box-shadow:var(--ac-shadow); }
.ddli-app-center .ac-card-featured:hover { transform:translateY(-4px); box-shadow:0 0 0 1px var(--ac-primary),var(--ac-shadow); }
.ddli-app-center .ac-hero-shade { position:absolute; inset:0; background:linear-gradient(to bottom,transparent 25%,rgba(0,0,0,.78) 100%); }
.ddli-app-center .ac-hero-icon { position:absolute; top:8px; right:10px; width:46px; height:46px; filter:drop-shadow(0 4px 14px rgba(0,0,0,.7)); }
.ddli-app-center .ac-card-hero .ac-hero-icon { top:12px; right:12px; width:44px; height:44px; }
.ddli-app-center .ac-featured-badge { position:absolute; top:10px; left:12px; padding:2px 8px; border-radius:999px; background:rgba(245,158,11,.88); color:#fff; font-size:9px; font-weight:700; letter-spacing:.1em; box-shadow:0 2px 8px rgba(245,158,11,.4); }
.ddli-app-center .ac-hero-info { position:relative; z-index:1; padding:0 14px 12px; }
.ddli-app-center .ac-hero-info .ac-name, .ddli-app-center .ac-item:hover .ac-hero-info .ac-name { font-size:15px; font-weight:700; color:#fff; }
.ddli-app-center .ac-hero-info .ac-card-tags { color:rgba(255,255,255,.7); margin-bottom:10px; }
.ddli-app-center .ac-hero-info .ac-action { background:var(--ac-primary); color:#fff; box-shadow:0 2px 16px var(--ac-primary-line); border:0; font-size:11.5px; font-weight:600; }
.ddli-app-center .ac-hero-info .ac-action:disabled { background:rgba(0,0,0,.5); color:rgba(255,255,255,.7); box-shadow:none; }
.ddli-app-center .ac-empty { display:flex; flex-direction:column; align-items:center; gap:16px; padding:80px 0; text-align:center; color:var(--ac-muted); }
.ddli-app-center .ac-empty-icon { display:flex; align-items:center; justify-content:center; width:56px; height:56px; border-radius:16px; background:var(--ac-soft); border:1px solid var(--ac-line); color:var(--ac-muted); }
.ddli-app-center .ac-detail { display:flex; flex:1; flex-direction:column; min-height:0; overflow:hidden; }
.ddli-app-center .ac-detail-hero { position:relative; flex:none; height:164px; overflow:hidden; }
.ddli-app-center .ac-detail-hero .ac-cover-image { left:auto; right:0; width:auto; max-width:100%; height:100%; object-fit:cover; object-position:center; -webkit-mask-image:linear-gradient(to right,transparent 0%,#000 34%); mask-image:linear-gradient(to right,transparent 0%,#000 34%); }
.ddli-app-center .ac-cover-art, .ddli-app-center .ac-card-hero, .ddli-app-center .ac-card-featured, .ddli-app-center .ac-detail-hero { background:linear-gradient(135deg,color-mix(in srgb,var(--ac-primary) 35%,#111),color-mix(in srgb,var(--ac-primary) 10%,#111)); }
.ddli-app-center .ac-detail-shade { position:absolute; inset:0; z-index:1; background:linear-gradient(to right,rgba(0,0,0,.78) 0%,rgba(0,0,0,.18) 55%,transparent 78%); }
.ddli-app-center .ac-back { position:absolute; top:12px; left:12px; z-index:2; display:flex; align-items:center; gap:6px; padding:6px 10px; border-radius:var(--ddli-app-radius-control); border:1px solid var(--ac-line); background:var(--ddli-app-material); backdrop-filter:none; color:var(--ac-text); font-size:12px; }
.ddli-app-center .ac-detail-head { position:absolute; z-index:2; bottom:16px; left:20px; right:20px; display:flex; align-items:flex-end; gap:14px; }
.ddli-app-center .ac-detail-icon { width:62px; height:62px; flex:none; border-radius:16px; box-shadow:0 0 0 2px rgba(255,255,255,.22),0 8px 32px rgba(0,0,0,.6); }
.ddli-app-center .ac-detail-title { min-width:0; flex:1; }
.ddli-app-center .ac-detail-title h2 { margin:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:17px; font-weight:700; line-height:1.25; color:#fff; }
.ddli-app-center .ac-detail-title .ac-card-tags { color:rgba(255,255,255,.7); font-size:11.5px; }
.ddli-app-center .ac-detail-actions { flex:none; display:flex; align-items:center; flex-wrap:wrap; gap:8px; padding:10px 16px; border-bottom:1px solid var(--ac-line); background:var(--ddli-app-material); backdrop-filter:none; }
.ddli-app-center .ac-detail-actions .ac-action { min-height:var(--ddli-app-tap,44px); padding:8px 16px; font-size:13px; font-weight:600; background:color-mix(in srgb,var(--ac-primary) 75%,#000); color:#fff; box-shadow:0 4px 22px var(--ac-primary-line); }
.ddli-app-center .ac-detail-actions .ac-action:disabled { color:var(--ac-muted); border-color:var(--ac-line); background:var(--ac-soft); opacity:1; box-shadow:none; }
.ddli-app-center .ac-detail-actions .ac-action-secondary { background:var(--ac-soft); color:var(--ac-text); border-color:var(--ac-line); box-shadow:none; font-weight:500; }
.ddli-app-center .ac-note { margin:0; color:var(--ac-muted); font-size:11px; }
.ddli-app-center .ac-detail-body { flex:1; min-height:0; overflow-y:auto; padding:20px; background:var(--ac-bg); scrollbar-width:thin; }
.ddli-app-center .ac-detail-section { margin-bottom:24px; }
.ddli-app-center .ac-detail-section h3 { margin:0 0 10px; color:var(--ac-muted); font-size:10px; font-weight:600; letter-spacing:.1em; }
.ddli-app-center .ac-desc { padding:16px; border-radius:var(--ddli-app-radius-panel); border:1px solid var(--ac-line); background:var(--ac-panel); color:var(--ac-muted); font-size:12.5px; line-height:1.65; overflow-wrap:anywhere; }
.ddli-app-center .ac-desc p { margin:0 0 8px; }
.ddli-app-center .ac-desc strong { color:var(--ac-text); font-weight:600; }
.ddli-app-center .ac-desc em { color:var(--ac-text); }
.ddli-app-center .ac-desc code { background:var(--ac-inset); padding:1px 5px; border-radius:4px; font-size:11px; color:var(--ac-primary); }
.ddli-app-center .ac-desc h3, .ddli-app-center .ac-desc h4, .ddli-app-center .ac-desc h5, .ddli-app-center .ac-desc h6 { margin:12px 0 6px; color:var(--ac-text); font-size:12.5px; font-weight:600; letter-spacing:0; }
.ddli-app-center .ac-desc ul { margin:0 0 8px; padding-left:18px; list-style-type:disc; }
.ddli-app-center .ac-desc li { margin-bottom:4px; }
.ddli-app-center .ac-desc li::marker { color:var(--ac-primary); }
.ddli-app-center .ac-tags { display:flex; flex-wrap:wrap; gap:8px; }
.ddli-app-center .ac-tag { padding:4px 12px; border-radius:999px; font-size:11px; font-weight:500; background:var(--ac-primary-soft); color:var(--ac-primary); border:1px solid var(--ac-primary-line); }
.ddli-app-center .ac-media { display:flex; gap:12px; overflow-x:auto; padding-bottom:8px; scrollbar-width:thin; }
.ddli-app-center .ac-media-item { display:flex; align-items:center; justify-content:center; flex:0 0 300px; width:300px; height:195px; overflow:hidden; border-radius:12px; background:var(--ac-panel); }
.ddli-app-center .ac-media-item img { width:100%; height:100%; object-fit:contain; }
.ddli-app-center .ac-media-item iframe, .ddli-app-center .ac-media-item video { display:block; width:100%; height:100%; border:0; }
.ddli-app-center .ac-play { display:flex; width:100%; height:100%; align-items:center; justify-content:center; gap:8px; padding:16px; border:0; background:transparent; color:var(--ac-primary); font-size:12px; }
.ddli-app-center .ac-play:hover { background:var(--ac-primary-soft); }
.ddli-app-center .ac-sort { margin-left:auto; display:flex; gap:4px; flex-wrap:wrap; }
.ddli-app-center .ac-sort button { background:transparent; border:1px solid var(--ac-line); color:var(--ac-muted); padding:4px 8px; border-radius:var(--ddli-app-radius-control); }
.ddli-app-center .ac-sort button[aria-pressed="true"] { background:var(--ac-primary-soft); color:var(--ac-primary); }
.ddli-app-center .ac-stats { color:var(--ac-muted); font-size:11px; margin-top:8px; }
.ddli-app-center .ac-stars { display:flex; align-items:center; gap:8px; margin:10px 0; }
.ddli-app-center .ac-stars button { border:0; background:transparent; color:var(--ac-line); font-size:28px; padding:2px; }
.ddli-app-center .ac-stars button[aria-checked="true"], .ddli-app-center .ac-stars button.ac-filled { color:var(--ac-primary); }
.ddli-app-center .ac-stars button:disabled { color:var(--ac-muted); opacity:.6; }
.ddli-app-center .ac-stars button.ac-filled:disabled { color:var(--ac-primary); opacity:.7; }
.ddli-app-center .ac-preview { overflow-x:auto; border:1px solid var(--ac-line); border-radius:14px; padding:12px; background:var(--ac-panel); }
.ddli-app-center .ac-native-icon { display:flex; width:100%; height:100%; align-items:center; justify-content:center; border-radius:inherit; overflow:hidden; background:var(--ac-primary); color:#fff; font-size:22px; }
.ddli-app-center .ac-native-icon img { width:100%; height:100%; object-fit:contain; }
.ddli-app-center .ac-status { padding:8px 16px; color:var(--ac-muted); }
.ddli-app-center .ac-products { display:grid; grid-template-columns:repeat(auto-fill,minmax(240px,1fr)); gap:12px; margin-top:10px; }
.ddli-app-center .ac-product { display:flex; flex-direction:column; gap:8px; padding:14px 16px; border:1px solid var(--ac-line); border-radius:var(--ddli-app-radius-panel); background:var(--ac-panel); overflow-wrap:anywhere; transition:border-color .15s,box-shadow .15s; }
.ddli-app-center .ac-product.is-confirming { border-color:var(--ac-primary); box-shadow:0 0 0 1px var(--ac-primary); }
.ddli-app-center .ac-product-head { display:flex; align-items:flex-start; justify-content:space-between; gap:10px; }
.ddli-app-center .ac-product-head h4 { margin:0; font-size:14px; font-weight:650; line-height:1.35; color:var(--ac-text); }
.ddli-app-center .ac-product-price { flex:none; font-size:14px; font-weight:700; font-variant-numeric:tabular-nums; color:var(--ac-primary); white-space:nowrap; }
.ddli-app-center .ac-product-kind { display:inline-block; align-self:flex-start; padding:2px 8px; border-radius:999px; font-size:11px; font-weight:500; background:var(--ac-primary-soft); color:var(--ac-primary); }
.ddli-app-center .ac-product p { margin:0; font-size:12px; line-height:1.5; color:var(--ac-muted); }
.ddli-app-center .ac-product-policy { padding:8px 10px; border-radius:10px; background:var(--ac-inset); color:var(--ac-text); }
.ddli-app-center .ac-product-actions { display:flex; flex-wrap:wrap; gap:8px; margin-top:auto; padding-top:4px; }
.ddli-app-center .ac-purchase-confirm { display:grid; gap:8px; margin-top:6px; padding:12px; border-radius:var(--ddli-app-radius-control); border:1px solid var(--ac-primary-line); background:var(--ac-inset); }
.ddli-app-center .ac-detail-section > .ac-purchase-confirm .ac-action { min-height:var(--ddli-app-tap,44px); font-size:13px; }
.ddli-app-center .ac-purchase-summary { font-variant-numeric:tabular-nums; color:var(--ac-text) !important; font-weight:500; }
.ddli-app-center .ac-purchase-error { color:var(--el-color-danger,#c62828) !important; font-weight:500; }
.ddli-app-center .ac-action-primary { background:var(--ac-primary); color:#fff; border-color:var(--ac-primary); font-weight:600; }
.ddli-app-center .ac-action-secondary { background:var(--ac-soft); color:var(--ac-text); border-color:var(--ac-line); }
.ddli-app-center .ac-product .ac-action { min-height:36px; }
@container (max-width:639px) {
 .ddli-app-center .ac-sidebar { display:none; }
 .ddli-app-center .ac-mobile-nav { display:flex; flex-direction:row; gap:6px; min-width:0; overflow-x:auto; padding:0 0 8px; scrollbar-width:none; }
 .ddli-app-center .ac-mobile-nav .ac-category { flex:none; gap:4px; padding:6px 10px; border-radius:var(--ddli-app-radius-control); font-size:11px; white-space:nowrap; background:var(--ac-soft); color:var(--ac-muted); }
 .ddli-app-center .ac-mobile-nav .ac-category[aria-current="page"] { color:var(--ac-primary); background:var(--ac-primary-soft); border-color:var(--ac-primary-line); }
 .ddli-app-center .ac-mobile-nav .ac-count { display:none; }
 .ddli-app-center .ac-featured-grid, .ddli-app-center .ac-grid { grid-template-columns:minmax(0,1fr); }
 .ddli-app-center .ac-detail-body { padding:20px; }
 .ddli-app-center .ac-media-item { flex-basis:min(300px,100%); max-width:100%; }
}
@container (max-width:759px) {
 .ddli-app-center .ac-category, .ddli-app-center .ac-suggestion, .ddli-app-center .ac-action, .ddli-app-center .ac-back, .ddli-app-center .ac-sort button { min-height:var(--ddli-app-tap); }
 .ddli-app-center .ac-search-field { min-height:var(--ddli-app-tap); padding-top:0; padding-bottom:0; }
 .ddli-app-center .ac-clear { min-width:var(--ddli-app-tap); min-height:var(--ddli-app-tap); margin-right:-12px; }
 .ddli-app-center .ac-stars { gap:0; flex-wrap:wrap; }
 .ddli-app-center .ac-stars button { min-width:var(--ddli-app-tap); min-height:var(--ddli-app-tap); }
}
@media(pointer:coarse) {
 .ddli-app-center .ac-category, .ddli-app-center .ac-suggestion, .ddli-app-center .ac-action, .ddli-app-center .ac-back, .ddli-app-center .ac-sort button { min-height:var(--ddli-app-tap); }
 .ddli-app-center .ac-search-field { min-height:var(--ddli-app-tap); padding-top:0; padding-bottom:0; }
 .ddli-app-center .ac-clear { min-width:var(--ddli-app-tap); min-height:var(--ddli-app-tap); margin-right:-12px; }
 .ddli-app-center .ac-stars { gap:0; flex-wrap:wrap; }
 .ddli-app-center .ac-stars button { min-width:var(--ddli-app-tap); min-height:var(--ddli-app-tap); }
}
@media(prefers-reduced-motion:reduce) {
 .ddli-app-center *, .ddli-app-center *::before, .ddli-app-center *::after { transition:none !important; animation:none !important; scroll-behavior:auto !important; }
 .ddli-app-center .ac-item:hover, .ddli-app-center .ac-item:active { transform:none; }
}
@media(prefers-contrast:more) {
 .ddli-app-center .ac-item, .ddli-app-center .ac-action, .ddli-app-center .ac-search-field, .ddli-app-center .ac-sort button { border-color:var(--ac-muted); }
 .ddli-app-center .ac-category[aria-current="page"], .ddli-app-center .ac-sort button[aria-pressed="true"] { border-color:var(--ac-primary); }
}
@media(forced-colors:active) {
 .ddli-app-center .ac-category[aria-current="page"], .ddli-app-center .ac-sort button[aria-pressed="true"] { border-color:Highlight; }
 .ddli-app-center .ac-action:disabled, .ddli-app-center .ac-detail-actions .ac-action:disabled { color:GrayText; border-color:GrayText; }
}
`;

function videoSource(value){
 let url;try{url=new URL(value);}catch{return null;}
 if(url.protocol!=='https:')return null;
 if(/\.(?:mp4|webm|mov)$/i.test(url.pathname))return {kind:'file',src:url.href};
 const host=url.hostname,id=host==='youtu.be'?url.pathname.slice(1):
  ['youtube.com','www.youtube.com','m.youtube.com'].includes(host)?(url.pathname==='/watch'?url.searchParams.get('v'):url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1]):null;
 return /^[\w-]{11}$/.test(id||'')?{kind:'embed',src:'https://www.youtube.com/embed/'+id+'?autoplay=1&playsinline=1'}:null;
}

export default {
 name:'AppCenterContent',
 inject:{parentNativeDialog:{from:'dialogApp',default:null}},
 setup(){return {navConfig:useNavConfig()};},
 data(){return {category:'all',query:'',selectedId:null,headerHeight:0,failedImages:{},coverColors:{},showSuggestions:false,stats:{items:{},mine:{},authenticated:false},statsError:'',sort:'latest',previewRow:null,previewSize:'2x2',ratingBusy:false,ratingNote:'',activeMedia:null,products:[],productsLoading:false,productsError:'',productsNeedLogin:false,loginBusy:false,loginError:'',purchaseProduct:null,purchaseWallet:null,purchaseLoading:false,purchaseBusy:false,purchaseError:'',purchaseResult:null,purchaseRequestId:''};},
 computed:{
  items(){return buildAppCenterItems({catalog:appCenterCatalogState.catalog,widgets:appCenterCatalogState.widgets});},
  installed(){return collectAppCenterIds(this.navConfig);},
  installedComponents(){return collectAppCenterComponents(this.navConfig);},
  availableCategories(){return categories.filter(([id])=>id==='all'||id==='installed'||this.items.some(app=>matchesCategory(app,id)));},
  categoryCounts(){return new Map(this.availableCategories.map(([id])=>[id,this.items.filter(app=>id==='all'||(id==='installed'?this.isInstalled(app):matchesCategory(app,id))).length]));},
  filtered(){const q=this.query.trim().toLowerCase();return sortAppCenterItems(this.items.filter(app=>{const inCategory=this.category==='all'||(this.category==='installed'?this.isInstalled(app):matchesCategory(app,this.category));const searchable=[app.name,app.description,...tags(app),...tags(app).map(tagLabel)].join(' ').toLowerCase();return inCategory&&(!q||searchable.includes(q));}),this.sort,this.stats);},
  selected(){return this.items.find(app=>app.key===this.selectedId)||null;},
  suggestions(){const q=this.query.trim().toLowerCase();return q?this.filtered.filter(app=>app.name.toLowerCase().includes(q)).slice(0,6):[];}
 },
 mounted(){
  ensureWidgetPreviewStyles();
  this.refreshCatalog();
  this.refreshStats();
  this.statsListener=event=>{const {key,adds}=event.detail;this.stats.items={...this.stats.items,[key]:{...this.stats.items[key],adds}};};
  this.focusListener=()=>this.refreshStats();
  window.addEventListener('ddli-app-center-stats',this.statsListener);
  window.addEventListener('focus',this.focusListener);
  this.$nextTick(()=>{if(this.centerUnmounted)return;const header=this.$el.closest?.('.d-dialog')?.querySelector('.d-dialog-header');if(header){const measure=()=>{this.headerHeight=header.offsetHeight;};this.headerObserver=new ResizeObserver(measure);this.headerObserver.observe(header);measure();}});
 },
 beforeUnmount(){this.centerUnmounted=true;setAppCenterLoginKey(null);this.headerObserver?.disconnect();window.removeEventListener('ddli-app-center-stats',this.statsListener);window.removeEventListener('focus',this.focusListener);},
 methods:{
  async refreshCatalog(){
   try{
    await loadAppCenterCatalog({refresh:true});
    if(this.centerUnmounted)return;
    if(!this.availableCategories.some(([id])=>id===this.category))this.category='all';
    const key=appCenterLoginKey();
    if(key){const app=this.items.find(item=>item.key===key);setAppCenterLoginKey(null);if(app)this.select(app);}
   }catch{}
  },
  async refreshStats(){const sequence=this.statsSequence=(this.statsSequence||0)+1;try{const value=await loadAppCenterStats();if(!this.centerUnmounted&&this.statsSequence===sequence){this.stats=value;this.statsError='';}}catch(error){if(!this.centerUnmounted&&this.statsSequence===sequence)this.statsError=error.message;}},
  isInstalled(app){return isItemInstalled(app,this.installed,this.installedComponents);},
  image(url,cls,alt){return url&&!this.failedImages[url]?h('img',{key:url,class:cls,src:url,alt,loading:'lazy',onError:()=>{this.failedImages[url]=true;}}):null;},
  tile(app,cls){return h('div',{class:cls},[app.kind==='web'?h(AppCenterAppIcon,{appId:app.key}):h('span',{class:'ac-native-icon'},[this.image(app.icon,'',app.name)||app.name.charAt(0)])]);},
  select(app){setAppCenterLoginKey(null);this.selectedId=app.key;this.showSuggestions=false;this.ratingNote='';this.activeMedia=null;this.previewSize=app.row?.size||'2x2';this.previewRow=app.row?JSON.parse(JSON.stringify(app.row)):null;this.purchaseProduct=null;this.purchaseWallet=null;this.purchaseError='';this.purchaseResult=null;this.refreshStats();this.refreshProducts(app);},
  action(app,addAnother=false){
   const installed=this.isInstalled(app),native=app.kind==='native',detail=this.selectedId===app.key,open=installed&&native&&!addAnother,disabled=installed&&!native;
   const label=open?'打开':disabled?'已添加':'添加到桌面';
   return h('button',{type:'button',class:['ac-action',addAnother?'ac-action-secondary':null],disabled,title:open?'打开桌面上已保存的应用':label,'aria-label':label+' '+app.name,onClick:async event=>{event.stopPropagation();if(open)openAppCenterWidget(app.row);else if(native)this.addNative(detail?this.previewRow:app.row,detail?this.previewSize:app.row.size||'2x2');else await addAppCenterApp(app.key);}},[icon(open?'open':disabled?'check':'download',11),label]);
  },
  addNative(row,size){addAppCenterWidget(row,size);},
  categoryButton([id,label,glyph],mobile=false){const count=this.categoryCounts.get(id);return h('button',{key:id,type:'button',class:'ac-category','aria-current':this.category===id?'page':null,onClick:()=>{this.category=id;this.selectedId=null;this.showSuggestions=false;}},[icon(glyph,mobile?11:13),h('span',{class:'ac-category-name'},label),count>0?h('span',{class:'ac-count'},String(count)):null]);},
  card(app,kind='grid'){
   const installed=this.isInstalled(app),cover=this.image(visibleCover(app,this.failedImages),'ac-cover-image',''),stats=itemStats(this.stats,app.key),background=itemCoverGradient(this,app.icon);
   const props={key:app.key,class:['ddli-app-center-app-card','ac-item','ac-card-'+kind],style:kind==='grid'?null:{background},'data-app-id':app.key,role:'button',tabindex:0,'aria-label':app.name,onClick:()=>this.select(app),onKeydown:event=>{if(event.target!==event.currentTarget)return;if(event.key==='Enter'||event.key===' '){event.preventDefault();this.select(app);}}};
   if(kind==='grid')return h('article',props,[
    h('div',{class:'ac-cover-art',style:{background}},[cover,cover?h('div',{class:'ac-cover-shade'}):null,this.tile(app,'ac-mini-icon'),installed?h('span',{class:'ac-installed-badge','aria-label':'已添加'},[icon('check',9)]):null]),
    h('div',{class:'ac-card-info'},[h('span',{class:'ac-name'},app.name),h('span',{class:'ac-card-tags'},tags(app).slice(0,2).map(tagLabel).join(' · ')),h('p',{class:'ac-summary'},app.description.replace(/\*\*|##|\*|`/g,'').split('\n')[0]),stats.count?h('div',{class:'ac-stats'},'★ '+stats.average.toFixed(1)):null]),
    h('div',{class:'ac-card-footer'},[this.action(app)])
   ]);
   return h('article',props,[cover,cover?h('div',{class:'ac-hero-shade'}):null,kind==='featured'?h('span',{class:'ac-featured-badge'},'✦ 精选推荐'):null,this.tile(app,'ac-hero-icon'),h('div',{class:'ac-hero-info'},[h('span',{class:'ac-name'},app.name),h('div',{class:'ac-card-tags'},tags(app).slice(0,2).map(tagLabel).join(' · ')),this.action(app)])]);
  },
  sortBar(){return h('div',{class:'ac-sort','aria-label':'应用排序'},APP_CENTER_SORTS.map(([value,label])=>h('button',{type:'button','aria-pressed':this.sort===value,title:value==='hot'?'按添加次数排序':value==='rated'?'按平均评分排序':'按目录上新顺序排序',onClick:()=>{this.sort=value;}},label)));},
  section(title,apps,kind='hero',sorting=false){return !apps.length?null:h('section',{class:['ac-section',kind==='featured'?'ac-section-featured':'']},[h('h2',{class:'ac-heading'},[title,h('small',null,apps.length+' 款应用'),sorting?this.sortBar():null]),h('div',{class:kind==='featured'?'ac-featured-grid':kind==='grid'?'ac-grid':'ac-row'},apps.map(app=>this.card(app,kind)))]);},
  async rate(app,rating){
   if(this.ratingBusy)return;this.ratingBusy=true;this.ratingNote='';++this.statsSequence;
   try{const value=await rateAppCenterApp(app.key,rating);if(this.centerUnmounted)return;this.stats.items={...this.stats.items,[app.key]:{...this.stats.items[app.key],ratingCount:value.ratingCount,ratingAverage:value.ratingAverage}};this.stats.mine={...this.stats.mine,[app.key]:value.rating};if(this.selectedId===app.key)this.ratingNote='已保存 '+rating+' 星评分';}
   catch(error){if(!this.centerUnmounted&&this.selectedId===app.key){this.ratingNote=error.status===401?'请先登录后评分':error.message;if(error.status===401){this.stats.authenticated=false;this.stats.mine={};}}}
   finally{if(!this.centerUnmounted)this.ratingBusy=false;}
  },
  rating(app){const stats=itemStats(this.stats,app.key),mine=this.stats.mine[app.key]||0;return h('section',{class:'ac-detail-section'},[
   h('h3',null,'应用评分'),h('p',null,stats.count?'★ '+stats.average.toFixed(1)+' / 5 · '+stats.count+' 人评分':'暂无评分'),
   h('div',{class:'ac-stars',role:'radiogroup','aria-label':'五星评分'},[1,2,3,4,5].map(value=>h('button',{type:'button',role:'radio','aria-label':value+' 星','aria-checked':mine===value,class:value<=mine?'ac-filled':'',disabled:this.ratingBusy||!this.stats.authenticated,onClick:()=>this.rate(app,value)},'★'))),
   h('p',{class:'ac-note',role:'status'},this.ratingNote||(this.stats.authenticated?(mine?'已评 '+mine+' 星':''):'登录后可评分')),
   this.statsError?h('p',{class:'ac-note',role:'alert'},this.statsError):null]);},
  async refreshProducts(app){
   const sequence=this.productSequence=(this.productSequence||0)+1,id=billingAppId(app);
   this.products=[];this.productsError='';this.productsNeedLogin=false;this.loginError='';this.productsLoading=true;
   try{if(!id)return;const value=await loadAppCenterProducts(id);if(!Array.isArray(value?.items))throw new Error('商品数据无效');if(!this.centerUnmounted&&this.productSequence===sequence)this.products=value.items.filter(item=>item.appId===id&&item.published&&(item.kind==='subscription'||item.kind==='quota'));}
   catch(error){if(!this.centerUnmounted&&this.productSequence===sequence){this.productsNeedLogin=error.status===401;this.productsError=this.productsNeedLogin?'':error.status===403?'暂无查看权限':error.status===429?'请求过多，请稍后重试':'商品加载失败，请重试';}}
   finally{if(!this.centerUnmounted&&this.productSequence===sequence)this.productsLoading=false;}
  },
  async loginForProducts(app){
   if(this.loginBusy)return;this.loginBusy=true;this.loginError='';
   try{const {default:open}=await import('/chunks/create_login-dQijezXJ.js');if(this.centerUnmounted||this.selectedId!==app.key)return;setAppCenterLoginKey(app.key);open('login');}
   catch{setAppCenterLoginKey(null);if(!this.centerUnmounted&&this.selectedId===app.key)this.loginError='登录暂不可用，请重试';}
   finally{if(!this.centerUnmounted)this.loginBusy=false;}
  },
  async beginPurchase(product){
   if(this.purchaseBusy)return;
   this.purchaseProduct=product;this.purchaseWallet=null;this.purchaseError='';this.purchaseResult=null;this.purchaseRequestId=crypto.randomUUID();this.purchaseLoading=true;
   const selected=this.selectedId,requestId=this.purchaseRequestId;
   try{const wallet=await loadAppCenterWallet();if(!this.centerUnmounted&&this.selectedId===selected&&this.purchaseRequestId===requestId)this.purchaseWallet=wallet;}
   catch(error){if(!this.centerUnmounted&&this.selectedId===selected&&this.purchaseRequestId===requestId)this.purchaseError=error.status===401?'请先登录后兑换':error.message||'钱包加载失败';}
   finally{if(!this.centerUnmounted&&this.purchaseRequestId===requestId)this.purchaseLoading=false;}
  },
  async confirmPurchase(){
   if(this.purchaseBusy||!this.purchaseProduct||!this.purchaseWallet)return;
   const product=this.purchaseProduct,requestId=this.purchaseRequestId,selected=this.selectedId;
   this.purchaseBusy=true;this.purchaseError='';
   try{const result=await purchaseAppCenterProduct(product,requestId);if(!this.centerUnmounted&&this.selectedId===selected&&this.purchaseRequestId===requestId){this.purchaseResult=result;this.purchaseWallet=result.wallet;this.purchaseProduct=null;}}
   catch(error){if(!this.centerUnmounted&&this.selectedId===selected&&this.purchaseRequestId===requestId)this.purchaseError=error.status===401?'请先登录后兑换':error.message||'兑换失败，请重试';}
   finally{if(!this.centerUnmounted)this.purchaseBusy=false;}
  },
 productSection(app){
  return h('section',{class:'ac-detail-section'},[h('h3',null,'应用商品'),
   h('p',{class:'ac-note'},'应用免费添加，商品用积分兑换。'),
   this.productsLoading?h('p',{role:'status',class:'ac-note'},'正在加载商品…'):this.productsNeedLogin?h('div',{class:'ac-purchase-confirm'},[h('p',null,'登录后查看商品'),this.loginError?h('p',{role:'alert',class:'ac-purchase-error'},this.loginError):null,h('div',{class:'ac-product-actions'},[h('button',{type:'button',class:'ac-action',disabled:this.loginBusy,onClick:()=>this.loginForProducts(app)},this.loginBusy?'正在打开…':'登录')])]):this.productsError?h('div',{role:'alert',class:'ac-purchase-confirm'},[h('p',{class:'ac-purchase-error'},this.productsError),h('div',{class:'ac-product-actions'},[h('button',{type:'button',class:'ac-action',onClick:()=>this.refreshProducts(app)},'重试')])]):!this.products.length?h('p',{class:'ac-note'},'暂无可兑换商品'):h('div',{class:'ac-products'},this.products.map(product=>{
    const confirming=this.purchaseProduct===product;
    const insufficient=this.purchaseWallet&&this.purchaseWallet.availableUnits<product.priceUnits;
    return h('div',{class:'ac-product'+(confirming?' is-confirming':''),key:product.id+':'+product.version},[
     h('div',{class:'ac-product-head'},[h('h4',null,product.name),h('span',{class:'ac-product-price'},points(product.priceUnits)+' 积分')]),
     h('span',{class:'ac-product-kind'},product.kind==='subscription'?'订阅 · '+product.durationDays+' 天（手动续订）':'次数包 · '+product.quantity+' 次'+(product.validDays?'（'+product.validDays+' 天有效）':'（长期有效）')),
     h('p',null,product.appId==='reader'&&product.feature==='ai'?'AI 请求优先使用次数，不重复扣积分。':product.appId==='reader'&&product.feature==='ai-context'?'AI 上下文 32→64 条；请求另计费。':'适用功能：'+product.feature),
     product.policy?h('p',{class:'ac-product-policy'},typeof product.policy==='string'?product.policy:JSON.stringify(product.policy)):null,
     confirming?h('div',{class:'ac-purchase-confirm',role:'group','aria-label':'确认兑换 '+product.name},[
      this.purchaseLoading?h('p',{role:'status'},'正在读取钱包余额…'):this.purchaseWallet?h('p',{class:'ac-purchase-summary'},'可用余额 '+points(this.purchaseWallet.availableUnits)+' 积分 · 兑换需 '+points(product.priceUnits)+' 积分'):null,
      insufficient?h('p',{role:'alert',class:'ac-purchase-error'},'积分不足，请先在「设置 - 账号 - 积分钱包」创建充值订单或联系管理员处理。'):null,
      this.purchaseError?h('p',{role:'alert',class:'ac-purchase-error'},this.purchaseError):null,
      h('div',{class:'ac-product-actions'},[
      this.purchaseWallet?h('button',{type:'button',class:'ac-action ac-action-primary',disabled:this.purchaseBusy||insufficient,onClick:()=>this.confirmPurchase()},this.purchaseBusy?'正在兑换…':'确认兑换'):!this.purchaseLoading?h('button',{type:'button',class:'ac-action ac-action-primary',onClick:()=>this.beginPurchase(product)},'重新加载钱包'):null,
       h('button',{type:'button',class:'ac-action ac-action-secondary',disabled:this.purchaseBusy,onClick:()=>{this.purchaseProduct=null;this.purchaseError='';}},'取消')
      ])
     ]):h('div',{class:'ac-product-actions'},[h('button',{type:'button',class:'ac-action ac-action-primary',disabled:this.purchaseBusy,onClick:()=>this.beginPurchase(product)},'兑换')])
    ]);
   })),
   this.purchaseResult?h('p',{role:'status',class:'ac-note'},'兑换成功，当前可用余额 '+points(this.purchaseResult.wallet.availableUnits)+' 积分。'):null
  ]);
 },
  media(url){
   const source=videoSource(url);
   if(!source)return this.image(url,'','应用媒体预览');
   if(source.kind==='embed')return h('a',{href:url,target:'_blank',rel:'noopener noreferrer',class:'ac-play'},'在原网站观看视频');
   if(this.activeMedia!==url)return h('button',{type:'button',class:'ac-play','aria-label':'播放视频预览',onClick:()=>{this.activeMedia=url;}},[icon('tv',18),'播放视频']);
   return h('video',{key:url,src:source.src,controls:true,autoplay:true,playsinline:true,preload:'metadata','aria-label':'应用视频预览'});
  },
  preview(app){
   if(app.kind!=='native'||app.row.type!=='component')return null;
   return h('section',{class:'ac-detail-section'},[h('h3',null,'布局预览'),h('div',{class:'ac-preview widget-icon-item',style:{'--icon-size':'60px','--icon-padding':'24px','--icon-radius':'16px'}},[
    h(WidgetIconItem,{key:app.key,row:this.previewRow,initSize:this.previewSize,height:'220px','onUpdate:initSize':value=>{this.previewSize=value;},onAddToDesk:(row,size)=>this.addNative(row,size)}),
    h('p',{class:'ac-note'},this.previewSize)
   ])]);
  },
  detail(app){
   const installed=this.isInstalled(app),cover=this.image(visibleCover(app,this.failedImages),'ac-cover-image',''),media=app.media;
   return h('div',{class:'ac-detail'},[
    h('div',{class:'ac-detail-hero',style:{background:itemCoverGradient(this,app.icon)}},[cover,cover?h('div',{class:'ac-detail-shade'}):null,h('button',{type:'button',class:'ac-back',onClick:()=>{this.selectedId=null;}},[icon('back',12),'返回']),h('div',{class:'ac-detail-head'},[this.tile(app,'ac-detail-icon'),h('div',{class:'ac-detail-title'},[h('h2',null,app.name),h('div',{class:'ac-card-tags'},tags(app).slice(0,3).map(tagLabel).join(' · '))])])]),
    h('div',{class:'ac-detail-actions'},[this.action(app),installed&&app.kind==='native'?this.action(app,true):null,installed?h('p',{class:'ac-note'},app.kind==='native'?'打开桌面上已保存的应用':'从桌面打开'):null]),
    h('div',{class:'ac-detail-body'},[
     this.productSection(app),
     this.preview(app),
     media.length?h('section',{class:'ac-detail-section'},[h('h3',null,'预览'),h('div',{class:'ac-media'},media.map(url=>h('div',{key:url,class:'ac-media-item'},[this.media(url)])))]):null,
     h('section',{class:'ac-detail-section'},[h('h3',null,'应用介绍'),h('div',{class:'ac-desc'},description(app.description))]),
     h('section',{class:'ac-detail-section'},[h('h3',null,'标签'),h('div',{class:'ac-tags'},[h('span',{class:'ac-tag'},app.kind==='native'?'原生组件':'网页应用'),...tags(app).map(tag=>h('span',{key:tag,class:'ac-tag'},tagLabel(tag)))])]),
     this.rating(app)
    ])
   ]);
  },
  listing(){
   const home=this.category==='all'&&!this.query.trim();let empty='';
   if(!this.items.length)empty='暂无可添加的应用';else if(!this.filtered.length)empty=this.query.trim()?'没有找到应用':this.category==='installed'?'尚未添加应用':'当前分类暂无应用';
   if(empty)return h('div',{class:'ac-scroll'},[h('div',{class:'ac-empty'},[h('span',{class:'ac-empty-icon'},[icon('search',22)]),empty,this.query.trim()?h('button',{type:'button',class:'ac-action',onClick:()=>{this.query='';this.showSuggestions=false;}},'清空搜索'):this.category!=='all'?h('button',{type:'button',class:'ac-action',onClick:()=>{this.category='all';}},'查看全部应用'):null])]);
   if(home)return h('div',{class:'ac-scroll'},[
    this.section('✨ 精选推荐',this.items.filter(app=>app.featured),'featured'),
    this.section('🎮 游戏',this.items.filter(app=>tags(app).includes('game')).slice(0,10)),
    this.section('⚡ 开发工具',this.items.filter(app=>tags(app).includes('developer')).slice(0,8)),
    this.section('🎨 设计与创作',this.items.filter(app=>tags(app).some(tag=>['design','whiteboard'].includes(tag))).slice(0,8)),
    this.section('📚 教育',this.items.filter(app=>tags(app).includes('education')).slice(0,8)),
    this.section('全部应用',this.filtered,'grid',true)
   ]);
   return h('div',{class:'ac-scroll'},[this.section(this.query.trim()?'“'+this.query.trim()+'”':labels.get(this.category),this.filtered,'grid',true)]);
  },
  searchHeader(){return h('div',{class:'ac-search-header'},[
   h('nav',{class:'ac-mobile-nav','aria-label':'应用分类'},this.availableCategories.map(category=>this.categoryButton(category,true))),
   h('div',{class:'ac-search-wrap'},[
    h('div',{class:'ac-search-field'},[icon('search',13),h('input',{class:'ac-search',type:'search',placeholder:'搜索 '+this.items.length+' 款应用…','aria-label':'搜索应用',value:this.query,onInput:event=>{this.query=event.target.value;this.showSuggestions=true;},onFocus:()=>{this.showSuggestions=!!this.query.trim();},onBlur:()=>{this.showSuggestions=false;},onKeydown:event=>{if(event.key==='Escape'||event.key==='Enter')this.showSuggestions=false;}}),this.query?h('button',{type:'button',class:'ac-clear','aria-label':'清空搜索',onClick:()=>{this.query='';this.showSuggestions=false;}},[icon('x',12)]):null]),
    this.showSuggestions&&this.suggestions.length?h('div',{class:'ac-suggestions'},this.suggestions.map(app=>h('button',{key:app.key,type:'button',class:'ac-suggestion',onMousedown:event=>event.preventDefault(),onClick:()=>this.select(app)},[this.tile(app,'ac-suggestion-icon'),h('span',{class:'ac-suggestion-name'},app.name),h('small',null,tagLabel(tags(app)[0]))]))):null
   ])
  ]);}
 },
 render(){return h('div',{class:'ddli-app-center',style:{paddingTop:this.headerHeight+'px'}},[h('style',null,css),window.__itab_is_new_window_standalone__&&!this.parentNativeDialog?h(nativeDialogHost.default):null,h('div',{class:'ac-layout'},[
  h('aside',{class:'ac-sidebar'},[h('div',{class:'ac-brand'},[h('strong',null,'应用中心'),h('small',null,this.items.length+' 款可用应用')]),h('nav',{class:'ac-nav','aria-label':'应用分类'},this.availableCategories.map(category=>this.categoryButton(category)))]),
  h('main',{class:'ac-main'},[appCenterCatalogState.loading?h('p',{class:'ac-status',role:'status'},'正在加载应用目录…'):appCenterCatalogState.error?h('div',{class:'ac-status',role:'alert'},['应用目录加载失败：'+appCenterCatalogState.error,h('button',{type:'button',class:'ac-action',onClick:()=>this.refreshCatalog()},'重试')]):this.selected?this.detail(this.selected):[this.searchHeader(),this.statsError?h('p',{class:'ac-status',role:'alert'},this.statsError):null,this.listing()]])
 ])]);}
};
