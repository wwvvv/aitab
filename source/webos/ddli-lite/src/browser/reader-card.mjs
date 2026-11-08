import {W as h} from '/chunks/vendor-vue-Nq1w0RH7.js';
import {Y as Progress} from '/chunks/vendor-element-plus-n6HoeMX0.js';
import {lightReadSummary} from '/__ddli/lightread-host.mjs';
export default {name:'DTabReaderCard',props:{size:String},data(){return {book:null};},
 mounted(){this.alive=true;this.sequence=0;this.refresh=async event=>{if(event?.type==='storage'&&!/^(ddli-lightread-summary|ddli-lightread-scope|token|userInfo)/.test(event.key||''))return;const sequence=++this.sequence;try{const book=await lightReadSummary();if(this.alive&&sequence===this.sequence)this.book=book;}catch{if(this.alive&&sequence===this.sequence)this.book=null;}};this.refresh();for(const event of ['ddli-lightread-updated','focus','storage'])window.addEventListener(event,this.refresh);},
 beforeUnmount(){this.alive=false;for(const event of ['ddli-lightread-updated','focus','storage'])window.removeEventListener(event,this.refresh);},
 render(){
   const s = this.size || '2x2';
   const p = Math.round(Math.max(0, Math.min(1, this.book?.progress || 0)) * 100);
   const title = this.book?.title || '我的书架';
   const count = this.book?.count ?? 0;

   // 1x1: 默认用图标
   if (s === '1x1' || s === 'mini') {
     return h('div', {
       class: 'ddli-reader-card ddli-reader-1x1 h-full w-full relative overflow-hidden flex items-center justify-center p-0 select-none cursor-pointer'
     }, [
       h('img', {
         src: '/lightread/reader-icon.svg',
         alt: '阅读',
         class: 'w-full h-full object-cover pointer-events-none'
       })
     ]);
   }

   // 1x2: 紧凑横条
   if (s === '1x2') {
     return h('div', {
       class: 'ddli-reader-card ddli-reader-1x2 h-full w-full flex items-center justify-between p-2.5 d-bg-panel d-label text-left overflow-hidden select-none cursor-pointer gap-2'
     }, [
       h('div', { class: 'w-9 h-11 shrink-0 rounded overflow-hidden flex items-center justify-center bg-blue-500/10' }, [
         h('img', { src: '/lightread/reader-icon.svg', class: 'w-7 h-7 object-contain pointer-events-none' })
       ]),
       h('div', { class: 'flex-1 min-w-0 flex flex-col justify-between py-0.5' }, [
         h('strong', { class: 'f13 font-bold d-elip' }, title),
         h('div', { class: 'flex items-center gap-2 mt-1' }, [
           h(Progress, { percentage: p, showText: false, strokeWidth: 4, class: 'flex-1' }),
           h('span', { class: 'f11 d-label-2 font-mono shrink-0' }, p + '%')
         ])
       ])
     ]);
   }

   // 2x1: 垂直窄条
   if (s === '2x1') {
     return h('div', {
       class: 'ddli-reader-card ddli-reader-2x1 h-full w-full flex flex-col justify-between items-center p-2.5 d-bg-panel d-label text-center overflow-hidden select-none cursor-pointer'
     }, [
       h('div', { class: 'w-8 h-8 rounded-lg overflow-hidden shrink-0' }, [
         h('img', { src: '/lightread/reader-icon.svg', class: 'w-full h-full object-cover pointer-events-none' })
       ]),
       h('strong', { class: 'f12 font-bold my-auto line-clamp-3 leading-tight px-1' }, title),
       h('div', { class: 'w-full text-center' }, [
         h('span', { class: 'f11 font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-500' }, p + '%')
       ])
     ]);
   }

   // 2x4: 宽屏看板
   if (s === '2x4') {
     return h('div', {
       class: 'ddli-reader-card ddli-reader-2x4 h-full w-full flex items-stretch p-3.5 d-bg-panel d-label text-left overflow-hidden select-none cursor-pointer gap-4'
     }, [
       h('div', { class: 'w-[42%] flex flex-col justify-between pr-3 border-r border-black/10 dark:border-white/10' }, [
         h('div', { class: 'flex items-center gap-2' }, [
           h('img', { src: '/lightread/reader-icon.svg', class: 'w-5 h-5 rounded pointer-events-none' }),
           h('span', { class: 'f12 font-medium d-label-2' }, '正在阅读')
         ]),
         h('div', { class: 'my-1' }, [
           h('strong', { class: 'f16 font-bold d-elip2' }, title),
           h('p', { class: 'f11 d-label-3 mt-1' }, this.book ? '点击继续阅读' : '导入 EPUB/TXT')
         ]),
         h('div', { class: 'w-full' }, [
           h('div', { class: 'flex justify-between items-center mb-1' }, [
             h('span', { class: 'f11 d-label-3' }, '进度'),
             h('span', { class: 'f11 font-mono font-bold text-blue-500' }, p + '%')
           ]),
           h(Progress, { percentage: p, showText: false, strokeWidth: 4 })
         ])
       ]),
       h('div', { class: 'flex-1 flex flex-col justify-between py-0.5' }, [
         h('div', { class: 'flex items-center justify-between' }, [
           h('span', { class: 'f12 font-bold d-label-2' }, '书架概览'),
           h('span', { class: 'f11 d-label-3' }, count > 0 ? `藏书 ${count} 本` : '暂无藏书')
         ]),
         h('div', { class: 'flex-1 flex flex-col justify-center gap-1.5 my-1' }, [
           h('div', { class: 'p-2 rounded bg-black/5 dark:bg-white/5 flex items-center justify-between' }, [
             h('span', { class: 'f12 d-elip flex-1 mr-2' }, title),
             h('span', { class: 'f11 font-mono d-label-3 shrink-0' }, p + '%')
           ]),
           h('p', { class: 'f11 d-label-3' }, '同步与排版随当前身份隔离保存')
         ]),
         h('div', { class: 'flex items-center justify-end' }, [
           h('span', { class: 'f11 text-blue-500 font-medium' }, '打开完整书架 →')
         ])
       ])
     ]);
   }

   // 2x2: 标准中方卡 (默认)
   const scopeText = this.book?.scope === 'guest' ? '本机' : (this.book?.scope ? '账号' : '');
   return h('div', {
     class: 'ddli-reader-card ddli-reader-2x2 h-full w-full flex flex-col justify-between p-3 d-bg-panel d-label text-left overflow-hidden select-none cursor-pointer'
   }, [
     h('div', { class: 'flex items-center justify-between w-full' }, [
       h('span', { class: 'f12 d-label-2' }, '阅读'),
       scopeText ? h('span', { class: 'f11 d-label-3 px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/5' }, scopeText) : null
     ]),
     h('div', { class: 'my-auto' }, [
       h('strong', { class: 'f16 font-bold d-elip2' }, title),
       count > 0 ? h('p', { class: 'f12 d-label-3 mt-1' }, `书架共 ${count} 本`) : null
     ]),
     h('div', { class: 'w-full mt-2' }, [
       h('div', { class: 'flex items-center justify-between mb-1' }, [
         h('span', { class: 'f11 d-label-3' }, '阅读进度'),
         h('span', { class: 'f11 font-mono font-bold d-label-2' }, p + '%')
       ]),
       h(Progress, { percentage: p, showText: false, strokeWidth: 5 })
     ])
   ]);
 }
};
