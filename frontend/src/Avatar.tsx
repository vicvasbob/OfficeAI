import type {Agent} from './api'
export function Avatar({agent,size=48}:{agent:Agent;size?:number}){
 const options=agent.appearance
 const knownHair:Record<string,string>={hogar:'#79442b',infraestructura:'#345c82',seguridad:'#593b68',desarrollo:'#90712e',xip:'#35443f'}
 const hash=[...agent.id].reduce((n,c)=>n+c.charCodeAt(0),0)
 const hairColor=options?.hair_color??knownHair[agent.id]??['#35443f','#79442b','#8b6038','#6a4d75'][hash%4]
 const hairstyle=options?.hairstyle??(['short','curly','long','bob'][hash%4] as string)
 const accessory=options?.accessory??(['none','glasses','headset','cap'][hash%4] as string)
 return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="avatar">
  <rect width="64" height="64" rx="22" fill={agent.color+'22'}/><path d="M9 65v-9c0-15 46-15 46 0v9" fill={agent.color}/>
  <path d="M27 39h10v13l-5 4-5-4z" fill={options?.skin??'#d99f79'}/><ellipse cx="32" cy="28" rx="15" ry="18" fill={options?.skin??'#efc7a6'}/>
  {hairstyle==='curly'?<path d="M16 28q-8-7-2-13 0-10 10-10 7-8 14-1 12-4 14 9 8 8-2 17l-5-12q-10 7-24 2z" fill={hairColor}/>:
   hairstyle==='long'?<path d="M17 28C12 3 48 2 47 28l5 13q-4 8-10 4l-1-27c-7 5-15 5-23 2l-1 26q-7 4-11-3z" fill={hairColor}/>:
   hairstyle==='bob'?<path d="M17 30C12 4 48 2 47 29l3 13q-8 6-10-2l-1-22c-7 5-15 5-23 2l-1 21q-7 4-10-2z" fill={hairColor}/>:
   <path d="M17 28C12 3 48 2 47 28l-6-10c-7 5-15 5-23 2z" fill={hairColor}/>}
  <circle cx="26" cy="29" r="1.5" fill="#35443f"/><circle cx="38" cy="29" r="1.5" fill="#35443f"/><path d="M28 37q4 4 8 0" fill="none" stroke="#9f6047" strokeWidth="1.5" strokeLinecap="round"/>
  {accessory==='glasses'&&<g fill="none" stroke="#344b45" strokeWidth="2"><rect x="19" y="25" width="11" height="9" rx="3"/><rect x="34" y="25" width="11" height="9" rx="3"/><path d="M30 28h4"/></g>}
  {accessory==='headset'&&<path d="M15 31v-9c0-22 34-22 34 0v9m-34-4v8m34-8v8" fill="none" stroke={agent.color} strokeWidth="5" strokeLinecap="round"/>}
  {accessory==='cap'&&<path d="M15 20q0-15 17-15t17 15H15m19-1h20" fill={agent.color} stroke={agent.color} strokeWidth="3"/>}
  {agent.id==='xip'&&<path d="M21 36q11 17 22 0l-3 10H24z" fill="#35443f"/>}
 </svg>
}

