const replaceOnce=(source,before,after)=>{if(source.split(before).length!==2)throw Error('Native desktop reset boundary changed');return source.replace(before,after)}
export function sameDesktopContent(a,b){
 const ordered=v=>Array.isArray(v)?v.map(ordered):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,ordered(v[k])])):v
 return JSON.stringify(ordered(a))===JSON.stringify(ordered(b))
}
export function resetSessionModule(source){
 source=replaceOnce(source,'desktopSnapshot, saveDesktop, replaceDesktop, appsRequest }),','desktopSnapshot, saveDesktop, replaceDesktop, resetDesktop, appsRequest }),')
 source=replaceOnce(source,'JSON.stringify(json.data.desktop) === JSON.stringify(localDocument())','__ddliSameDesktop(json.data.desktop,localDocument())')
 source=replaceOnce(source,'JSON.stringify(json.data.desktop) === JSON.stringify(next)','__ddliSameDesktop(json.data.desktop,next)')
 source=replaceOnce(source,'JSON.stringify(json.data.desktop) === JSON.stringify(before.desktop)','__ddliSameDesktop(json.data.desktop,before.desktop)')
 const helper=`const __ddliSameDesktop=(${sameDesktopContent.toString()});
  async function resetDesktop(selection, expected) {
    const fail=message=>({ok:false,message})
    if(!['icon','base'].includes(selection.kind)||!/^[1-9]\\d{0,17}$/.test(selection.templateVersion)||!/^[a-f0-9]{64}$/.test(selection.templateContentHash))return fail('重置预览版本无效')
    if(!matchesDesktop(expected))return fail('预览期间账号或桌面已有变化，请重新预览')
    if(!state.authenticated){
      // Guest reset is local only, but the confirmed union mapping remains
      // pinned alongside the selected icons across future publications.
      const r=await fetch('/catalog/desktop-template?templateVersion='+selection.templateVersion,{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(10000)}),j=await r.json(),t=j.data
      if(!r.ok||j.code!==200||t?.contentHash!==selection.templateContentHash||t.version!==selection.templateVersion)return fail('已确认模板暂未校验完成，游客桌面保持不变')
      const key='dtab:guestTemplateSelection:v1',previous=localStorage.getItem(key)
      let saved={};try{saved=JSON.parse(previous||'{}')}catch{}
      if(!saved||typeof saved!=='object'||Array.isArray(saved))saved={}
      const next={...saved,...(selection.kind==='icon'?{navVersion:t.version,navHash:t.contentHash,unionConfig:t.unionConfig}:{baseVersion:t.version,baseHash:t.contentHash,unionConfig:saved.unionConfig||window.__DDLI_DESKTOP_UNION__||[]})}
      nativeSetItem.call(localStorage,key,JSON.stringify(next))
      try{
        const result=await replaceDesktop(selection.kind==='icon'?{navConfig:t.navConfig}:{baseConfig:t.baseConfig},expected)
        if(!result.ok){if(previous===null)localStorage.removeItem(key);else nativeSetItem.call(localStorage,key,previous)}
        return result
      }catch(e){if(previous===null)localStorage.removeItem(key);else nativeSetItem.call(localStorage,key,previous);throw e}
    }
    if(!await saveDesktop(expected))return fail('桌面保存或版本暂未确认，未执行重置；请刷新校验后重试')
    const before=desktopSnapshot(),intent={expectedRevision:state.revision,requestId:crypto.randomUUID(),...selection}
    const sameReceipt=data=>{const r=data?.desktop?.lastDesktopReset;return r&&['requestId','expectedRevision','kind','templateVersion','templateContentHash'].every(k=>r[k]===intent[k])}
    state.saving=true;clearTimeout(state.timer)
    try{
      await nativeUserInfo()
      if(!matchesDesktop(before))return fail('账号或桌面已有变化，未执行重置')
      let data
      try{
        const response=await call('/desktop/reset',{method:'POST',csrf:state.csrf,body:intent}),json=await response.json()
        if([401,403,409].includes(response.status)){state.blocked=true;return fail('账号或云端版本已有变化，未覆盖桌面；请刷新重新预览')}
        if(!response.ok||json.code!==200||!sameReceipt(json.data))throw Error('Reset response not confirmed')
        data=json.data
      }catch{
        // Do not repeat the reset POST. A real readback distinguishes a lost
        // successful response, an uncommitted write, and an uncertain state.
        try{
          await nativeUserInfo();const response=await call('/desktop'),json=await response.json()
          if(!response.ok||json.code!==200)throw Error('Reset readback unavailable')
          data=json.data
          if(!sameReceipt(data)){
            if(data.revision===before.revision)return fail('重置尚未提交，原有桌面保持不变；可重新预览后重试')
            throw Error('Reset state differs')
          }
        }catch{state.blocked=true;return fail('重置保存状态待确认，本地未替换；刷新只校验云端，不会自动重复重置')}
      }
      await nativeUserInfo()
      if(!matchesDesktop(before)||!sameReceipt(data)||data.revision!==intent.expectedRevision+1||!Array.isArray(data.desktop.navConfig)||!data.desktop.baseConfig){state.blocked=true;return fail('重置已提交但后续版本或账号有变化，请刷新校验；未覆盖本地内容')}
      try{nativeSetItem.call(localStorage,'navConfig',JSON.stringify(data.desktop.navConfig));nativeSetItem.call(localStorage,'baseConfig',JSON.stringify(data.desktop.baseConfig))}
      catch{state.blocked=true;return fail('云端重置已确认，本地缓存待刷新；历史节点保留')}
      state.desktop=data.desktop;state.revision=data.revision;state.pendingDesktop=null;state.dirty=false
      try{sessionStorage.setItem(REVISION_KEY,state.user.userId+':'+data.revision)}catch{}
      return {ok:true}
    }finally{state.saving=false}
  }
`
 return replaceOnce(source,'  function markDirty() {',helper+'\n  function markDirty() {')
}
export function resetBackupModule(source,origin){
 source=replaceOnce(source,"if (location.hostname !== '127.0.0.1' || location.port !== '18086' || !window.__DTAB_STORAGE_INFO__) return",'if (location.origin !== '+JSON.stringify(origin)+' || !window.__DTAB_STORAGE_INFO__) return')
 const start=source.indexOf('  async function reset(kind) {'),end=source.indexOf('  async function sync(kind) {',start)
 if(start<0||end<=start||source.indexOf('  async function reset(kind) {',start+1)!==-1)throw Error('Native backup reset scope changed')
 const helper=`  async function reset(kind) {
    return run(async()=>{
      if(!['icon','base'].includes(kind))throw Error('未知重置操作')
      const before=snapshot()
      const response=await fetch('/catalog/desktop-template',{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)}),json=await response.json(),t=json.data
      if(!response.ok||json.code!==200||!/^[1-9]\\d{0,17}$/.test(t?.version)||!/^[a-f0-9]{64}$/.test(t.contentHash))throw Error('发布模板暂未读取完成，原有桌面保持不变')
      if(!same(before))throw Error('读取模板期间账号或桌面已有变化')
      const scope=kind==='icon'?'只替换图标分组和对应链接映射，设置保持不变':'只替换桌面设置，图标分组保持不变'
      if(!await confirm('采用已发布模板版本 '+t.version+'。'+scope+'。便签、待办、账号和会话保持不变；取消不会改变数据。',kind==='icon'?'重置图标预览':'重置设置预览','确认重置'))return false
      if(!same(before))throw Error('确认期间账号或桌面已有变化，请重新预览')
      const loading=(await ui()).ai.service({lock:true,text:'校验并保存已确认模板',background:'rgba(0, 0, 0, 0.7)'})
      try{
        await checkpoint(before)
        const result=await window.__DTAB_SESSION_UI__.resetDesktop({kind,templateVersion:t.version,templateContentHash:t.contentHash},before)
        if(!result.ok)throw Error(result.message)
        ;(await ui()).j.success('重置已确认，正在刷新原生界面');location.reload();return true
      }finally{loading.close()}
    })
  }
`
 return source.slice(0,start)+helper+source.slice(end)
}
