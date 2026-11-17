import {createAiGateway} from '../ddli-lite/src/ai-gateway.mjs'

// One plain, bounded inference call: no framework, tools, sandbox or platform
// history. Conversation ownership and usage authority live on the VPS.
const gateway=createAiGateway()
export const onRequest=context=>gateway(context)
