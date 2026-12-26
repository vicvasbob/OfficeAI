import {useEffect,useMemo,useRef,useState,type CSSProperties} from 'react'
import {ArrowRight,Expand,LocateFixed,Pause,Play,Plus,Send,RotateCcw,Users,ZoomIn,ZoomOut} from 'lucide-react'
import type {Agent,Task,EventRow,Project} from './api'
import {previewBot} from './telegram'
import {Avatar} from './Avatar'
import './studio.css'

const labels:Record<string,string> = {
  consulted_xip:'Consultando a Xip',pending:'En cola', delegated:'En cola', lease_recovered:'En cola',
  in_progress:'Trabajando', blocked:'Bloqueado', permission_blocked:'Bloqueado',
  completed:'Terminado', in_review:'En revisión', failed:'Fallido'
}
type Spot={x:number,y:number,moving:boolean,face:number}
const seats=[{x:18,y:37},{x:43,y:37},{x:26,y:62},{x:51,y:70}]
const meetingStops=[{x:48,y:47},{x:57,y:39},{x:67,y:40},{x:77,y:47},{x:68,y:57}]
const loungeStops=[{x:68,y:61},{x:72,y:66},{x:77,y:59},{x:82,y:50},{x:88,y:42}]
const door={x:59,y:52}
type Props={
  agents:Agent[], tasks:Task[], events:EventRow[], project?:Project, initialFocus?:string,
  canStart:boolean, owner:boolean, online:boolean,
  openChat:(id:string)=>void, start:()=>void, inspect:(id:string)=>void

}

function TopDown({agent,working}:{agent:Agent;working:boolean}){
  const hash=[...agent.id].reduce((n,c)=>n+c.charCodeAt(0),0)
  const hairColor=agent.appearance?.hair_color??['#35443f','#79442b','#8b6038','#6a4d75'][hash%4]
  const accessory=agent.appearance?.accessory??(['none','glasses','headset','cap'][hash%4] as string)
  return <svg className={'pixel-person top'+(working?' walking':'')} viewBox="0 0 16 16" width="40" height="40" aria-hidden="true">
    <rect x="5" y="14" width="6" height="1" fill="#00000033"/>
    <rect x="4" y="8" width="8" height="5" fill={agent.color}/>
    <rect x="3" y="9" width="2" height="3" fill={agent.color}/>
    <rect x="11" y="9" width="2" height="3" fill={agent.color}/>
    <rect className="arm" x="2" y="10" width="2" height="2" fill="#efc7a6"/>
    <rect className="arm r" x="12" y="10" width="2" height="2" fill="#efc7a6"/>
    <rect x="5" y="3" width="6" height="6" fill="#efc7a6"/>
    {agent.appearance?.hairstyle==='curly'?<><rect x="3" y="2" width="3" height="3" fill={hairColor}/><rect x="6" y="1" width="4" height="4" fill={hairColor}/><rect x="10" y="2" width="3" height="3" fill={hairColor}/></>:agent.appearance?.hairstyle==='long'?<><rect x="4" y="2" width="8" height="3" fill={hairColor}/><rect x="3" y="5" width="2" height="4" fill={hairColor}/><rect x="11" y="5" width="2" height="4" fill={hairColor}/></>:agent.appearance?.hairstyle==='bob'?<><rect x="4" y="2" width="8" height="3" fill={hairColor}/><rect x="3" y="5" width="2" height="3" fill={hairColor}/><rect x="11" y="5" width="2" height="3" fill={hairColor}/></>:<><rect x="4" y="2" width="8" height="3" fill={hairColor}/><rect x="4" y="5" width="1" height="2" fill={hairColor}/><rect x="11" y="5" width="1" height="2" fill={hairColor}/></>}
    <rect className="eye" x="6" y="6" width="1" height="1" fill="#2c241c"/>
    <rect className="eye" x="9" y="6" width="1" height="1" fill="#2c241c"/>
    {accessory==='glasses'&&<><rect x="5" y="6" width="3" height="2" fill="none" stroke="#283c34" strokeWidth=".7"/><rect x="9" y="6" width="3" height="2" fill="none" stroke="#283c34" strokeWidth=".7"/></>}
    {accessory==='headset'&&<><rect x="2" y="5" width="2" height="4" rx=".5" fill={agent.color}/><rect x="12" y="5" width="2" height="4" rx=".5" fill={agent.color}/><path d="M3 6V4q5-5 10 0v2" fill="none" stroke={agent.color} strokeWidth="1.2"/></>}
    {accessory==='cap'&&<><rect x="3" y="2" width="10" height="2" fill={agent.color}/><rect x="9" y="4" width="5" height="1" fill={agent.color}/></>}
  </svg>
}
function aim(from:{x:number,y:number},to:{x:number,y:number}){
  const same=(from.x<60)===(to.x<60)
  if(same||Math.hypot(from.x-to.x,from.y-to.y)<3)return to
  if(Math.hypot(from.x-door.x,from.y-door.y)>2.2)return door
  return to
}
function stopFor(id:string,agents:Agent[],stops:{x:number,y:number}[]){
  const index=agents.findIndex(agent=>agent.id===id)
  return stops[Math.max(0,index)%stops.length]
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

export function Studio({agents,tasks,events,project,owner,online,canStart,openChat,start,inspect,initialFocus}:Props){
  const [focus,setFocus]=useState(initialFocus??'')
  const [coordinating,showCoordinator]=useState(false)
  const specialists=agents.filter(a=>a.id!=='xip')
  const room=Math.max(0,Math.floor(specialists.findIndex(a=>a.id===focus)/seats.length))
  const rooms=Math.ceil(specialists.length/seats.length)
  const seated=specialists.slice(room*seats.length,(room+1)*seats.length)
  const visible=useMemo(()=>[...agents.filter(a=>a.id==='xip'),...seated],[agents,room])
  const desk=useMemo(()=>{
    const positions:Record<string,{x:number,y:number}>={xip:{x:64,y:51}}
    agents.filter(a=>a.id!=='xip').forEach((a,i)=>{positions[a.id]=seats[i%seats.length]})
    return positions
  },[agents])
  const [choice,choose]=useState('')
  const [frame,seek]=useState<number|null>(null)
  const [playing,play]=useState(false)
  const [reducedMotion,setReducedMotion]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [zoom,setZoom]=useState(100)
  const [showRoster,roster]=useState(false)
  const [mobileExpanded,setMobileExpanded]=useState(false)
  const sceneRef=useRef<HTMLElement>(null)
  const viewportRef=useRef<HTMLDivElement>(null)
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
  const active=agents.find(a=>a.id===(coordinating?'xip':focus))??agents[0]
  const members=project?.agents??[]
  const finished=group.filter(t=>t.parent_id&&t.status==='completed').length
  const total=group.filter(t=>t.parent_id).length
  function state(id:string){
    if(replay){
      const last=steps.slice(0,index+1).reverse().find(e=>e.agent_id===id)
      return last?.action.slice(5)??''
    }
    const mine=tasks.filter(t=>t.project_id===project?.id&&t.agent_id===id)
    return (mine.find(t=>t.status==='in_progress')??mine.find(t=>t.status==='pending')??mine.find(t=>t.status==='blocked')??mine.find(t=>t.status==='failed')??mine.find(t=>t.status==='in_review')??mine[0])?.status??''
  }
  function status(id:string){
    const s=state(id)
    return s==='in_progress'&&id==='xip'?'Coordinando':labels[s]||(members.includes(id)?'Disponible':'Fuera del proyecto')
  }
  live.current=Object.fromEntries(visible.map(a=>[a.id,state(a.id)]))
  useEffect(()=>{
    const preference=window.matchMedia('(prefers-reduced-motion: reduce)')
    const update=()=>setReducedMotion(preference.matches)
    preference.addEventListener('change',update)
    return()=>preference.removeEventListener('change',update)
  },[])
  useEffect(()=>{
    const leaveFullscreen=(event:KeyboardEvent)=>{
      if(event.key==='Escape'&&document.fullscreenElement===sceneRef.current)document.exitFullscreen().catch(()=>{})
    }
    window.addEventListener('keydown',leaveFullscreen)
    return()=>window.removeEventListener('keydown',leaveFullscreen)
  },[])
  useEffect(()=>{
    if(replay)return
    if(reducedMotion){
      setSpots(Object.fromEntries(visible.map(a=>[a.id,{...desk[a.id],moving:false,face:1}])))
      return
    }
    let active=true
    const observer=new IntersectionObserver(([entry])=>{active=entry.isIntersecting&&document.visibilityState==='visible'})
    if(sceneRef.current)observer.observe(sceneRef.current)
    const visibility=()=>{active=document.visibilityState==='visible'}
    document.addEventListener('visibilitychange',visibility)
    const timer=window.setInterval(()=>{
      if(!active)return
      const beat=Math.floor(Date.now()/2800)%4
      const now=live.current
      const workers=Object.entries(now).filter(([id,st])=>st==='in_progress'&&id!=='xip').map(([id])=>id)
      setSpots(prev=>{
        const next={...prev}
        for(const id of Object.keys(now)){
          const st=now[id]||''
          const home=desk[id]
          let goal=home
          const meeting=stopFor(id,visible,meetingStops)
          const resting=stopFor(id,visible,loungeStops)
          if(st==='in_review')goal=meeting
          else if(st==='in_progress'){
            if(beat===1&&id==='xip'&&workers[0])goal=desk[workers[0]]
            else if(beat===2)goal=meeting
            else goal=home
          }else if(!st||st==='pending'||st==='completed'){
            if(beat===3)goal=resting
          }
          const cur=next[id]??{...home,moving:false,face:1}
          const hop=aim(cur,goal)
          const dx=hop.x-cur.x,dy=hop.y-cur.y
          const dist=Math.hypot(dx,dy)
          if(dist<1.1)next[id]={x:hop.x,y:hop.y,moving:false,face:cur.face}
          else next[id]={x:cur.x+dx/dist*1.7,y:cur.y+dy/dist*1.7,moving:true,face:dx<-0.15?-1:1}
        }
        return next
      })
    },90)
    return()=>{window.clearInterval(timer);observer.disconnect();document.removeEventListener('visibilitychange',visibility)}
  },[replay,desk,reducedMotion,visible])
  useEffect(()=>{
    if(!playing||frame===null)return
    if(frame>=steps.length-1){play(false);return}
    const timer=setTimeout(()=>seek(frame+1),1250)
    return ()=>clearTimeout(timer)
  },[playing,frame,steps.length])
  function reset(){play(false);seek(null);record(null)}
  function closeMobileDetails(){
    setMobileExpanded(false)
    requestAnimationFrame(()=>sceneRef.current?.querySelector<HTMLButtonElement>('.pod[aria-pressed="true"]')?.focus())
  }
  function centerScene(){
    const viewport=viewportRef.current
    if(!viewport)return
    viewport.scrollTo({left:(viewport.scrollWidth-viewport.clientWidth)/2,top:(viewport.scrollHeight-viewport.clientHeight)/2,behavior:reducedMotion?'instant':'smooth'})
  }
  if(!active)return null
  const assigned=group.filter(t=>t.parent_id)
  const consulted=root?.requested_agent_id&&root.requested_agent_id!=='xip'&&assigned.some(t=>t.agent_id!==root.requested_agent_id)
  const current=group.find(t=>t.agent_id===active.id&&t.status==='in_progress')??group.find(t=>t.agent_id===active.id)
  return <div className="office-columns studio">
    <section className={'panel scene-panel '+(rooms>1?'multi-room':'single-room')} ref={sceneRef}>
      <div className="studio-bar"><div><span className="scene-kicker">{replay?'HISTORIAL GUARDADO':online?'ESPACIO DE TRABAJO':'ÚLTIMOS DATOS RECIBIDOS'}</span><h2>{replay?'Reproducción de actividad':'La oficina'}</h2></div>
        <div className="scene-tools">
          <button className="icon-btn scene-tool" aria-label="Alejar plano" disabled={zoom<=75} onClick={()=>setZoom(Math.max(75,zoom-25))}><ZoomOut size={17}/></button><span className="zoom-value">{zoom}%</span>
          <button className="icon-btn scene-tool" aria-label="Acercar plano" disabled={zoom>=150} onClick={()=>setZoom(Math.min(150,zoom+25))}><ZoomIn size={17}/></button>
          <button className="icon-btn scene-tool center-scene" aria-label="Centrar plano" onClick={centerScene}><LocateFixed size={17}/></button>
          <button className="icon-btn scene-tool fullscreen" aria-label="Pantalla completa" onClick={()=>sceneRef.current?.requestFullscreen?.()}><Expand size={17}/></button>
        </div>
      </div>
      <div className="room-controls">
       {rooms>1&&<label className="room-switch">Sala
        <select aria-label="Sala de la oficina" value={room} onChange={e=>{showCoordinator(false);setFocus(specialists[Number(e.target.value)*seats.length].id)}}>
          {Array.from({length:rooms},(_,i)=><option key={i} value={i}>{i+1} · {specialists.slice(i*seats.length,(i+1)*seats.length).map(a=>a.name).join(', ')}</option>)}
        </select>
       </label>}
       <button className="room-roster-toggle" aria-expanded={showRoster} onClick={()=>roster(!showRoster)}><Users size={15}/>{showRoster?'Ocultar equipo':'Ver equipo'}</button>
      </div>
      {showRoster&&<div className="room-roster" aria-label="Seleccionar agente">{agents.map(a=><button key={a.id} aria-pressed={a.id===active.id} onClick={()=>{showCoordinator(a.id==='xip');if(a.id!=='xip')setFocus(a.id)}}><Avatar agent={a} size={27}/><span>{a.name}</span></button>)}</div>}
      <div className="floor-viewport" ref={viewportRef}>
       <div className={'floor '+(online||replay?'':'disconnected')} style={{width:zoom+'%',height:zoom+'%'}}>
         <svg className="blueprint" viewBox="0 0 800 520" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
           <defs>
             <linearGradient id="backWall" x2="0" y2="1"><stop stopColor="#f5e8ca"/><stop offset="1" stopColor="#d7bd91"/></linearGradient>
             <linearGradient id="sideWall" x2="1" y2="0"><stop stopColor="#d7bd91"/><stop offset="1" stopColor="#ae8d65"/></linearGradient>
             <linearGradient id="floorWood" x2="0.9" y2="1"><stop stopColor="#e9d4a8"/><stop offset="1" stopColor="#c9a977"/></linearGradient>
             <pattern id="planks" width="48" height="28" patternUnits="userSpaceOnUse" patternTransform="skewY(26)"><path d="M0 1h48M0 14h48M16 1v13m24 0v14" fill="none" stroke="#9c754c" strokeWidth="1.2" opacity=".34"/></pattern>
             <pattern id="meetingRug" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0h22M0 11h22" stroke="#d4e0d9" strokeWidth="2" opacity=".2"/></pattern>
             <filter id="room-shadow" x="-30%" y="-30%" width="160%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
           </defs>
           <rect width="800" height="520" rx="18" fill="#d9d2c2"/>
           <ellipse cx="401" cy="455" rx="348" ry="34" fill="#594a38" opacity=".19" filter="url(#room-shadow)"/>
           <path d="M42 205 400 28v95L42 299Z" fill="url(#backWall)" stroke="#745c43" strokeWidth="9" strokeLinejoin="round"/>
           <path d="M400 28 758 205v94L400 123Z" fill="url(#sideWall)" stroke="#745c43" strokeWidth="9" strokeLinejoin="round"/>
           <path d="M42 205 400 123 758 205 400 481Z" fill="url(#floorWood)" stroke="#735a40" strokeWidth="10" strokeLinejoin="round"/>
           <path d="M42 205 400 123 758 205 400 481Z" fill="url(#planks)" opacity=".8"/>
           <path d="M461 178 661 225 543 318 345 272Z" fill="#688a8b" opacity=".92" stroke="#4d6f70" strokeWidth="5"/>
           <path d="M461 178 661 225 543 318 345 272Z" fill="url(#meetingRug)"/>
           <path d="M102 167 274 82l96 47-173 86Z" fill="#b7d6df" stroke="#755e45" strokeWidth="7"/>
           <path d="M111 167 270 89l83 41-160 79Z" fill="#8fc2d0"/>
           <path d="M191 127v62m84-102v61m-84-33 84-41" stroke="#f5f0d9" strokeWidth="4"/>
           <path d="M50 214 121 198v65l-71 16Z" fill="#9d7954" stroke="#745c43" strokeWidth="5"/>
           <path d="M57 222 115 209v44l-58 13Z" fill="#8eb8bf"/>
           <path d="M692 207 751 221v56l-59-14Z" fill="#9d7954" stroke="#745c43" strokeWidth="5"/>
           <path d="M699 214 744 225v40l-45-11Z" fill="#8eb8bf"/>
           <g className="furniture">
             {[[140,185],[340,185],[210,325],[410,365]].map(([x,y],i)=><g key={i} transform={`translate(${x} ${y})`}>
               <ellipse cx="0" cy="12" rx="82" ry="42" fill="#59452f" opacity=".2"/>
               <path d="M-70-16 0-48 72-15 0 20Z" fill="#765339"/>
               <path d="M-65-19 0-47 65-17 0 12Z" fill="#c89861" stroke="#7c5a3c" strokeWidth="3"/>
               <path d="M-57-20 0-44 56-17 0 7Z" fill="#d9b17a"/>
               <path d="M-54-16v40m108-40v40" stroke="#735137" strokeWidth="8"/>
               <path d="M-26-29 0-40 27-27 1-15Z" fill="#31443f" stroke="#25342f" strokeWidth="3"/>
               <path d="M-20-29 0-37 20-28 0-20Z" fill="#9bc7b6"/>
               <path d="M-12-30 6-37" stroke="#eff0c8" strokeWidth="2" opacity=".8"/>
               <path d="M-35 22 0 38 35 22" fill="none" stroke="#725438" strokeWidth="6"/>
               <path d="M-41 27-8 43m49-16L8 43" stroke="#725438" strokeWidth="5"/>
             </g>)}
             <g transform="translate(510 258)">
               <ellipse cx="0" cy="20" rx="95" ry="43" fill="#574632" opacity=".2"/>
               <path d="M-82-14 0-52 82-14 0 27Z" fill="#805c3d"/>
               <path d="M-74-17 0-50 74-16 0 18Z" fill="#c99c68" stroke="#735137" strokeWidth="4"/>
               <path d="M-58-18 0-43 58-17 0 9Z" fill="#e2bd86"/>
               <path d="M-59 8v35m118-35v35M-43 18v34m86-34v34" stroke="#735137" strokeWidth="7"/>
               {[-1,1].map(side=><g key={side} transform={`translate(${side*93} 6) rotate(${side*35})`}><path d="M-19-9 0-18 19-9 0 1Z" fill="#755c44"/><path d="M-17-10 0-17 17-9 0-2Z" fill="#b99065"/><path d="M-15 0v14m30-14v14" stroke="#755c44" strokeWidth="4"/></g>)}
             </g>
             <g transform="translate(594 302)">
               <ellipse cx="0" cy="18" rx="90" ry="34" fill="#59452f" opacity=".18"/>
               <path d="M-70-15 0-45 72-14 0 23Z" fill="#9a5c55" stroke="#724842" strokeWidth="4"/>
               <path d="M-62-18 0-44 63-16 0 14Z" fill="#c77c70"/>
               <path d="M-48-18 0-38 49-17 0 4Z" fill="#e3a18d"/>
               <path d="M-46 6v31m92-31v31" stroke="#724842" strokeWidth="7"/>
             </g>
             <g transform="translate(670 280)">
               <path d="M-19 7h38l-5 37h-28Z" fill="#8d6948" stroke="#664d38" strokeWidth="3"/>
               <path d="M0 7q-31-26-32-53 20 2 32 29 2-36 25-43 7 28-18 51 27-15 39-2-16 22-46 18" fill="#507f57" stroke="#3d6948" strokeWidth="5" strokeLinejoin="round"/>
             </g>
             <g transform="translate(87 338)">
               <path d="M-16 7h32l-4 34h-24Z" fill="#8d6948" stroke="#664d38" strokeWidth="3"/>
               <path d="M0 7q-28-25-24-49 21 3 26 28 5-32 28-36 4 25-20 44 24-11 34 3Q25 16 0 7" fill="#60855c" stroke="#426c4d" strokeWidth="5" strokeLinejoin="round"/>
             </g>
             <path d="M449 83q18-17 36 0v28q-18 15-36 0Z" fill="#9b754e" stroke="#735a40" strokeWidth="4"/>
             <path d="M458 80q-16-30-31-20 1 17 31 25m1-8q8-30 25-24-1 19-25 29" fill="#5b895b" stroke="#477349" strokeWidth="4"/>
           </g>
         </svg>
        {visible.map(a=>{
          const home=desk[a.id]??{x:50,y:50}
          const spot=replay?{...home,moving:false,face:1}:(spots[a.id]??{...home,moving:false,face:1})
          const currentState=state(a.id)
          const working=currentState==='in_progress'&&!spot.moving
          const bubble=spot.moving?'':bubbleFor(currentState)||(working?'':'')
          return <button key={a.id} style={{left:spot.x+'%',top:spot.y+'%'} as CSSProperties} className={'pod '+currentState+(spot.moving?' moving':'')+(working?' typing':'')+(spot.face<0?' face-left':'')} aria-pressed={a.id===active.id} onClick={()=>{showCoordinator(a.id==='xip');if(a.id!=='xip')setFocus(a.id);setMobileExpanded(true)}}>
            {(bubble||working)&&<em className="say">{bubble||'...'}</em>}<TopDown agent={a} working={working}/><strong title={a.name}>{a.name}</strong><small>{status(a.id)}</small>
          </button>
        })}
       </div>
      </div>
      <div className="playback">
        {steps.length>0?<><button className="icon-btn" aria-label={playing?'Pausar':'Reproducir actividad'} onClick={()=>{if(!replay||index===steps.length-1){record(steps);choose(root!.id);seek(0)}play(!playing)}}>{playing?<Pause size={17}/>:<Play size={17}/>}</button>
        {step?<><div><strong>{agents.find(a=>a.id===step.agent_id)?.name} · {labels[step.action.slice(5)]}</strong><input type="range" min="0" max={steps.length-1} value={index} aria-label="Paso del historial" onChange={e=>{play(false);seek(+e.target.value)}}/></div><button className="text-button" onClick={reset}><RotateCcw size={14}/> Volver</button></>:<span>Reproducir actividad · {steps.length} eventos guardados</span>}</>:<span>Selecciona un puesto para explorar el trabajo del agente.</span>}
      </div>
    </section>
    <section className={'panel monitor '+(mobileExpanded?'mobile-expanded':'')}>
      <div className="profile"><Avatar agent={active}/><div><h2>{active.name}</h2><strong>{status(active.id)}</strong></div><button className="mobile-detail-toggle" aria-expanded={mobileExpanded} onClick={()=>mobileExpanded?closeMobileDetails():setMobileExpanded(true)}>{mobileExpanded?'Cerrar':'Detalles'}</button></div>
      <p>{active.function}</p>
      <button className="secondary" onClick={()=>openChat(active.id)}>Conversar <ArrowRight size={16}/></button>
      {owner&&<Bot key={active.id} agent={active}/>}
      <div className="job"><h3>{replay?'Colaboración grabada':'Colaboración actual'}</h3>
        {roots.length>1&&<select aria-label="Colaboración visible" value={root?.id} onChange={e=>{reset();choose(e.target.value)}}>{roots.map(t=><option key={t.id} value={t.id}>{t.objective}</option>)}</select>}
        <p>{root?.objective??current?.objective??'Aún no hay una colaboración. Crea una para reunir al equipo.'}</p>
        {root&&!replay&&<>{root.route_reason&&<small>{root.route_reason}</small>}{total>0&&<><progress max={total} value={finished}/><small>{finished} de {total} aportaciones terminadas</small></>}<button className="text-button" onClick={()=>inspect(root.id)}>{root.status==='in_review'?'Revisar propuesta':'Ver tarea'} <ArrowRight size={14}/></button></>}
        {!replay&&current?.result&&<details><summary>Resultado de {active.name}</summary><p>{current.result}</p></details>}
      </div>
      <button className="primary" disabled={!canStart||!online||!members.includes('xip')||members.length<2} onClick={()=>{reset();choose('');start()}}><Plus size={17}/> Encargar tarea</button>
    </section>
  </div>
}


