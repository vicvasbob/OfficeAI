import {useEffect,useRef} from 'react'
import type {Agent} from '../api'
import {drawPerson} from './characters'

export function CharacterPreview({agent}:{agent:Agent}){
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const ctx=ref.current!.getContext('2d')!
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame=0,timer:number|undefined
    function paint(){
      ctx.clearRect(0,0,48,56)
      ctx.save()
      ctx.translate(24,50)
      const direction=['down','right','up','left'][Math.floor(frame/16)%4]
      drawPerson(ctx,agent,motion.matches?'idle':'walk',direction,frame++%8)
      ctx.restore()
    }
    function start(){
      window.clearInterval(timer)
      frame=0
      paint()
      if(!motion.matches)timer=window.setInterval(paint,125)
    }
    start()
    motion.addEventListener('change',start)
    return()=>{window.clearInterval(timer);motion.removeEventListener('change',start)}
  },[agent])
  return <canvas width={48} height={56} ref={ref} aria-label="Personaje en la oficina" style={{imageRendering:'pixelated'}}/>
}
