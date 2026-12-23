import {useEffect,useRef,useState,type CSSProperties} from 'react'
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
type Spot={x:number,y:number,moving:boolean,face:number}
const desk:Record<string,{x:number,y:number}>={
  hogar:{x:14,y:32}, infraestructura:{x:37,y:32}, seguridad:{x:14,y:72}, desarrollo:{x:37,y:72}, xip:{x:50,y:50},
}
const meet={x:80,y:40}
const lounge={x:84,y:78}
const door={x:62,y:48}
type Props={
  agents:Agent[], tasks:Task[], events:EventRow[], project?:Project,
  canStart:boolean, owner:boolean, online:boolean,
  openChat:(id:string)=>void, start:()=>void, inspect:(id:string)=>void

}

const hair:Record<string,string>={xip:'#2f6a4c',hogar:'#7a4630',infraestructura:'#3d5878',seguridad:'#6a4a78',desarrollo:'#8a6a28'}
function TopDown({agent,working}:{agent:Agent;working:boolean}){
  return <svg className={'pixel-person top'+(working?' walking':'')} viewBox="0 0 16 16" width="40" height="40" aria-hidden="true">
    <rect x="5" y="14" width="6" height="1" fill="#00000033"/>
    <rect x="4" y="8" width="8" height="5" fill={agent.color}/>
    <rect x="3" y="9" width="2" height="3" fill={agent.color}/>
    <rect x="11" y="9" width="2" height="3" fill={agent.color}/>
    <rect className="arm" x="2" y="10" width="2" height="2" fill="#efc7a6"/>
    <rect className="arm r" x="12" y="10" width="2" height="2" fill="#efc7a6"/>
    <rect x="5" y="3" width="6" height="6" fill="#efc7a6"/>
    <rect x="4" y="2" width="8" height="3" fill={hair[agent.id]||'#2c241c'}/>
    <rect x="4" y="5" width="1" height="2" fill={hair[agent.id]||'#2c241c'}/>
    <rect x="11" y="5" width="1" height="2" fill={hair[agent.id]||'#2c241c'}/>
    <rect className="eye" x="6" y="6" width="1" height="1" fill="#2c241c"/>
    <rect className="eye" x="9" y="6" width="1" height="1" fill="#2c241c"/>
  </svg>
}
function aim(from:{x:number,y:number},to:{x:number,y:number}){
  const same=(from.x<60)===(to.x<60)
  if(same||Math.hypot(from.x-to.x,from.y-to.y)<3)return to
  if(Math.hypot(from.x-door.x,from.y-door.y)>2.2)return door
  return to
}
function bubbleFor(status:string){
  if(status==='blocked'||status==='permission_blocked')return '...'
  if(status==='in_review')return '?'
  if(status==='failed')return '!'
  return ''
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
  const [spots,setSpots]=useState<Record<string,Spot>>({})
  const live=useRef<Record<string,string>>({})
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
  live.current=Object.fromEntries(agents.map(a=>[a.id,state(a.id)]))
  useEffect(()=>{
    if(replay)return
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer=window.setInterval(()=>{
      const beat=Math.floor(Date.now()/2800)%4
      const now=live.current
      const workers=Object.entries(now).filter(([id,st])=>st==='in_progress'&&id!=='xip').map(([id])=>id)
      setSpots(prev=>{
        const next={...prev}
        for(const id of Object.keys(desk)){
          if(!agents.some(a=>a.id===id))continue
          const st=now[id]||''
          const home=desk[id]
          let goal=home
          if(st==='in_review')goal=meet
          else if(st==='in_progress'){
            if(beat===1&&id==='xip'&&workers[0])goal=desk[workers[0]]
            else if(beat===2)goal=id==='xip'?meet:{x:meet.x-8+(id.length%5)*3,y:meet.y+4}
            else goal=home
          }else if(!st||st==='pending'||st==='completed'){
            if(beat===3)goal=lounge
          }
          const cur=next[id]??{...home,moving:false,face:1}
          const hop=aim(cur,goal)
          const dx=hop.x-cur.x,dy=hop.y-cur.y
          const dist=Math.hypot(dx,dy)
          if(dist<1.1||reduced)next[id]={x:hop.x,y:hop.y,moving:false,face:cur.face}
          else next[id]={x:cur.x+dx/dist*1.7,y:cur.y+dy/dist*1.7,moving:true,face:dx<-0.15?-1:1}
        }
        return next
      })
    },90)
    return()=>window.clearInterval(timer)
  },[replay,agents])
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
        <span>{replay?('Paso '+(index+1)+' de '+steps.length):online?'Cubículos, reunión y descanso':'Últimos datos'}</span>
      </div>
      <div className={'floor pixel topdown '+(online||replay?'':'disconnected')}>
        <svg className="blueprint" viewBox="0 0 400 280" preserveAspectRatio="none" aria-hidden="true">
          <rect width="400" height="280" fill="#1a120e"/>
          <rect x="8" y="8" width="248" height="264" fill="#c4a06a"/>
          <rect x="268" y="8" width="124" height="150" fill="#7f9bb8"/>
          <rect x="268" y="168" width="124" height="104" fill="#e7c49a"/>
          <rect x="248" y="118" width="24" height="36" fill="#c4a06a"/>
          <g fill="#6b4e38" stroke="#2a2118" strokeWidth="2">
            <rect x="24" y="36" width="58" height="16"/><rect x="118" y="36" width="58" height="16"/>
            <rect x="24" y="150" width="58" height="16"/><rect x="118" y="150" width="58" height="16"/>
            <rect x="176" y="96" width="52" height="14"/>
          </g>
          <g fill="#1d3a32"><rect x="40" y="30" width="18" height="8"/><rect x="134" y="30" width="18" height="8"/><rect x="40" y="144" width="18" height="8"/><rect x="134" y="144" width="18" height="8"/><rect className={state('xip')==='in_progress'?'glow':''} x="190" y="90" width="16" height="7"/></g>
          <rect x="292" y="58" width="78" height="36" fill="#c4a06a" stroke="#2a2118" strokeWidth="3"/>
          <rect x="300" y="48" width="14" height="10" fill="#8b3d55"/><rect x="348" y="48" width="14" height="10" fill="#8b3d55"/><rect x="324" y="96" width="14" height="10" fill="#8b3d55"/>
          <rect x="278" y="186" width="52" height="16" fill="#8b3d55" stroke="#2a2118" strokeWidth="2"/>
          <rect x="360" y="190" width="12" height="20" fill="#3f8f55" stroke="#2a2118" strokeWidth="2"/>
          <rect className="steam" x="346" y="214" width="10" height="8" fill="#f7f1e4" stroke="#2a2118" strokeWidth="2"/>
          <rect x="210" y="200" width="36" height="28" fill="none" stroke="#2a2118" strokeDasharray="4 3"/>
          <text x="20" y="24" fill="#24180f" fontSize="9" fontFamily="ui-monospace,monospace">Hogar</text>
          <text x="114" y="24" fill="#24180f" fontSize="9" fontFamily="ui-monospace,monospace">Infra</text>
          <text x="20" y="138" fill="#24180f" fontSize="9" fontFamily="ui-monospace,monospace">Seguridad</text>
          <text x="114" y="138" fill="#24180f" fontSize="9" fontFamily="ui-monospace,monospace">Código</text>
          <text x="176" y="88" fill="#24180f" fontSize="9" fontFamily="ui-monospace,monospace">Xip</text>
          <text x="286" y="28" fill="#24180f" fontSize="9" fontFamily="ui-monospace,monospace">Reunión</text>
          <text x="278" y="184" fill="#24180f" fontSize="9" fontFamily="ui-monospace,monospace">Descanso</text>
          <text x="206" y="196" fill="#24180f" fontSize="8" fontFamily="ui-monospace,monospace">Hueco</text>
        </svg>
        {agents.map(a=>{
          const home=desk[a.id]??{x:50,y:50}
          const spot=replay?{...home,moving:false,face:1}:(spots[a.id]??{...home,moving:false,face:1})
          const currentState=state(a.id)
          const working=currentState==='in_progress'&&!spot.moving
          const bubble=spot.moving?'':bubbleFor(currentState)||(working?'':'')
          return <button key={a.id} style={{left:spot.x+'%',top:spot.y+'%'} as CSSProperties} className={'pod '+currentState+(spot.moving?' moving':'')+(working?' typing':'')+(spot.face<0?' face-left':'')}
            aria-pressed={a.id===active.id} onClick={()=>setFocus(a.id)}>
            {(bubble||working)&&<em className="say">{bubble||'...'}</em>}
            <TopDown agent={a} working={working}/>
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


