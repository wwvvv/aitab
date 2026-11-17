import {W as h} from '/chunks/vendor-vue-Nq1w0RH7.js';
import {isAvailableWidget} from '/__ddli/app-center-listing.mjs';

// The original dialog supplies iframeSrc only for desktop entries; standalone
// remote-tool routes have no local source and remain disabled.
export default {
 name:'RestoredToolFrame',
 props:{component:String,iframeSrc:String},
 render(){
  if(this.iframeSrc && isAvailableWidget(this.$props))return h('iframe',{src:this.iframeSrc,title:'本地应用',class:'w-full h-full',style:{width:'100%',height:'100%',border:'0'},referrerpolicy:'same-origin'});
  return h('div',{role:'status',style:{padding:'16px'}},'外部网页应用已停用，桌面图标及数据不会被删除。');
 }
};
