import type {Agent} from '../api'

const ink='#262637', seam='#414259', denim='#565974', cuff='#b5c5ce', linen='#fff5dc'
const knownHair:Record<string,string>={hogar:'#79442b',infraestructura:'#345c82',seguridad:'#593b68',desarrollo:'#90712e',xip:'#35443f'}

function mix(a:string,b:string,t:number){
  const channel=(i:number)=>parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t
  return `rgb(${[1,3,5].map(i=>Math.round(channel(i))).join(',')})`
}

// Coordinates inside the rig: crown 0, chin 19, hips 31, soles 42.
export function drawPerson(ctx:CanvasRenderingContext2D,agent:Agent,action:string,direction:string,frame:number):void{
  const skin=agent.appearance?.skin??'#efbc91'
  const sun=mix(skin,'#ffecce',.35),tan=mix(skin,'#5d2432',.34),blush=mix(skin,'#e95358',.38)
  const f=frame&7
  const variant=[...agent.id].reduce((n,c)=>n+c.charCodeAt(0),0)%4
  const style=agent.appearance?.hairstyle??['short','curly','long','bob'][variant]
  const accessory=agent.appearance?.accessory??['none','glasses','headset','cap'][variant]
  const hair=agent.appearance?.hair_color??knownHair[agent.id]??['#35443f','#79442b','#8b6038','#6a4d75'][variant]
  const lock=mix(hair,ink,.55), sheen=mix(hair,'#ffd7af',.32)
  const coat=agent.color, dark=mix(coat,ink,.45), light=mix(coat,linen,.42)
  const side=direction==='left'||direction==='right', back=direction==='up'
  const walking=action==='walk', jump=action==='celebrate'?[0,1,0,-2,-3,-2,0,1][f]:0
  const stride=walking?[0,3,5,3,0,-3,-5,-3][f]:0
  const seated=action==='type'||action==='mouse'
  const bend=[0,0,1,2,4,5,6,6]
  const sink=seated?12:action==='sit'?bend[f]:action==='stand'?bend[7-f]:0
  const beat=[0,1,2,3,3,2,1,0][f]
  const bob=walking?[0,-1,0,1][f%4]:beat===3?-1:0
  const lift=jump+sink+bob
  const box=(x:number,y:number,w:number,h:number,color:string)=>{
    ctx.fillStyle=color
    ctx.fillRect(x,y,w,h)
  }
  // Stepped corners and single-pixel outlines survive nearest-neighbour scaling.
  function tile(x:number,y:number,w:number,h:number,color:string,edge=ink){
    box(x+1,y,w-2,h,edge)
    box(x,y+1,w,h-2,edge)
    box(x+1,y+1,w-2,h-2,color)
  }
  ctx.save()
  ctx.translate(0,-43)
  box(-10,40,23,2,'#35253f32')
  box(-7,39,17,1,'#35253f25')
  box(-7,42,18,1,'#35253f25')
  if(direction==='left') ctx.scale(-1,1)

  function leg(sign:number){
    const far=side&&sign<0
    const x=side?sign:sign*4
    const step=sign*stride
    const foot=x+(side?step+sink:0)
    const heel=39+Math.min(jump,0)-(walking?(side?[2,1,0,0,0,1,2,3][(f+(sign<0?4:0))%8]:Math.max(0,Math.round(step*(back?1:-1)*.7))):0)
    const knee=side?foot+Math.round(sink/3):foot
    tile(x-3,29+lift,6,7,far?seam:denim)
    tile(Math.min(knee,x)-3,Math.min(35,32+lift),6+Math.abs(knee-x),5,far?seam:denim)
    tile(foot-3,heel-4,6,6,far?seam:denim)
    box(foot-2,heel-1,4,1,far?denim:cuff)
    tile(foot-3,heel,side?9:7,4,seam)
    box(foot-2,heel+2,side?7:5,1,far?cuff:linen)
    box(foot+(side?2:-1),heel+1,2,1,cuff)
  }
  leg(-1)
  leg(1)
  ctx.translate(0,lift)

  // Wrist targets drive the sleeves. The near arm crosses the torso in profile.
  function arm(sign:number){
    const active=sign>0, far=side&&!active
    const shoulder=side?(far?3:-3):sign*7
    let x=side?shoulder+1:sign*9, y=29
    if(walking){
      x+=side?-sign*stride:0
      y+=side?-Math.ceil(Math.abs(stride)/2):Math.round(sign*stride/2)
    }else if(seated){
      x=side?(far?12:8):sign*(back?9:6)
      y=25+(action==='type'?((f+(active?0:1))%2)*2:0)
      if(action==='mouse'&&active) x+=beat
      if(back) y-=4
    }else if(action==='celebrate'||action==='stretch'){
      x=side?(far?12:-12):sign*13
      y=action==='stretch'?19-3*beat:14+jump
    }else if(action==='read'||action==='deliver'){
      x=side?(far?12:6):sign*(back?9:6)
      y=action==='read'?25:27-beat
    }else if(active){
      switch(action){
        case 'point': x=12; y=22-beat; break
        case 'talk': x=10; y=26-2*beat; break
        case 'think': x=side?8:3; y=20+(beat===0?1:0); break
        case 'listen': x=side?0:10; y=16+(beat===3?1:0); break
        case 'worry': x=side?6:7; y=10+(f%2); break
        case 'coffee': x=side?8:6; y=27-3*beat; break
      }
    }
    const elbow=Math.round((x+shoulder)/2)+(side?-1:sign)
    const ey=Math.round((y+22)/2)+2
    function segment(ax:number,ay:number,bx:number,by:number,r:number,color:string){
      const n=Math.max(Math.abs(ax-bx),Math.abs(ay-by),1)
      for(let i=0;i<=n;i++){
        box(Math.round(ax+(bx-ax)*i/n)-r,Math.round(ay+(by-ay)*i/n)-r,2*r+1,2*r+1,color)
      }
    }
    for(const r of [2,1]){
      segment(shoulder,22,elbow,ey,r,r===2?ink:far?dark:coat)
      segment(elbow,ey,x,y,r,r===2?ink:dark)
    }
    box(shoulder-1,21,3,1,far?coat:light)
    tile(x-2,y-2,5,5,far?tan:skin)
    box(x-1,y-1,2,1,sun)
    if(active&&action==='point'){
      box(x+1,y-2,3,3,ink)
      box(x+1,y-1,3,1,sun)
    }
    if(active&&action==='coffee'){
      tile(x,y-4,5,5,ink,linen)
      tile(x-4,y-5,7,7,linen)
      box(x-3,y-4,5,1,'#774335')
      box(x-3,y,5,1,cuff)
      box(x-1,y-7-f%3,1,2,'#fffdf5bb')
    }
  }
  function paper(){
    const y=action==='read'?20:22-beat
    const x=side?7:back?-11:-7
    if(back){
      tile(x,y,22,9,action==='read'?linen:'#ecad4e')
      box(x+1,y+2,20,1,cuff)
      return
    }
    tile(x,y,side?7:14,10,action==='read'?linen:'#ecad4e')
    if(action==='read'){
      for(let i=0;i<(side?1:2);i++){
        box(x+2+7*i,y+2,3,1,denim)
        box(x+2+7*i,y+4,3,1,cuff)
        box(x+2+7*i,y+6,2,1,cuff)
      }
      if(!side) box(0,y+1,1,8,tan)
    }else{
      box(x+1,y+2,side?5:12,2,linen)
      box(x+2,y+5,3,2,'#bc6348')
    }
  }
  const carrying=action==='read'||action==='deliver'
  if(back&&carrying) paper()
  if(side||back) arm(-1)
  if(back) arm(1)
  const width=side?6:8
  tile(-width,19,width*2,14,dark)
  box(1-width,21,width*2-4,9,coat)
  box(2-width,20,width*2-5,2,light)
  box(2-width,30,width*2-4,1,light)
  if(!back){
    const zip=side?3:0
    box(zip-3,20,6,2,linen)
    box(zip-2,22,4,2,cuff)
    box(zip-1,24,2,6,dark)
    box(zip,24,1,6,light)
    if(!side){
      box(3,24,3,3,linen)
      box(3,24,3,1,ink)
      box(4,25,1,1,'#ed804f')
    }
  }else{
    box(-5,21,10,2,dark)
    box(-3,23,6,1,light)
    box(-6,25,1,4,dark)
  }
  tile(side?-5:-4,14,9,8,back?dark:tan)
  box(-3,20,6,1,back?light:skin)

  ctx.save()
  const turn=action==='turn'&&f<4
  const profile=turn?!side:side
  const rear=back&&!turn
  const glance=action==='look'?[0,-1,-1,0,1,1,1,0][f]:0
  const nod=action==='listen'||action==='read'||action==='worry'?Math.round(beat/2):0
  ctx.translate(glance,nod)
  const long=style==='long', bobCut=style==='bob', curls=style==='curly'
  const end=long?26:bobCut?21:17
  // Hair behind the cheek, with a tapered nape and split ends.
  tile(-11,5,22,end-6,lock)
  tile(-9,2,18,15,hair)
  if(long||bobCut){
    for(const x of [-11,7]){
      tile(x,12,5,end-12,hair)
      box(x+1,14,1,end-16,sheen)
      box(x+2,end-3,2,2,lock)
    }
  }
  if(!rear){
    const center=profile?2:0
    tile(center-9,6,18,12,tan)
    tile(center-7,12,14,8,tan)
    box(center-8,8,16,8,skin)
    box(center-6,14,12,4,skin)
    box(center-4,18,8,1,skin)
    box(center-7,9,12,3,sun)
    if(profile){
      box(10,12,2,3,ink)
      box(10,12,1,2,skin)
    }
    if(agent.id==='xip'){
      box(center-6,16,12,3,lock)
      box(center-4,18,8,2,hair)
      box(center-3,16,6,1,skin)
    }
    const mouth=profile?7:0
    if(action==='talk'&&f%3!==0){
      box(mouth-1,15,3,2+f%2,ink)
      box(mouth,16,2,1,blush)
    }else{
      box(mouth-1,16,3,1,'#954e49')
      box(mouth+2,action==='worry'?17:15,1,1,tan)
    }
    for(const eye of profile?[7]:[-4,4]){
      const closed=(action==='blink'&&(f===3||f===4))||action==='celebrate'
      box(eye-2,9,3,1,lock)
      if(action==='worry') box(eye+(eye>0?-2:1),8,2,1,lock)
      box(eye-1+glance,closed?12:11,closed?3:2,closed?1:3,ink)
      if(!closed) box(eye-1+glance,11,1,1,linen)
      box(eye-2,14,3,1,blush)
      if(accessory==='glasses'){
        box(eye-3,10,6,1,ink)
        box(eye-3,14,6,1,ink)
        box(eye-4,11,1,3,ink)
        box(eye+3,11,1,3,ink)
        box(eye-2,11,1,2,linen)
      }
    }
    if(accessory==='glasses') box(profile?-2:-1,11,profile?6:2,1,ink)
    if(profile){
      tile(-11,5,13,end-5,lock)
      box(-10,6,10,end-9,hair)
      box(-9,9,2,5,sheen)
      tile(-2,11,5,5,skin)
    }
  }else{
    tile(-8,10,16,9,lock)
    box(-9,8,18,end-10,hair)
    box(-6,14,12,3,hair)
    box(-5,10,5,1,sheen)
    box(1,10,2,1,sheen)
    for(const x of [-8,-5,1,5]) box(x,end-6,2,4,lock)
    box(-7,10,2,4,sheen)
  }
  // Swept fringe, interrupted highlights and tufts.
  tile(-10,3,20,6,lock)
  tile(-8,1,16,6,hair)
  box(-5,0,10,1,ink)
  box(-9,4,18,3,hair)
  box(-5,1,10,6,hair)
  box(-8,6,10,2,hair)
  box(-8,8,4,1,hair)
  box(-6,3,5,1,sheen)
  box(-7,4,3,1,sheen)
  box(1,3,2,1,sheen)
  if(!profile&&!rear){
    box(-10,7,2,6,hair)
    box(8,7,2,5,hair)
  }
  if(curls){
    for(const [x,y] of [[-12,5],[-10,1],[-5,0],[0,-1],[5,1],[7,4]]){
      tile(x,y,6,6,hair)
      box(x+1,y+1,3,1,sheen)
      box(x+2,y+4,3,1,lock)
    }
  }else if(style==='short'){
    box(-5,-1,4,2,ink)
    box(-4,0,4,2,hair)
    box(3,6,3,1,sheen)
  }
  if(accessory==='cap'){
    tile(-10,2,20,7,coat)
    tile(-7,0,14,6,coat)
    box(-8,4,16,3,coat)
    box(-6,2,6,1,light)
    box(-8,6,16,2,dark)
    if(!rear){
      tile(profile?4:-6,6,profile?11:16,3,dark)
      box(profile?5:-5,7,8,1,light)
      box(profile?6:0,3,2,2,linen)
    }else box(-3,6,6,2,ink)
  }else if(accessory==='headset'){
    box(-7,-1,14,2,ink)
    for(const s of [-1,1]){
      if(profile&&s===1) continue
      const x=profile?-2:s*10
      box(profile?-4:s*8-1,1,3,3,ink)
      box(x-1,4,2,8,ink)
      tile(x-2,10,5,7,dark)
      box(x-1,11,2,4,light)
    }
    if(!rear){
      box(profile?-1:-9,16,6,1,ink)
      box(profile?4:-5,15,2,2,ink)
    }
  }
  ctx.restore()
  if(carrying&&!back) paper()
  if(!side&&!back) arm(-1)
  if(!back) arm(1)
  ctx.restore()
}
