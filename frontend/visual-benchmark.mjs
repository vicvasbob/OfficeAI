// Desde la raíz: node frontend/visual-benchmark.mjs (usa el dist ya compilado).
import {chromium, expect} from '@playwright/test'
import fs from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'

const sizes = [[1440,900],[1366,768],[1024,768],[768,1024],[390,844],[320,568],[1920,1080],[2560,1440],[3840,2160]]
const populations = [0,5,10,20,50]
const origin = 'http://127.0.0.1:38080'
const dist = fileURLToPath(new URL('./dist/', import.meta.url))
const out = fileURLToPath(new URL(`../artifacts/benchmark/${new Date().toISOString().replaceAll(':','-')}/`, import.meta.url))
const sampleMs = 1500
const round = n => Math.round(n*100)/100

// Una sola versión de los recursos durante toda la matriz, sin servidor ni Docker.
const files = new Map([['/', await fs.readFile(join(dist,'index.html'))]])
for (const name of await fs.readdir(join(dist,'assets'))) {
  files.set('/assets/'+name, await fs.readFile(join(dist,'assets',name)))
}
const types = {js:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',woff2:'font/woff2'}

function fixture(count) {
  const project_id = 'oficina-demo'
  const agents = Array.from({length:count}, (_,i) => {
    const name = ['Xip','Hogar','Infraestructura','Seguridad','Desarrollo'][i] ?? `Perfil ${i}`
    return {id:i<5 ? name.toLowerCase() : `perfil-${i}`, name, department:name,
      function:i ? 'Prepara propuestas' : 'Coordina proyectos',
      color:['#24694e','#bd663e','#5974a0','#8a659e','#a07f30'][i%5]}
  })
  // La revisión fija un destino de reunión sin depender del reloj de la animación.
  const tasks = agents.slice(0,5).map(({id},i) => ({
    id:String(i),project_id,parent_id:i?'0':null,agent_id:id,objective:'Revisar la propuesta',
    status:'in_review',result:'Propuesta de demostración',sources:[]
  }))
  return {'auth/me':{username:'propietario',role:'owner'},agents,tasks,events:[],documents:[],knowledge:[],
    projects:[{id:project_id,name:'Oficina de demostración',agents:agents.map(a=>a.id)}]}
}

async function metrics(cdp) {
  const {metrics} = await cdp.send('Performance.getMetrics')
  return Object.fromEntries(metrics.map(({name,value})=>[name,value]))
}

async function sample(page,cdp) {
  const before = await metrics(cdp)
  const trace = await page.evaluate(duration => new Promise(resolve => {
    const pods = [...document.querySelectorAll('.floor-viewport .pod')]
    const positions = pods.map(()=>new Set())
    let start, previous, frames=0, maxGap=0
    function tick(now) {
      start ??= now
      if (previous !== undefined) {
        frames++
        maxGap = Math.max(maxGap,now-previous)
      }
      previous = now
      pods.forEach((pod,i)=>{
        const {x,y} = pod.getBoundingClientRect()
        positions[i].add(`${x.toFixed(1)},${y.toFixed(1)}`)
      })
      if (now-start < duration) requestAnimationFrame(tick)
      else resolve({elapsedMs:now-start,frames,maxGap,positions:positions.map(p=>p.size)})
    }
    requestAnimationFrame(tick)
  }),sampleMs)
  const after = await metrics(cdp)
  const cpu = 100*(after.TaskDuration-before.TaskDuration)/(after.Timestamp-before.Timestamp)
  const heap = after.JSHeapUsedSize/1048576
  expect(Number.isFinite(cpu) && heap>0,'Métricas CDP').toBe(true)
  return {cpuPct:round(cpu),heapMiB:round(heap),fps:round(trace.frames*1000/trace.elapsedMs),
    sampleMs:round(trace.elapsedMs),maxFrameMs:round(trace.maxGap),positions:trace.positions}
}

async function measureClick(page,count) {
  const target = count ? page.locator('.floor-viewport .pod').filter({hasText:'Hogar'}) : page.locator('.add-agent')
  if (count) await expect(target).toHaveAttribute('aria-pressed','false')
  await target.evaluate((button,hasAgents)=>{
    button.addEventListener('click',event=>{
      const start = event.timeStamp
      function check() {
        const changed = hasAgents ? button.getAttribute('aria-pressed')==='true' : document.querySelector('dialog[open]')
        if (changed) requestAnimationFrame(()=>{window.benchmarkClickMs=performance.now()-start})
        else requestAnimationFrame(check)
      }
      requestAnimationFrame(check)
    },{once:true,capture:true})
  },Boolean(count))
  await target.click()
  await page.waitForFunction(()=>Number.isFinite(window.benchmarkClickMs))
  return round(await page.evaluate(()=>window.benchmarkClickMs))
}

async function checkRooms(page,agents,row) {
  const select = page.locator('.room-switch select')
  const rooms = Math.ceil((agents.length-1)/4)
  await expect(select.locator('option')).toHaveCount(rooms>1 ? rooms : 0)
  for (let i=0;i<rooms;i++) {
    if (i) await select.selectOption(String(i))
    const expected = ['Xip',...agents.slice(1+i*4,5+i*4).map(a=>a.name)]
    await expect(page.locator('.floor-viewport .pod strong')).toHaveText(expected)
    await expect(page.locator('.pod')).toHaveCount(expected.length)
    row.rooms.push(expected.length)
    row.overflowPx = Math.max(row.overflowPx,await overflow(page))
  }
}

function overflow(page) {
  return page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)
}

async function run(browser,width,height,count) {
  const data = fixture(count)
  const id = `${width}x${height}-${count}`
  const row = {id,width,height,count,rooms:[],errors:[]}
  const context = await browser.newContext({viewport:{width,height},locale:'es-ES',deviceScaleFactor:1,
    reducedMotion:'no-preference',serviceWorkers:'block'})
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(5000)
    page.on('pageerror',e=>row.errors.push(e.message))
    page.on('console',msg=>{if(msg.type()==='error') row.errors.push(msg.text())})
    page.on('requestfailed',req=>row.errors.push(`${req.method()} ${req.url()} ${req.failure()?.errorText}`))
    await context.route('**/*',route=>{
      const req = route.request()
      const url = new URL(req.url())
      const path = url.pathname
      if (url.origin===origin && req.method()==='GET') {
        const layout=path.match(/^\/api\/projects\/oficina-demo\/rooms\/(\d+)\/layout$/)
        if(layout){
          const start=1+4*Number(layout[1])
          return route.fulfill({json:{version:0,theme:'warm',items:[],seats:data.agents.slice(start,start+4).map(a=>a.id)}})
        }
        if (path.startsWith('/api/') && Object.hasOwn(data,path.slice(5))) return route.fulfill({json:data[path.slice(5)]})
        if (files.has(path)) return route.fulfill({body:files.get(path),
          contentType:path==='/'?'text/html; charset=utf-8':types[path.split('.').pop()]??'application/octet-stream'})
      }
      row.errors.push(`Solicitud inesperada: ${req.method()} ${path}`)
      return route.abort()
    })
    const cdp = await context.newCDPSession(page)
    await cdp.send('Performance.enable')
    await page.goto(origin)
    await page.getByRole('option',{name:'Oficina de demostración'}).first().waitFor({state:'attached'})
    await expect(page.locator('.pod')).toHaveCount(Math.min(count,5))
    const floor = page.locator('.floor-viewport')
    if (count) {
      await expect(floor).toBeInViewport()
      row.floorHeight = await floor.evaluate(el=>el.clientHeight)
      await expect(page.locator('.office-art canvas')).toHaveCount(1)
    }
    await page.evaluate(async()=>{await document.fonts.ready})
    row.readyMs=await page.evaluate(()=>Math.round(performance.now()))
    row.overflowPx = await overflow(page)
    Object.assign(row,await sample(page,cdp))
    if(count)row.renderer=await page.locator('.office-art').getAttribute('data-renderer')
    if (count && !row.positions.some(n=>n>1)) row.errors.push('Sin movimiento hacia la reunión')
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    const positions = ()=>page.locator('.pod').evaluateAll(nodes=>nodes.map(el=>[el.offsetLeft,el.offsetTop]))
    const still = await positions()
    await page.screenshot({path:join(out,id+'-inicial.png'),animations:'disabled'})
    await page.screenshot({path:join(out,id+'-completa.png'),fullPage:true,animations:'disabled'})
    if (JSON.stringify(still)!==JSON.stringify(await positions())) row.errors.push('Desplazamiento con movimiento reducido')
    row.clickMs = await measureClick(page,count)
    row.overflowPx = Math.max(row.overflowPx,await overflow(page))
    if (count) await checkRooms(page,data.agents,row)
    if (row.overflowPx>1) row.errors.push(`Desbordamiento horizontal: ${row.overflowPx}px`)
  } catch (error) {
    row.errors.push(error.message)
    await context.pages()[0]?.screenshot({path:join(out,id+'-fallo.png')}).catch(()=>{})
  } finally {
    await context.close()
  }
  return row
}

await fs.mkdir(out,{recursive:true})
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {channel:'chrome'})
const report = {browser:browser.version(),assets:[...files.keys()],method:[
  'dist local, API ficticia. 50 es una carga sintética superior al límite de 32 miembros por proyecto.',
  'El total incluye a Xip. rooms registra puestos por sala: máximo cuatro especialistas + Xip simultáneos.',
  'Primera sala, movimiento normal: % de tiempo ocupado del hilo principal (CDP TaskDuration), heap JS usado al final, FPS de requestAnimationFrame y posiciones distintas por agente. No son CPU o RAM del sistema ni cuadros presentados por GPU.',
  'Capturas y clic con movimiento reducido. Clic a Hogar (con cero agentes, Nuevo agente) hasta el frame posterior al cambio de selección o apertura del diálogo. Una muestra por caso.',
  'Overflow horizontal máximo de página, sin contar el desplazamiento interno del plano.'
],results:[]}
console.log(out)
try {
  for (const count of populations) for (const [width,height] of sizes) {
    const row = await run(browser,width,height,count)
    report.results.push(row)
    if (row.errors.length) {
      process.exitCode = 1
      console.error(row.id,row.errors[0].slice(0,300))
    }
    await fs.writeFile(join(out,'report.json'),JSON.stringify(report,null,2))
  }
} finally {
  await browser.close()
}
console.table(report.results.map(({id,cpuPct,heapMiB,fps,clickMs,overflowPx,errors})=>
  ({id,cpuPct,heapMiB,fps,clickMs,overflowPx,errors:errors.length})))
