import {useEffect,useLayoutEffect,useRef,useState,type RefObject,type CSSProperties} from 'react'
import {Moon,Sun,Target,Volume2,VolumeX} from 'lucide-react'
import type {Agent} from '../api'
import {desks,expansion,meeting} from './world'
import {canvasDisplay,Frames,width,height,tile,type Actor} from './renderer'
import {Simulation} from './simulation'
import {Ambience} from './ambience'
import {LayoutEditor,type Layout} from './LayoutEditor'
import './office.css'

type Props={
  agents:Agent[],active:string,room:number,projectId:string,owner:boolean,
  online:boolean,replay:boolean,reduced:boolean,zoom:number,
  viewport:RefObject<HTMLDivElement|null>,setZoom:(value:number)=>void,
  state:(id:string)=>string,status:(id:string)=>string,select:(id:string)=>void,collaboration:(id:string)=>string|undefined,
  chat:(id:string)=>void,create?:()=>void,inspect?:()=>void
}
const position=({x,y}:{x:number,y:number})=>({
  left:`${(x+.5)*tile/width*100}%`,top:`${(y+.5)*tile/height*100}%`
})
const defaultLayout:Layout={theme:'warm',seats:[],items:[]}

export function Office(props:Props){
  const {agents,active,viewport,zoom,setZoom,select,chat,projectId,room,owner,online,replay,reduced}=props
  const [layout,setLayout]=useState<Layout>(defaultLayout)
  const [follow,setFollow]=useState(false)
  const [sound,setSound]=useState(false)
  const [night,setNight]=useState(false)
  const [ambience]=useState(()=>new Ambience())
  const host=useRef<HTMLDivElement>(null)
  const pods=useRef(new Map<string,HTMLButtonElement>())
  const specialists=agents.filter(a=>a.id!=='xip')
  const order=[...new Set([...layout.seats.filter(id=>specialists.some(a=>a.id===id)),...specialists.map(a=>a.id)])]
  const people=agents.map(a=>({id:a.id,seat:order.indexOf(a.id)+1,status:props.state(a.id),group:props.collaboration(a.id)}))
  const still=reduced||replay||!online
  const live=useRef({agents,people,active,layout,follow,night,still,online,replay})
  const wake=useRef(()=>{})
  useLayoutEffect(()=>{
    live.current={agents,people,active,layout,follow,night,still,online,replay}
    wake.current()
  })
  const seating=JSON.stringify(people.map(({id,seat})=>[id,seat]))
  useEffect(()=>{
    const root=host.current!,view=viewport.current!
    const sim=new Simulation()
    const frames=new Frames()
    let display=canvasDisplay(root)
    let disposed=false,visible=true,dirty=true,raf=0,previous=0,time=0,lastPaint=-1
    let actors:Actor[]=[]
    function tick(now:number){
      raf=0
      if(disposed||!visible||document.hidden)return
      const {people,agents,active,follow,layout,night,still,online,replay}=live.current
      const dt=previous?Math.min(.1,(now-previous)/1000):0
      previous=now
      if(!still)time+=dt
      // Offline: hold the last known positions, without fabricating a return trip.
      if(online||replay||!actors.length)actors=sim.update(dt,people,still)
      if(!still)ambience.tick(dt,actors)
      else ambience.pause()
      for(const actor of actors){
        const el=pods.current.get(actor.id)
        if(!el)continue
        Object.assign(el.style,position(actor))
        el.dataset.action=actor.action
        if(follow&&active===actor.id){
          view.scrollLeft=el.offsetLeft-view.clientWidth/2
          view.scrollTop=el.offsetTop-view.clientHeight/2
        }
      }
      if(dirty||actors.some(a=>a.action==='walk')||time-lastPaint>=1/24){
        display.paint(frames.compose(layout,actors,agents,time,ambience,night,still))
        lastPaint=time
        dirty=false
      }
      if(!still)raf=requestAnimationFrame(tick)
    }
    function refresh(){
      dirty=true
      if(!raf&&!disposed&&visible&&!document.hidden)raf=requestAnimationFrame(tick)
    }
    function visibility(){
      previous=0
      if(document.hidden||!visible){
        cancelAnimationFrame(raf)
        raf=0
        ambience.pause()
      }else refresh()
    }
    wake.current=refresh
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;visibility()})
    observer.observe(view)
    document.addEventListener('visibilitychange',visibility)
    refresh()
    // First paint and software-only browsers share the same world and animation data.
    import('./gpu').then(async({gpuDisplay})=>{
      if(disposed)return
      const mount=await gpuDisplay()
      if(disposed){mount(document.createElement('div')).destroy();return}
      display.destroy()
      display=mount(root)
      refresh()
    }).catch(()=>{ /* Canvas is already live. */ })
    return()=>{
      disposed=true
      observer.disconnect()
      document.removeEventListener('visibilitychange',visibility)
      cancelAnimationFrame(raf)
      display.destroy()
      ambience.pause()
    }
  },[seating,viewport,ambience])
  useEffect(()=>()=>ambience.destroy(),[ambience])
  useEffect(()=>{
    const view=viewport.current!
    let drag:{x:number,y:number,left:number,top:number}|undefined
    function down(e:PointerEvent){
      if(e.button!==0||e.pointerType!=='mouse'||(e.target as Element).closest('button'))return
      view.setPointerCapture(e.pointerId)
      drag={x:e.clientX,y:e.clientY,left:view.scrollLeft,top:view.scrollTop}
    }
    function move(e:PointerEvent){
      if(!drag)return
      setFollow(false)
      view.scrollTo(drag.left+drag.x-e.clientX,drag.top+drag.y-e.clientY)
    }
    const end=()=>{drag=undefined}
    function wheel(e:WheelEvent){
      if(e.ctrlKey||e.metaKey||!e.deltaY)return
      const next=Math.min(250,Math.max(75,zoom-Math.sign(e.deltaY)*25))
      if(next===zoom)return
      e.preventDefault()
      const fraction=(view.scrollLeft+view.clientWidth/2)/view.scrollWidth
      const vertical=(view.scrollTop+view.clientHeight/2)/view.scrollHeight
      setZoom(next)
      requestAnimationFrame(()=>view.scrollTo(fraction*view.scrollWidth-view.clientWidth/2,vertical*view.scrollHeight-view.clientHeight/2))
    }
    view.addEventListener('pointerdown',down)
    view.addEventListener('pointermove',move)
    view.addEventListener('lostpointercapture',end)
    view.addEventListener('wheel',wheel,{passive:false})
    return()=>{
      view.removeEventListener('pointerdown',down)
      view.removeEventListener('pointermove',move)
      view.removeEventListener('lostpointercapture',end)
      view.removeEventListener('wheel',wheel)
    }
  },[viewport,zoom,setZoom])
  const specialist=agents.find(a=>a.id===active)
  return <>
    <div className={'floor-viewport'+(!online&&!replay?' disconnected':'')} ref={viewport}>
      <div className="office-stage" style={{width:`${zoom}%`,'--scale':zoom/100} as CSSProperties}>
        <div ref={host} className="office-art" aria-hidden="true"/>
        {people.map(({id,seat,status},i)=>{
          const agent=agents[i]
          const label=props.status(id)
          return <button key={id} ref={node=>{if(node)pods.current.set(id,node);else pods.current.delete(id)}}
            style={position(desks[seat])} className={'pod '+status} aria-pressed={id===active}
            title={`${agent.name} · ${label}`} onClick={()=>select(id)} onDoubleClick={()=>chat(id)}
            onKeyDown={e=>{if(e.key==='Enter'&&e.shiftKey){e.preventDefault();chat(id)}}}>
            <strong>{agent.name}</strong><small>{label}</small>
            <span className="say" aria-hidden="true">{status==='in_review'?'?':['failed','blocked','permission_blocked'].includes(status)?'!':status==='completed'?'✓':''}</span>
          </button>
        })}
        {people.map(({id,seat},i)=><button key={'desk'+id} className="map-object" style={position({...desks[seat],y:desks[seat].y-2})}
          aria-label={'Puesto de '+agents[i].name} title={agents[i].department+' · '+agents[i].name} onClick={()=>select(id)}/>)}
        {props.create&&<button className="map-object expand-office" title="Añadir especialista" aria-label="Ocupar puesto libre" style={position(expansion)} onClick={props.create}>+</button>}
        {props.inspect&&<button className="map-object" aria-label="Consultar reunión" title="Ver colaboración" style={position({
          x:meeting.reduce((n,p)=>n+p.x,0)/meeting.length,y:meeting.reduce((n,p)=>n+p.y,0)/meeting.length
        })} onClick={props.inspect}/>}
      </div>
    </div>
    <div className="office-hud">
      <span className="wing">{room?`Ala ${room+1}`:'Planta'} · {[...new Set(specialists.map(a=>a.department||a.name))].slice(0,2).join(' · ')||'Equipo'}</span>
      <button className="follow" aria-pressed={follow} title="Seguir al agente seleccionado" onClick={()=>{if(!follow&&zoom<150)setZoom(150);setFollow(!follow)}}>
        <Target size={16}/> <span>{specialist?.name}</span>
      </button>
      <button aria-pressed={night} aria-label="Luz nocturna" title="Luz nocturna" onClick={()=>setNight(!night)}>{night?<Sun size={16}/>:<Moon size={16}/>}</button>
      <button aria-pressed={sound} aria-label="Sonido ambiental" title="Sonido ambiental" onClick={()=>{ambience.enable(!sound);setSound(!sound)}}>{sound?<Volume2 size={16}/>:<VolumeX size={16}/>}</button>
      {projectId&&<LayoutEditor projectId={projectId} room={room} agents={specialists} owner={owner&&online&&!replay} onChange={setLayout}/>}
    </div>
  </>
}
