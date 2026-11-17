import { shallowRef, watch } from 'vue'
import { ddliClient, ddliIdentity, identityChanged, isDDLI } from './session'
import type { AiMessage } from '../services/ai'
import { t } from '../i18n'

export interface DDLIWallet { availableUnits: number; frozenUnits: number; scale: number }
export interface DDLIStatus { enabled: boolean; wallet: DDLIWallet; price: { version: number; unitsPerMillionInputTokens: number; unitsPerMillionOutputTokens: number; maxCostUnits: number } | null; reason?: string }
export const ddliAiStatus = shallowRef<DDLIStatus | null>(null)
export const ddliAiLoading = shallowRef(false)

let generation = 0
let conversation = isDDLI() ? crypto.randomUUID() : ''
let statusRequest = 0
const active = new Set<AbortController>()

function invalidate() {
  generation++
  statusRequest++
  conversation = crypto.randomUUID()
  ddliAiStatus.value = null
  ddliAiLoading.value = false
  for (const controller of active) controller.abort()
  active.clear()
}
function current(scope: string, version: number) {
  return generation === version && !ddliClient.invalid && ddliIdentity.value?.scope === scope
}

export async function loadDDLIStatus() {
  if (!isDDLI()) return
  const version = generation
  const request = ++statusRequest
  const scope = ddliIdentity.value?.scope
  if (!scope || !ddliIdentity.value?.user) { ddliAiStatus.value = null; return }
  ddliAiLoading.value = true
  try {
    const identity = await ddliClient.session()
    if (!identity.user || !current(scope, version) || !ddliClient.csrfToken) return
    const response = await fetch('/ddli-ai/v1/status', {
      credentials: 'same-origin', cache: 'no-store', redirect: 'error',
      headers: { 'X-Dtab-Client': 'newtab-v1', 'X-Dtab-CSRF': ddliClient.csrfToken, 'X-DDLI-Component': 'reader', 'X-DDLI-Conversation-Id': conversation },
    })
    const json = await response.json()
    if (!current(scope, version) || request !== statusRequest) return
    ddliAiStatus.value = response.ok && json.code === 200 && typeof json.data?.enabled === 'boolean' ? json.data : null
  } catch {
    if (current(scope, version) && request === statusRequest) ddliAiStatus.value = null
  } finally {
    if (current(scope, version) && request === statusRequest) ddliAiLoading.value = false
  }
}

if (isDDLI()) {
  watch(() => ddliIdentity.value?.scope, () => { invalidate(); void loadDDLIStatus() }, { immediate: true, flush: 'sync' })
  window.addEventListener('ddli-lightread-identity-changed', invalidate)
}

export async function openDDLIChat(messages: AiMessage[], signal?: AbortSignal) {
  const scope = ddliIdentity.value?.scope
  const version = generation
  await loadDDLIStatus()
  if (ddliAiStatus.value?.reason === 'AI_NOT_CONFIGURED') throw new Error(t('ddli.aiNotConfigured'))
  if (!scope || !ddliIdentity.value?.user || !ddliAiStatus.value?.enabled) throw new Error(t('ddli.aiUnavailable'))
  const price = ddliAiStatus.value.price
  if (!price) throw new Error('AI 费率尚未配置')
  const inputLimit = new TextEncoder().encode(JSON.stringify(messages)).length + 2048
  const estimate = Number((BigInt(inputLimit) * BigInt(price.unitsPerMillionInputTokens) + 2048n * BigInt(price.unitsPerMillionOutputTokens) + 999999n) / 1000000n)
  if (!Number.isSafeInteger(estimate) || estimate > price.maxCostUnits) throw new Error('本次请求超过单次消费上限，请缩短内容')
  const points = (units: number) => (units / 1000000).toLocaleString(undefined, { maximumFractionDigits: 6 })
  if (!window.confirm(`本次最多 ${points(estimate)} 积分，按用量结算；有次数包则扣1次。\n每百万 Token 输入/输出：${points(price.unitsPerMillionInputTokens)} / ${points(price.unitsPerMillionOutputTokens)} 积分。`)) throw new DOMException('用户取消消费', 'AbortError')
  const controller = new AbortController()
  const abort = () => controller.abort()
  active.add(controller)
  if (signal?.aborted) controller.abort()
  else signal?.addEventListener('abort', abort, { once: true })
  const cleanup = () => {
    active.delete(controller)
    signal?.removeEventListener('abort', abort)
    if (current(scope, version)) {
      void loadDDLIStatus()
      window.dispatchEvent(new Event('ddli-ai-usage-changed'))
      if (window.parent !== window) window.parent.postMessage({ type: 'ddli:ai-usage-changed' }, window.location.origin)
    }
  }
  const assertCurrent = () => {
    if (!current(scope, version)) throw identityChanged()
    if (controller.signal.aborted) throw new DOMException('Aborted', 'AbortError')
  }
  try {
    await ddliClient.session()
    assertCurrent()
    const csrf = ddliClient.csrfToken
    if (!csrf) throw new Error('AiTab session is unavailable')
    const response = await fetch('/ddli-ai/v1/chat/completions', {
      method: 'POST', credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream, application/json', 'X-Dtab-Client': 'newtab-v1', 'X-Dtab-CSRF': csrf, 'X-DDLI-Component': 'reader', 'X-DDLI-Conversation-Id': conversation },
      body: JSON.stringify({ model: 'ddli', messages, stream: true, temperature: 0.6, requestId: crypto.randomUUID(), maxCostUnits: estimate }),
    })
    assertCurrent()
    return { response, assertCurrent, cleanup, abort }
  } catch (error) {
    cleanup()
    throw error
  }
}
