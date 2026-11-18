import {W as h,y as createVNode,as as render} from '/chunks/vendor-vue-Nq1w0RH7.js';
import {_ as Dialog} from '/chunks/d-dialog-BK8MwWUY.js';
import {e as Button,a as Input,c as Select,d as Option,K as Slider} from '/chunks/vendor-element-plus-n6HoeMX0.js';
import {productVersion} from '/__ddli/product-version.mjs';

let mounted=null;
const Feedback={
 name:'ProductFeedback',
 data(){return {visible:true,category:'bug',content:'',contact:'',requestId:crypto.randomUUID(),busy:false,loadingChallenge:false,verifying:false,challenge:'',verification:'',sliderValue:0,generation:0,headerHeight:0,error:'',success:false};},
 mounted(){
  this.$nextTick(()=>{const header=this.$refs.formBody?.closest('.d-dialog')?.querySelector('.d-dialog-header');if(header){this.headerObserver=new ResizeObserver(()=>{this.headerHeight=header.offsetHeight;});this.headerObserver.observe(header);this.headerHeight=header.offsetHeight;}});
  this.loadChallenge();
 },
 beforeUnmount(){this.disposed=true;this.generation++;this.headerObserver?.disconnect();},
 methods:{
  async post(path,body){
   const response=await fetch(path,{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{Accept:'application/json','Content-Type':'application/json','X-Dtab-Client':'newtab-v1'},body:JSON.stringify(body)});
   const result=await response.json();
   if(!response.ok||result.code!==200){const error=Error(result.msg||'请求失败，请重试');error.status=response.status;throw error;}
   return result.data;
  },
  async loadChallenge(){
   const generation=++this.generation;
   this.challenge='';this.verification='';this.sliderValue=0;this.verifying=false;this.loadingChallenge=true;
   if(this.challengePending)return;
   this.challengePending=true;
   try{
    const data=await this.post('/dtab/feedback/challenge',{});
    if(generation!==this.generation)return;
    if(!data?.challenge)throw Error('获取验证失败，请重试');
    this.challenge=data.challenge;
   }catch(error){if(generation===this.generation)this.error='获取验证失败，请重试';}
   finally{
    this.challengePending=false;
    if(generation===this.generation)this.loadingChallenge=false;
    else if(!this.disposed)this.loadChallenge();
   }
  },
  changed(key,value){
   if(this[key]===value)return;
   this[key]=value;this.requestId=crypto.randomUUID();this.error='';this.success=false;this.loadChallenge();
  },
  async verify(value){
   this.sliderValue=value;
   if(value!==100||!this.challenge||this.verifying||this.verification)return;
   const generation=this.generation,challenge=this.challenge;
   this.verifying=true;this.error='';
   try{
    const data=await this.post('/dtab/feedback/verify',{challenge,value:100});
    if(generation!==this.generation)return;
    if(!data?.verification)throw Error('验证失败，请重试');
    this.verification=data.verification;
   }catch(error){
    if(generation!==this.generation)return;
    this.error='验证失败，请重试';
    this.loadChallenge();
   }finally{if(generation===this.generation)this.verifying=false;}
  },
  async submit(){
   if(this.busy||this.loadingChallenge||this.verifying)return;
   const content=this.content.trim(),contact=this.contact.trim();
   if(!content){this.error='请填写反馈内容';return;}
   if(!contact){this.error='请填写联系方式';return;}
   if(content.length>4000||contact.length>200){this.error='反馈内容或联系方式过长';return;}
   if(!this.verification){this.error='请先完成滑动验证';return;}
   this.busy=true;this.error='';this.success=false;
   try{
    const data=await this.post('/dtab/feedback',{requestId:this.requestId,category:this.category,content,contact,version:productVersion,verification:this.verification});
    if(!data?.id||!data?.createdAt)throw Error('提交失败，请重试');
    this.success=true;this.content='';this.contact='';this.requestId=crypto.randomUUID();this.loadChallenge();
   }catch(error){
    this.error=error.status===403?'验证已失效，请重新验证':(error.message||'提交失败，请重试');
    if(error.status===403)this.loadChallenge();
   }finally{this.busy=false;}
  }
 },
 render(){
  const field=(label,control)=>h('label',{style:{display:'block',marginBottom:'16px'}},[h('span',{style:{display:'block',marginBottom:'6px'}},label),control]);
  return h(Dialog,{title:'产品反馈',width:'min(560px,94vw)',height:'580px',fullscreenBtn:false,openWindow:false,destroyOnClose:true,modelValue:this.visible,'onUpdate:modelValue':value=>{this.visible=value;},onClosed:()=>this.$emit('closed')},{default:()=>h('div',{ref:'formBody',style:{padding:`${this.headerHeight+16}px 20px 20px`,background:'var(--el-bg-color)',color:'var(--el-text-color-primary)',overflowY:'auto',height:'100%',boxSizing:'border-box'}},[
   field('类型',h(Select,{modelValue:this.category,'onUpdate:modelValue':value=>this.changed('category',value),disabled:this.busy,style:{width:'100%'},'aria-label':'反馈类型'},{default:()=>[h(Option,{label:'问题',value:'bug'}),h(Option,{label:'建议',value:'suggestion'}),h(Option,{label:'其他',value:'other'})]})),
   field('内容',h(Input,{modelValue:this.content,'onUpdate:modelValue':value=>this.changed('content',value),type:'textarea',rows:6,maxlength:4000,showWordLimit:true,disabled:this.busy,placeholder:'请描述遇到的问题或建议','aria-label':'反馈内容'})),
   field('联系方式',h(Input,{modelValue:this.contact,'onUpdate:modelValue':value=>this.changed('contact',value),maxlength:200,disabled:this.busy,placeholder:'邮箱或其他联系方式','aria-label':'联系方式'})),
   field('滑动验证',h(Slider,{modelValue:this.sliderValue,'onUpdate:modelValue':value=>{this.sliderValue=value;},onChange:this.verify,min:0,max:100,step:1,showTooltip:false,disabled:this.busy||this.loadingChallenge||this.verifying||!this.challenge||!!this.verification,'aria-label':'滑动验证'})),
   this.loadingChallenge?h('p',{role:'status',style:{margin:'0 0 12px'}},'正在获取验证'):null,
   this.verifying?h('p',{role:'status',style:{margin:'0 0 12px'}},'正在验证'):null,
   this.verification?h('p',{role:'status',style:{margin:'0 0 12px',color:'var(--el-color-success)'}},'验证通过'):null,
   this.error?h('p',{role:'alert',style:{margin:'0 0 12px',color:'var(--el-color-danger)'}},this.error):null,
   !this.challenge&&!this.loadingChallenge?h(Button,{onClick:()=>{this.error='';this.loadChallenge();}},()=> '重试验证'):null,
   this.success?h('p',{role:'status',style:{margin:'0 0 12px',color:'var(--el-color-success)'}},'已提交'):null,
   h(Button,{type:'primary',loading:this.busy,disabled:this.loadingChallenge||this.verifying||!this.verification,onClick:this.submit},()=> '提交反馈')
  ])});
 }
};

export function openFeedback(){
 if(mounted)return;
 const trigger=document.activeElement,container=document.createElement('div');
 document.body.appendChild(container);mounted=container;
 const close=()=>{if(mounted!==container)return;render(null,container);container.remove();mounted=null;if(trigger?.isConnected)trigger.focus?.();};
 render(createVNode(Feedback,{onClosed:close}),container);
}

