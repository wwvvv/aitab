<script setup lang="ts">
import {computed,ref,reactive,watch} from 'vue';
import {useRoute} from 'vue-router';
import {Page} from '@vben/common-ui';
import {Button,Input,InputPassword,Select,Switch,Table,Tag,Modal,Alert,message} from 'ant-design-vue';
import {ddli} from '#/api/ddli';
import {filterUsers} from './user-filter';
const route=useRoute(),rows=ref<any[]>([]),settings=ref<any>({}),busy=ref(false),error=ref(''),modalError=ref(''),editor=ref(''),dialog=ref(false),resetId=ref('');
const form=reactive({username:'',password:''});
const userQuery=ref(''),userStatus=ref('all'),userPage=ref(1);
const filteredUsers=computed(()=>filterUsers(rows.value,userQuery.value,userStatus.value));
watch([userQuery,userStatus],()=>{userPage.value=1;});
watch(()=>filteredUsers.value.length,count=>{userPage.value=Math.min(userPage.value,Math.max(1,Math.ceil(count/20)));});
const title=computed(()=>String(route.meta.title));
const columns=[{title:'用户名',dataIndex:'username',width:180},{title:'昵称',dataIndex:'nickname',width:180},{title:'状态',key:'status',width:110},{title:'操作',key:'actions',width:290}];
async function run(fn:()=>Promise<void>,targetError=error){busy.value=true;targetError.value='';try{await fn();}catch(e){targetError.value=e instanceof Error?e.message:'操作失败';}finally{busy.value=false;}}
async function load(){await run(async()=>{if(route.path==='/users')rows.value=await ddli('/dtab/admin/users');else{settings.value=await ddli('/dtab/admin/settings');editor.value=JSON.stringify(settings.value.default_desktop,null,2);}});}
watch(()=>route.path,load,{immediate:true});
function open(id=''){resetId.value=id;modalError.value='';form.username='';form.password='';dialog.value=true;}
async function submit(){await run(async()=>{if(!resetId.value&&!form.username.trim())throw Error('请填写用户名');if(form.password.length<8)throw Error('密码至少 8 个字符');if(resetId.value)await ddli('/dtab/admin/users/'+resetId.value+'/password','PUT',{password:form.password});else await ddli('/dtab/admin/users','POST',form);dialog.value=false;form.password='';rows.value=await ddli('/dtab/admin/users');message.success('已保存');},modalError);}
async function disable(row:any){await run(async()=>{await ddli('/dtab/admin/users/'+row.id+'/disabled','PUT',{disabled:!row.disabled});rows.value=await ddli('/dtab/admin/users');});}
function siteBasics(){
 const value=settings.value.site_basics;
 if(!value?.name?.trim())throw Error('请填写网站名称');
 for(const [key,label]of [['icon','网站图标'],['helpUrl','帮助链接'],['contactUrl','联系链接']] as const){
  if(!value[key]?.trim())continue;
  let url;try{url=new URL(value[key].trim());}catch{throw Error(label+'请填写完整的 http 或 https 地址');}
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error(label+'请填写不含账号密码的 http 或 https 地址');
 }
 return value;
}
async function save(){await run(async()=>{const payload:any={expectedRevision:Number(settings.value.revision)};if(route.path==='/settings'){payload.registrationOpen=settings.value.registration_open;payload.siteBasics=siteBasics();}else payload.defaultDesktop=JSON.parse(editor.value);await ddli('/dtab/admin/settings','PUT',payload);settings.value=await ddli('/dtab/admin/settings');message.success('已保存');});}
async function useMine(){await run(async()=>{const data=await ddli('/dtab/desktop');editor.value=JSON.stringify(data.desktop,null,2);});}
</script>
<template>
 <Page :title="title" description="仅管理当前 DDLI Tab 网站的数据">
  <Alert v-if="error" :message="error" type="error" show-icon class="mb-4" />
  <div class="bg-card rounded-lg p-6">
  <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
   <div class="flex flex-wrap items-center gap-2">
    <Button :loading="busy" @click="load">刷新</Button>
    <Button v-if="route.path==='/users'" type="primary" :disabled="busy" @click="open()">添加用户</Button>
   </div>
   <Table v-if="route.path==='/users'" :data-source="filteredUsers" :columns="columns" row-key="id" :loading="busy" :pagination="{current:userPage,pageSize:20,showSizeChanger:false,onChange:(value:number)=>userPage=value}">
    <template #bodyCell="{column,record}"><template v-if="column.key==='status'">{{record.administrator?'管理员':record.disabled?'已停用':'正常'}}</template><template v-if="column.key==='actions'"><div v-if="!record.administrator" class="flex gap-2"><Button :disabled="busy" @click="open(record.id)">重置密码</Button><Button :disabled="busy" :danger="!record.disabled" @click="disable(record)">{{record.disabled?'恢复账号':'停用账号'}}</Button></div><span v-else>管理员账号受保护</span></template></template>
   </Table>
   <template v-else-if="route.path==='/settings'">
    <div v-if="settings.site_basics" class="max-w-2xl space-y-5">
     <div><label for="site-name" class="mb-2 block font-semibold">网站名称</label><Input id="site-name" v-model:value="settings.site_basics.name" :maxlength="80" :disabled="busy" placeholder="例如：DDLI Tab" /><p class="mt-2 text-sm text-muted-foreground">显示在前台浏览器标签上，不改个人桌面名称。</p></div>
     <div><label for="site-icon" class="mb-2 block font-semibold">网站图标地址</label><Input id="site-icon" v-model:value="settings.site_basics.icon" :maxlength="2000" :disabled="busy" placeholder="完整的 http 或 https 图片地址，可留空" /><p class="mt-2 text-sm text-muted-foreground">用于浏览器标签图标；留空使用原版图标。本期不做图片上传。</p></div>
     <div><label for="site-description" class="mb-2 block font-semibold">网站简介</label><Input id="site-description" v-model:value="settings.site_basics.description" :maxlength="500" :disabled="busy" placeholder="简短说明网站用途，可留空" /><p class="mt-2 text-sm text-muted-foreground">写入页面说明，不在首页增加介绍块。</p></div>
     <div><label for="site-help" class="mb-2 block font-semibold">帮助链接</label><Input id="site-help" v-model:value="settings.site_basics.helpUrl" :maxlength="2000" :disabled="busy" placeholder="完整的 http 或 https 地址，可留空" /><p class="mt-2 text-sm text-muted-foreground">原版“设置 → 关于 → 使用帮助”打开此地址。</p></div>
     <div><label for="site-contact" class="mb-2 block font-semibold">联系链接</label><Input id="site-contact" v-model:value="settings.site_basics.contactUrl" :maxlength="2000" :disabled="busy" placeholder="完整的 http 或 https 地址，可留空" /><p class="mt-2 text-sm text-muted-foreground">“联系我们”和“产品反馈／意见反馈”打开此地址。链接留空时说明尚未设置。</p></div>
     <div><h2 class="mb-3 font-semibold">允许自行注册</h2><Switch v-model:checked="settings.registration_open" :disabled="busy" aria-label="允许自行注册" /><p class="mt-2 text-sm text-muted-foreground">关闭后，只有管理员能添加新用户。已有账号不受影响。</p></div>
     <p class="text-sm text-muted-foreground">保存后，刷新前台页面生效，不会覆盖已有用户的桌面、便签或待办。</p>
     <Button type="primary" :loading="busy" @click="save">保存设置</Button>
    </div>
   </div>
  </template>
  <template v-else>
   <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
    <p class="m-0 text-sm text-muted-foreground">只影响以后创建的新账号，不会覆盖已有用户的桌面。可先在用户页面编辑自己的桌面，再读取到这里。</p>
    <Button :disabled="busy" @click="useMine">读取我的桌面</Button>
   </div>
   <Input.TextArea v-model:value="editor" :rows="18" class="font-mono text-xs" aria-label="默认桌面 JSON" />
   <div class="mt-4 flex justify-end"><Button type="primary" :loading="busy" @click="save">保存默认桌面</Button></div>
  </template>
 </div>
 <Modal v-model:open="dialog" :title="resetId?'重置用户密码':'添加用户'" :confirm-loading="busy" :mask-closable="false" @ok="submit" @cancel="!busy&&(modalError='')">
  <Alert v-if="modalError" :message="modalError" type="error" show-icon class="mb-4" />
  <div class="space-y-3">
   <div v-if="!resetId"><label for="user-add-name" class="mb-1 block text-sm font-medium">用户名</label><Input id="user-add-name" v-model:value="form.username" placeholder="3 至 24 位字母、数字、下划线" /></div>
   <div><label for="user-add-pass" class="mb-1 block text-sm font-medium">新密码</label><InputPassword id="user-add-pass" v-model:value="form.password" autocomplete="new-password" placeholder="至少 8 位的新密码" /></div>
   <p class="m-0 text-xs text-muted-foreground">{{resetId?'重置密码会让该用户已有登录会话失效。':'创建后用户可使用该用户名与密码登录。'}}</p>
  </div>
  <Modal v-model:open="dialog" :title="resetId?'重置用户密码':'添加用户'" :confirm-loading="busy" @ok="submit"><Input v-if="!resetId" v-model:value="form.username" class="mb-4" placeholder="用户名：3至24位字母、数字、下划线" /><InputPassword v-model:value="form.password" autocomplete="new-password" placeholder="至少8位的新密码" /><p class="mt-3">重置密码会让该用户已有登录会话失效。</p></Modal>
 </Page>
</template>
