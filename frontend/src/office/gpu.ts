import {Application,Sprite,Texture,isWebGLSupported} from 'pixi.js'
import {width,height,type Display} from './renderer'

export async function gpuDisplay():Promise<(host:HTMLElement)=>Display>{
  if(!isWebGLSupported())throw new Error('WebGL no disponible')
  const app=new Application()
  await app.init({width,height,preference:'webgl',autoStart:false,antialias:false,backgroundAlpha:0})
  const sprites=new Map<HTMLCanvasElement,Sprite>()
  return host=>{
    host.replaceChildren(app.canvas)
    host.dataset.renderer='pixi'
    return {
      paint(layers){
        layers.forEach(({image,x,y,dirty},i)=>{
          let sprite=sprites.get(image)
          if(!sprite){
            const texture=Texture.from(image,true)
            texture.source.scaleMode='nearest'
            sprite=new Sprite(texture)
            sprites.set(image,sprite)
            app.stage.addChild(sprite)
          }else if(dirty)sprite.texture.source.update()
          sprite.position.set(x,y)
          app.stage.setChildIndex(sprite,i)
        })
        app.render()
      },
      destroy(){
        app.destroy({removeView:true},{children:true,texture:true,textureSource:true})
        sprites.clear()
      }
    }
  }
}
