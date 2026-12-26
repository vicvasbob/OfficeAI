import assert from 'node:assert/strict'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'

// Bundle only the model and its map, in memory. The corridor fixture forces
// all five paths through one door, even if the office layout changes.
async function load(corridor=false){
  const {outputFiles} = await build({
    stdin:{contents:`export {Simulation} from './simulation'
      export {blocked,desks,meeting,lounge} from './world'`,
      resolveDir:fileURLToPath(new URL('./src/office/',import.meta.url))},
    bundle:true,write:false,format:'esm',platform:'node',
    plugins:corridor?[{name:'door',setup(build){
      build.onResolve({filter:/^\.\/world$/},()=>({path:'world',namespace:'fixture'}))
      build.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:`
        export const blocked=Array.from({length:19},(_,y)=>
          Array.from({length:30},(_,x)=>x===14 && y!==9))
        const row=x=>[2,5,8,11,14].map(y=>({x,y}))
        export const desks=row(3),meeting=row(23),lounge=row(27)
      `}))
    }}]:[]
  })
  return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
}

const people = status=>Array.from({length:5},(_,seat)=>({id:`person-${seat}`,seat,status}))
const at = (p,q)=>p.x===q.x && p.y===q.y
const distance = (p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const door = await load(true)
const office = await load()

test('visits cannot link unrelated projects or task roots',()=>{
  const team=people('in_progress').map((p,i)=>({...p,group:'job-'+i}))
  run(office,team)(60,frame=>{
    assert.ok(!frame.some(actor=>['talk','listen','deliver','point'].includes(actor.action)))
  })
})

function run(map,team){
  const sim = new map.Simulation()
  let last = sim.update(0,team,false)
  return function sample(seconds,observe=()=>{}){
    for(let i=1;i<=seconds*30;i++){
      const frame = sim.update(1/30,team,false)
      for(const [j,p] of frame.entries()){
        assert.equal(p.id,team[j].id)
        assert.ok(distance(last[j],p)<=0.121,`jump: ${JSON.stringify([last[j],p])}`)
        assert.ok(Number.isInteger(p.x)||Number.isInteger(p.y))
        assert.equal(map.blocked[Math.round(p.y)]?.[Math.round(p.x)],false)
        for(const q of frame.slice(j+1)) assert.ok(distance(p,q)>=0.99999,`collision: ${JSON.stringify([p,q])}`)
      }
      observe(frame,i/30)
      last = frame
    }
    return last
  }
}

for(const [name,map] of [['office',office],['door',door]]){
  test(`${name}: five paths into review and back`,()=>{
    const team = people('in_review')
    const sample = run(map,team)
    const starts = new Map()
    const end = sample(45,(frame,t)=>frame.forEach((p,i)=>{
      if(!starts.has(i) && !at(p,map.desks[i])) starts.set(i,t)
    }))
    assert.ok(new Set(starts.values()).size>=3)
    end.forEach((p,i)=>assert.ok(at(p,map.meeting[i]),`${p.id} missed meeting`))
    team.forEach(p=>p.status='blocked')
    sample(45).forEach((p,i)=>assert.ok(at(p,map.desks[i]),`${p.id} missed desk`))
  })
}

test('active coordinator visits only working specialists, exchanges roles and returns',()=>{
  const team = people('pending')
  team[0].status = team[2].status = 'in_progress'
  const sample = run(office,team)
  const exchanges = new Set()
  let moved = false, returned = false
  sample(40,([xip,,host],t)=>{
    if(t<6 && !at(xip,office.desks[0])) moved = true
    if(xip.action==='talk' || xip.action==='listen' || xip.action==='deliver'){
      assert.equal(distance(xip,host),1)
      exchanges.add(`${xip.action}/${host.action}`)
    }
    if(exchanges.size && at(xip,office.desks[0])) returned = true
  })
  assert.ok(moved && returned)
  assert.deepEqual([...exchanges],['talk/listen','listen/talk','deliver/look'])
})

test('individual breaks finish at desks, without work or completion signals',()=>{
  const team = people('completed')
  const breaks = new Set(), back = new Set()
  run(office,team)(120,frame=>frame.forEach((p,i)=>{
    assert.ok(!['celebrate','type','deliver','talk'].includes(p.action))
    if(at(p,office.lounge[i]) && p.action==='coffee') breaks.add(i)
    if(breaks.has(i) && at(p,office.desks[i])) back.add(i)
  }))
  assert.equal(back.size,5)
})

test('mid-step status changes, removal of host and static replay',()=>{
  const team = people('in_progress')
  const sim = new office.Simulation()
  const frame = sim.update(2.8,team,false)
  assert.ok(!at(frame[0],office.desks[0]))
  const solo = [team[0]]
  solo[0].status = 'failed'
  const [next] = sim.update(1/60,solo,false)
  assert.ok(distance(next,frame[0])<0.061)
  assert.ok(at(sim.update(20,solo,false)[0],office.desks[0]))
  solo[0].status = 'completed'
  assert.equal(sim.update(0.1,solo,false)[0].action,'celebrate')
  const paused = sim.update(100,team,true)
  paused.forEach((p,i)=>assert.ok(at(p,office.desks[i]) && p.action==='idle'))
  assert.deepEqual(sim.update(1,team,true),paused)
  assert.deepEqual(sim.update(0,team,false),paused)
})

test('stable across frame rates, fresh objects and ordering',()=>{
  const a = new office.Simulation(), b = new office.Simulation()
  const team = people('in_review')
  for(let i=0;i<100;i++) b.update(0.05,team.map(p=>({...p})).reverse(),false)
  assert.deepEqual(a.update(5,team,false),b.update(0,team,false))
})

test('32 profiles across eight rooms: interrupted trips recover and leave no stale actors',()=>{
  const sim = new office.Simulation()
  const profiles = new Set()
  for(let room=0;room<8;room++){
    const team = people('in_review').slice(0,room===7?4:5)
    for(const person of team){
      if(person.seat) person.id=`specialist-${room*4+person.seat}`
      profiles.add(person.id)
    }
    const frame = sim.update(4,team,false)
    assert.deepEqual(frame.map(p=>p.id),team.map(p=>p.id))
    for(const [i,p] of team.entries()) p.status = ['in_progress','failed','in_progress','blocked','completed'][i]
    const next = sim.update(1/60,team,false)
    next.forEach((p,i)=>assert.ok(distance(frame[i],p)<0.061))
    sim.update(7,team,false)
    team.forEach(p=>p.status='in_review')
    sim.update(50,team,false).forEach((p,i)=>assert.ok(at(p,office.meeting[i])))
    team.forEach(p=>p.status='failed')
    sim.update(50,team,false).forEach((p,i)=>assert.ok(at(p,office.desks[i])))
  }
  assert.equal(profiles.size,32)
})

test('mixed traffic: a host leaves during the visit and active work resumes',()=>{
  const team = people('')
  team[0].status = team[1].status = 'in_progress'
  const sample = run(office,team)
  let interrupted = false
  sample(20,frame=>{
    if(frame[0].action==='point'){
      team[1].status = 'in_review'
      interrupted = true
    }
  })
  assert.ok(interrupted)
  team[0].status = 'blocked'
  const end = sample(35)
  assert.ok(at(end[0],office.desks[0]) && at(end[1],office.meeting[1]))
  team[0].status = team[1].status = 'in_progress'
  let visited = false
  sample(55,frame=>{ if(frame[0].action==='talk' && frame[1].action==='listen') visited = true })
  assert.ok(visited)
})
