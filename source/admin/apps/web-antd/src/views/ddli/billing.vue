<script setup lang="ts">
import {computed,onMounted,reactive,ref,watch} from 'vue';
import {Page} from '@vben/common-ui';
import {Alert,Button,Input,Modal,Select,Switch,Table,Tabs,TabPane,Tag,Typography,message} from 'ant-design-vue';
import {billingGet,billingPost} from '#/api/billing';

type Field={key:string;label:string;type?:'integer'|'points'|'signedPoints'|'yuan'|'credit'|'boolean'|'textarea'|'select';optional?:boolean;options?:string[];hint?:string;span?:'full'};
type Editor={title:string;path:string;hint?:string;fields:Field[]};
const product:Editor={title:'商品版本',path:'/products',hint:'修改会创建新版本；下架或改价不影响用户已购有效权益。',fields:[
 {key:'id',label:'商品 ID'},{key:'expectedVersion',label:'当前版本（新建填 0）',type:'integer',hint:'新建填 0；编辑现有商品自动带入当前版本号'},
 {key:'appId',label:'应用 ID',type:'select',options:['reader']},{key:'feature',label:'受控功能',type:'select',options:['ai','ai-context']},
 {key:'name',label:'名称'},{key:'kind',label:'类型',type:'select',options:['subscription','quota'],hint:'AI 次数仅支持次数包；长上下文仅支持订阅'},
 {key:'priceUnits',label:'价格（积分）',type:'points'},{key:'durationDays',label:'订阅天数（30 或 365）',type:'integer',optional:true,hint:'订阅类型必填 30 或 365'},
 {key:'quantity',label:'次数',type:'integer',optional:true,hint:'次数包类型必填'},{key:'validDays',label:'次数有效天数',type:'integer',optional:true,hint:'留空表示长期有效'},
 {key:'policy',label:'权益规则',type:'textarea',optional:true,span:'full',hint:'可选展示或规则说明（JSON 或纯文本）'},{key:'published',label:'发布',type:'boolean'}]};
const recharge:Editor={title:'充值套餐版本',path:'/recharge-packages',hint:'仅已发布套餐会在前台钱包展示；金额按 1 元 = 10 积分自动换算。',fields:[
 {key:'id',label:'套餐 ID'},{key:'expectedVersion',label:'当前版本（新建填 0）',type:'integer',hint:'新建填 0'},
 {key:'name',label:'名称'},{key:'amountMinor',label:'人民币金额（元）',type:'yuan'},
 {key:'creditUnits',label:'到账积分（自动计算）',type:'credit',hint:'按人民币金额自动换算，不可手动修改'},{key:'published',label:'发布',type:'boolean'}]};
const price:Editor={title:'AI 费率版本',path:'/ai-prices',hint:'仅影响提交后的新建 AI 请求，不追溯已结算消费。',fields:[
 {key:'id',label:'费率 ID'},{key:'expectedVersion',label:'当前版本（新建填 0）',type:'integer',hint:'新建填 0'},
 {key:'model',label:'模型',span:'full'},
 {key:'unitsPerMillionInputTokens',label:'每百万输入 Token 费率（积分）',type:'points'},{key:'unitsPerMillionOutputTokens',label:'每百万输出 Token 费率（积分）',type:'points'},
 {key:'maxCostUnits',label:'单次消费上限（积分）',type:'points',hint:'请求前预冻结上限'},{key:'published',label:'发布',type:'boolean'}]};
const adjustment:Editor={title:'钱包调账 / 补偿',path:'/adjustments',hint:'正数增加可用积分，负数扣减可用积分；将写入积分流水。',fields:[
 {key:'ownerId',label:'用户 ID',span:'full'},{key:'deltaUnits',label:'变动积分（可为负数）',type:'signedPoints',hint:'最多 6 位小数，可带负号'},{key:'reason',label:'原因',span:'full'}]};
const refund:Editor={title:'站内商品退款',path:'/refunds',hint:'仅支持未使用的已完成站内兑换订单；已使用权益需人工调账。',fields:[
 {key:'orderId',label:'订单 ID',span:'full'},{key:'reason',label:'退款原因',span:'full'}]};
const resolution:Editor={title:'核实 AI 用量',path:'/ai-resolutions',hint:'针对「待核实」请求：释放冻结将退还预留积分/次数，结算用量将按实际 Token 扣费。',fields:[
 {key:'usageId',label:'用量 ID',span:'full'},{key:'outcome',label:'处理结果',type:'select',options:['released','settled']},
 {key:'inputTokens',label:'输入 Token',type:'integer',hint:'释放冻结可填 0'},{key:'outputTokens',label:'输出 Token',type:'integer',hint:'释放冻结可填 0'},
 {key:'reason',label:'核实依据',span:'full'}]};
const migration:Editor={title:'执行旧额度迁移',path:'/legacy-migrations',hint:'需与上方刚预览的价格版本和剩余 Token 一致；若数据变化请重新预览。',fields:[
 {key:'ownerId',label:'用户 ID'},{key:'model',label:'模型'},
 {key:'priceVersion',label:'预览的价格版本',type:'integer'},{key:'expectedRemainingTokens',label:'预览的剩余 Token',type:'integer'},
 {key:'reason',label:'迁移原因',span:'full'}]};
const sections=[{key:'wallets',label:'钱包',path:'/wallets'},{key:'ledger',label:'流水',path:'/ledger'},{key:'orders',label:'订单',path:'/orders'},{key:'entitlements',label:'权益',path:'/entitlements'},{key:'products',label:'商品',path:'/products',editor:product},{key:'recharge-packages',label:'充值套餐',path:'/recharge-packages',editor:recharge},{key:'ai-prices',label:'AI 费率',path:'/ai-prices',editor:price},{key:'ai-usage',label:'AI 用量',path:'/ai-usage'}];
const active=ref('wallets'),ownerId=ref(''),model=ref(''),stateFilter=ref('all'),busy=ref(false),error=ref(''),modalError=ref(''),overview=ref<Record<string,unknown>|null>(null),rows=ref<Record<string,any>[]>([]),nextCursor=ref(''),cursor=ref(''),preview=ref<any>(null);
const section=computed(()=>sections.find(item=>item.key===active.value)!);
const labels:Record<string,string>={id:'ID',ownerId:'用户 ID',appId:'应用 ID',feature:'功能',name:'名称',kind:'类型',type:'类型',state:'状态',status:'状态',source:'结算来源',published:'发布状态',revoked:'撤销状态',version:'版本',priceVersion:'价格版本',availableUnits:'可用积分',frozenUnits:'冻结积分',deltaUnits:'变动积分',frozenDeltaUnits:'冻结变动',balanceUnits:'余额',priceUnits:'积分价格',amountMinor:'金额（元）',creditUnits:'到账积分',remainingTokens:'剩余 Token',reservedTokens:'冻结 Token',eligible:'可迁移',migrated:'已迁移',createdAt:'创建时间',settledAt:'结算时间',expiresAt:'到期时间',remaining:'剩余次数',orderId:'订单 ID',referenceId:'关联 ID',model:'模型',reason:'原因',inputTokens:'输入 Token',outputTokens:'输出 Token',costUnits:'扣除积分',maxCostUnits:'积分上限',durationDays:'订阅天数',quantity:'次数',validDays:'有效天数',policy:'权益规则',unitsPerMillionInputTokens:'每百万输入 Token 费率',unitsPerMillionOutputTokens:'每百万输出 Token 费率',outcome:'处理结果',expectedVersion:'当前版本',expectedRemainingTokens:'预期剩余 Token',usageId:'用量 ID'};
const values:Record<string,Record<string,string>>={kind:{subscription:'订阅',quota:'次数包',permanent:'永久权益',purchase:'商品兑换',recharge:'充值',refund:'退款'},state:{pending_channel:'待付款',completed:'已完成',refunded:'已退款',reserved:'已冻结',uncertain:'待核实',settled:'已结算',released:'已释放'},status:{pending_channel:'待付款',completed:'已完成',refunded:'已退款',reserved:'已冻结',uncertain:'待核实',settled:'已结算',released:'已释放'},type:{adjustment:'调账',purchase:'商品兑换',recharge:'充值',refund:'退款',ai_reserve:'AI 费用冻结',ai_settle:'AI 结算与解冻',legacy_migration:'旧额度迁移',legacy_reconciliation:'旧额度补记',legacy_excess:'旧额度超额结算'},source:{wallet:'钱包积分',quota:'次数包',free:'免费',legacy:'旧额度'},feature:{ai:'阅读 AI 次数', 'ai-context':'阅读长上下文'},outcome:{released:'释放冻结',settled:'结算用量'}};
const numericKeys=new Set(['availableUnits','frozenUnits','deltaUnits','frozenDeltaUnits','balanceUnits','priceUnits','amountMinor','creditUnits','costUnits','maxCostUnits','remaining','version','priceVersion','inputTokens','outputTokens','remainingTokens','reservedTokens']);
const columns=computed(()=>{const keys=Array.from(new Set(rows.value.flatMap(row=>Object.keys(row))));return keys.map(key=>({title:labels[key]||key,dataIndex:key,key,align:numericKeys.has(key)?('right' as const):undefined}));});
const hasRowActions=computed(()=>Boolean(section.value.editor)||['wallets','orders','ai-usage'].includes(active.value));
const filterOptions=computed(()=>{
 if(active.value==='orders')return [{label:'全部状态',value:'all'},{label:'待付款',value:'pending_channel'},{label:'已完成',value:'completed'},{label:'已退款',value:'refunded'}];
 if(active.value==='ai-usage')return [{label:'全部状态',value:'all'},{label:'待核实',value:'uncertain'},{label:'已冻结',value:'reserved'},{label:'已结算',value:'settled'},{label:'已释放',value:'released'}];
 if(['products','recharge-packages','ai-prices'].includes(active.value))return [{label:'全部发布状态',value:'all'},{label:'已发布',value:'published'},{label:'未发布',value:'unpublished'}];
 return [];
});
const filteredRows=computed(()=>{
 if(stateFilter.value==='all')return rows.value;
 if(stateFilter.value==='published'||stateFilter.value==='unpublished')return rows.value.filter(r=>Boolean(r.published)===(stateFilter.value==='published'));
 return rows.value.filter(r=>r.state===stateFilter.value);
});
const display=(value:unknown,key=''):string=>value===null||value===undefined?'—':typeof value==='number'&&(/Units$/.test(key)||key.startsWith('unitsPerMillion'))?formatUnits(value,6):typeof value==='number'&&key==='amountMinor'?formatUnits(value,2):typeof value==='number'&&['createdAt','settledAt','expiresAt'].includes(key)?new Date(value).toLocaleString():typeof value==='boolean'?(value?'是':'否'):typeof value==='object'?JSON.stringify(value):values[key]?.[String(value)]??String(value);
watch([ownerId,model],()=>{preview.value=null;});
const idKeys=new Set(['id','ownerId','orderId','referenceId','usageId']),tagKeys=new Set(['kind','type','state','status','source','feature','outcome','published','revoked']);
const tagTones:Record<string,string>={completed:'success',settled:'success',reserved:'processing',pending_channel:'warning',uncertain:'warning'};
const isTag=(key:string,value:unknown)=>tagKeys.has(key)&&value!==null&&value!==undefined&&value!=='';
const tagColor=(key:string,value:unknown)=>key==='published'?(value?'success':'default'):key==='revoked'?(value?'error':'success'):tagTones[String(value)]||'default';
const tagText=(key:string,value:unknown)=>key==='published'?(value?'已发布':'未发布'):key==='revoked'?(value?'已撤销':'有效'):display(value,key);
const stats=computed(()=>overview.value?[
 {key:'wallets',label:'钱包总数',value:display(overview.value.wallets),note:'已开通计费钱包账号',warn:false},
 {key:'orders',label:'累计订单',value:display(overview.value.orders),note:'充值、兑换与退款订单',warn:false},
 {key:'uncertain',label:'待核实异常用量',value:display(overview.value.uncertain),note:Number(overview.value.uncertain)>0?'点击筛选待核实 AI 用量':'当前无待核实异常',warn:Number(overview.value.uncertain)>0}
]:[]);
async function run(fn:()=>Promise<void>,targetError=error){if(busy.value)return;busy.value=true;targetError.value='';try{await fn();}catch(e){targetError.value=e instanceof Error?e.message:'操作失败';}finally{busy.value=false;}}
async function refreshList(){const query:Record<string,string>={};if(['wallets','ledger','orders','entitlements','ai-usage'].includes(active.value))query.ownerId=ownerId.value;if(cursor.value)query.cursor=cursor.value;const data=await billingGet<any>(section.value.path,query);rows.value=Array.isArray(data)?data:(data.items||[]);nextCursor.value=data.nextCursor||'';}
async function load(){await run(async()=>{overview.value=await billingGet('/overview');await refreshList();});}
async function switchTab(key:string|number,nextFilter='all'){if(busy.value)return;active.value=String(key);stateFilter.value=nextFilter;cursor.value='';rows.value=[];nextCursor.value='';await run(refreshList);}
async function inspectUncertain(){if(busy.value)return;await switchTab('ai-usage','uncertain');}
async function search(){cursor.value='';await run(refreshList);}
async function resetFilters(){ownerId.value='';stateFilter.value='all';cursor.value='';await run(refreshList);}
async function next(){cursor.value=nextCursor.value;await run(refreshList);}
async function loadPreview(){await run(async()=>{preview.value=null;if(!ownerId.value.trim()||!model.value.trim())throw Error('请填写用户 ID 和模型');preview.value=await billingGet('/legacy-preview',{ownerId:ownerId.value,model:model.value});});}
const editing=ref<Editor|null>(null),form=reactive<Record<string,any>>({}),confirming=ref(false);
const pendingRequests=new Map<string,string>();
function formatUnits(value:unknown,places:number){if(value===null||value===undefined||value==='')return '';const n=BigInt(String(value)),sign=n<0n?'-':'',digits=(n<0n?-n:n).toString().padStart(places+1,'0'),fraction=digits.slice(-places).replace(/0+$/,'');return sign+digits.slice(0,-places)+(fraction?'.'+fraction:'');}
function parseUnits(text:string,places:number,signed=false){if(!(signed?/^-?\d+(?:\.\d+)?$/:/^\d+(?:\.\d+)?$/).test(text))throw Error('请输入有效的十进制数');const negative=text.startsWith('-'),parts=(negative?text.slice(1):text).split('.');if((parts[1]||'').length>places)throw Error(`最多支持 ${places} 位小数`);const n=BigInt(parts[0]!)*10n**BigInt(places)+BigInt((parts[1]||'').padEnd(places,'0'));const result=negative?-n:n;if(result>BigInt(Number.MAX_SAFE_INTEGER)||result< -BigInt(Number.MAX_SAFE_INTEGER))throw Error('金额超出安全范围');return Number(result);}
const rechargeCredit=computed(()=>{try{const amount=parseUnits(String(form.amountMinor??'').trim(),2);const units=BigInt(amount)*100000n;if(units>BigInt(Number.MAX_SAFE_INTEGER))return '';return formatUnits(units,6);}catch{return '';}});
function open(editor:Editor,row:Record<string,any>={}){editing.value=editor;modalError.value='';for(const key of Object.keys(form))delete form[key];for(const field of editor.fields){const value=field.key==='expectedVersion'?(row.version??0):row[field.key];form[field.key]=field.type==='boolean'?Boolean(value):field.type==='points'||field.type==='signedPoints'?formatUnits(value,6):field.type==='yuan'?formatUnits(value,2):typeof value==='object'&&value!==null?JSON.stringify(value):String(value??'');}confirming.value=false;}
function openMigration(){if(!preview.value?.eligible)return;const p=preview.value;open(migration,{ownerId:p.ownerId,model:p.model,priceVersion:p.priceVersion,expectedRemainingTokens:p.remainingTokens});}
function payload(){if(!editing.value)throw Error('未选择操作');const result:Record<string,unknown>={};for(const field of editing.value.fields){const value=form[field.key];if(field.type==='credit'){const units=BigInt(Number(result.amountMinor))*100000n;if(units>BigInt(Number.MAX_SAFE_INTEGER))throw Error('到账积分超出安全范围');result.creditUnits=Number(units);continue;}if(field.type==='boolean'){result[field.key]=Boolean(value);continue;}const text=String(value??'').trim();if(!text){if(field.optional)continue;throw Error('请填写'+field.label);}if(field.type==='points'||field.type==='signedPoints'||field.type==='yuan'){try{result[field.key]=parseUnits(text,field.type==='yuan'?2:6,field.type==='signedPoints');}catch(e){throw Error(field.label+'：'+(e instanceof Error?e.message:'金额无效'));}}else if(field.type==='integer'){if(!/^\d+$/.test(text))throw Error(field.label+'必须是整数');const n=Number(text);if(!Number.isSafeInteger(n))throw Error(field.label+'超出安全整数范围');result[field.key]=n;}else result[field.key]=text;}return result;}
function prepare(){if(busy.value||confirming.value)return;try{const data=payload();if(editing.value?.path===product.path&&(data.appId!=='reader'||!((data.feature==='ai'&&data.kind==='quota')||(data.feature==='ai-context'&&data.kind==='subscription'))))throw Error('阅读 AI 次数仅支持次数包；长上下文仅支持订阅');confirming.value=true;modalError.value='';}catch(e){modalError.value=e instanceof Error?e.message:'请检查输入';}}
async function submit(){if(!editing.value||!confirming.value)return;await run(async()=>{const data=payload();const signature=editing.value!.path+'\n'+JSON.stringify(data);let requestId=pendingRequests.get(signature);if(!requestId){requestId=crypto.randomUUID();pendingRequests.set(signature,requestId);}await billingPost(editing.value!.path,{...data,requestId});pendingRequests.delete(signature);confirming.value=false;editing.value=null;modalError.value='';preview.value=null;message.success('操作已提交');error.value='';try{overview.value=await billingGet('/overview');await refreshList();}catch(e){error.value='操作已提交，但刷新失败，请点击刷新重试'+(e instanceof Error?'：'+e.message:'');}},modalError);}
onMounted(load);
</script>
<template>
 <Page title="积分与计费" description="管理钱包、商品版本、订单与异常用量。">
  <Alert v-if="error" :message="error" type="error" show-icon class="mb-4" />
 <div class="space-y-4">
  <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
   <component :is="stat.key==='uncertain'?'button':'div'" v-for="stat in stats" :key="stat.key" :type="stat.key==='uncertain'?'button':undefined" class="bg-card rounded-lg border p-4 text-left transition-colors" :class="[stat.warn?'border-amber-500/50 bg-amber-500/5 hover:border-amber-500':'',stat.key==='uncertain'?'cursor-pointer hover:border-primary':'']" @click="stat.key==='uncertain'&&inspectUncertain()">
    <div class="flex items-center justify-between gap-2">
     <span class="text-sm text-muted-foreground">{{stat.label}}</span>
     <Tag v-if="stat.warn" color="warning">需核实</Tag>
    </div>
    <div class="mt-1 font-mono text-2xl font-semibold tabular-nums" :class="stat.warn?'text-amber-600 dark:text-amber-400':''">{{stat.value}}</div>
    <div class="mt-1 text-xs text-muted-foreground">{{stat.note}}</div>
   </component>
  </div>
  <div class="bg-card rounded-lg p-6">
   <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
    <div class="flex flex-wrap items-center gap-2">
     <Input v-model:value="ownerId" aria-label="用户 ID" placeholder="用户 ID（支持精确查询）" class="!w-64" allow-clear :disabled="busy" @press-enter="search" />
     <Select v-if="filterOptions.length" v-model:value="stateFilter" aria-label="状态筛选" :options="filterOptions" :disabled="busy" class="w-36" />
     <Button type="primary" :disabled="busy" @click="search">查询</Button>
     <Button :disabled="busy" @click="resetFilters">重置</Button>
    </div>
    <div class="flex flex-wrap items-center gap-2">
     <Button :loading="busy" @click="load">刷新</Button>
     <Button :disabled="busy" @click="open(adjustment,{ownerId})">调账 / 补偿</Button>
     <Button :disabled="busy" @click="open(refund)">申请站内退款</Button>
     <Button :disabled="busy" @click="open(resolution)">核实 AI 用量</Button>
    </div>
   </div>
   <Tabs :active-key="active" @change="switchTab"><TabPane v-for="item in sections" :key="item.key" :tab="item.label" :disabled="busy" /></Tabs>
   <div v-if="section.editor || filterOptions.length" class="mb-4 flex flex-wrap items-center justify-between gap-3">
    <div><Button v-if="section.editor" type="primary" :disabled="busy" @click="open(section.editor)">新建{{section.editor.title}}</Button></div>
    <span v-if="stateFilter!=='all'" class="text-xs text-muted-foreground">当前页筛选结果：{{filteredRows.length}} / {{rows.length}} 条</span>
   </div>
   <Table size="middle" :data-source="filteredRows" :columns="[...columns,...(hasRowActions?[{title:'操作',key:'actions',fixed:'right' as const,width:120}]:[])]" :row-key="(row:Record<string,any>,index?:number)=>String(row.id??row.ownerId??index??'')+'-'+String(row.version??'')" :loading="busy" :pagination="{pageSize:20,showSizeChanger:false}" :scroll="{x:'max-content'}">
    <template #bodyCell="{column,record,text}">
     <template v-if="column.key==='actions'">
      <Button v-if="section.editor" size="small" :disabled="busy" @click="open(section.editor,record)">编辑新版本</Button>
      <Button v-else-if="active==='wallets'" size="small" :disabled="busy" @click="open(adjustment,{ownerId:record.ownerId})">调账</Button>
      <Button v-else-if="active==='orders'&&record.kind==='purchase'&&record.state==='completed'" size="small" :disabled="busy" @click="open(refund,{orderId:record.id})">退款</Button>
      <Button v-else-if="active==='ai-usage'&&record.state==='uncertain'" size="small" type="primary" ghost :disabled="busy" @click="open(resolution,{usageId:record.id,outcome:'released',inputTokens:record.inputTokens??0,outputTokens:record.outputTokens??0})">核实</Button>
      <span v-else class="text-muted-foreground">—</span>
     </template>
     <Tag v-else-if="isTag(String(column.key),text)" :color="tagColor(String(column.key),text)">{{tagText(String(column.key),text)}}</Tag>
     <Typography.Text v-else-if="idKeys.has(String(column.key))&&text" class="font-mono text-xs" :copyable="{text:String(text)}" :ellipsis="{tooltip:String(text)}" style="display:block;width:150px">{{text}}</Typography.Text>
     <span v-else-if="numericKeys.has(String(column.key))" class="font-mono tabular-nums">{{display(text,String(column.key))}}</span>
     <span v-else>{{display(text,String(column.key))}}</span>
    </template>
   </Table>
   <div class="mt-3 flex items-center justify-end gap-3"><Button v-if="cursor" :disabled="busy" @click="search">返回首页</Button><Button v-if="nextCursor" :disabled="busy" @click="next">下一页</Button></div>
  </div>
  <div class="bg-card rounded-lg p-6">
   <div class="mb-3 flex flex-wrap items-start justify-between gap-2">
    <div><h2 class="text-base font-semibold">旧 Token 额度迁移</h2><p class="mt-1 text-sm text-muted-foreground">请先输入上方「用户 ID」与下方「模型」执行预览；冻结额度需核实后补记，数据变化时须重新预览。</p></div>
   </div>
   <div class="flex flex-wrap items-center gap-3">
    <Input v-model:value="model" aria-label="迁移模型" placeholder="例如：gpt-4o-mini" class="!w-64" allow-clear :disabled="busy" @press-enter="loadPreview" />
    <Button :loading="busy" @click="loadPreview">预览迁移</Button>
    <Button v-if="preview" type="primary" :disabled="busy||!preview.eligible" @click="openMigration">{{preview.migrated?'执行补记':'执行迁移'}}</Button>
   </div>
   <div v-if="preview" class="mt-4 rounded-lg border p-4">
    <div class="mb-3 flex flex-wrap items-center gap-2">
     <Tag :color="preview.eligible?'success':'default'">{{preview.eligible?'可迁移':'不可迁移'}}</Tag>
     <Tag :color="preview.migrated?'processing':'default'">{{preview.migrated?'已迁移（可补记）':'未迁移'}}</Tag>
     <span v-if="preview.reservedTokens>0" class="text-xs text-amber-600 dark:text-amber-400">存在 {{display(preview.reservedTokens,'reservedTokens')}} 冻结 Token，核实结算后可执行补记</span>
    </div>
    <dl class="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
     <div v-for="(value,key) in preview" :key="key" class="flex items-baseline justify-between gap-2 border-b border-dashed pb-1">
      <dt class="text-muted-foreground">{{labels[String(key)]||key}}</dt>
      <dd class="m-0 font-mono font-medium tabular-nums">{{display(value,String(key))}}</dd>
     </div>
    </dl>
   </div>
  </div>
 </div>
 <Modal :open="!!editing" :title="editing?.title" ok-text="继续" cancel-text="取消" width="640px" :confirm-loading="busy" :ok-button-props="{disabled:confirming}" :mask-closable="false" @ok="prepare" @cancel="!busy&&!confirming&&(editing=null,modalError='')">
  <Alert v-if="modalError" :message="modalError" type="error" show-icon class="mb-4" />
  <p v-if="editing?.hint" class="mb-4 text-sm text-muted-foreground">{{editing.hint}}</p>
  <div class="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
   <div v-for="field in editing?.fields" :key="field.key" :class="field.span==='full'||field.type==='textarea'?'sm:col-span-2':''">
    <label :for="'billing-'+field.key" class="mb-1 block text-sm font-medium">{{field.label}}{{field.optional?'（可选）':''}}</label>
    <Switch v-if="field.type==='boolean'" :id="'billing-'+field.key" v-model:checked="form[field.key]" :disabled="busy||confirming" :aria-label="field.label" />
    <Select v-else-if="field.type==='select'" :id="'billing-'+field.key" v-model:value="form[field.key]" :options="field.options?.map(value=>({label:display(value,field.key),value}))" :disabled="busy||confirming" class="w-full" />
    <Input.TextArea v-else-if="field.type==='textarea'" :id="'billing-'+field.key" v-model:value="form[field.key]" :disabled="busy||confirming" :rows="3" />
    <Input v-else-if="field.type==='credit'" :id="'billing-'+field.key" :value="rechargeCredit||'—'" readonly class="font-mono tabular-nums" />
    <Input v-else :id="'billing-'+field.key" v-model:value="form[field.key]" :disabled="busy||confirming" />
    <p v-if="field.hint" class="mt-1 text-xs text-muted-foreground">{{field.hint}}</p>
   </div>
  </div>
 </Modal>
 <Modal :open="confirming" title="确认执行操作？" ok-text="确认执行" cancel-text="返回修改" :confirm-loading="busy" :mask-closable="false" @ok="submit" @cancel="!busy&&(confirming=false,modalError='')">
  <Alert v-if="modalError" :message="modalError" type="error" show-icon class="mb-4" />
  <p class="mb-3 text-sm text-muted-foreground">提交后将立即写入计费账本或发布新版本，请核对以下参数：</p>
  <dl class="space-y-2 rounded-lg border p-3 text-sm">
   <div v-for="field in editing?.fields" :key="field.key" class="grid grid-cols-[140px_1fr] items-baseline gap-2 border-b border-dashed pb-1.5 last:border-b-0 last:pb-0">
    <dt class="text-muted-foreground">{{field.label}}</dt>
    <dd class="m-0 break-all font-mono font-medium tabular-nums">{{field.type==='credit'?(rechargeCredit||'—'):display(form[field.key],field.key)}}</dd>
   </div>
  </dl>
 </Modal>
</Page>
</template>
