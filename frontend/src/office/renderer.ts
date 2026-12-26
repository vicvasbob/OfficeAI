import type {Agent} from '../api'
import {drawPerson} from './characters'
import {drawWorld,occluders,type Occluder} from './world'
import {drawLayout,type Layout} from './LayoutEditor'
import type {Ambience} from './ambience'

export const width=960,height=608,tile=32
export type Actor={id:string,x:number,y:number,action:string,direction:string}
export type Layer={image:HTMLCanvasElement,x:number,y:number,dirty?:boolean}
export type Display={paint:(layers:Layer[])=>void,destroy:()=>void}

function layer(w=width,h=height){
  const image=document.createElement('canvas')
  image.width=w
  image.height=h
  const ctx=image.getContext('2d')!
  ctx.imageSmoothingEnabled=false
  return {image,ctx}
}

// Keep one bounded surface per visible character. Only changed frames are uploaded.
export class Frames {
  private background=layer()
  private light=layer()
  private previous=''
  private props: {spec:Occluder,image:HTMLCanvasElement}[]=[]
  private figures=new Map<string,ReturnType<typeof layer>&{key:string}>()
  compose(layout:Layout, actors:Actor[], agents:Agent[], time:number, ambience:Ambience, night:boolean, still:boolean){
    const signature=JSON.stringify([layout.theme,layout.items])
    const dirty=signature!==this.previous
    if(dirty){
      this.previous=signature
      const {ctx}=this.background
      ctx.clearRect(0,0,width,height)
      ctx.save()
      drawWorld(ctx,layout.theme)
      drawLayout(ctx,layout)
      ctx.restore()
      const specs=occluders()
      this.props=specs.map((spec,i)=>{
        const image=this.props[i]?.image??document.createElement('canvas')
        image.width=spec.w
        image.height=spec.h
        const cut=image.getContext('2d')!
        cut.imageSmoothingEnabled=false
        cut.drawImage(this.background.image,spec.x,spec.y,spec.w,spec.h,0,0,spec.w,spec.h)
        return {spec,image}
      })
    }
    const layers:Layer[]=[{image:this.background.image,x:0,y:0,dirty}]
    const pieces:{sort:number,tie:number,layer:Layer}[]=this.props.map(({spec,image})=>({
      sort:spec.sort,tie:1,layer:{image,x:spec.x,y:spec.y,dirty}
    }))
    for(const actor of [...actors].sort((a,b)=>a.y-b.y)){
      const agent=agents.find(a=>a.id===actor.id)
      if(!agent)continue
      const frame=still?0:(Math.floor(time*8)+actor.id.charCodeAt(0))%8
      const key=JSON.stringify([agent.color,agent.appearance,actor.action,actor.direction,frame])
      const figure=this.figures.get(actor.id)??{...layer(64,80),key:''}
      const changed=figure.key!==key
      if(changed){
        const {ctx}=figure
        ctx.clearRect(0,0,64,80)
        ctx.save()
        ctx.translate(32,64)
        ctx.scale(1.25,1.25)
        drawPerson(ctx,agent,actor.action,actor.direction,frame)
        ctx.restore()
        figure.key=key
        this.figures.set(actor.id,figure)
      }
      pieces.push({sort:Math.round((actor.y+.5)*tile),tie:0,layer:{
        image:figure.image,x:Math.round((actor.x+.5)*tile)-32,y:Math.round((actor.y+.5)*tile)-64,dirty:changed
      }})
    }
    pieces.sort((a,b)=>a.sort-b.sort||a.tie-b.tie)
    layers.push(...pieces.map(piece=>piece.layer))
    const {ctx}=this.light
    ctx.clearRect(0,0,width,height)
    ctx.save()
    ambience.draw(ctx,night,still)
    ctx.restore()
    layers.push({image:this.light.image,x:0,y:0,dirty:true})
    return layers
  }
}

export function canvasDisplay(host:HTMLElement):Display{
  const {image,ctx}=layer()
  host.replaceChildren(image)
  host.dataset.renderer='canvas'
  return {
    paint(layers){
      ctx.clearRect(0,0,width,height)
      for(const {image,x,y} of layers)ctx.drawImage(image,x,y)
    },
    destroy(){image.remove()}
  }
}
