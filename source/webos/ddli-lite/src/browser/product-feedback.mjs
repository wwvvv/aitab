import {W as h,y as createVNode,as as render} from '/chunks/vendor-vue-Nq1w0RH7.js';
import {_ as Dialog} from '/chunks/d-dialog-BK8MwWUY.js';
import {e as Button,a as Input,c as Select,d as Option,L as messageBox} from '/chunks/vendor-element-plus-n6HoeMX0.js';
import {identityGuard} from '/__ddli/identity-guard.mjs';
import {productVersion,releaseNotes} from '/__ddli/product-version.mjs';

let mounted=null;
const Feedback={
 name:'ProductFeedback',
 data(){return {visible:true,category:'bug',content:'',contact:'',requestId:crypto.randomUUID(),busy:false,user:null,identity:null,headerHeight:0,error:'',success:false};},
 async mounted(){
  this.$nextTick(()=>{const header=this.$refs.formBody?.closest('.d-dialog')?.querySelector('.d-dialog-header');if(header){this.headerObserver=new ResizeObserver(()=>{this.headerHeight=header.offsetHeight;});this.headerObserver.observe(header);this.headerHeight=header.offsetHeight;}});
  await this.loadSession();
 },
 beforeUnmount(){this.headerObserver?.disconnect();},
 methods:{
  async loadSession(){
   try{
    const response=await fetch('/dtab/auth/session',{credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'X-Dtab-Client':'newtab-v1'}});
    const result=await response.json();
    if(response.status===401){identityGuard.check(null);this.user=null;return null;}
    if(!response.ok||result.code!==200||!result.data?.authenticated||!result.data.user?.userId||!result.data.csrfToken)throw Error('无法确认登录状态，请重试');
    identityGuard.check(result.data.user);
    if(this.identity&&this.identity!==result.data.user.userId)throw Error('账号已切换，请关闭并重新打开反馈');
    this.identity??=result.data.user.userId;
    this.user=result.data.user;
    return result.data;
   }catch(error){this.error=error.message||'无法确认登录状态，请重试';return null;}
  },
  changed(key,value){if(this[key]!==value){this[key]=value;this.requestId=crypto.randomUUID();this.error='';this.success=false;}},
  async login(){try{const {default:open}=await import('/chunks/create_login-dQijezXJ.js');open('login');}catch{this.error='登录窗口打开失败，请重试';}},
  async submit(){
   if(this.busy)return;
   const content=this.content.trim(),contact=this.contact.trim();
   if(!content){this.error='请填写反馈内容';return;}
   if(content.length>4000||contact.length>200){this.error='反馈内容或联系方式过长';return;}
   this.busy=true;this.error='';this.success=false;
   try{
    const session=await this.loadSession();
    if(!session){if(!this.error)this.error='请先登录后提交';return;}
    identityGuard.check(session.user);
    const response=await fetch('/dtab/feedback',{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{Accept:'application/json','Content-Type':'application/json','X-Dtab-Client':'newtab-v1','X-Dtab-CSRF':session.csrfToken},body:JSON.stringify({requestId:this.requestId,category:this.category,content,contact,version:productVersion})});
    const result=await response.json();
    if(!response.ok||result.code!==200||!result.data?.id||!result.data?.createdAt)throw Error(result.msg||'提交失败，请重试');
    this.success=true;this.content='';this.contact='';this.requestId=crypto.randomUUID();
   }catch(error){this.error=error.message||'提交失败，请重试';}finally{this.busy=false;}
  }
 },
 render(){
  const field=(label,control)=>h('label',{style:{display:'block',marginBottom:'16px'}},[h('span',{style:{display:'block',marginBottom:'6px'}},label),control]);
  return h(Dialog,{title:'产品反馈',width:'min(560px,94vw)',height:'580px',fullscreenBtn:false,openWindow:false,destroyOnClose:true,modelValue:this.visible,'onUpdate:modelValue':value=>{this.visible=value;},onClosed:()=>this.$emit('closed')},{default:()=>h('div',{ref:'formBody',style:{padding:`${this.headerHeight+16}px 20px 20px`,overflowY:'auto',height:'100%',boxSizing:'border-box'}},[
   field('类型',h(Select,{modelValue:this.category,'onUpdate:modelValue':value=>this.changed('category',value),disabled:this.busy,style:{width:'100%'},'aria-label':'反馈类型'},{default:()=>[h(Option,{label:'问题',value:'bug'}),h(Option,{label:'建议',value:'suggestion'}),h(Option,{label:'其他',value:'other'})]})),
   field('内容',h(Input,{modelValue:this.content,'onUpdate:modelValue':value=>this.changed('content',value),type:'textarea',rows:6,maxlength:4000,showWordLimit:true,disabled:this.busy,placeholder:'请描述遇到的问题或建议','aria-label':'反馈内容'})),
   field('联系方式（选填）',h(Input,{modelValue:this.contact,'onUpdate:modelValue':value=>this.changed('contact',value),maxlength:200,disabled:this.busy,placeholder:'邮箱或其他联系方式','aria-label':'联系方式'})),
   h('p',{style:{margin:'0 0 16px',color:'var(--el-text-color-secondary)'}},'版本 '+productVersion),
   h('p',{style:{margin:'0 0 16px',color:'var(--el-text-color-regular)'}},'仅管理员可见，请勿填写密码等敏感信息。'),
   this.error?h('p',{role:'alert',style:{margin:'0 0 12px',color:'var(--el-color-danger)'}},this.error):null,
   this.success?h('p',{role:'status',style:{margin:'0 0 12px',color:'var(--el-color-success)'}},'反馈已提交，感谢您的帮助'):null,
   !this.user?h('p',{style:{margin:'0 0 12px'}},['请先登录。',h(Button,{link:true,type:'primary',onClick:this.login},()=> '登录')]):null,
   h(Button,{type:'primary',loading:this.busy,onClick:this.submit},()=> '提交反馈')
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

export function openReleaseNotes(){
 return messageBox.alert(h('ul',{style:{paddingLeft:'20px',lineHeight:'1.8'}},releaseNotes.map(note=>h('li',null,note))),'版本记录 · '+productVersion,{confirmButtonText:'知道了',closeOnClickModal:true}).catch(()=>{});
}
