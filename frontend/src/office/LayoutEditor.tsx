import {useEffect, useRef, useState} from 'react'
import {api, type Agent} from '../api'
import {blocked, desks, drawWorld} from './world'
import './layout.css'

export type Layout = {
  theme:'warm'|'modern'|'future'
  seats:string[]
  items:{kind:string,x:number,y:number,rotation:number}[]
}
type Props = {projectId:string,room:number,agents:Agent[],owner:boolean,onChange:(layout:Layout)=>void}
type Saved = Layout & {version:number}
type Snapshot = {draft:Layout,slot:number}

// Only the rugs are walkable. All tiles are decorative, never navigation edits.
const slots = [
  ...[1,6,8,14,21,28].map(x=>({x,y:1})),
  ...[2,7,10,15,22,27].map(x=>({x,y:9}))
].filter(({x,y})=>blocked[y][x] === (y===1))
const themes = {warm:'Cálido',modern:'Moderno',future:'Futurista'}
const names:Record<string,string> = {print:'Cuadro',clock:'Reloj',rug:'Alfombra'}

export function drawLayout(ctx:CanvasRenderingContext2D,layout:Layout):void {
  const accent = {warm:'#ad4937', modern:'#166c72', future:'#8545c9'}[layout.theme]
  const light = layout.theme==='future'?'#86fffc':'#fff1c8'
  const ink = '#302a44'
  function rect(x:number,y:number,w:number,h:number,color:string){
    ctx.fillStyle=color
    ctx.fillRect(x,y,w,h)
  }
  for(const {kind,x,y,rotation} of layout.items){
    ctx.save()
    ctx.translate(x*32+16,y*32+16)
    if(y===1){
      // Below the hanging lamps and above the tips of the planters.
      ctx.translate(0,8)
      ctx.scale(.625,.625)
    }
    ctx.rotate(rotation*Math.PI/180)
    if(kind==='rug'){
      rect(-14,-10,28,20,accent)
      rect(-12,-8,24,16,light)
      rect(-10,-6,20,12,accent)
      for(const side of [-16,14]) for(let i=-8;i<=8;i+=4) rect(side,i,2,2,light)
      rect(-5,-1,10,2,light)
      rect(-3,-3,6,6,light)
      rect(-1,-1,2,2,accent)
    }else if(kind==='clock'){
      rect(-10,-13,20,26,ink)
      rect(-13,-10,26,20,ink)
      rect(-10,-10,20,20,light)
      rect(-1,-8,2,10,ink)
      rect(0,0,7,2,ink)
      rect(-2,-2,4,4,accent)
    }else if(kind==='print'){
      rect(-14,-12,28,24,ink)
      rect(-12,-10,24,20,light)
      rect(-10,-8,20,16,'#7dbac8')
      rect(3,-6,5,5,light)
      for(let i=0;i<5;i++) rect(-10+i*2,6-i*2,20-i*4,2,accent)
      rect(-10,5,20,3,'#28675a')
    }
    ctx.restore()
  }
}

export function LayoutEditor(props:Props){
  const ids = props.agents.map(a=>a.id)
  return <RoomEditor key={JSON.stringify([props.projectId,props.room,props.owner,ids])} {...props}/>
}

function RoomEditor({projectId,room,agents,owner,onChange}:Props){
  const path = `/projects/${encodeURIComponent(projectId)}/rooms/${room}/layout`
  const [initial] = useState<Layout>(()=>({theme:(['warm','modern','future'] as const)[room%3],seats:agents.map(a=>a.id),items:[]}))
  const [saved,setSaved] = useState<Saved>()
  const [draft,setDraft] = useState<Layout>(initial)
  const [history,setHistory] = useState<Snapshot[]>([])
  const [future,setFuture] = useState<Snapshot[]>([])
  const [error,setError] = useState('')
  const [reload,setReload] = useState(0)
  const [busy,setBusy] = useState(false)
  const [slot,setSlot] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const preview = useRef<HTMLCanvasElement>(null)
  const selected = slots[slot]
  const item = draft.items.find(i=>i.x===selected.x && i.y===selected.y)
  const destinations = slots.filter(s=>s.y===selected.y && !draft.items.some(i=>i.x===s.x && i.y===s.y))

  function resetDraft(layout:Layout){
    setDraft(layout)
    setHistory([])
    setFuture([])
  }

  useEffect(()=>{
    if(!projectId) return
    const controller = new AbortController()
    setError('')
    setBusy(true)
    api<Saved>(path,{signal:controller.signal}).then(result=>{
      if(controller.signal.aborted) return
      if(!Array.isArray(result?.seats) || !Array.isArray(result.items) ||
        !Object.hasOwn(themes,result.theme) || !Number.isInteger(result.version)){
        throw new Error('No se pudo leer la distribución de la sala.')
      }
      setSaved(result)
      resetDraft(result)
    }).catch(e=>{if(!controller.signal.aborted) setError(e.message)})
      .finally(()=>{if(!controller.signal.aborted) setBusy(false)})
    return ()=>controller.abort()
  },[path,projectId,reload])

  useEffect(()=>{
    const {theme,seats,items}=draft
    onChange({theme,seats,items})
  },[draft,onChange])
  useEffect(()=>{
    const ctx = preview.current?.getContext('2d')
    if(!ctx) return
    drawWorld(ctx,draft.theme)
    drawLayout(ctx,draft)
    ctx.textAlign='center'
    ctx.font='bold 26px sans-serif'
    draft.seats.forEach((_,i)=>{
      const {x,y}=desks[i+1]
      ctx.fillStyle='#153e34'
      ctx.fillRect(x*32,y*32,32,32)
      ctx.fillStyle='white'
      ctx.fillText(String(i+1),x*32+16,y*32+25)
    })
    slots.forEach(({x,y},i)=>{
      ctx.strokeStyle=i===slot?'#162438':'#ffffffaa'
      ctx.lineWidth=i===slot?8:3
      ctx.strokeRect(x*32-4,y*32-4,40,40)
      if(i===slot){
        ctx.strokeStyle='#ffda65'
        ctx.lineWidth=4
        ctx.strokeRect(x*32-4,y*32-4,40,40)
      }
    })
  },[draft,slot])

  function edit(next:Layout){
    setHistory(h=>[...h.slice(-49),{draft,slot}])
    setFuture([])
    setDraft(next)
  }
  function step(redo:boolean){
    const stack=redo?future:history
    const next=stack.at(-1)
    if(!next) return
    if(redo){
      setFuture(future.slice(0,-1))
      setHistory([...history,{draft,slot}])
    }else{
      setHistory(history.slice(0,-1))
      setFuture([...future,{draft,slot}])
    }
    setDraft(next.draft)
    setSlot(next.slot)
  }
  function move(index:number){
    const destination=slots[index]
    if(!item || !destinations.includes(destination)) return
    edit({...draft,items:draft.items.map(i=>i===item?{...i,...destination}:i)})
    setSlot(index)
  }
  function decorate(kind:string,rotation=0){
    const items = draft.items.filter(i=>i!==item)
    if(kind) items.push({...selected,kind,rotation})
    edit({...draft,items})
  }
  function cancel(){
    if(busy && saved) return
    resetDraft(saved??initial)
    if(saved) setError('')
    dialog.current?.close()
  }
  async function save(){
    if(!saved || busy) return
    setBusy(true)
    setError('')
    try{
      const {theme,seats,items} = draft
      const result = await api<Saved>(path,{method:'PUT',body:JSON.stringify({theme,seats,items,expected_version:saved.version})})
      setSaved(result)
      resetDraft(result)
      dialog.current?.close()
    }catch(e){setError((e as Error).message)}
    finally{setBusy(false)}
  }
  if(!owner || !projectId) return null
  return <>
    <button type="button" className="secondary small-btn" aria-haspopup="dialog" onClick={()=>dialog.current?.showModal()}>Distribución</button>
    <dialog className="layout-editor" ref={dialog} aria-label="Distribución de la sala"
      onCancel={e=>{e.preventDefault();cancel()}} onKeyDown={e=>e.stopPropagation()}>
      <h2>Distribución · Sala {room+1}</h2>
      <canvas ref={preview} width={960} height={608} aria-label="Vista previa de puestos y decoración"
        onClick={e=>{
          const box=e.currentTarget.getBoundingClientRect()
          const x=(e.clientX-box.left)*30/box.width
          const y=(e.clientY-box.top)*19/box.height
          const index=slots.findIndex(s=>Math.abs(s.x+.5-x)<1 && Math.abs(s.y+.5-y)<1)
          if(index>=0) setSlot(index)
        }}/>
      {error && <div role="alert">{error} <button type="button" disabled={busy} onClick={()=>setReload(n=>n+1)}>Recargar sala</button></div>}
      {busy && <p role="status">Sincronizando distribución…</p>}
      <fieldset disabled={busy||!saved}>
        <legend>Ambiente</legend>
        <div className="layout-actions">
          {Object.entries(themes).map(([theme,label])=><button type="button" key={theme} aria-pressed={draft.theme===theme}
            onClick={()=>edit({...draft,theme:theme as Layout['theme']})}>{label}</button>)}
        </div>
        {!!agents.length && <div className="layout-seats">
          {draft.seats.map((id,i)=><label key={i}>Puesto {i+1}
            <select value={id} onChange={e=>{
              const seats=[...draft.seats]
              seats[seats.indexOf(e.target.value)]=id
              seats[i]=e.target.value
              edit({...draft,seats})
            }}>{agents.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select>
          </label>)}
        </div>}
        <div className="layout-actions">
          <label>Ubicación<select value={slot} onChange={e=>setSlot(+e.target.value)}>
            {slots.map(({x,y},i)=>{
              const placed=draft.items.find(a=>a.x===x && a.y===y)
              return <option value={i} key={i}>{y===1?'Pared':'Suelo'} {i%6+1}{placed?' · '+names[placed.kind]:''}</option>
            })}
          </select></label>
          <label>Decoración<select value={item?.kind??''} onChange={e=>decorate(e.target.value)}>
            <option value="">Sin decoración</option>
            {(selected.y===1?['print','clock']:['rug']).map(k=><option key={k} value={k}>{names[k]}</option>)}
          </select></label>
          <label>Mover a<select disabled={!item||!destinations.length} value="" onChange={e=>move(+e.target.value)}>
            <option value="" disabled>{item&&!destinations.length?'Sin espacio':'Destino'}</option>
            {destinations.map(s=>{
              const i=slots.indexOf(s)
              return <option key={i} value={i}>{s.y===1?'Pared':'Suelo'} {i%6+1}</option>
            })}
          </select></label>
          <button type="button" disabled={!item} onClick={()=>item && decorate(item.kind,(item.rotation+90)%360)}>Girar {item?.rotation??0}°</button>
          <button type="button" disabled={!item} onClick={()=>decorate('')}>Quitar</button>
        </div>
      </fieldset>
      <div className="layout-actions">
        <button type="button" disabled={busy||!history.length} onClick={()=>step(false)}>Deshacer</button>
        <button type="button" disabled={busy||!future.length} onClick={()=>step(true)}>Rehacer</button>
        <button type="button" disabled={busy||!saved} onClick={()=>edit(initial)}>Restablecer</button>
        <button type="button" disabled={busy && !!saved} onClick={cancel}>Cancelar</button>
        <button type="button" className="primary" disabled={busy||!saved} onClick={save}>Guardar</button>
      </div>
    </dialog>
  </>
}
