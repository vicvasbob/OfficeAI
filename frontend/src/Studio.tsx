import {useEffect,useState,type CSSProperties} from 'react'
import {ArrowRight,Pause,Play,Plus,Send,RotateCcw} from 'lucide-react'
import type {Agent,Task,EventRow,Project} from './api'
import {previewBot} from './telegram'
import {Avatar} from './Avatar'
import './studio.css'

const labels:Record<string,string> = {
  consulted_xip:'Consultando a Xip',pending:'En cola', delegated:'En cola', lease_recovered:'En cola',
  in_progress:'Trabajando', blocked:'Bloqueado', permission_blocked:'Bloqueado',
  completed:'Terminado', in_review:'En revisión', failed:'Fallido'
}
const order=['xip','hogar','infraestructura','seguridad','desarrollo']
const positions=[[50,50],[28,24],[72,24],[28,76],[72,76]]
const rooms=[
  {id:'hogar',label:'Hogar',zone:'nw'},
  {id:'infraestructura',label:'Infra',zone:'ne'},
  {id:'xip',label:'Mesa',zone:'center'},
  {id:'seguridad',label:'Seguridad',zone:'sw'},
  {id:'desarrollo',label:'Código',zone:'se'},
]
type Props={
  agents:Agent[], tasks:Task[], events:EventRow[], project?:Project,
  canStart:boolean, owner:boolean, online:boolean,
  openChat:(id:string)=>void, start:()=>void, inspect:(id:string)=>void

}

function PixelPerson({agent,working}:{agent:Agent;working:boolean}){
  return <svg className={'pixel-person'+(working?' walking':'')} viewBox="0 0 16 16" width="42" height="42" aria-hidden="true">
    <rect x="4" y="1" width="8" height="3" fill="#2c241c"/>
    <rect x="5" y="3" width="6" height="5" fill="#efc7a6"/>
    <rect className="eye" x="6" y="5" width="1" height="1" fill="#2c241c"/>
    <rect className="eye" x="9" y="5" width="1" height="1" fill="#2c241c"/>
    <rect x="4" y="8" width="8" height="4" fill={agent.color}/>
    <rect className="leg l" x="5" y="12" width="2" height="3" fill="#3d342c"/>
    <rect className="leg r" x="9" y="12" width="2" height="3" fill="#3d342c"/>
    {agent.id==='hogar'&&<rect x="3" y="0" width="3" height="2" fill="#3f8f55"/>}
    {agent.id==='infraestructura'&&<><rect x="3" y="4" width="2" height="2" fill={agent.color}/><rect x="11" y="4" width="2" height="2" fill={agent.color}/></>}
    {agent.id==='seguridad'&&<rect x="5" y="4" width="6" height="1" fill="#2c241c"/>}
    {agent.id==='desarrollo'&&<rect x="4" y="0" width="8" height="2" fill={agent.color}/>}
    {agent.id==='xip'&&<rect x="4" y="8" width="8" height="1" fill="#f4e4c4"/>}
  </svg>
}

function Bot({agent}:{agent:Agent}){
  const [tested,setTested]=useState(false)
  const slot='telegram.'+agent.id
  const demo=previewBot(slot,[agent])
  if(!demo)return null
  return <details className="bot">
    <summary><Send size={15}/> Telegram · Sin conectar</summary>
    <p>Identificador local <code>{slot}</code></p>
    <button className="secondary small-btn" onClick={()=>setTested(true)}>Simular /start</button>
    {tested&&<p role="status">{demo.reply} Prueba local sin envío.</p>}
  </details>
}

export function Studio({agents,tasks,events,project,owner,online,canStart,openChat,start,inspect}:Props){
  const [focus,setFocus]=useState('')
  const [choice,choose]=useState('')
  const [frame,seek]=useState<number|null>(null)
  const [playing,play]=useState(false)
  const roots=tasks.filter(t=>!t.parent_id)
  const root=roots.find(t=>t.id===choice)??roots.find(t=>['in_progress','pending'].includes(t.status))??roots[0]
  const group=root?tasks.filter(t=>t.id===root.id||t.parent_id===root.id):tasks
  const [recording,record]=useState<EventRow[]|null>(null)
  const steps=recording??events.filter(e=>root&&e.project_id===project?.id&&e.correlation_id===root.id&&e.action.startsWith('task.')).reverse()
  const replay=frame!==null
  const index=Math.min(frame??0,steps.length-1)
  const step=replay?steps[index]:undefined
  const active=agents.find(a=>a.id===focus)??agents[0]
  const members=project?.agents??[]
  const finished=group.filter(t=>t.parent_id&&t.status==='completed').length
  const total=group.filter(t=>t.parent_id).length
  function state(id:string){
    if(replay){
      const last=steps.slice(0,index+1).reverse().find(e=>e.agent_id===id)
      return last?.action.slice(5)??''
    }
    const mine=group.filter(t=>t.agent_id===id)
    return (mine.find(t=>t.status==='in_progress')??mine[0])?.status??''
  }
  function status(id:string){
    const s=state(id)
    return s==='in_progress'&&id==='xip'?'Coordinando':labels[s]||(members.includes(id)?'Disponible':'Fuera del proyecto')
  }
  useEffect(()=>{
    if(!playing||frame===null)return
    if(frame>=steps.length-1){play(false);return}
    const timer=setTimeout(()=>seek(frame+1),1250)
    return ()=>clearTimeout(timer)
  },[playing,frame,steps.length])
  function reset(){play(false);seek(null);record(null)}
  if(!active)return null
  const assigned=group.filter(t=>t.parent_id)
  const consulted=root?.requested_agent_id&&root.requested_agent_id!=='xip'&&assigned.some(t=>t.agent_id!==root.requested_agent_id)
  const current=group.find(t=>t.agent_id===active.id&&t.status==='in_progress')??group.find(t=>t.agent_id===active.id)
  return <div className="office-columns studio">
    <section className="panel">
      <div className="studio-bar"><h2>{replay?'Reproducción':'Sala de trabajo'}</h2>
        <span>{replay?('Paso '+(index+1)+' de '+steps.length):online?'Pixel · el paso sigue la tarea':'Últimos datos'}</span>
      </div>
      <div className={'floor pixel '+(online||replay?'':'disconnected')}>
        <div className="rooms">
          {rooms.map(room=>{
            const working=state(room.id)==='in_progress'
            return <div key={room.id} className={'room '+room.zone+(working?' working':'')} aria-hidden="true">
              <span>{room.label}</span>
              {room.id==='hogar'&&<i className="prop window"/>}
              {room.id==='hogar'&&<i className="prop plant"/>}
              {room.id==='infraestructura'&&<i className="prop rack"><b/></i>}
              {room.id==='seguridad'&&<i className="prop lock"/>}
              {room.id==='desarrollo'&&<i className="prop terminal"/>}
              {room.id==='xip'&&<i className="prop table"/>}
            </div>
          })}
        </div>
        <svg className="trails" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {agents.map((a,i)=>{
            if(!i||!positions[i]||!agents.some(x=>x.id==='xip')||(!members.includes(a.id)&&!state(a.id)))return null
            const [x,y]=positions[i]
            return <path key={a.id} className={state(a.id)} d={'M50 50 Q'+x+' 50 '+x+' '+y}/>
          })}
        </svg>
        {agents.map((a,i)=>{
          if(!i||state(a.id)!=='in_progress'||!positions[i])return null
          const [x,y]=positions[i]
          return <span key={a.id} className="courier" style={{'--tx':x+'%','--ty':y+'%'} as CSSProperties} aria-hidden="true"/>
        })}
        {agents.map((a,i)=>{
          const slot=agents.length===1?order.indexOf(a.id):i
          const [left,top]=positions[slot]??[50,50]
          const working=state(a.id)==='in_progress'
          return <button key={a.id} style={{left:left+'%',top:top+'%'}} className={'pod '+state(a.id)}
            aria-pressed={a.id===active.id} onClick={()=>setFocus(a.id)}>
            <span className="desk"><i className="screen"/><i className="mug"/></span>
            <PixelPerson agent={a} working={working}/>
            <strong>{a.name}</strong><small>{status(a.id)}</small>
          </button>
        })}
      </div>
      <div className="playback">
        {steps.length>0?<><button className="icon-btn" aria-label={playing?'Pausar':'Reproducir actividad'} onClick={()=>{
          if(!replay||index===steps.length-1){record(steps);choose(root!.id);seek(0)}
          play(!playing)
        }}>{playing?<Pause size={17}/>:<Play size={17}/>}</button>
        {step?<><div><strong>{agents.find(a=>a.id===step.agent_id)?.name} · {labels[step.action.slice(5)]}</strong>
          <input type="range" min="0" max={steps.length-1} value={index} aria-label="Paso del historial" onChange={e=>{play(false);seek(+e.target.value)}}/></div>
          <button className="text-button" onClick={reset}><RotateCcw size={14}/> Volver</button></>:<span>Reproducir actividad · {steps.length} eventos guardados</span>}</>:<span>Selecciona un puesto para explorar el trabajo del agente.</span>}
      </div>
    </section>
    <section className="panel monitor">
      <div className="profile"><Avatar agent={active}/><div><h2>{active.name}</h2><strong>{status(active.id)}</strong></div></div>
      <p>{active.function}</p>
      <button className="secondary" onClick={()=>openChat(active.id)}>Abrir conversación <ArrowRight size={16}/></button>
      {owner&&<Bot key={active.id} agent={active}/>}
      <div className="job">
        <h3>{replay?'Colaboración grabada':'Colaboración actual'}</h3>
        {roots.length>1&&<select aria-label="Colaboración visible" value={root?.id} onChange={e=>{reset();choose(e.target.value)}}>
          {roots.map(t=><option key={t.id} value={t.id}>{t.objective}</option>)}
        </select>}
        <p>{root?.objective??current?.objective??'Crea un objetivo para ver cómo Xip reparte las tareas.'}</p>
        {root&&!replay&&<>
          {root.route_reason?<small>{root.route_reason}</small>:consulted&&<small>{agents.find(a=>a.id===root.requested_agent_id)?.name} consultó a Xip → {assigned.map(t=>agents.find(a=>a.id===t.agent_id)?.name).join(', ')}</small>}
          {total>0&&<><progress max={total} value={finished}/><small>{finished} de {total} aportaciones terminadas</small></>}
          <button className="text-button" onClick={()=>inspect(root.id)}>{root.status==='in_review'?'Revisar propuesta':'Ver tareas'} <ArrowRight size={14}/></button>
        </>}
        {!replay&&current?.result&&<details><summary>Resultado de {active.name}</summary><p>{current.result}</p></details>}
      </div>
      <button className="primary" disabled={!canStart||!online||!members.includes('xip')||members.length<2} onClick={()=>{reset();choose('');start()}}><Plus size={17}/> Nueva colaboración</button>
    </section>
  </div>
}


