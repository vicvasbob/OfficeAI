import type {Agent} from './api'
export function Avatar({agent,size=48}:{agent:Agent;size?:number}){
 return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="avatar">
  <rect width="64" height="64" rx="22" fill={agent.color+'22'}/><path d="M9 65v-9c0-15 46-15 46 0v9" fill={agent.color}/>
  <path d="M27 39h10v13l-5 4-5-4z" fill="#d99f79"/><ellipse cx="32" cy="28" rx="15" ry="18" fill="#efc7a6"/>
  <path d="M17 28C12 3 48 2 47 28l-6-10c-7 5-15 5-23 2z" fill={agent.id==='hogar'?'#79442b':'#35443f'}/>
  <circle cx="26" cy="29" r="1.5" fill="#35443f"/><circle cx="38" cy="29" r="1.5" fill="#35443f"/><path d="M28 37q4 4 8 0" fill="none" stroke="#9f6047" strokeWidth="1.5" strokeLinecap="round"/>
  {agent.id==='seguridad'&&<g fill="none" stroke="#4a3758" strokeWidth="1.8"><rect x="20" y="25" width="10" height="8" rx="3"/><rect x="34" y="25" width="10" height="8" rx="3"/><path d="M30 28h4"/></g>}
  {agent.id==='infraestructura'&&<path d="M15 31v-9c0-22 34-22 34 0v9m-34-4v8m34-8v8" fill="none" stroke={agent.color} strokeWidth="5" strokeLinecap="round"/>}
  {agent.id==='desarrollo'&&<path d="M15 20q0-15 17-15t17 15H15m19-1h20" fill={agent.color} stroke={agent.color} strokeWidth="3"/>}
  {agent.id==='xip'&&<path d="M21 36q11 17 22 0l-3 10H24z" fill="#35443f"/>}
 </svg>
}

