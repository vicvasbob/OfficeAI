import {blocked, desks, lounge, meeting} from './world'

type Point = {x:number, y:number}
type Person = {id:string, seat:number, status:string, group?:string}
type Direction = 'up' | 'down' | 'left' | 'right'
type Action = 'idle' | 'blink' | 'look' | 'walk' | 'turn' | 'sit' | 'stand' |
  'type' | 'mouse' | 'read' | 'think' | 'talk' | 'listen' | 'point' | 'coffee' |
  'stretch' | 'celebrate' | 'worry' | 'deliver'
type Place = 'desk' | 'meeting' | 'lounge' | 'visit'
type Actor = Person & {
  cell:Point, route:Point[], fraction:number, speed:number, direction:Direction,
  destination:Place, arrived:boolean, host?:Actor, visits:number, retry:number,
  elapsed:number, stay:number, gesture:Action, remaining:number, seed:number
}

const key = (p:Point) => p.y * blocked[0].length + p.x
const same = (a:Point,b:Point) => a.x===b.x && a.y===b.y
const adjacent = ({x,y}:Point) => [{x,y:y+1},{x:x+1,y},{x:x-1,y},{x,y:y-1}]
const open = (p:Point) => blocked[p.y]?.[p.x]===false
function face(a:Point,b:Point):Direction {
  if(Math.abs(b.x-a.x)>Math.abs(b.y-a.y)) return b.x>a.x?'right':'left'
  return b.y>a.y?'down':'up'
}

// Reserve the remaining corridor, releasing each tile only after the feet
// reach the next centre. This also prevents two opposite edge traversals.
function path(actor:Actor, goals:Point[], team:Actor[]):Point[] | undefined {
  const taken = new Set(desks.map(key))
  taken.delete(key(desks[actor.seat]))
  for(const other of team) if(other!==actor){
    taken.add(key(other.cell))
    for(const p of other.route) taken.add(key(p))
  }
  const targets = new Set(goals.filter(open).map(key))
  const queue = [actor.cell]
  const parent = new Map<number,Point>([[key(actor.cell),actor.cell]])
  for(let i=0;i<queue.length;i++){
    const here = queue[i]
    if(targets.has(key(here))){
      const result:Point[] = []
      for(let p=here; p!==actor.cell; p=parent.get(key(p))!) result.push(p)
      return result.reverse()
    }
    for(const next of adjacent(here)){
      if(!open(next) || taken.has(key(next)) || parent.has(key(next))) continue
      parent.set(key(next),here)
      queue.push(next)
    }
  }
}

function random(a:Actor){
  a.seed = (Math.imul(a.seed,1664525)+1013904223)>>>0
  return a.seed / 4294967296
}

function create(person:Person):Actor {
  let seed = person.seat+1
  for(const c of person.id) seed = Math.imul(seed ^ c.charCodeAt(0),16777619)
  const a:Actor = {...person,cell:desks[person.seat],route:[],fraction:0,speed:3,
    direction:'down',destination:'desk',arrived:true,visits:0,retry:0,elapsed:0,stay:0,
    gesture:'idle',remaining:0,seed}
  a.speed += random(a)*0.6
  settle(a,true)
  return a
}

function gesture(a:Actor,action:Action,seconds:number){
  a.gesture = action
  a.remaining = seconds
}

function settle(a:Actor,initial=false){
  a.arrived = true
  a.elapsed = 0
  a.retry = 0
  a.stay = Infinity
  switch(a.destination){
    case 'desk':
      a.direction = 'down'
      if(a.status==='in_review') a.stay = 0.6+a.seat*0.18+random(a)*0.25
      else if(a.status==='in_progress' && a.seat===0) a.stay = initial?1.4+random(a):7+random(a)*5
      else if(!a.status || a.status==='idle' || a.status==='completed'){
        a.stay = initial?5+a.seat*4+random(a)*4:24+random(a)*20
      }
      if(initial && a.status==='failed') gesture(a,'worry',1.8+random(a))
      else if(initial && (a.status==='blocked' || a.status==='permission_blocked')) gesture(a,'think',1+random(a))
      else if(initial) a.remaining = 0
      else gesture(a,'sit',0.48)
      break
    case 'visit':
      a.stay = 3.6+random(a)
      break
    case 'meeting':
      if(a.status!=='in_review') a.stay = 3+random(a)*2
      gesture(a,'read',1.2)
      break
    case 'lounge':
      a.stay = 5+random(a)*4
      gesture(a,'coffee',2.4)
  }
}

function chooseGesture(a:Actor){
  let options:Action[]
  if(a.destination==='lounge') options = ['stretch','coffee','look','idle']
  else if(a.destination==='meeting') options = ['read','think','look']
  else switch(a.status){
    case 'in_progress': options = ['type','type','mouse','read','think']; break
    case 'blocked': case 'permission_blocked': options = ['worry','think']; break
    case 'failed': options = ['worry','look']; break
    case 'pending': case 'in_review': options = ['think','read']; break
    default: options = ['idle','idle','look','stretch']
  }
  if(random(a)<0.14) gesture(a,'blink',0.16)
  else gesture(a,options[Math.floor(random(a)*options.length)],0.9+random(a)*2.1)
}

function redirect(a:Actor,status:string){
  const completed = status==='completed' && a.status!==status
  a.status = status
  a.host = undefined
  a.destination = 'desk'
  a.arrived = false
  // A change of task can cancel the path, never a partially taken step.
  a.route.length = a.fraction>0?1:0
  a.retry = 0
  if(!a.route.length && same(a.cell,desks[a.seat])){
    settle(a,true)
    if(completed) gesture(a,'celebrate',1.5)
  }
}

function depart(a:Actor,team:Actor[]){
  a.arrived = false
  a.elapsed = 0
  if(a.destination!=='desk'){
    a.destination = 'desk'
    a.host = undefined
  }else if(a.status==='in_progress'){
    const hosts = team.filter(b=>b.seat!==0 && b.status==='in_progress' && b.group===a.group &&
      b.destination==='desk' && b.arrived)
    const host = hosts.length?hosts[a.visits++ % hosts.length]:undefined
    a.host = host
    a.destination = host?'visit':'meeting'
  }else a.destination = a.status==='in_review'?'meeting':'lounge'
}

function plan(a:Actor,team:Actor[]){
  const host = a.host
  const goals = host?adjacent(desks[host.seat]):
    [a.destination==='desk'?desks[a.seat]:a.destination==='meeting'?meeting[a.seat]:lounge[a.seat]]
  if(goals.some(p=>same(p,a.cell))) return settle(a)
  const route = path(a,goals,team)
  if(!route){
    a.retry = 0.2+random(a)*0.3
    return
  }
  a.route = route
}

function advance(a:Actor,team:Actor[],dt:number){
  if(a.host && (!team.includes(a.host) || a.host.status!=='in_progress'||a.group!==a.host.group)){
    redirect(a,a.status)
  }
  a.retry = Math.max(0,a.retry-dt)
  if(a.arrived && a.elapsed>=a.stay) depart(a,team)
  if(!a.arrived && !a.route.length && !a.retry) plan(a,team)
  if(!a.arrived){
    const next = a.route[0]
    if(!next){ a.gesture = 'look'; return }
    a.direction = face(a.cell,next)
    a.gesture = 'walk'
    a.fraction += dt*a.speed
    if(a.fraction>=1){
      a.cell = a.route.shift()!
      a.fraction -= 1
      if(!a.route.length){
        a.fraction = 0
        plan(a,team)
      }
    }
    return
  }
  a.elapsed += dt
  a.remaining -= dt
  if(a.remaining<=0) chooseGesture(a)
  const left = a.stay-a.elapsed
  if(left<0.2) a.gesture = 'turn'
  else if(left<0.55) a.gesture = 'stand'
}

function snapshot(a:Actor,team:Actor[]){
  const next = a.route[0]??a.cell
  let action = a.gesture
  let direction = a.direction
  if(a.arrived&&a.destination==='desk'&&(action==='type'||action==='mouse'))direction='up'
  if(a.arrived&&a.destination==='meeting')direction=face(a.cell,meeting[0].x===a.cell.x?
    {x:a.cell.x,y:a.cell.y+1}:{x:meeting[0].x,y:meeting[1].y})
  const visitor = team.find(b=>b.destination==='visit' && b.arrived &&
    (b===a || b.host===a))
  if(visitor){
    const other = visitor===a?visitor.host:visitor
    if(other){
      direction = face(a.cell,other.cell)
      const t = visitor.elapsed
      action = visitor===a?(t<1?'point':t<2?'talk':t<3?'listen':'deliver'):(t<2?'listen':t<3?'talk':'look')
    }
  }
  return {id:a.id,x:a.cell.x+(next.x-a.cell.x)*a.fraction,
    y:a.cell.y+(next.y-a.cell.y)*a.fraction,action,direction}
}

export class Simulation {
  private actors = new Map<string,Actor>()
  private time = 0

  update(dt:number,people:Person[],paused:boolean){
    if(paused){
      this.actors.clear()
      this.time = 0
      return people.map(p=>({id:p.id,...desks[p.seat],action:'idle' as const,direction:'down' as const}))
    }
    const actors = people.map(p=>{
      const a = this.actors.get(p.id)
      if(!a || a.seat!==p.seat) return create(p)
      if(a.status!==p.status || a.group!==p.group){
        a.group=p.group
        redirect(a,p.status)
      }
      return a
    })
    this.actors = new Map(actors.map(a=>[a.id,a]))
    const team = [...actors].sort((a,b)=>a.seat-b.seat)
    if(Number.isFinite(dt) && dt>0) this.time += dt
    const step = 1/60
    while(this.time>=step-1e-10){
      for(const actor of team) advance(actor,team,step)
      this.time -= step
    }
    return actors.map(a=>snapshot(a,team))
  }
}
