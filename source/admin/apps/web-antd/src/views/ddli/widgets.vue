<script setup lang="ts">
import {onMounted,reactive,ref} from 'vue';
import {Page} from '@vben/common-ui';
import {Alert,Button,Input,InputNumber,Modal,Select,Switch,Table,message} from 'ant-design-vue';
import {ddli} from '#/api/ddli';
type Widget={id:string;name:string;icon:string;component:string;reviewNote:string;categories:string[];description:string;sortOrder:number;published:boolean;recommended:boolean};
const rows=ref<Widget[]>([]),busy=ref(false),error=ref(''),dialog=ref(false),editing=ref('');
const defaults=()=>({q:'',category:'',status:'all'});
const filters=reactive(defaults()),applied=reactive(defaults());
const page=ref(1),pageSize=ref(20),total=ref(0);
const blank=()=>({name:'',icon:'',categories:[] as string[],description:'',sortOrder:100,published:false,recommended:false});
const form=reactive(blank());
const categories=[['效率','efficiency'],['工具','tool'],['开发','develop'],['设计','design'],['创意','ideas'],['娱乐','game'],['其他','others']].map(([label,value])=>({label,value}));
const categoryName=(values:string[])=>values.length?values.map(v=>categories.find(c=>c.value===v)?.label||v).join('、'):'仅全部';
const columns=[{title:'组件名称',dataIndex:'name'},{title:'标识',dataIndex:'component'},{title:'核对说明',dataIndex:'reviewNote'},{title:'推荐',key:'recommended'},{title:'分类',key:'category'},{title:'排序',dataIndex:'sortOrder'},{title:'状态',key:'published'},{title:'操作',key:'actions'}];
async function run(fn:()=>Promise<void>){if(busy.value)return;busy.value=true;error.value='';try{await fn();}catch(e){error.value=e instanceof Error?e.message:'操作失败';}finally{busy.value=false;}}
async function refresh(){
 const params=new URLSearchParams({...applied,page:String(page.value),pageSize:String(pageSize.value)});
 const result=await ddli<{items:Widget[];total:number;page:number;pageSize:number}>('/dtab/admin/widgets?'+params);
 rows.value=result.items;total.value=result.total;page.value=result.page;pageSize.value=result.pageSize;
}
const load=()=>run(refresh);
function search(){if(busy.value)return;Object.assign(applied,filters);page.value=1;void load();}
function reset(){if(busy.value)return;Object.assign(filters,defaults());search();}
function changePage(value:{current?:number;pageSize?:number}){
 if(busy.value)return;
 const size=value.pageSize||20;page.value=size===pageSize.value?value.current||1:1;pageSize.value=size;void load();
}
function open(row?:Widget){editing.value=row?.id||'';Object.assign(form,blank(),row?{name:row.name,icon:row.icon,categories:[...row.categories],description:row.description,sortOrder:row.sortOrder,published:row.published,recommended:row.recommended}:{});dialog.value=true;}
async function save(){await run(async()=>{
 if(!form.name.trim())throw Error('请填写组件名称');
 for(const [label,value] of [['图标地址',form.icon]])if(value){try{const url=new URL(value);if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error();}catch{throw Error(label+'请填写完整的 http 或 https 地址');}}
 await ddli('/dtab/admin/widgets/'+editing.value,'PUT',{...form});dialog.value=false;await refresh();message.success('组件已保存');
});}
async function toggle(row:Widget){await run(async()=>{const {id,name,icon,categories,description,sortOrder,recommended}=row;const value={name,icon,categories,description,sortOrder,recommended};await ddli('/dtab/admin/widgets/'+id,'PUT',{...value,published:!row.published});await refresh();message.success(row.published?'已下架，桌面上已有组件不受影响':'已上架');});}
onMounted(load);
</script>
<template>
 <Page title="组件管理" description="只管理原版现有组件的添加目录，不修改用户桌面上的组件和内容。">
  <Alert v-if="error" :message="error" type="error" show-icon class="mb-4" />
  <div class="bg-card rounded-lg p-6">
   <div class="mb-4 flex flex-wrap gap-3">
    <Input v-model:value="filters.q" aria-label="组件关键词" placeholder="名称、标识或简介" :maxlength="120" :disabled="busy" class="!w-64" allow-clear @press-enter="search" />
    <Select v-model:value="filters.category" aria-label="组件分类筛选" :disabled="busy" :options="[{label:'全部分类',value:''},...categories]" class="w-52" />
    <Select v-model:value="filters.status" aria-label="组件上架状态" :disabled="busy" :options="[{label:'全部状态',value:'all'},{label:'已上架',value:'published'},{label:'已下架',value:'unpublished'}]" class="w-32" />
    <Button type="primary" :disabled="busy" @click="search">查询</Button><Button :disabled="busy" @click="reset">重置</Button>
    <Button :loading="busy" @click="load">刷新</Button>
   </div>
   <p class="mb-4">只编辑原版已有入口，不上传组件代码。分类可多选；排序数字越小越靠前。“今日推荐”从已上架且开启推荐的组件中随机选6个；最受欢迎保留原版数量。PDF继续暂缓，下架不删除个人组件。</p>
   <Table :data-source="rows" :columns="columns" row-key="id" :loading="busy" :pagination="{current:page,pageSize,total,showSizeChanger:true,pageSizeOptions:['20','50','100'],disabled:busy,showTotal:(count:number)=>'共 '+count+' 条'}" @change="changePage">
    <template #bodyCell="{column,record}">
     <template v-if="column.key==='category'">{{categoryName(record.categories)}}</template>
     <template v-else-if="column.key==='recommended'">{{record.recommended?'是':'否'}}</template>
     <template v-else-if="column.key==='published'">{{record.published?'已上架':'已下架'}}</template>
     <div v-else-if="column.key==='actions'" class="flex gap-2"><Button :disabled="busy" @click="open(record as Widget)">编辑</Button><Button :disabled="busy" @click="toggle(record as Widget)">{{record.published?'下架':'上架'}}</Button></div>
    </template>
   </Table>
  </div>
  <Modal v-model:open="dialog" :title="editing?'编辑组件':'添加组件'" :confirm-loading="busy" @ok="save">
   <label class="block mb-3">组件名称<Input v-model:value="form.name" aria-label="组件名称" :maxlength="160" /></label>
   <label class="block mb-3">图标地址（可选）<Input v-model:value="form.icon" aria-label="图标地址" placeholder="https://example.com/icon.png" :maxlength="2000" /></label>
   <label class="block mb-3">分类（可多选）<Select v-model:value="form.categories" aria-label="分类" mode="multiple" :options="categories" class="w-full" /></label>
   <label class="block mb-3">简介（可选）<Input.TextArea v-model:value="form.description" aria-label="简介" :maxlength="1200" :rows="2" /></label>
   <label class="block mb-3">排序<InputNumber v-model:value="form.sortOrder" aria-label="排序" :min="0" :max="1000000" :precision="0" class="ml-3" /></label>
   <label class="block mb-3">推荐<Switch v-model:checked="form.recommended" aria-label="推荐" class="ml-3" /></label>
   <label>上架<Switch v-model:checked="form.published" aria-label="上架" class="ml-3" /></label>
  </Modal>
 </Page>
</template>
