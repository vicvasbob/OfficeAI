import type {Agent} from './api'

// Public identifiers only. No transport, secrets or authorization in the browser.
export function previewBot(slot:string, agents:Agent[]) {
  const agent = agents.find(a=>'telegram.'+a.id===slot)
  if (!agent) return null
  return {agentId:agent.id, command:'/start', reply:'Soy '+agent.name+'. '+agent.function+'.'}
}
