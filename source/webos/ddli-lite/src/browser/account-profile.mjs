import {identityGuard} from './identity-guard.mjs';

// Each mutation is bound to the mounted account and a freshly read CSRF token.
export async function profileRequest(identity,action,body,{fetchImpl=fetch,guard=identityGuard}={}){
 const options={credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'X-Dtab-Client':'newtab-v1'}};
 async function readSession(){
  const response=await fetchImpl('/dtab/auth/session',options),payload=await response.json();
  if(!response.ok||payload.code!==200||!payload.data?.authenticated)throw Error('登录状态已变化，请刷新页面');
  guard.check(payload.data.user);
  if(payload.data.user.userId!==identity)throw Error('账号已切换，请重新打开个人信息');
  return payload.data;
 }
 const session=await readSession();
 if(action==='read')return session.user;
 if(!['profile','password'].includes(action))throw Error('不支持的账号操作');
 const response=await fetchImpl('/dtab/auth/'+action,{...options,method:'POST',headers:{...options.headers,'Content-Type':'application/json','X-Dtab-CSRF':session.csrfToken},body:JSON.stringify(body)});
 const payload=await response.json();
 if(!response.ok||payload.code!==200)throw Error(response.status===429?'操作过于频繁，请稍后再试':payload.msg||'保存失败，请重试');
 if(action==='password')return null;
 const current=await readSession();
 return current.user;
}

export function createProfileComponent(h){
 return {
  props:{identity:String},emits:['updated'],
  data(){return {user:null,nickname:'',editing:false,passwordOpen:false,currentPassword:'',newPassword:'',confirmPassword:'',busy:false,message:'',error:'',generation:0}},
  mounted(){this.load()},beforeUnmount(){this.generation++},
  watch:{identity(){this.generation++;this.user=null;this.editing=false;this.passwordOpen=false;this.clearPasswords();this.load()}},
  methods:{
   clearPasswords(){this.currentPassword='';this.newPassword='';this.confirmPassword=''},
   async load(){
    const generation=++this.generation;this.error='';
    try{const user=await profileRequest(this.identity,'read');if(generation!==this.generation)return;this.user=user;this.nickname=user.nickname||user.username}
    catch(error){if(generation===this.generation)this.error=error.message}
   },
   async saveNickname(event){
    event.preventDefault();if(this.busy)return;
    const nickname=this.nickname.trim();
    if(!nickname||[...nickname].length>40||/[\u0000-\u001f\u007f]/.test(nickname)){this.error='昵称须为1至40个字符，不能含控制字符';return}
    this.busy=true;this.error='';this.message='';const generation=this.generation;
    try{const user=await profileRequest(this.identity,'profile',{nickname});if(generation!==this.generation)return;this.user=user;this.nickname=user.nickname;this.editing=false;this.message='昵称已保存';this.$emit('updated',user)}
    catch(error){if(generation===this.generation)this.error=error.message}
    finally{if(generation===this.generation)this.busy=false}
   },
   async savePassword(event){
    event.preventDefault();if(this.busy)return;
    if(this.newPassword!==this.confirmPassword){this.error='两次输入的新密码不一致';return}
    if(this.newPassword.length<8||new TextEncoder().encode(this.newPassword).length>72||this.newPassword.includes('\0')){this.error='新密码至少8个字符，最多72字节';return}
    this.busy=true;this.error='';this.message='';const generation=this.generation,identity=this.identity;
    try{
     // Flush pending native edits before the password change revokes all sessions.
     const {createHistoryPoint}=await import('./history-ui.mjs');
     await createHistoryPoint();
     if(generation!==this.generation)throw Error('账号已切换');
     await profileRequest(identity,'password',{currentPassword:this.currentPassword,newPassword:this.newPassword});
     this.clearPasswords();location.reload();
    }catch(error){if(generation===this.generation)this.error=error.message||'修改未完成，请核对登录状态后重试'}
    finally{if(generation===this.generation)this.busy=false}
   },
  },
  render(){
  const button=(text,action,primary=false,extra={})=>h('button',{type:'button',class:'ddli-settings-action'+(primary?' ddli-settings-primary':''),disabled:this.busy,onClick:action,...extra},text);
  const row=(label,value,action)=>h('div',{class:'ddli-profile-row'},[h('span',{class:'ddli-settings-card-desc'},label),h('span',{class:'ddli-profile-value'},value),action]);
  const input=(label,key,autocomplete,extra={})=>h('label',{class:'ddli-profile-field'},[h('span',null,label),h('input',{type:'password',required:true,autocomplete,value:this[key],disabled:this.busy,onInput:event=>{this[key]=event.target.value},...extra})]);
  return h('section',{class:'setting-panel ddli-settings-card ddli-profile','aria-busy':this.busy},[
   h('div',{class:'ddli-profile-heading'},[h('img',{src:'/__ddli/brand/aitab-64.png',width:44,height:44,alt:''}),h('div',{class:'ddli-profile-heading-copy'},[h('h3',{class:'ddli-settings-card-title'},this.user?.nickname||this.user?.username||'个人信息'),this.user?.username?h('p',{class:'ddli-settings-card-desc'},'账号 '+this.user.username):null])]),
   this.user?h('div',null,[
    row('账号',this.user.username),
    this.editing?h('form',{class:'ddli-profile-form',onSubmit:this.saveNickname},[
     h('label',{class:'ddli-profile-field'},[h('span',null,'昵称'),h('input',{ref:'nicknameInput',name:'nickname',required:true,maxlength:40,'aria-describedby':'ddli-nickname-hint',value:this.nickname,disabled:this.busy,onInput:event=>{this.nickname=event.target.value}})]),
     h('p',{id:'ddli-nickname-hint',class:'ddli-settings-card-desc ddli-profile-hint'},'1-40 个字符，不能包含控制字符。'),
     h('div',{class:'ddli-settings-actions'},[h('button',{type:'submit',class:'ddli-settings-action ddli-settings-primary',disabled:this.busy},this.busy?'保存中…':'保存昵称'),button('取消',()=>{this.editing=false;this.nickname=this.user.nickname;this.error='';this.$nextTick(()=>this.$refs.editNicknameBtn?.focus())})])
    ]):row('昵称',this.user.nickname||this.user.username,button('编辑昵称',()=>{this.editing=true;this.message='';this.$nextTick(()=>this.$refs.nicknameInput?.focus())},false,{ref:'editNicknameBtn'})),
    this.user.email?row('邮箱',this.user.email):null,
    row('密码','已设置',button('修改密码',()=>{this.passwordOpen=!this.passwordOpen;this.clearPasswords();this.error='';this.message='';if(this.passwordOpen)this.$nextTick(()=>this.$refs.currentPasswordInput?.focus())},false,{ref:'passwordToggleBtn','aria-expanded':this.passwordOpen})),
    this.passwordOpen?h('form',{class:'ddli-profile-form',onSubmit:this.savePassword},[
     input('当前密码','currentPassword','current-password',{ref:'currentPasswordInput'}),
     input('新密码','newPassword','new-password',{'aria-describedby':'ddli-password-hint'}),
     input('确认新密码','confirmPassword','new-password'),
     h('p',{id:'ddli-password-hint',class:'ddli-settings-card-desc ddli-profile-hint'},'新密码至少 8 个字符，最多 72 字节；修改前会保存恢复点，成功后所有设备须重新登录。'),
     h('div',{class:'ddli-settings-actions'},[h('button',{type:'submit',class:'ddli-settings-action ddli-settings-primary',disabled:this.busy},this.busy?'正在保存…':'确认修改密码'),button('取消',()=>{this.passwordOpen=false;this.clearPasswords();this.error='';this.$nextTick(()=>this.$refs.passwordToggleBtn?.focus())})])
    ]):null,
   ]):this.error?button('重试',this.load):h('p',{role:'status'},'正在读取个人信息…'),
   this.error?h('p',{role:'alert',class:'ddli-profile-error'},this.error):null,
   this.message?h('p',{role:'status',class:'ddli-settings-card-desc ddli-profile-ok'},this.message):null,
  ]);
  },
 };
}
