import React,{useState,useEffect,useCallback,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {Armchair,ArrowUpRight,ArrowRight,BookOpen,Check,CheckCheck,ChevronRight,Clock,Download,Folder,GitBranch,History,LayoutDashboard,LogOut,MessageCircle,MoreHorizontal,Plus,RefreshCw,Search,Send,ShieldCheck,SquareCheck,WifiOff,X} from 'lucide-react';
import {api,post} from './api';
import type {Agent,Project,Doc,Note,Context,Task,EventRow,Conversation,ChatMessage,User} from './api';
import './style.css';
import {Studio} from './Studio';
import {Bell,Moon,PanelLeftClose,PanelLeftOpen,Sun} from 'lucide-react';

const STATUS:Record<string,string>={pending:'Pendiente',in_progress:'En curso',blocked:'Bloqueada',in_review:'En revisión',completed:'Completada',failed:'Fallida',proposed:'Propuesta',active:'Vigente',superseded:'Sustituida',rejected:'Rechazada',verified:'Verificado',archived:'Archivado'};
const ACTIONS:Record<string,string>={
 'agent.created':'Agente creado',
 'task.consulted_xip':'Consulta a Xip para reasignar el encargo',
 'schedule.paused':'Programación pausada','schedule.resumed':'Programación reanudada',
 'schedule.skipped':'Turno omitido por trabajo en curso','demo.initialized':'Oficina de demostración preparada','rule.proposed':'Regla propuesta','rule.approved':'Regla aprobada','rule.correction_proposed':'Corrección de regla propuesta','rule.rejected':'Regla rechazada','rule.archived':'Regla archivada','decision.proposed':'Decisión propuesta','decision.approved':'Decisión aprobada','decision.correction_proposed':'Corrección de decisión propuesta','decision.rejected':'Decisión rechazada','decision.archived':'Decisión archivada','knowledge.proposed':'Conocimiento propuesto','knowledge.verified':'Conocimiento verificado','knowledge.archived':'Conocimiento archivado','knowledge.deleted':'Nota eliminada','conversation.created':'Conversación creada','conversation.answered_simulated':'Respuesta simulada guardada','conversation.deleted':'Conversación eliminada','project.created':'Proyecto creado','project.members_changed':'Permisos del proyecto actualizados','task.pending':'Trabajo en cola','task.in_progress':'Trabajo en curso','task.delegated':'Tarea delegada por Xip','task.completed':'Trabajo completado','task.in_review':'Propuesta lista para revisión','task.blocked':'Trabajo bloqueado','task.failed':'Trabajo fallido','task.lease_recovered':'Trabajo interrumpido recuperado','task.permission_blocked':'Trabajo bloqueado por permisos'};
const when=(date:string|null)=>date?new Date(date).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'}):'Sin verificar';
const nav=[['office','La oficina',LayoutDashboard],['chat','Conversaciones',MessageCircle],['memory','Memoria y reglas',BookOpen],['projects','Proyectos',Folder],['tasks','Tareas',SquareCheck],['audit','Actividad',History]] as const;

import {Avatar} from './Avatar';
function Badge({status}:{status:string}){return <span className={'badge '+status}>{STATUS[status]||status}</span>}
function Sources({sources}:{sources:Context['sources']}){return <details className="sources"><summary>{sources.length} fuentes utilizadas</summary><ul>{sources.map(s=><li key={s.id}><strong>{s.title||({history:'Mensaje anterior · sin verificar',result:'Resultado anterior'} as Record<string,string>)[s.kind]||s.kind}</strong><p>{s.content}</p><small>{s.source} · {when(s.verified_at)} · {s.scope}</small></li>)}</ul></details>}
function Empty({title,children}:{title:string;children?:React.ReactNode}){return <div className="empty"><BookOpen size={28}/><h3>{title}</h3>{children&&<p>{children}</p>}</div>}
function TaskBoard({roots,tasks,agents,selected,onSelect,initialFilter='all'}:{roots:Task[];tasks:Task[];agents:Agent[];selected:string|null;onSelect:(id:string)=>void;initialFilter?:string}){
 const [view,setView]=useState<'list'|'board'>(()=>window.matchMedia('(max-width:767px)').matches?'list':'board')
 const [filter,setFilter]=useState(initialFilter)
 const [filterAgent,setFilterAgent]=useState('all')
 const states=['pending','in_progress','blocked','in_review','completed','failed']
 const filtered=roots.filter(t=>(filter==='all'||t.status===filter)&&(filterAgent==='all'||t.agent_id===filterAgent||tasks.some(c=>c.parent_id===t.id&&c.agent_id===filterAgent)))
 const card=(task:Task)=><button key={task.id} className={'task-card '+(selected===task.id?'selected':'')} onClick={()=>onSelect(task.id)}>
  <span className="task-id">COLAB · {task.id.slice(0,6)}</span><h3>{task.objective}</h3>
  <div className="task-participants">{[...new Set([task.agent_id,...tasks.filter(c=>c.parent_id===task.id).map(c=>c.agent_id)])].map(id=>agents.find(a=>a.id===id)).filter((a):a is Agent=>!!a).map(a=><span key={a.id} title={a.name}><Avatar agent={a} size={25}/></span>)}
   <small>{tasks.filter(c=>c.parent_id===task.id&&c.status==='completed').length}/{tasks.filter(c=>c.parent_id===task.id).length} aportaciones</small>
  </div><span className="task-progress"><i style={{width:(tasks.filter(c=>c.parent_id===task.id).length?100*tasks.filter(c=>c.parent_id===task.id&&c.status==='completed').length/tasks.filter(c=>c.parent_id===task.id).length:0)+'%'}}/></span>
 </button>
 return <section className="task-browser" aria-label="Colaboraciones">
  <div className="task-browser-tools"><label>Estado<select aria-label="Filtrar tareas por estado" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Todos los estados</option>{states.map(s=><option key={s} value={s}>{STATUS[s]}</option>)}</select></label>
   <label>Agente<select aria-label="Filtrar tareas por agente" value={filterAgent} onChange={e=>setFilterAgent(e.target.value)}><option value="all">Todos los agentes</option>{agents.filter(a=>tasks.some(t=>t.agent_id===a.id)).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
   <div className="view-switch" role="group" aria-label="Vista de tareas"><button aria-pressed={view==='list'} onClick={()=>setView('list')}>Lista</button><button aria-pressed={view==='board'} onClick={()=>setView('board')}>Tablero</button></div>
  </div>
  {view==='list'?<div className="task-list-view">{filtered.map(card)}{!filtered.length&&<Empty title={roots.length?'No hay tareas con este estado':'Aún no hay colaboraciones'}>Cuando encargues trabajo al equipo, aparecerá aquí.</Empty>}</div>:
   <div className="kanban">{states.map(s=>({s,items:filtered.filter(t=>t.status===s)})).filter(col=>col.items.length>0).map(({s,items})=><section className="kanban-column" key={s}><h2><span className={'status-dot '+s}/>{STATUS[s]}<b>{items.length}</b></h2>{items.map(card)}</section>)}
    {!filtered.length&&<Empty title={roots.length?'No hay tareas con este estado':'Aún no hay colaboraciones'}>Prueba otro filtro o crea una colaboración.</Empty>}
   </div>}
 </section>
}
function Modal({title,children,close}:{title:string;children:React.ReactNode;close:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  const titleId=React.useId();
  React.useLayoutEffect(()=>{const d=ref.current;d?.showModal();d?.querySelector<HTMLInputElement>('[data-initial-focus]')?.focus();return()=>d?.close()},[]);
  return <dialog ref={ref} aria-labelledby={titleId} onCancel={e=>{e.preventDefault();close()}}><div className="modal-title"><h2 id={titleId}>{title}</h2><button className="icon-btn" aria-label="Cerrar diálogo" onClick={close}><X size={20}/></button></div>{children}</dialog>
}

function Login({done}:{done:(u:User)=>void}){
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError('');const f=new FormData(e.currentTarget);try{done(await post<User>('/auth/login',Object.fromEntries(f)))}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 return <div className="login"><section className="login-art"><div className="brand"><Armchair/><span>oficina<span className="brand-accent">.ia</span></span></div><div><span className="eyebrow">TU EQUIPO, EN UN MISMO LUGAR</span><h1>Las buenas ideas<br/>trabajan en equipo.</h1><p>Distintas perspectivas. Una memoria compartida.<br/>Y tú, al mando de cada decisión.</p><div className="login-illustration"><div className="paper"><BookOpen size={38}/><span>REGLAS → CONTEXTO → PROPUESTAS</span></div><span className="orbit o1">H</span><span className="orbit o2">I</span><span className="orbit o3">S</span><span className="orbit o4">D</span><span className="orbit center">Xip</span></div></div><small>Prototipo local · Solo datos de demostración</small></section><section className="login-form"><span className="badge active">ESPACIO PRIVADO</span><h2>Bienvenido a la oficina</h2><p>Inicia sesión con tu cuenta local.</p><form onSubmit={submit}><label>Usuario<input name="username" autoComplete="username" required defaultValue="propietario"/></label><label>Contraseña<input name="password" type="password" autoComplete="current-password" required/></label>{error&&<p className="form-error" role="alert">{error}</p>}<button className="primary" disabled={busy}>{busy?'Entrando…':'Entrar a la oficina'}<ArrowRight size={18}/></button></form><p className="muted small">Las credenciales de desarrollo están en el archivo privado .env del proyecto. No se conectan servicios reales.</p></section></div>
}

function ScopeFields({defaultScope='project',initialAgent,initialProject,agents,projects,user}:{defaultScope?:string;initialAgent:string;initialProject:string;agents:Agent[];projects:Project[];user:User}){
 const owner=user.role==='owner';
  const [scope,setScope]=useState(defaultScope);
  return <div className="form-row"><label>Ámbito<select aria-label="Ámbito" name="scope" value={scope} onChange={e=>setScope(e.target.value)}><option value="project">Proyecto compartido</option><option value="agent">Privado de un agente</option>{owner&&<option value="global">Toda la oficina</option>}</select></label>{scope==='agent'?<label>Agente<select aria-label="Agente" name="agent_id" defaultValue={initialAgent}>{agents.filter(a=>owner||a.id===user?.agent_id).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>:scope==='project'?<label>Proyecto<select aria-label="Proyecto" name="project_id" defaultValue={initialProject}>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>:null}</div>
 }

import {CharacterPreview} from './office/CharacterPreview'
function AgentFields({project}:{project?:Project}){
 const [name,setName]=useState('')
 const [color,setColor]=useState('#377569')
 const [hairstyle,setHairstyle]=useState<'short'|'curly'|'long'|'bob'>('short')
 const [hairColor,setHairColor]=useState('#35443f')
 const [skin,setSkin]=useState('#efbc91')
 const [accessory,setAccessory]=useState<'none'|'glasses'|'headset'|'cap'>('none')
 return <>
  <div className="agent-preview">
   <CharacterPreview agent={{id:'preview',name,color,department:'',function:'',appearance:{hairstyle,hair_color:hairColor,accessory,skin}}}/>
   <strong>{name.trim()||'Nuevo especialista'}</strong>
   <label>Color<input type="color" name="color" value={color} onChange={e=>setColor(e.target.value)}/></label>
  </div>
  <label>Nombre<input name="name" required maxLength={40} placeholder="Ej.: Viajes" value={name} onChange={e=>setName(e.target.value)}/></label>
  <label>Función<textarea name="function" required minLength={3} maxLength={240} rows={2} placeholder="Ej.: Organiza itinerarios y compara rutas"/></label>
  <label>Palabras clave (opcional)<input name="keywords" placeholder="tren, vuelos, alojamiento"/>
   <small>Escribe hasta 20 términos separados por comas. Xip los usará para repartir encargos en los proyectos autorizados.</small>
  </label>
  <label>Departamento (opcional)<input name="department" maxLength={48} placeholder={name||'Se usará el nombre del agente'}/></label>
  <fieldset className="avatar-customizer"><legend>Aspecto del agente</legend>
   <label>Tono de piel<select name="skin" value={skin} onChange={e=>setSkin(e.target.value)}><option value="#ffdbc4">Porcelana</option><option value="#efbc91">Arena</option><option value="#cb8963">Ámbar</option><option value="#995f43">Cobre</option><option value="#704533">Caoba</option></select></label>
   <label>Peinado<select name="hairstyle" value={hairstyle} onChange={e=>setHairstyle(e.target.value as typeof hairstyle)}><option value="short">Corto</option><option value="curly">Rizado</option><option value="long">Largo</option><option value="bob">Bob</option></select></label>
   <label>Color de pelo<select name="hair_color" value={hairColor} onChange={e=>setHairColor(e.target.value)}><option value="#35443f">Castaño oscuro</option><option value="#79442b">Castaño</option><option value="#8b6038">Avellana</option><option value="#6a4d75">Violeta</option></select></label>
   <label>Accesorio<select name="accessory" value={accessory} onChange={e=>setAccessory(e.target.value as typeof accessory)}><option value="none">Ninguno</option><option value="glasses">Gafas</option><option value="headset">Auriculares</option><option value="cap">Gorra</option></select></label>
  </fieldset>
  {project&&<label className="checkbox"><input type="checkbox" name="project_id" value={project.id}/>Autorizar lectura y propuestas en «{project.name}»</label>}
  <small className="muted">Sin autorización, empieza con chat privado. Puedes añadir proyectos en Proyectos → Editar permisos. Las respuestas son simuladas.</small>
 </>
}

function usePreference(key:string){
 const [enabled,setEnabled]=useState(()=>{try{return localStorage.getItem(key)==='1'}catch{return false}})
 return [enabled,()=>{setEnabled(!enabled);try{localStorage.setItem(key,enabled?'0':'1')}catch{/* Solo esta sesión */}}] as const
}

type Shortcut={id:string;label:string;group:string;run:()=>void}
function Finder({alerts,items,close}:{alerts:boolean;items:Shortcut[];close:()=>void}){
 const [query,setQuery]=useState('')
 const normalize=(text:string)=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
 const term=normalize(query.trim())
 const matches=items.filter(item=>normalize(item.group+' '+item.label).includes(term))
 function choose(item:Shortcut){close();item.run()}
 return <Modal title={alerts?'Notificaciones':'Buscar en la oficina'} close={close}>
  <div className="finder" onKeyDown={e=>{
   if(!['ArrowDown','ArrowUp'].includes(e.key))return
   const controls=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('input,button'))
   e.preventDefault()
   controls[(controls.indexOf(e.target as HTMLElement)+(e.key==='ArrowDown'?1:-1)+controls.length)%controls.length]?.focus()
  }}>
   {alerts?<p className="muted">Tareas del proyecto activo que necesitan atención.</p>:
    <label className="search"><Search size={18}/><input data-initial-focus type="search" aria-label="Búsqueda global" placeholder="Sección, proyecto, agente, tarea o documento…" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&matches.length&&!e.nativeEvent.isComposing){e.preventDefault();choose(matches[0])}}}/></label>}
   <div className="results">
    {matches.map(item=><button key={item.id} onClick={()=>choose(item)}><span><small>{item.group}</small>{item.label}</span><ArrowUpRight size={17}/></button>)}
    {!matches.length&&<Empty title={alerts?'Todo al día':'Sin coincidencias'}>{alerts?'Aquí verás las revisiones, bloqueos y fallos.':'Prueba otro nombre o cambia de proyecto.'}</Empty>}
   </div>
   <small className="muted">{alerts?'Esc para cerrar':'↑ ↓ para recorrer · Intro para abrir · Esc para cerrar'}</small>
  </div>
 </Modal>
}

function App(){
 const [user,setUser]=useState<User|null>(null),[checking,setChecking]=useState(true)
 const [dark,toggleDark]=usePreference('office.dark')
 React.useLayoutEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light'},[dark])
 useEffect(()=>{
  api<User>('/auth/me').then(setUser).catch(()=>{}).finally(()=>setChecking(false))
  const handler=()=>setUser(null)
  window.addEventListener('office-unauthorized',handler)
  return()=>window.removeEventListener('office-unauthorized',handler)
 },[])
 if(checking)return <Loading/>
 if(!user)return <Login done={setUser}/>
 return <Workspace user={user} logout={()=>setUser(null)} dark={dark} toggleDark={toggleDark}/>
}
function Loading(){return <div className="loading" role="status"><Armchair size={40}/><p>Abriendo la oficina…</p></div>}

function Workspace({user,logout,dark,toggleDark}:{user:User;logout:()=>void;dark:boolean;toggleDark:()=>void}){
 const [collapsed,toggleCollapsed]=usePreference('office.compact')
 const [finder,setFinder]=useState<'search'|'alerts'|null>(null)
 const [ready,setReady]=useState(false)
 const [created,setCreated]=useState('')
 const [mobileMore,setMobileMore]=useState(false)
 const [dockChat,setDockChat]=useState(false)
 const dockTrigger=useRef<HTMLElement|null>(null)
 const chatDrafts=useRef(new Map<string,string>())
 const [taskFilter,setTaskFilter]=useState('all')
 const [page,setPage]=useState('office');
 const [agents,setAgents]=useState<Agent[]>([]),[projects,setProjects]=useState<Project[]>([]),[docs,setDocs]=useState<Doc[]>([]),[notes,setNotes]=useState<Note[]>([]),[tasks,setTasks]=useState<Task[]>([]),[events,setEvents]=useState<EventRow[]>([]);
 const [project,setProject]=useState('oficina-demo'),[agentId,setAgentId]=useState('xip'),[error,setError]=useState(''),[online,setOnline]=useState(true),[modal,setModal]=useState<{type:string;doc?:Doc;project?:Project;recipient?:string;draft?:string}|null>(null),[busy,setBusy]=useState(false),[memoryTab,setMemoryTab]=useState('rule'),[search,setSearch]=useState('');
 const [selectedTask,setSelectedTask]=useState<string|null>(null),[ctx,setCtx]=useState<Context|null>(null);
 const taskKey=useRef<{objective:string;project:string;key:string}|null>(null);
 const owner=user?.role==='owner';
 const refresh=useCallback(async()=>{
  try{const [a,p,d,n,t,e]=await Promise.all([api<Agent[]>('/agents'),api<Project[]>('/projects'),api<Doc[]>('/documents'),api<Note[]>('/knowledge'),api<Task[]>('/tasks'),api<EventRow[]>('/events')]);setAgents(a);setProjects(p);setDocs(d);setNotes(n);setTasks(t);setEvents(e);setOnline(true);setReady(true)}catch(e){setOnline(false);throw e}
 },[]);
 useEffect(()=>{refresh().catch(()=>{});const t=setInterval(()=>refresh().catch(()=>{}),2500);return()=>clearInterval(t)},[refresh]);
 useEffect(()=>{
  function shortcut(e:KeyboardEvent){
   if(e.key==='Escape')setMobileMore(false)
   if(!ready||dockChat||document.fullscreenElement||document.querySelector('dialog[open], [aria-modal=true]')||e.isComposing)return
   const editing=e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable]')
   if(((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')||(!editing&&e.key==='/'&&!e.ctrlKey&&!e.metaKey)){
    e.preventDefault();setMobileMore(false);setFinder('search')
   }
  }
  window.addEventListener('keydown',shortcut)
  return()=>window.removeEventListener('keydown',shortcut)
 },[ready,dockChat])
 useEffect(()=>{window.scrollTo(0,0)},[page])
 useEffect(()=>{if(user?.agent_id)setAgentId(user.agent_id)},[user]);
 async function act(action:()=>Promise<unknown>){setBusy(true);setError('');try{await action();await refresh()}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
  const selectedAgent=owner?(agents.find(a=>a.id===agentId)||agents[0]):agents.find(a=>a.id===user.agent_id);
  const projectTasks=tasks.filter(t=>t.project_id===project),roots=projectTasks.filter(t=>!t.parent_id);
   const projectMembers=agents.filter(a=>projects.find(p=>p.id===project)?.agents.includes(a.id));
   const visibleMembers=projectMembers.filter(a=>owner||a.id===user?.agent_id);
   const visibleAgentIds=new Set(visibleMembers.map(a=>a.id));
   const liveAgents=new Set(projectTasks.filter(t=>t.status==='in_progress'&&visibleAgentIds.has(t.agent_id)).map(t=>t.agent_id));
   const reviewRoots=projectTasks.filter(t=>!t.parent_id&&t.status==='in_review');
 useEffect(()=>{if(projects.length&&!projects.some(p=>p.id===project))setProject(projects[0].id)},[projects,project]);
 const projectName=(id:string|null)=>projects.find(p=>p.id===id)?.name||'Sin proyecto';
 const scopeName=(r:{scope:string;agent_id:string|null;project_id:string|null})=>r.scope==='global'?'Toda la oficina':r.scope==='agent'?'Privado · '+(agents.find(a=>a.id===r.agent_id)?.name||r.agent_id):projectName(r.project_id);
  const openChat=(aid:string)=>{setAgentId(aid);setPage('chat')};
   const openDockedChat=(aid:string)=>{if(!dockChat)dockTrigger.current=document.activeElement as HTMLElement;setAgentId(aid);setDockChat(true)};
   const closeDockedChat=()=>{setDockChat(false);requestAnimationFrame(()=>dockTrigger.current?.focus())};
   const dock=useRef<HTMLDialogElement>(null)
   React.useLayoutEffect(()=>{
    const dialog=dock.current
    if(!dockChat||!dialog)return
    dialog.showModal()
    dialog.querySelector<HTMLButtonElement>('.chat-header button')?.focus()
    return()=>dialog.close()
   },[dockChat])
 async function createTask(objective:string,recipient:string,interval:string){
  const signature=JSON.stringify([objective,recipient,interval])
  if(!taskKey.current||taskKey.current.objective!==signature||taskKey.current.project!==project)taskKey.current={objective:signature,project,key:crypto.randomUUID()};
  const t=await post<Task>('/tasks',{project_id:project,objective,requested_agent_id:recipient||null,interval_hours:Number(interval)||null},{'Idempotency-Key':taskKey.current.key});
   taskKey.current=null;setSelectedTask(t.id);if(page==='chat'||dockChat){setPage('tasks');if(dockChat)setDockChat(false)}setModal(null);
 }

 function formScope(f:FormData){return {scope:f.get('scope'),agent_id:f.get('scope')==='agent'?f.get('agent_id'):null,project_id:f.get('scope')==='project'?f.get('project_id'):null}}
 async function formSubmit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();if(!online||busy)return;const f=new FormData(e.currentTarget);const text=(k:string)=>String(f.get(k)||'');await act(async()=>{
  if(modal?.type==='task')await createTask(text('objective'),text('recipient'),text('interval'));
  else if(modal?.type==='agent'){
   const agent=await post<Agent>('/agents',{
    name:text('name'),function:text('function'),color:text('color'),department:text('department'),
     keywords:text('keywords').split(',').map(s=>s.trim()).filter(Boolean),project_id:f.get('project_id'),
     appearance:{hairstyle:text('hairstyle'),hair_color:text('hair_color'),accessory:text('accessory'),skin:text('skin')}
   })
    if(f.get('project_id'))setCreated(agent.id)
    else {setAgentId(agent.id);setPage('chat')}
    setModal(null)
  }else if(modal?.type==='project'){
   const payload={name:text('name'),summary:text('summary'),agents:f.getAll('agents')};
   if(modal.project){await api('/projects/'+modal.project.id+'/members',{method:'PUT',body:JSON.stringify(payload)})}
   else{const p=await post<Project>('/projects',payload);setProject(p.id)}setModal(null);
  }else if(modal?.type==='document'){
   await post('/documents',{...formScope(f),kind:memoryTab==='decision'?'decision':'rule',title:text('title'),content:text('content'),reason:text('reason'),source:text('source')});setModal(null);
  }else if(modal?.type==='correction'&&modal.doc){await post('/documents/'+modal.doc.id+'/proposals',{content:text('content'),reason:text('reason'),source:text('source'),expected_version:modal.doc.head_version});setModal(null)}
  else if(modal?.type==='note'){
   await post('/knowledge',{...formScope(f),content:text('content'),source:text('source'),kind:'knowledge',topic_key:text('topic')||null,expires_at:text('expires')?new Date(text('expires')).toISOString():null});setModal(null);
  }
 })}
 if(!ready)return online?<Loading/>:<div className="loading" role="status"><WifiOff/><p>No se pudo abrir la oficina. Reintentando conexión…</p><button className="secondary" onClick={()=>refresh().catch(()=>{})}>Reintentar</button></div>
 const taskDetail=projectTasks.find(t=>t.id===selectedTask);
 const navigate=(key:string)=>{setPage(key);setMobileMore(false);setError('')}
 const signOut=async()=>{try{await post('/auth/logout');chatDrafts.current.clear();logout()}catch(e){setError((e as Error).message)}}
 const createAgent=()=>{setError('');setModal({type:'agent'})}
 const activeProject=projects.find(p=>p.id===project)
 const accessible=activeProject&&(owner||activeProject.agents.includes(user.agent_id||''))
 const searchableTasks=accessible?roots.filter(t=>owner||t.agent_id===user.agent_id):[]
 const alerts=searchableTasks.filter(t=>['in_review','blocked','failed'].includes(t.status))
 const taskLink=(t:Task)=>({id:'task:'+t.id,group:'Tarea · '+STATUS[t.status],label:t.objective,run:()=>{
  navigate('tasks');setTaskFilter('all');setSelectedTask(t.id)
  requestAnimationFrame(()=>document.querySelector('.task-detail')?.scrollIntoView({block:'start'}))
 }})
 const items:Shortcut[]=finder==='alerts'?alerts.map(taskLink):finder==='search'?[
  ...nav.map(([key,label])=>({id:'page:'+key,group:'Ir a',label,run:()=>navigate(key)})),
  ...projects.filter(p=>owner||p.agents.includes(user.agent_id||'')).map(p=>({id:'project:'+p.id,group:'Proyecto',label:p.name,run:()=>{setProject(p.id);navigate('office')}})),
  ...visibleMembers.map(a=>({id:'agent:'+a.id,group:'Conversar',label:a.name,run:()=>openChat(a.id)})),
  ...searchableTasks.map(taskLink),
  ...docs.filter(d=>d.scope==='global'||(accessible&&d.scope==='project'&&d.project_id===project)).map(d=>({
   id:'doc:'+d.id,group:d.kind==='decision'?'Decisión':'Regla',label:d.title,run:()=>{setMemoryTab(d.kind);setSearch(d.title);navigate('memory')}
  }))
 ]:[]
 const themeLabel=dark?'Usar tema claro':'Usar tema oscuro'
 return <div className={'shell'+(collapsed?' compact':'')}><a href="#main" className="skip">Saltar al contenido</a>
  <aside className="sidebar" id="sidebar">
   <div className="brand"><Armchair size={28}/><span>oficina<span className="brand-accent">.ia</span></span></div>
   <div className="workspace-label">NAVEGACIÓN</div>
   <nav aria-label="Navegación principal">{nav.map(([key,label,Icon])=>
    <button key={key} title={label} aria-label={label} aria-current={page===key?'page':undefined} className={page===key?'nav-active':''} onClick={()=>navigate(key)}>
     <Icon size={19}/><span data-short={key==='chat'?'Chat':key==='memory'?'Memoria':key==='office'?'Oficina':label}>{label}</span>{key==='tasks'&&reviewRoots.length>0&&<b className="nav-count" aria-hidden="true">{reviewRoots.length}</b>}
    </button>)}
    <button className={'mobile-more '+(['tasks','audit'].includes(page)?'nav-active':'')} aria-expanded={mobileMore} onClick={()=>setMobileMore(!mobileMore)}><MoreHorizontal size={19}/><span>Más</span></button>
   </nav>
   {mobileMore&&<div className="mobile-more-menu">{nav.slice(2).map(([key,label,Icon])=><button key={key} onClick={()=>navigate(key)}><Icon size={17}/>{label}</button>)}</div>}
   <div className="team-label">TU EQUIPO <span>{visibleMembers.length}</span></div>
   <div className="team-list">{visibleMembers.map(a=><button key={a.id} onClick={()=>openChat(a.id)}><Avatar agent={a} size={32}/><span>{a.name}</span><i className={liveAgents.has(a.id)?'working':''}/></button>)}</div>
   <div className="sidebar-bottom"><div className="local-card"><ShieldCheck size={18}/><div><strong>Modo demostración</strong><small>Sin acciones externas</small></div></div><button className="logout" onClick={signOut}><LogOut size={17}/> Cerrar sesión</button></div>
  </aside>
  <div className="workspace"><header className="topbar">
   <div className="breadcrumb">
    <button className="icon-btn fold" aria-label={collapsed?'Expandir menú':'Plegar menú'} aria-expanded={!collapsed} aria-controls="sidebar" onClick={toggleCollapsed}>{collapsed?<PanelLeftOpen size={19}/>:<PanelLeftClose size={19}/>}</button>
    <span>Mi espacio</span><ChevronRight size={14}/><strong>{nav.find(n=>n[0]===page)?.[1]}</strong>
   </div>
   <div className="topbar-right">
    <button className="icon-btn global-search" aria-label="Buscar en la oficina" aria-keyshortcuts="Control+k Meta+k /" title="Buscar (Ctrl + K o /)" onClick={()=>{setMobileMore(false);setFinder('search')}}><Search size={17}/><span>Buscar</span><kbd>Ctrl K</kbd></button>
    <span className={'connection '+(!online?'offline':'')}><i/>{online?'Conectado':'Sin conexión'}</span>
    <button className="icon-btn" aria-label={themeLabel} title={themeLabel} onClick={toggleDark}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button>
    <button className="icon-btn bell" aria-label={`Notificaciones (${alerts.length})`} title="Notificaciones" onClick={()=>{setMobileMore(false);setFinder('alerts')}}><Bell size={18}/>{alerts.length>0&&<b>{alerts.length}</b>}</button>
    <button className="profile-dot" aria-label="Cerrar sesión de la oficina" title="Cerrar sesión" onClick={signOut}>{user.username.slice(0,1).toUpperCase()}</button>
   </div>
  </header>
  {finder&&<Finder alerts={finder==='alerts'} items={items} close={()=>setFinder(null)}/>}
  <main id="main"><div className={'page-top '+(page==='office'?'page-top-office':'')}><div>
   <h1>{page==='office'?'Tu oficina':nav.find(n=>n[0]===page)?.[1]}</h1>
   {page==='chat'&&<p className="subtitle">Elige un agente y decide si quieres hablar en privado o en el proyecto.</p>}
   {page==='memory'&&<p className="subtitle">Consulta las fuentes y compara propuestas con las versiones vigentes.</p>}
  </div><div className="page-tools"><label className="sr-only" htmlFor="project-select">Proyecto activo</label><select id="project-select" value={project} onChange={e=>{setProject(e.target.value);setSelectedTask(null);setTaskFilter('all')}}>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><button className="icon-btn" aria-label="Actualizar datos" onClick={()=>refresh().catch(()=>{})}><RefreshCw size={18}/></button></div></div>
 {error&&<div className="alert" role="alert"><span>{error}</span><button aria-label="Cerrar error" className="icon-btn" onClick={()=>setError('')}><X size={18}/></button></div>}{!online&&<div className="offline-banner"><WifiOff size={17}/> Mostrando los últimos datos recibidos. Reintentando conexión…</div>}
  {page==='office'&&<>
  <section className="office-summary" aria-label="Resumen del proyecto">
   <div><strong>{visibleMembers.length}</strong><span>{owner?'agentes en el proyecto':'mi agente'}</span></div>
   <div><strong>{liveAgents.size}</strong><span>trabajando ahora</span></div>
    <button className="summary-review" disabled={!reviewRoots.length} onClick={()=>{setTaskFilter('in_review');setPage('tasks');setSelectedTask(reviewRoots[0]?.id??null)}}>
    <strong>{reviewRoots.length}</strong><span>{reviewRoots.length===1?'por revisar':'por revisar'}</span><ArrowRight size={16}/>
   </button>
   {owner&&<button className="secondary small-btn add-agent" disabled={!online} onClick={createAgent}><Plus size={16}/>Nuevo agente</button>}
  </section>
  <Studio key={project+':'+created} initialFocus={created} agents={visibleMembers} tasks={projectTasks}
 events={events} project={activeProject} owner={owner} online={online} onCreate={owner&&online?createAgent:undefined}
  canStart={owner||user.agent_id==='xip'} openChat={openDockedChat} start={()=>setModal({type:'task'})}
  inspect={id=>{setSelectedTask(id);setPage('tasks')}}/><section className="panel recent"><div className="panel-head"><h2>Actividad reciente</h2><button className="text-button" onClick={()=>setPage('audit')}>Ver actividad <ArrowUpRight size={15}/></button></div><EventList events={events.slice(0,4)} agents={agents}/></section></>}
  {page==='chat'&&selectedAgent&&<Chat online={online} key={project+':'+selectedAgent.id} assign={owner?(draft)=>setModal({type:'task',recipient:selectedAgent.id,draft}):undefined} agent={selectedAgent} agents={agents.filter(a=>owner||a.id===user.agent_id)} setAgent={setAgentId} project={project} projects={projects} act={act} refresh={refresh} drafts={chatDrafts.current}/>}
 {page==='memory'&&<><div className="toolbar"><div className="tabs" role="tablist" aria-label="Tipo de memoria">{[['rule','Reglas'],['knowledge','Conocimiento'],['decision','Decisiones']].map(([key,label])=><button role="tab" aria-selected={memoryTab===key} key={key} className={memoryTab===key?'chosen':''} onClick={()=>setMemoryTab(key)}>{label}</button>)}</div><div className="toolbar-actions"><label className="search"><Search size={16}/><span className="sr-only">Buscar en memoria</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar en memoria…"/></label><a className="button secondary" href="/api/export?format=markdown"><Download size={16}/> Exportar</a><button className="primary" onClick={()=>setModal({type:memoryTab==='knowledge'?'note':'document'})}><Plus size={16}/> Nueva {memoryTab==='knowledge'?'nota':memoryTab==='decision'?'decisión':'regla'}</button></div></div><div className="notice"><ShieldCheck size={17}/><span>Las propuestas no cambian las instrucciones vigentes hasta que el propietario las aprueba. Las fuentes caducadas quedan fuera del contexto.</span></div>
 {memoryTab==='knowledge'?<div className="memory-grid">{notes.filter(n=>(n.content+' '+n.source).toLowerCase().includes(search.toLowerCase())).map(n=><article key={n.id} className="panel note-card"><div className="card-meta"><span>{scopeName(n)}</span><Badge status={n.stale?'Caducado':n.status}/></div><p className="preserve">{n.content}</p><p className="source-text">{n.source}</p><small className="muted">Verificado: {when(n.verified_at)}{n.expires_at&&<> · Caduca: {when(n.expires_at)}</>}</small>{owner&&<div className="card-actions">{n.status==='proposed'&&<button className="primary small-btn" disabled={busy} onClick={()=>act(()=>post('/knowledge/'+n.id+'/approve',{expected_version:n.revision}))}><Check size={15}/> Verificar</button>}{n.status!=='archived'&&<button className="text-button" disabled={busy} onClick={()=>act(()=>post('/knowledge/'+n.id+'/archive'))}>Archivar</button>}<button className="text-button danger" disabled={busy} onClick={()=>{if(confirm('¿Eliminar esta nota de forma permanente?'))act(()=>api('/knowledge/'+n.id,{method:'DELETE'}))}}>Eliminar</button></div>}</article>)}</div>:<div className="documents">{docs.filter(d=>d.kind===memoryTab&&(d.title+' '+d.versions.map(v=>v.content).join(' ')).toLowerCase().includes(search.toLowerCase())).map(d=>{const current=d.versions.find(v=>v.version===d.head_version);return <article className="panel doc-card" key={d.id}><div className="card-meta"><span>{scopeName(d)}</span><Badge status={d.archived?'archived':d.head_version?'active':'proposed'}/></div><div className="doc-heading"><h2>{d.title}</h2><span className="muted small">Vigente: {d.head_version?'v'+d.head_version:'sin aprobar'}</span></div>{current&&<p className="preserve current-rule">{current.content}</p>}<details open={d.versions.some(v=>v.status==='proposed')}><summary>Historial y propuestas · {d.versions.length} versiones</summary><div className="versions">{d.versions.map(v=><div key={v.id} className={'version '+v.status}><div className="version-heading"><strong>Versión {v.version}</strong><Badge status={v.status}/><small>{when(v.created_at)}</small></div>{v.status==='proposed'&&current&&<div className="diff-grid"><div><small>VIGENTE · v{current.version}</small><pre className="diff-old">{current.content}</pre></div><div><small>PROPUESTA · v{v.version}</small><pre className="diff-new">{v.content}</pre></div></div>}{!(v.status==='proposed'&&current)&&<p className="preserve">{v.content}</p>}<p className="source-text">Motivo: {v.reason}<br/>Fuente: {v.source}</p>{v.status==='proposed'&&owner&&!d.archived&&<div className="card-actions"><button className="primary small-btn" disabled={busy} onClick={()=>act(()=>post('/versions/'+v.id+'/approve',{expected_version:d.head_version}))}><Check size={15}/> Aprobar v{v.version}</button><button className="secondary small-btn" disabled={busy} onClick={()=>act(()=>post('/versions/'+v.id+'/reject'))}>Rechazar</button></div>}</div>)}</div></details><div className="card-actions">{!d.archived&&<button className="secondary small-btn" onClick={()=>setModal({type:'correction',doc:d})}>Proponer corrección</button>}{owner&&!d.archived&&<button className="text-button" onClick={()=>act(()=>post('/documents/'+d.id+'/archive'))}>Archivar</button>}</div></article>})}{docs.filter(d=>d.kind===memoryTab).length===0&&<Empty title="Todavía no hay documentos">Crea una propuesta para empezar a construir memoria revisable.</Empty>}</div>}</>}
 {page==='projects'&&<><div className="toolbar"><p className="muted">La colaboración comienza con un ámbito y permisos claros.</p>{owner&&<button className="primary" onClick={()=>setModal({type:'project'})}><Plus size={17}/> Nuevo proyecto</button>}</div><div className="project-grid">{projects.map(p=><article className="panel project-card" key={p.id}><div className="project-symbol"><Folder size={28}/></div><span className="badge active">ACTIVO</span><h2>{p.name}</h2><p>{p.summary}</p><div className="member-avatars">{agents.filter(a=>p.agents.includes(a.id)).map(a=><span title={a.name} key={a.id}><Avatar agent={a} size={36}/><small>{a.name}</small></span>)}</div><div className="project-metrics"><span>{tasks.filter(t=>t.project_id===p.id&&!t.parent_id).length} colaboraciones</span><span>{docs.filter(d=>d.project_id===p.id&&d.kind==='decision'&&d.head_version>0).length} decisiones</span></div><div className="card-actions"><button className="secondary small-btn" onClick={()=>{setProject(p.id);setPage('tasks')}}>Abrir proyecto <ArrowRight size={15}/></button>{owner&&<button className="text-button" onClick={()=>setModal({type:'project',project:p})}>Editar permisos</button>}</div></article>)}</div></>}
 {page==='tasks'&&<><div className="toolbar"><p className="muted">Delegación real del flujo simulado: cada transición queda registrada.</p><button className="primary" disabled={!owner&&user.agent_id!=='xip'} onClick={()=>setModal({type:'task'})}><Plus size={17}/> Nueva colaboración</button></div>{owner&&roots.some(t=>t.interval_hours)&&<section className="panel plans"><h2>Programaciones</h2>
 {roots.filter(t=>t.interval_hours).map(t=><div key={t.id}>
 <div><strong>{t.objective}</strong><p>{agents.find(a=>a.id===t.requested_agent_id)?.name||'Equipo'} · Cada {t.interval_hours===168?'7 días':t.interval_hours===1?'hora':'24 horas'} · {t.next_run_at?'Próxima ejecución '+when(t.next_run_at):'En pausa'}</p></div>
 <button className="secondary small-btn" disabled={busy} onClick={()=>act(()=>post('/tasks/'+t.id+'/schedule',{enabled:!t.next_run_at}))}>{t.next_run_at?'Pausar':'Reanudar'}</button>
 </div>)}</section>}
  <TaskBoard key={taskFilter} roots={roots} tasks={projectTasks} agents={agents} selected={selectedTask} onSelect={setSelectedTask} initialFilter={taskFilter}/>{taskDetail&&<article className="panel task-detail"><div className="panel-head"><h2>{taskDetail.objective}</h2><Badge status={taskDetail.status}/></div>{(taskDetail.route_reason||taskDetail.requested_agent_id)&&<p className="dispatch-note">{taskDetail.route_reason||<>Encargo a {agents.find(a=>a.id===taskDetail.requested_agent_id)?.name}
 {taskDetail.requested_agent_id!=='xip'&&projectTasks.some(c=>c.parent_id===taskDetail.id&&c.agent_id!==taskDetail.requested_agent_id)&&' · Consultó a Xip para derivar el trabajo'}</>}
 {taskDetail.schedule_id&&' · Ejecución programada'}</p>}<div className="child-tasks">{tasks.filter(t=>t.parent_id===taskDetail.id).map(t=><div key={t.id}><strong>{agents.find(a=>a.id===t.agent_id)?.name}</strong><Badge status={t.status}/><details><summary>Ver aportación</summary><p className="preserve">{t.result||'El especialista aún no ha guardado un resultado.'}</p><Sources sources={t.sources}/></details></div>)}</div>{taskDetail.result&&<details open={taskDetail.status==='in_review'}><summary>Propuesta reunida por Xip</summary><p className="preserve">{taskDetail.result}</p><Sources sources={taskDetail.sources}/></details>}<div className="card-actions">{owner&&taskDetail.status==='in_review'&&<button className="primary" disabled={busy} onClick={()=>act(()=>post('/tasks/'+taskDetail.id+'/approve'))}><CheckCheck size={18}/> Aprobar decisión y completar</button>}{owner&&['pending','in_progress'].includes(taskDetail.status)&&<button className="secondary" disabled={busy} onClick={()=>act(()=>post('/tasks/'+taskDetail.id+'/state',{status:'blocked'}))}>Pausar tarea</button>}{owner&&['blocked','failed'].includes(taskDetail.status)&&<button className="secondary" disabled={busy} onClick={()=>act(()=>post('/tasks/'+taskDetail.id+'/state',{status:'pending'}))}>Reintentar</button>}</div></article>}{roots.length===0&&<Empty title="El siguiente proyecto empieza con una idea">Crea una colaboración para ver cómo se reparte el trabajo.</Empty>}</>}
 {page==='audit'&&<section className="panel audit"><div className="panel-head"><div><h2>La memoria de lo que ocurre</h2><p>Eventos guardados por la API y el trabajador. Sin contraseñas ni contenidos del chat.</p></div><span className="badge active">{events.length} EVENTOS RECIENTES</span></div><EventList events={events} agents={agents}/></section>}
  <footer className="main-footer"><span>oficina.ia <b>·</b> Un lugar para pensar juntos.</span><span>MVP local · Adaptador simulado</span></footer></main></div>
  {page==='office'&&dockChat&&selectedAgent&&<dialog ref={dock} className="chat-dock" aria-label={'Conversación con '+selectedAgent.name} onCancel={e=>{e.preventDefault();closeDockedChat()}}>
   <button className="chat-dock-backdrop" aria-label="Cerrar conversación flotante" onClick={closeDockedChat}/>
   <div className="chat-dock-window"><Chat online={online} key={'dock:'+project+':'+selectedAgent.id} assign={owner?(draft)=>setModal({type:'task',recipient:selectedAgent.id,draft}):undefined} agent={selectedAgent} agents={agents.filter(a=>owner||a.id===user.agent_id)} setAgent={openDockedChat} project={project} projects={projects} act={act} refresh={refresh} drafts={chatDrafts.current} docked onClose={closeDockedChat}/></div>
  </dialog>}
 {modal&&<Modal title={modal.type==='agent'?'Nuevo agente':modal.type==='task'?'Una nueva colaboración':modal.type==='project'?(modal.project?'Permisos del proyecto':'Un nuevo proyecto'):modal.type==='correction'?'Proponer una corrección':modal.type==='note'?'Guardar conocimiento':'Una nueva propuesta'} close={()=>setModal(null)}><form className="editor-form" onSubmit={formSubmit}>
 {modal.type==='agent'?<AgentFields project={projects.find(p=>p.id===project)}/>:modal.type==='task'?<><p className="muted">Encargo compartido en {projectName(project)}. Solo se envía el objetivo. Xip coordina las derivaciones según la especialidad y los permisos del proyecto.</p>
 {owner&&<div className="form-row">
 <label>Responsable<select name="recipient" defaultValue={modal.recipient||''}>
 <option value="">Todo el equipo</option>
 {agents.filter(a=>projects.find(p=>p.id===project)?.agents.includes(a.id)).map(a=><option key={a.id} value={a.id}>{a.id==='xip'?'Xip · elegir por tema':a.name}</option>)}
 </select></label>
 <label>Repetición<select name="interval"><option value="">Una vez</option><option value="1">Cada hora</option><option value="24">Cada 24 horas</option><option value="168">Cada 7 días</option></select></label>
 </div>}
 <label>¿Qué quieres preparar?<textarea aria-label="¿Qué quieres preparar?" name="objective" required minLength={5} maxLength={3000} defaultValue={modal.draft??'Prepara una propuesta para documentar la calefacción del apartamento'} rows={4}/></label>
 <small>La primera ejecución empieza ahora. Puedes pausar las siguientes desde Tareas. Cada propuesta requiere revisión.</small></>:modal.type==='project'?<><label>Nombre<input name="name" required minLength={3} maxLength={120} defaultValue={modal.project?.name}/></label><label>Resumen<textarea aria-label="Resumen" name="summary" required minLength={3} maxLength={2000} defaultValue={modal.project?.summary}/></label><fieldset><legend>Agentes autorizados para leer y proponer</legend>{agents.map(a=><label className="checkbox" key={a.id}><input type="checkbox" name="agents" value={a.id} defaultChecked={modal.project?modal.project.agents.includes(a.id):true}/><Avatar agent={a} size={27}/>{a.name}</label>)}</fieldset></>:<>{modal.type!=='correction'&&<ScopeFields initialAgent={agentId} initialProject={project} agents={agents} projects={projects} user={user}/>} {modal.type==='document'&&<label>Título<input name="title" required minLength={3} maxLength={160}/></label>}<label>{modal.type==='note'?'Conocimiento':'Contenido'}<textarea aria-label={modal.type==='note'?'Conocimiento':'Contenido'} name="content" rows={6} required minLength={3} maxLength={modal.type==='note'?8000:12000} defaultValue={modal.doc?.versions.find(v=>v.version===modal.doc?.head_version)?.content||''}/></label>{modal.type!=='note'&&<label>Motivo del cambio<input name="reason" required minLength={3} maxLength={1200}/></label>}<label>Fuente<input name="source" required minLength={3} maxLength={400} placeholder="Documento, observación o referencia verificable"/></label>{modal.type==='note'&&<><label>Tema opcional para contrastar fuentes<input name="topic" minLength={2} maxLength={100} placeholder="Ej.: consigna-nocturna-demo"/></label><label>Caducidad opcional<input type="datetime-local" name="expires"/></label></>}<p className="muted small">Se guardará como propuesta. No estará vigente sin revisión.</p></>}
 {!online&&<p className="offline-banner" role="status">Sin conexión. Podrás guardar cuando vuelva la red.</p>}
 {error&&<p className="form-error" role="alert">{error}</p>}<div className="modal-actions"><button type="button" className="secondary" onClick={()=>setModal(null)}>Cancelar</button><button className="primary" disabled={busy||!online}>{busy?'Guardando…':modal.type==='agent'?'Crear agente':modal.type==='task'?'Empezar colaboración':modal.type==='project'?'Guardar proyecto':'Guardar propuesta'}<ArrowRight size={16}/></button></div></form></Modal>}
 </div>
}

function EventList({events,agents}:{events:EventRow[];agents:Agent[]}){
 return <div className="event-list">{events.map(e=><div className="event-row" key={e.id}><span className="event-icon">{e.action.includes('approved')||e.action.includes('completed')?<Check size={16}/>:e.action.includes('task')?<GitBranch size={16}/>:<BookOpen size={16}/>}</span><div><strong>{ACTIONS[e.action]||e.action.replaceAll('.',' · ').replaceAll('_',' ')}</strong><small>{agents.find(a=>a.id===e.agent_id)?.name||'Oficina'} · ref. {e.resource.slice(0,8)}</small></div><time dateTime={e.created_at}>{when(e.created_at)}</time></div>)}{events.length===0&&<Empty title="Aún no hay actividad"/>}</div>
}

type HistoryPage={items:{id:string;role:string;title:string;created_at:string;content:string}[];more:boolean}
function HistorySearch({agent,project,close}:{agent:Agent;project?:string;close:()=>void}){
 const [query,setQuery]=useState(''),[offset,setOffset]=useState(0)
 const [data,setData]=useState<HistoryPage|null>(null),[error,setError]=useState('')
 useEffect(()=>{
   const abort=new AbortController()
   setError('');setData(null)
   const params=new URLSearchParams({agent_id:agent.id,q:query,offset:String(offset)})
   if(project)params.set('project_id',project)
   const timer=setTimeout(()=>api<HistoryPage>('/history?'+params,{signal:abort.signal})
     .then(page=>{if(!abort.signal.aborted)setData(page)})
     .catch(e=>{if(!abort.signal.aborted)setError(e.message)}),200)
   return ()=>{clearTimeout(timer);abort.abort()}
 },[agent.id,project,query,offset])
 return <Modal title={'Historial de '+agent.name} close={close}><div className="archive">
   <label>{project?'Mensajes y trabajos del proyecto':'Conversaciones privadas'}
     <input type="search" placeholder="Buscar por texto o título" maxLength={200} value={query} onChange={e=>{setQuery(e.target.value);setOffset(0)}}/>
   </label>
   {error?<p role="alert">{error}</p>:!data?<p>Buscando…</p>:<>
     {!data.items.length&&<p>No hay coincidencias en este ámbito.</p>}
     {data.items.map(item=><details key={item.id}>
       <summary>{item.role==='task'?'Trabajo':item.role==='user'?'Tú':agent.name} · {when(item.created_at)} · {item.title}</summary>
       <p className="preserve">{item.content}</p>
     </details>)}
     <div className="card-actions">
       <button className="secondary small-btn" disabled={!offset} onClick={()=>setOffset(offset-10)}>Anterior</button>
       <button className="secondary small-btn" disabled={!data.more} onClick={()=>setOffset(offset+10)}>Siguiente</button>
     </div>
   </>}
 </div></Modal>
}

function Chat({online,agent,agents,setAgent,project,projects,act,refresh,assign,drafts,docked=false,onClose}:{online:boolean;assign?:(draft:string)=>void;agent:Agent;agents:Agent[];setAgent:(id:string)=>void;project:string;projects:Project[];act:(f:()=>Promise<unknown>)=>Promise<void>;refresh:()=>Promise<void>;drafts:Map<string,string>;docked?:boolean;onClose?:()=>void}){
 const [archive,setArchive]=useState(false)
 const member=projects.some(p=>p.id===project&&p.agents.includes(agent.id))
 const [preferPrivate,setPrivateChat]=useState(false)
 const privateChat=!member||preferPrivate
  const draftKey=agent.id+':'+(privateChat?'private':'project:'+project)
  const [conversations,setConversations]=useState<Conversation[]>([]),[conversation,setConversation]=useState<string|null>(null),[messages,setMessages]=useState<ChatMessage[]>([]),[draft,setDraft]=useState(()=>drafts.get(draftKey)||''),[sending,setSending]=useState(false),[context,setContext]=useState<Context|null>(null),[localError,setLocalError]=useState('');
  useEffect(()=>{setDraft(drafts.get(draftKey)||'')},[draftKey,drafts])
 const loadConversations=useCallback(async()=>{setConversations(await api<Conversation[]>('/conversations?agent_id='+agent.id))},[agent.id]);
 useEffect(()=>{setConversation(null);setMessages([]);setContext(null);setLocalError('');loadConversations().catch(e=>setLocalError(e.message))},[agent.id,project,privateChat,loadConversations]);
 useEffect(()=>{let active=true;if(conversation)api<ChatMessage[]>('/conversations/'+conversation+'/messages').then(v=>{if(active)setMessages(v)}).catch(e=>setLocalError(e.message));return()=>{active=false}},[conversation]);
  async function send(e:React.FormEvent){e.preventDefault();if(!draft.trim())return;setSending(true);setLocalError('');try{let id=conversation;if(!id){const c=await post<Conversation>('/conversations',{agent_id:agent.id,project_id:privateChat?null:project,title:draft.slice(0,70)});id=c.id;setConversation(id)}const result=await post<{message:ChatMessage;context:Context}>('/conversations/'+id+'/messages',{content:draft});setContext(result.context);setDraft('');drafts.delete(draftKey);setMessages(await api<ChatMessage[]>('/conversations/'+id+'/messages'));await loadConversations();await refresh()}catch(e){setLocalError((e as Error).message)}finally{setSending(false)}}
 async function inspectContext(){try{setContext(await api<Context>('/context?agent_id='+agent.id+(privateChat?'':'&project_id='+project)))}catch(e){setLocalError((e as Error).message)}}
  const messageId='message-input-'+(docked?'dock-':'')+agent.id
  const canSend=online&&!sending&&!!draft.trim()
  return <div className={'chat-layout '+(docked?'chat-layout-docked':'')}>
   <aside className="panel chat-aside">
    <h2>Elige una perspectiva</h2>
    {agents.map(a=><button className={'chat-agent '+(agent.id===a.id?'selected':'')} key={a.id} onClick={()=>setAgent(a.id)}><Avatar agent={a} size={38}/><span><strong>{a.name}</strong><small>{a.department}</small></span></button>)}
    <hr/><div className="section-title"><h3>Conversaciones</h3><button className="icon-btn" aria-label="Nueva conversación" onClick={()=>{setConversation(null);setMessages([]);setContext(null)}}><Plus size={17}/></button></div>
    {conversations.filter(c=>privateChat?!c.project_id:c.project_id===project).map(c=><button className={'conversation-link '+(conversation===c.id?'selected':'')} key={c.id} onClick={()=>setConversation(c.id)}>{c.title}<small>{when(c.created_at)}</small></button>)}
   </aside>
   <section className="panel chat-main">
    <div className="chat-header"><Avatar agent={agent}/><div><h2>{agent.name}</h2><p>{agent.function}</p></div><span className="badge active">SIMULADO</span>{docked&&<button className="icon-btn" aria-label="Cerrar chat" onClick={onClose}><X size={20}/></button>}</div>
    {archive&&<HistorySearch agent={agent} project={privateChat?undefined:project} close={()=>setArchive(false)}/>}
    <div className="chat-scope">
     <label className="checkbox"><input type="checkbox" checked={privateChat} disabled={sending||!member} onChange={e=>{const targetPrivate=e.target.checked;setPrivateChat(targetPrivate);setDraft(drafts.get(agent.id+':'+(targetPrivate?'private':'project:'+project))||'')}}/> Conversación privada</label>
     <small>{!member?'Sin acceso al proyecto activo':privateChat?'Solo el cuaderno de este agente y reglas globales':projects.find(p=>p.id===project)?.name}</small>
     <button className="text-button" onClick={()=>setArchive(true)}><History size={15}/> Buscar historial</button>
     {assign&&!privateChat&&<button className="text-button" disabled={!online} onClick={()=>assign(draft)}>Encargar o programar</button>}
     <button className="text-button" onClick={inspectContext}>Ver contexto recuperado</button>
    </div>
    <div className="messages" aria-live="polite">
     {messages.length===0&&<Empty title={'¿Qué preparamos con '+agent.name+'?'}>Puedes consultar reglas o pedir una propuesta. Sus respuestas son deterministas y no realizan acciones reales.</Empty>}
     {messages.map(m=><article className={'chat-message '+m.role} key={m.id}><strong>{m.role==='user'?'Tú':agent.name}</strong><p className="preserve">{m.content}</p>{m.sources.length>0&&<Sources sources={m.sources}/>}<time>{when(m.created_at)}</time></article>)}
    </div>
    {localError&&<p className="form-error" role="alert">{localError}</p>}
    {context&&<details className="context-box" open>
     <summary>Contexto · {context.used_characters}/{context.budget_characters} caracteres</summary>
     {context.warnings.map(w=><p className="notice" key={w}>{w}</p>)}
     {context.sources.filter(s=>s.kind==='history'||s.kind==='result').map(s=><p key={s.id} className="recall"><strong>{s.kind==='history'?'Dijiste':'Trabajo anterior'} · {when(s.verified_at)}</strong><br/>{s.content}</p>)}
     <Sources sources={context.sources}/><small>Recuperado: {when(context.retrieved_at)} · {context.omitted} fragmentos fuera del presupuesto</small>
    </details>}
    {!online&&<p className="offline-banner" role="status">Sin conexión. El borrador se conserva en esta sesión.</p>}
    <form className="chat-compose" onSubmit={e=>canSend?send(e):e.preventDefault()}>
     <label className="sr-only" htmlFor={messageId}>Mensaje para {agent.name}</label>
     <textarea id={messageId} required maxLength={8000} value={draft} readOnly={sending}
      onChange={e=>{setDraft(e.target.value);drafts.set(draftKey,e.target.value)}}
      onKeyDown={e=>{if(canSend&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit()}}}
      placeholder={'Escribe a '+agent.name+'…'} rows={2}/>
     <button className="primary" disabled={!canSend} aria-label="Enviar mensaje" aria-keyshortcuts="Control+Enter Meta+Enter" title="Enviar (Ctrl + Intro)"><Send size={18}/>{sending?'Enviando…':'Enviar'}</button>
    </form>
    {conversation&&<button className="text-button danger delete-chat" disabled={!online} onClick={()=>{if(confirm('¿Eliminar esta conversación y sus notas automáticas?'))act(async()=>{await api('/conversations/'+conversation,{method:'DELETE'});setConversation(null);setMessages([]);await loadConversations()})}}>Eliminar conversación y notas asociadas</button>}
   </section>
  </div>
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);






