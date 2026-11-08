import {W as h} from '/chunks/vendor-vue-Nq1w0RH7.js';
import {Y as Progress} from '/chunks/vendor-element-plus-n6HoeMX0.js';
import {lightReadSummary} from '/__ddli/lightread-host.mjs';
export default {name:'DTabReaderCard',props:{size:String},data(){return {book:null};},
 mounted(){this.alive=true;this.sequence=0;this.refresh=async event=>{if(event?.type==='storage'&&!/^(ddli-lightread-summary|ddli-lightread-scope|token|userInfo)/.test(event.key||''))return;const sequence=++this.sequence;try{const book=await lightReadSummary();if(this.alive&&sequence===this.sequence)this.book=book;}catch{if(this.alive&&sequence===this.sequence)this.book=null;}};this.refresh();for(const event of ['ddli-lightread-updated','focus','storage'])window.addEventListener(event,this.refresh);},
 beforeUnmount(){this.alive=false;for(const event of ['ddli-lightread-updated','focus','storage'])window.removeEventListener(event,this.refresh);},
 render(){const p=Math.round(Math.max(0,Math.min(1,this.book?.progress||0))*100);return h('div',{class:'ddli-reader-card h-full w-full flex flex-col justify-between p-3 d-bg-panel d-label text-left overflow-hidden'},[h('span',{class:'f12 d-label-2'},'阅读'),h('strong',{class:'f16 d-elip2'},this.book?.title||'我的书架'),h(Progress,{percentage:p,showText:false,strokeWidth:4})]);}
};
