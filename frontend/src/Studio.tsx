import {useEffect,useMemo,useRef,useState} from 'react'
import {ArrowRight,Expand,LocateFixed,Pause,Play,Plus,Send,RotateCcw,Users,ZoomIn,ZoomOut} from 'lucide-react'
import type {Agent,Task,EventRow,Project} from './api'
import {previewBot} from './telegram'
import {Avatar} from './Avatar'
import {Office} from './office/Office'
import './studio.css'

const labels:Record<string,string> = {
  consulted_xip:'Consultando a Xip',pending:'En cola', delegated:'En cola', lease_recovered:'En cola',
  in_progress:'Trabajando', blocked:'Bloqueado', permission_blocked:'Bloqueado',
  completed:'Terminado', in_review:'En revisión', failed:'Fallido'
}
const capacity=4
type Props={
  onCreate?:()=>void
  agents:Agent[], tasks:Task[], events:EventRow[], project?:Project, initialFocus?:string,
  canStart:boolean, owner:boolean, online:boolean,
  openChat:(id:string)=>void, start:()=>void, inspect:(id:string)=>void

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

export function Studio({agents,tasks,events,project,owner,online,canStart,openChat,start,inspect,initialFocus,onCreate}:Props){
  const [focus,setFocus]=useState(initialFocus??'')
  const [coordinating,showCoordinator]=useState(false)
  const specialists=agents.filter(a=>a.id!=='xip')
  const room=Math.max(0,Math.floor(specialists.findIndex(a=>a.id===focus)/capacity))
  const rooms=Math.ceil(specialists.length/capacity)
  const seated=specialists.slice(room*capacity,(room+1)*capacity)
  const visible=useMemo(()=>[...agents.filter(a=>a.id==='xip'),...seated],[agents,room])
  const [choice,choose]=useState('')
  const [frame,seek]=useState<number|null>(null)
  const [playing,play]=useState(false)
  const [reducedMotion,setReducedMotion]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [zoom,setZoom]=useState(100)
  const [showRoster,roster]=useState(false)
  const [mobileExpanded,setMobileExpanded]=useState(false)
  const sceneRef=useRef<HTMLElement>(null)
  const viewportRef=useRef<HTMLDivElement>(null)
  const scoped=tasks.filter(t=>t.project_id===project?.id)
  const roots=scoped.filter(t=>!t.parent_id)
  const root=roots.find(t=>t.id===choice)??roots.find(t=>['in_progress','pending'].includes(t.status))??roots[0]
  const group=root?scoped.filter(t=>t.id===root.id||t.parent_id===root.id):scoped
  function collaboration(id:string){
    const task=scoped.find(t=>t.agent_id===id&&t.status==='in_progress')
    return task?.parent_id??task?.id
  }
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
    const mine=scoped.filter(t=>t.agent_id===id)
    return (mine.find(t=>t.status==='in_progress')??mine.find(t=>t.status==='pending')??mine.find(t=>t.status==='blocked')??mine.find(t=>t.status==='failed')??mine.find(t=>t.status==='in_review')??mine[0])?.status??''
  }
  function status(id:string){
    const s=state(id)
    return s==='in_progress'&&id==='xip'?'Coordinando':labels[s]||(members.includes(id)?'Disponible':'Fuera del proyecto')
  }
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
  const current=group.find(t=>t.agent_id===active.id&&t.status==='in_progress')??group.find(t=>t.agent_id===active.id)
  return <div className="office-columns studio">
    <section className={'panel scene-panel '+(rooms>1?'multi-room':'single-room')} ref={sceneRef}>
      <div className="studio-bar"><div><span className="scene-kicker">{replay?'HISTORIAL GUARDADO':online?'ESPACIO DE TRABAJO':'ÚLTIMOS DATOS RECIBIDOS'}</span><h2>{replay?'Reproducción de actividad':'La oficina'}</h2></div>
        <div className="scene-tools">
          <button className="icon-btn scene-tool" aria-label="Alejar plano" disabled={zoom<=75} onClick={()=>setZoom(Math.max(75,zoom-25))}><ZoomOut size={17}/></button><span className="zoom-value">{zoom}%</span>
          <button className="icon-btn scene-tool" aria-label="Acercar plano" disabled={zoom>=250} onClick={()=>setZoom(Math.min(250,zoom+25))}><ZoomIn size={17}/></button>
          <button className="icon-btn scene-tool center-scene" aria-label="Centrar plano" onClick={centerScene}><LocateFixed size={17}/></button>
          <button className="icon-btn scene-tool fullscreen" aria-label="Pantalla completa" onClick={()=>sceneRef.current?.requestFullscreen?.()}><Expand size={17}/></button>
        </div>
      </div>
      <div className="room-controls">
       {rooms>1&&<label className="room-switch">Sala
        <select aria-label="Sala de la oficina" value={room} onChange={e=>{showCoordinator(false);setFocus(specialists[Number(e.target.value)*capacity].id)}}>
          {Array.from({length:rooms},(_,i)=><option key={i} value={i}>{i+1} · {specialists.slice(i*capacity,(i+1)*capacity).map(a=>a.name).join(', ')}</option>)}
        </select>
       </label>}
       <button className="room-roster-toggle" aria-expanded={showRoster} onClick={()=>roster(!showRoster)}><Users size={15}/>{showRoster?'Ocultar equipo':'Ver equipo'}</button>
      </div>
      {showRoster&&<div className="room-roster" aria-label="Seleccionar agente">{agents.map(a=><button key={a.id} aria-pressed={a.id===active.id} onClick={()=>{showCoordinator(a.id==='xip');if(a.id!=='xip')setFocus(a.id)}}><Avatar agent={a} size={27}/><span>{a.name}</span></button>)}</div>}
      <Office key={JSON.stringify([project?.id,room,visible.map(a=>a.id)])} agents={visible}
        projectId={project?.id??''} room={room} owner={owner} online={online} replay={replay}
        active={active.id} state={state} status={status} collaboration={collaboration} zoom={zoom} setZoom={setZoom}
        viewport={viewportRef} reduced={reducedMotion}
        select={id=>{showCoordinator(id==='xip');if(id!=='xip')setFocus(id);setMobileExpanded(true)}}
        chat={openChat} create={online&&!replay?onCreate:undefined}
        inspect={root&&!replay?()=>inspect(root.id):undefined}/>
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


