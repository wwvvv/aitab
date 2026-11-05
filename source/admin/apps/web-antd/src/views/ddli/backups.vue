<script setup lang="ts">
import {onMounted,ref} from 'vue';
import {Page} from '@vben/common-ui';
import {Alert,Button,Table} from 'ant-design-vue';
import {ddli} from '#/api/ddli';

type Source='scheduled'|'manual';
type Backup={source:Source;name:string;size:number;modifiedAt:string};
type BackupRun={status:'success'|'failed'|'missing'|'unavailable';at:string|null;stage:string|null;exitCode:number|null};
type Catalog={items:Backup[];sources:Record<Source,{available:boolean}>;scheduledLastSuccess:{status:'recorded'|'missing'|'unavailable';at:string|null};scheduledLastRun?:BackupRun};
const data=ref<Catalog|null>(null),busy=ref(false),error=ref(''),enabled=ref<boolean|null>(null);
const columns=[{title:'文件名',dataIndex:'name'},{title:'来源',key:'source'},{title:'文件修改时间',key:'modifiedAt'},{title:'大小',key:'size'},{title:'操作',key:'actions'}];
const label=(source:Source)=>source==='scheduled'?'定时备份':'手动归档';
const time=(value:string|null)=>value?new Date(value).toLocaleString('zh-CN',{hour12:false}):'';
const size=(bytes:number)=>bytes<1024?bytes+' B':bytes<1048576?(bytes/1024).toFixed(1)+' KB':(bytes/1048576).toFixed(1)+' MB';
const download=(row:Backup)=>'/dtab/admin/backups/'+row.source+'/'+encodeURIComponent(row.name);
async function load(){
 if(busy.value)return;busy.value=true;error.value='';
 try{
  const capabilities=await ddli<{backups:{enabled:boolean}}>('/dtab/admin/capabilities');
  enabled.value=capabilities.backups.enabled;
  data.value=enabled.value?await ddli<Catalog>('/dtab/admin/backups'):null;
 }catch(e){data.value=null;enabled.value=null;error.value=e instanceof Error?e.message:'备份记录读取失败';}finally{busy.value=false;}
}
onMounted(load);
</script>
<template>
 <Page title="备份记录" description="查看当前环境可用的数据库归档与最近备份时间。">
  <Alert v-if="error" :message="error" type="error" show-icon class="mb-4" />
  <Alert v-if="enabled===false" message="当前环境尚未启用备份归档查看。" description="配置备份归档后，此处会显示可下载的记录。" type="info" show-icon class="mb-4" />
  <div class="bg-card rounded-lg p-6">
   <Button class="mb-4" :loading="busy" @click="load">刷新</Button>
   <template v-if="data">
    <Alert v-if="data.scheduledLastRun?.status==='failed'" message="最近备份失败" :description="'失败时间：'+time(data.scheduledLastRun.at)" type="error" show-icon class="mb-3" />
    <Alert v-else-if="data.scheduledLastRun?.status==='unavailable'" message="最近备份执行状态暂不可读取。" type="warning" show-icon class="mb-3" />
    <p v-if="data.scheduledLastSuccess.status==='recorded'" class="mb-3">定时备份最近成功时间：{{time(data.scheduledLastSuccess.at)}}</p>
    <p v-else-if="data.scheduledLastSuccess.status==='missing'" class="mb-3">定时备份尚无成功记录。</p>
    <Alert v-else message="定时备份成功记录暂不可读取。" type="warning" show-icon class="mb-3" />
    <template v-for="source in (['scheduled','manual'] as const)" :key="source">
     <Alert v-if="!data.sources[source].available" :message="label(source)+'目录不可读取，请检查归档目录和读取权限。'" type="warning" show-icon class="mb-3" />
     <p v-else-if="!data.items.some(row=>row.source===source)" class="mb-3 text-muted-foreground">{{label(source)}}目录中暂无备份文件。</p>
    </template>
    <p class="mb-4 text-sm text-muted-foreground">仅列出 .dump 归档文件，不包含未完成文件。修改时间不是创建时间；列出归档不代表每份文件都已验证可以恢复。文件包含数据库内容，请妥善保管。</p>
    <Table :data-source="data.items" :columns="columns" :row-key="(row:Backup)=>row.source+'/'+row.name" :loading="busy" :pagination="{pageSize:20,showSizeChanger:false}" :scroll="{x:900}">
     <template #bodyCell="{column,record}">
      <template v-if="column.key==='source'">{{label(record.source)}}</template>
      <template v-else-if="column.key==='modifiedAt'">{{time(record.modifiedAt)}}</template>
      <template v-else-if="column.key==='size'">{{size(record.size)}}（{{record.size}} 字节）</template>
      <a v-else-if="column.key==='actions'" :href="download(record as Backup)" target="_blank" rel="noopener">下载</a>
     </template>
    </Table>
   </template>
  </div>
 </Page>
</template>
