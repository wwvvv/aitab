import {identityGuard} from './identity-guard.mjs';

const points=value=>{
 if(!Number.isSafeInteger(value))return '-';
 const n=BigInt(value), sign=n<0n?'-':'', absolute=n<0n?-n:n;
 const fraction=(absolute%1000000n).toString().padStart(6,'0').replace(/0+$/,'');
 return sign+(absolute/1000000n).toString()+(fraction?'.'+fraction:'');
};
const date=value=>value?new Date(value).toLocaleString():'-';
const labels={subscription:'订阅',quota:'次数包',permanent:'永久权益',purchase:'权益兑换',recharge:'充值',refund:'退款',refunded:'已退款',completed:'已完成',pending_channel:'待付款',pending:'处理中',reserved:'已冻结',settled:'已结算',released:'已释放',uncertain:'待核实',failed:'失败',cancelled:'已取消',adjustment:'调账 / 补偿',legacy_migration:'旧额度迁移',legacy_reconciliation:'旧额度补记',legacy_excess:'旧额度超额结算',ai_reserve:'AI 费用冻结',ai_settle:'AI 结算与解冻',points:'积分'};
const label=value=>labels[value]||'其他状态';
const entitlementStatus=item=>{if(!item.expiresAt)return '';const left=item.expiresAt-Date.now();return left<=0?'已到期':left<=7*86400000?'即将到期（7 天内）':'有效';};
const feature=item=>item.appId==='reader'&&item.feature==='ai'?'AI 请求次数':item.appId==='reader'&&item.feature==='ai-context'?'AI 长上下文（32→64 条消息）':item.feature;
const app=value=>value==='reader'?'阅读器':value;
const usagePath=kind=>kind==='usage'?'ai-usage':kind;
const usageCharge=item=>item.source==='quota'?(item.state==='settled'?'实扣 1 次':item.state==='released'?'已释放 1 次':'冻结 1 次'):item.source==='wallet'?(item.costUnits==null?'尚未结算':'实扣 '+points(item.costUnits)+' 积分'):'';

async function session(identity){
 const response=await fetch('/dtab/auth/session',{credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'X-Dtab-Client':'newtab-v1'}});
 const body=await response.json();
 if(!response.ok||body.code!==200||!body.data?.authenticated||typeof body.data.csrfToken!=='string'||!body.data.csrfToken)throw Error('登录状态已变化，请重新登录');
 identityGuard.check(body.data.user);
 if(body.data.user?.userId!==identity)throw Error('账号已切换，请重新打开个人信息');
 return body.data;
}
async function request(identity,path,body){
 const current=await session(identity);
 const headers={'X-Dtab-Client':'newtab-v1','X-Dtab-CSRF':current.csrfToken};
 if(body)headers['Content-Type']='application/json';
 const response=await fetch('/dtab/billing/'+path,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',redirect:'error',headers,body:body?JSON.stringify(body):undefined});
 const payload=await response.json();
 if(!response.ok||payload.code!==200)throw Error(payload.msg||'钱包操作失败，请重试');
 const after=await session(identity);if(after.csrfToken!==current.csrfToken)throw Error('登录状态已变化，请重新打开个人信息');
 return payload.data;
}

export function createWalletComponent(h){
 return {
  props:{identity:String},
 data(){return {wallet:null,packages:[],enabled:false,entitlements:[],orders:[],ledger:[],usage:[],ordersCursor:null,ledgerCursor:null,usageCursor:null,expanded:{},busy:false,loading:true,error:'',notice:'',generation:0,accountGeneration:0,operation:0,pending:{},confirmingPack:null,usageFilter:'all'}},
 mounted(){this.refresh();window.addEventListener('focus',this.refresh);window.addEventListener('ddli-ai-usage-changed',this.refresh);window.addEventListener('ddli-billing-changed',this.refresh);window.addEventListener('message',this.message)},
 beforeUnmount(){this.generation++;this.accountGeneration++;this.operation++;window.removeEventListener('focus',this.refresh);window.removeEventListener('ddli-ai-usage-changed',this.refresh);window.removeEventListener('ddli-billing-changed',this.refresh);window.removeEventListener('message',this.message)},
 watch:{identity(){this.generation++;this.accountGeneration++;this.operation++;this.busy=false;this.notice='';this.wallet=null;this.packages=[];this.entitlements=[];this.orders=[];this.ledger=[];this.usage=[];this.ordersCursor=null;this.ledgerCursor=null;this.usageCursor=null;this.pending={};this.confirmingPack=null;this.usageFilter='all';this.refresh()}},
  methods:{
   message(event){if(event.origin===window.location.origin&&event.data?.type==='ddli:ai-usage-changed'&&Array.from(document.querySelectorAll('iframe')).some(frame=>frame.contentWindow===event.source))this.refresh()},
   async refresh(){
    const generation=++this.generation, identity=this.identity;this.loading=true;this.error='';
    try{
     const [wallet,packages,rights,orders,ledger,usage]=await Promise.all(['wallet','recharge-packages','entitlements','orders?limit=20','ledger?limit=20','ai-usage?limit=20'].map(path=>request(identity,path)));
     if(generation!==this.generation)return;
     this.wallet=wallet;this.packages=packages.items;this.enabled=packages.enabled;this.entitlements=rights.items;this.orders=orders.items;this.ordersCursor=orders.nextCursor;this.ledger=ledger.items;this.ledgerCursor=ledger.nextCursor;this.usage=usage.items;this.usageCursor=usage.nextCursor;
    }catch(error){if(generation===this.generation){this.wallet=null;this.packages=[];this.entitlements=[];this.orders=[];this.ledger=[];this.usage=[];this.ordersCursor=null;this.ledgerCursor=null;this.usageCursor=null;this.error=error.message||'钱包读取失败'}}
    finally{if(generation===this.generation)this.loading=false}
   },
   async more(kind){
    if(this.busy)return;const cursor=this[kind+'Cursor'];if(!cursor)return;
    const generation=this.generation,operation=++this.operation;this.busy=true;this.error='';
    try{const result=await request(this.identity,usagePath(kind)+'?limit=20&cursor='+encodeURIComponent(cursor));if(generation!==this.generation||operation!==this.operation)return;this[kind].push(...result.items);this[kind+'Cursor']=result.nextCursor}
    catch(error){if(generation===this.generation&&operation===this.operation)this.error=error.message||'读取失败'}finally{if(operation===this.operation)this.busy=false}
   },
  requestRecharge(item){if(this.busy||!this.enabled)return;this.confirmingPack=item.id+':'+item.version;this.error='';this.notice=''},
  cancelRecharge(){if(!this.busy)this.confirmingPack=null},
  async recharge(item){
   if(this.busy)return;
   const accountGeneration=this.accountGeneration,operation=++this.operation,key=item.id+':'+item.version;this.busy=true;this.error='';this.notice='';
   const requestId=this.pending[key]||(this.pending[key]=crypto.randomUUID());
   try{const order=await request(this.identity,'recharge-orders',{requestId,packageId:item.id,version:item.version});if(accountGeneration!==this.accountGeneration||operation!==this.operation)return;delete this.pending[key];this.confirmingPack=null;this.notice='订单已创建：'+label(order.state)+'，未付款。';await this.refresh()}
   catch(error){if(accountGeneration===this.accountGeneration&&operation===this.operation)this.error=error.message||'创建订单失败，请重试'}finally{if(operation===this.operation)this.busy=false}
  },
 },
 render(){
   const button=(text,action,disabled=false,extra='')=>h('button',{type:'button',class:'ddli-settings-action'+extra,disabled:this.busy||disabled,onClick:action},text);
   const section=(title,children,tools)=>h('section',{class:'setting-panel ddli-settings-card'},[h('div',{class:'ddli-wallet-head'},[h('h3',{class:'ddli-settings-card-title'},title),tools||null]),...children]);
   const empty=text=>h('p',{class:'ddli-settings-card-desc ddli-wallet-empty'},text);
   const badge=(text,tone)=>text?h('span',{class:'ddli-wallet-badge ddli-wallet-'+tone},text):null;
   const stateTone=value=>({completed:'ok',settled:'ok',reserved:'info',pending:'info',pending_channel:'warn',uncertain:'warn',failed:'bad'}[value]||'muted');
   const entry=(item,title,badges,amount,amountTone,meta)=>h('li',{key:item.id,class:'ddli-wallet-item'},[
    h('div',{class:'ddli-wallet-main'},[h('span',{class:'ddli-wallet-title'},title),...badges]),
    amount?h('span',{class:'ddli-wallet-amount ddli-wallet-'+amountTone},amount):null,
    h('p',{class:'ddli-wallet-meta'},[meta.filter(Boolean).join(' · '),item.id?h('span',{class:'ddli-wallet-id',title:item.id},'#'+String(item.id).slice(0,8)):null])
   ]);
   const list=(kind,render,emptyText,moreText,sourceItems)=>{
    const items=sourceItems||this[kind];if(!items.length)return [empty(emptyText)];
    const open=!!this.expanded[kind],cursor=this[kind+'Cursor'];
    return [h('ul',{class:'ddli-wallet-list'},(open?items:items.slice(0,5)).map(render)),
     items.length>5?button(open?'收起':'展开全部（'+items.length+'）',()=>{this.expanded[kind]=!open},false,' ddli-settings-action-sm'):null,
     cursor?button(moreText,()=>this.more(kind),false,' ddli-settings-action-sm'):null];
   };
   const signed=value=>(value>0?'+':'')+points(value);
   const yuan=minor=>'¥'+Math.trunc(minor/100)+'.'+String(minor%100).padStart(2,'0');
   const packages=this.packages.filter(item=>item.published);
   const selectedPack=packages.find(item=>item.id+':'+item.version===this.confirmingPack)||null;
   const expiringCount=this.entitlements.filter(item=>entitlementStatus(item)==='即将到期（7 天内）').length;
   const usageTabs=[['all','全部'],['uncertain','待核实'],['settled','已结算'],['reserved','已冻结'],['released','已释放']];
   const filteredUsage=this.usageFilter==='all'?this.usage:this.usage.filter(item=>item.state===this.usageFilter);
   return h('div',{class:'ddli-wallet','aria-busy':this.loading||this.busy},[
    section('积分钱包',[
     this.loading?h('p',{role:'status',class:'ddli-settings-card-desc'},'正在读取钱包…'):null,
     this.error?h('p',{role:'alert',class:'ddli-wallet-alert ddli-wallet-bad'},this.error):null,
     this.notice?h('p',{role:'status',class:'ddli-wallet-alert ddli-wallet-ok'},this.notice):null,
     this.wallet?h('div',{class:'ddli-wallet-balance',role:'group','aria-label':'可用 '+points(this.wallet.availableUnits)+' 积分；冻结 '+points(this.wallet.frozenUnits)+' 积分。'},[
      h('div',null,[h('span',{class:'ddli-wallet-label'},'可用积分'),h('strong',{class:'ddli-wallet-figure'},points(this.wallet.availableUnits))]),
      h('div',null,[h('span',{class:'ddli-wallet-label'},'冻结'),h('span',{class:'ddli-wallet-frozen'},points(this.wallet.frozenUnits))])
     ]):null,
     h('h4',{class:'ddli-wallet-subtitle'},'充值套餐'),
     this.enabled?null:empty('暂未开放充值。'),
     packages.length?h('div',{class:'ddli-wallet-packs'},packages.map(item=>{
      const key=item.id+':'+item.version,selected=this.confirmingPack===key;
      return h('div',{key,class:'ddli-wallet-pack'+(selected?' is-selected':'')},[
       h('strong',{class:'ddli-wallet-pack-name'},item.name),
       h('span',{class:'ddli-wallet-pack-credit'},points(item.creditUnits)+' 积分'),
       h('span',{class:'ddli-settings-card-desc ddli-wallet-pack-price'},yuan(item.amountMinor)),
       button(selected?'已选套餐':'创建充值订单',()=>this.requestRecharge(item),!this.enabled,' ddli-settings-action-sm'+(selected?' ddli-settings-primary':''))
      ]);
     })):this.enabled?empty('暂无已发布充值套餐'):null,
     selectedPack?h('div',{class:'ddli-wallet-confirm',role:'group','aria-label':'确认创建充值订单 '+selectedPack.name},[
      h('div',{class:'ddli-wallet-confirm-copy'},[
       h('strong',null,'确认创建订单：'+selectedPack.name+'（'+points(selectedPack.creditUnits)+' 积分 · '+yuan(selectedPack.amountMinor)+'）'),
       h('p',{class:'ddli-settings-card-desc'},'订单创建后处于待付款状态，未付款不会到账。')
      ]),
      h('div',{class:'ddli-settings-actions'},[
       button(this.busy?'创建中…':'确认创建订单',()=>this.recharge(selectedPack),false,' ddli-settings-action-sm ddli-settings-primary'),
       button('取消',this.cancelRecharge,false,' ddli-settings-action-sm')
      ])
     ]):null
    ],button('刷新',this.refresh,false,' ddli-settings-action-sm')),
    section('我的权益',[
     expiringCount?h('p',{role:'status',class:'ddli-wallet-alert ddli-wallet-warn'},'有 '+expiringCount+' 项权益将在 7 天内到期，到期后已有数据仍可读取和导出。'):h('p',{class:'ddli-settings-card-desc'},'到期后已有数据仍可读取和导出。'),
     ...list('entitlements',item=>{
      const status=entitlementStatus(item);
      return entry(item,feature(item),[badge(label(item.kind),'muted'),badge(status,status==='有效'?'ok':status==='已到期'?'bad':'warn')],item.remaining!=null?'剩余 '+item.remaining+' 次':'','muted',[app(item.appId),item.expiresAt?'到期 '+date(item.expiresAt):'']);
     },'暂无权益')
    ]),
    section('购买与使用记录',list('orders',item=>entry(item,item.name||label(item.kind),[badge(label(item.state),stateTone(item.state))],item.priceUnits!=null?points(item.priceUnits)+' 积分':'','muted',[date(item.createdAt)]),'暂无订单','加载更多订单')),
    section('AI 消费明细',[
     this.usage.length?h('div',{class:'ddli-wallet-filters',role:'group','aria-label':'按状态筛选 AI 消费明细'},usageTabs.map(([key,text])=>{
      const count=key==='all'?this.usage.length:this.usage.filter(item=>item.state===key).length;
      if(key!=='all'&&count===0&&this.usageFilter!==key)return null;
      return h('button',{key,type:'button',class:'ddli-wallet-filter'+(this.usageFilter===key?' is-active':''),'aria-pressed':this.usageFilter===key,disabled:this.busy,onClick:()=>{this.usageFilter=key}},text+' ('+count+')');
     })):null,
     ...(this.usage.length&&!filteredUsage.length?[empty('当前筛选条件下暂无 AI 消费记录'),button('查看全部',()=>{this.usageFilter='all'},false,' ddli-settings-action-sm'),this.usageCursor?button('加载更多 AI 消费记录',()=>this.more('usage'),false,' ddli-settings-action-sm'):null]:list('usage',item=>entry(item,item.model||'AI 请求',[badge(label(item.state),stateTone(item.state))],usageCharge(item),'muted',[date(item.createdAt),app(item.appId),item.inputTokens!=null?'输入 '+item.inputTokens+' token':'',item.outputTokens!=null?'输出 '+item.outputTokens+' token':'',item.priceVersion!=null?'价格版本 '+item.priceVersion:'']),'暂无 AI 消费记录','加载更多 AI 消费记录',filteredUsage))
    ]),
    section('积分流水',list('ledger',item=>entry(item,label(item.type),[],signed(item.deltaUnits)+' 积分',item.deltaUnits>0?'ok':item.deltaUnits<0?'bad':'muted',[date(item.createdAt),'余额 '+points(item.balanceUnits),item.frozenDeltaUnits?'冻结变化 '+signed(item.frozenDeltaUnits):'',app(item.appId),item.reason]),'暂无流水','加载更多流水'))
   ]);
  },
 };
}
