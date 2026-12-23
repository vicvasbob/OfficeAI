import type {Agent} from './api'

// Public identifiers only. No transport, secrets or authorization in the browser.
const slots = new Map(['xip','hogar','infraestructura','seguridad','desarrollo']
  .map(id => ['telegram.'+id,id] as const))

export function previewBot(slot:string, agents:Agent[]) {
  const agent = agents.find(a=>a.id===slots.get(slot))
  if (!agent) return null
  return {agentId:agent.id, command:'/start', reply:'Soy '+agent.name+'. '+agent.function+'.'}
}
