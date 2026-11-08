import {W as h} from '/chunks/vendor-vue-Nq1w0RH7.js';
import {_ as Dialog} from '/chunks/d-dialog-BK8MwWUY.js';
import LightRead from '/__ddli/lightread-content.mjs';
import {LIGHTREAD_URL,captureLightReadTheme,mobileReader} from '/__ddli/lightread-host.mjs';
export default {name:'DTabReader',inheritAttrs:false,props:{modelValue:Boolean,row:Object,isEdit:Boolean},emits:['update:modelValue'],
 mounted(){if(mobileReader()){captureLightReadTheme();location.assign(LIGHTREAD_URL+'?resume=1');}},
 methods:{async beforeClose(done){if(await this.$refs.reader?.flush()!==false)done();},async desktop(login){if(await this.$refs.reader?.flush()===false)return;this.$emit('update:modelValue',false);if(login)document.querySelector('.app-sidebar-avatar')?.click();}},
 render(){if(mobileReader())return null;return h(Dialog,{...this.$attrs,title:'阅读',width:'min(1180px,94vw)',height:Math.floor(Math.min(780,innerHeight*.82))+'px',destroyOnClose:true,modelValue:this.modelValue,'onUpdate:modelValue':value=>this.$emit('update:modelValue',value),beforeClose:done=>this.beforeClose(done),openWindow:true},{default:()=>h(LightRead,{ref:'reader',resume:true,onDesktop:login=>this.desktop(login)})});}
};
