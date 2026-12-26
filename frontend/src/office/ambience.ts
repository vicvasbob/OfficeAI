type Actor = {id:string; x:number; y:number; action:string; direction:string}

// Intervalo entre gestos, duración, frecuencia del filtro y nivel de cada roce.
const sounds = new Map<string, [number, number, number, number]>([
  ['walk',      [.34, .095,  220, .075]],
  ['type',      [.16, .038, 1050, .036]],
  ['mouse',     [1.4, .024, 2100, .025]],
  ['coffee',    [  0, .120, 2800, .016]],
  ['deliver',   [  0, .170, 1350, .022]],
  ['celebrate', [  0, .105,  680, .055]],
])

export class Ambience {
  private audio?: AudioContext
  private noise?: AudioBuffer
  private playing = new Set<AudioBufferSourceNode>()
  private paused = false
  private time = 0
  private quietUntil = 0
  private actors: Actor[] = []
  private gestures = new Map<string, {action:string; start:number; next:number}>()

  enable(enabled:boolean):void {
    if (!enabled) {
      this.pause()
      void this.audio?.close().catch(()=>{})
      this.audio = undefined
      this.noise = undefined
      return
    }
    if (typeof AudioContext === 'undefined') return
    try {
      const audio = this.audio ??= new AudioContext()
      if (!this.noise) {
        const noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate)
        const data = noise.getChannelData(0)
        for (let i=0; i<data.length; i++) data[i] = Math.random()*2-1
        this.noise = noise
      }
      this.paused = false
      void audio.resume().catch(()=>{})
    } catch {
      // La escena también funciona si el navegador bloquea Web Audio.
      this.enable(false)
    }
  }

  pause():void {
    if (!this.audio || this.paused) return
    this.paused = true
    for (const source of this.playing) source.stop()
    this.playing.clear()
    void this.audio.suspend().catch(()=>{})
  }

  destroy():void {
    this.enable(false)
    this.actors = []
    this.gestures.clear()
  }

  tick(dt:number, actors:Actor[]):void {
    this.time += Math.max(0, Math.min(dt, .25))
    this.actors = actors
    if (this.paused && this.audio && dt>0) {
      this.paused = false
      void this.audio.resume().catch(()=>{})
    }
    for (const id of this.gestures.keys()) {
      if (!actors.some(actor=>actor.id===id)) this.gestures.delete(id)
    }
    for (const {id,action} of actors) {
      let gesture = this.gestures.get(id)
      if (gesture?.action !== action) {
        gesture = {action, start:this.time, next:this.time}
        this.gestures.set(id, gesture)
      }
      const sound = sounds.get(action)
      if (!sound || this.time < gesture.next) continue
      const [interval,duration,hz,level] = sound
      // Un gesto puntual no se repite al recuperar la visibilidad o activar el audio.
      gesture.next = interval ? this.time + interval*(.85 + Math.random()*.4) : Infinity
      const audio = this.audio
      if (!audio || !this.noise || audio.state !== 'running' || this.paused ||
          this.time < this.quietUntil || this.playing.size >= 2) continue
      this.quietUntil = this.time + .11
      const source = audio.createBufferSource()
      source.buffer = this.noise
      const filter = audio.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = hz*(.9 + Math.random()*.2)
      filter.Q.value = action === 'coffee' ? 14 : 1
      const envelope = audio.createGain()
      const now = audio.currentTime
      envelope.gain.setValueAtTime(0, now)
      envelope.gain.linearRampToValueAtTime(level, now + (action === 'deliver' ? .05 : .003))
      envelope.gain.exponentialRampToValueAtTime(.00001, now + duration)
      source.connect(filter).connect(envelope).connect(audio.destination)
      this.playing.add(source)
      source.onended = ()=>{ this.playing.delete(source) }
      source.start(now, Math.random()*.7, duration)
    }
  }

  draw(ctx:CanvasRenderingContext2D, night:boolean, still:boolean):void {
    const t = still ? 0 : this.time
    ctx.save()
    if(night){
      ctx.fillStyle='rgba(20,29,79,.42)'
      ctx.fillRect(0,0,960,608)
      ctx.globalCompositeOperation='screen'
      for(const [x,y] of [[144,130],[368,130],[592,130],[816,130],[144,450],[368,450],[592,450],[816,450]]){
        const lamp=ctx.createRadialGradient(x,y,0,x,y,115)
        lamp.addColorStop(0,'rgba(255,195,102,.36)')
        lamp.addColorStop(1,'rgba(255,195,102,0)')
        ctx.fillStyle=lamp
        ctx.fillRect(x-115,y-115,230,230)
      }
      ctx.globalCompositeOperation='source-over'
    }
    const alpha = ctx.globalAlpha
    const pixel = (x:number,y:number,color:string,opacity:number,width=2,height=2)=>{
      x = Math.round(x)
      y = Math.round(y)
      if (x<0 || y<0 || x+width>960 || y+height>608) return
      for (const actor of this.actors) {
        const cx = actor.x*32+16, cy = actor.y*32+16
        if (x<cx+20 && x+width>cx-20 && y<cy+20 && y+height>cy-48) return
      }
      ctx.globalAlpha = alpha*opacity
      ctx.fillStyle = color
      ctx.fillRect(x,y,width,height)
    }

    // Motas a contraluz. La fase fija conserva el encuadre con movimiento reducido.
    for (let i=0; i<26; i++) {
      const phase = (i*.618 + t/18)%1
      const x = 28 + (i*137)%890 + 12*Math.sin(i+t*.35)
      const y = 40 + (i*73)%410 + phase*96
      pixel(x,y,night ? '#bddfff' : '#fff9cf', Math.sin(phase*Math.PI)*.52)
    }
    for (const actor of this.actors) {
      const x = actor.x*32+16, y = actor.y*32+16
      if (actor.action === 'coffee') {
        const side = actor.direction === 'left' || actor.direction === 'west' ? -1 : 1
        for (let i=0; i<5; i++) {
          const rise = (t*.55 + i/5)%1
          pixel(x+side*24+2*Math.sin(8*rise), y-12-rise*20, '#fffdf1', .65*(1-rise), 2, 4)
        }
      } else if (actor.action === 'celebrate') {
        const age = still ? .35 : t-(this.gestures.get(actor.id)?.start ?? t)
        if (age>=1) continue
        for (let i=0; i<8; i++) {
          const side = i%2 ? 1 : -1
          pixel(x+side*(21+age*(12+i*2)), y-12-i*3-50*age+66*age*age,
            ['#ffda72','#76e4c4','#ff997a'][i%3], 1-age*age, 3, 4)
        }
      }
    }
    ctx.restore()
  }
}
