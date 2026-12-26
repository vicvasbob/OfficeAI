import {chromium,expect} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import fs from 'node:fs/promises'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
try {
 const context=await browser.newContext({locale:'es-ES',viewport:{width:1440,height:960}})
 const page=await context.newPage()
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 const agents=['Xip','Hogar','Infraestructura','Seguridad','Desarrollo'].map((name,i)=>({
   name,id:name.toLowerCase(),color:['#24694e','#bd663e','#5974a0','#8a659e','#a07f30'][i],
   department:name,function:['Coordina proyectos y reúne resultados','Documenta domótica y confort','Analiza servicios y dependencias','Revisa riesgos, privacidad y permisos','Mantiene proyectos y decisiones técnicas'][i]
 }))
 const project_id='oficina-demo'
  const tasks=agents.map(({id},i)=>({id:String(i),project_id,parent_id:i?'0':null,agent_id:id,
    objective:'Preparar una propuesta de calefacción para el apartamento',
    status:['in_progress','completed','in_progress','pending','pending'][i],result:i===1?'Informe de confort':null,sources:[]}))
  tasks.push({id:'review-root',project_id,parent_id:null,agent_id:'xip',objective:'Revisar el manual de recuperación',
    status:'in_review',result:'Propuesta pendiente',sources:[]})
  tasks.push({id:'foreign-review',project_id:'other-project',parent_id:null,agent_id:'xip',
    objective:'Otro proyecto: revisar política',status:'in_review',result:'No visible aquí',sources:[]})
 const events=[[0,'pending'],[1,'delegated'],[2,'delegated'],[3,'delegated'],[4,'delegated'],[0,'in_progress'],[1,'in_progress'],[1,'completed'],[2,'in_progress']].map(([i,s],id)=>({
    id,project_id,action:'task.'+s,correlation_id:'0',resource:String(i),agent_id:agents[i].id,created_at:new Date().toISOString()
 })).reverse()
  const data={'auth/me':{username:'propietario',role:'owner'},agents,tasks,events,projects:[
    {id:project_id,name:'Oficina de demostración',agents:agents.map(a=>a.id)},{id:'empty',name:'Otro proyecto',agents:['xip']}]}
    let agentSequence=0
    let offline=false
    let releaseInitialAuth
    const initialAuthGate=new Promise(resolve=>{releaseInitialAuth=resolve})
    let holdInitialAuth=true
    await page.route('**/*',async route=>{
    const {origin,pathname}=new URL(route.request().url())
      if(origin!=='http://127.0.0.1:38080'){errors.push(origin);return route.abort()}
      if(offline&&pathname.startsWith('/api/'))return route.abort()
     if(pathname==='/api/auth/logout'&&route.request().method()==='POST')return route.fulfill({json:{ok:true}})
     if(pathname==='/api/auth/login'&&route.request().method()==='POST')return route.fulfill({json:{username:'propietario',role:'owner'}})
     if(pathname==='/api/auth/me'&&holdInitialAuth){await initialAuthGate;holdInitialAuth=false}
     if(pathname==='/api/agents'&&route.request().method()==='POST'){
        const payload=route.request().postDataJSON()
        if(agents.some(a=>a.name.trim().toLowerCase()===payload.name.trim().toLowerCase()))
          return route.fulfill({status:409,json:{detail:'Ya existe un agente con ese nombre'}})
        const agent={...payload,id:'new-specialist-'+(++agentSequence)}
      agents.push(agent)
      if(agent.project_id)data.projects.find(p=>p.id===agent.project_id)?.agents.push(agent.id)
      return route.fulfill({status:201,json:agent})
   }
   if(pathname.startsWith('/api/'))return route.fulfill({json:data[pathname.slice(5)]??[]})
   return route.fulfill({path:'dist'+(pathname==='/'?'/index.html':pathname)})
  })
   await page.goto('http://127.0.0.1:38080')
   await expect(page.getByText('Abriendo la oficina…')).toBeVisible()
   expect(await page.locator('.team-list button').count()).toBe(0)
   releaseInitialAuth()
   await expect(page.locator('.pod')).toHaveCount(5)
  await expect(page.getByRole('region',{name:'Resumen del proyecto'})).toContainText('5')
  await expect(page.getByRole('region',{name:'Resumen del proyecto'})).toContainText('2')
  await expect(page.getByRole('region',{name:'Resumen del proyecto'})).toContainText('1')
  const before=await page.locator('.pod.in_progress').first().evaluate(el=>el.style.left)
  await expect.poll(()=>page.locator('.pod.in_progress').first().evaluate(el=>el.style.left),{timeout:8000}).not.toBe(before)
  await page.emulateMedia({reducedMotion:'reduce'})
  const visualOut='../artifacts/visual/entrega-2/iteracion-07'
  await fs.mkdir(visualOut,{recursive:true})
   await expect(page.locator('.pod').filter({hasText:'Xip'})).toHaveAttribute('style',/left: 64%;/)
  for(const [width,height] of [[1440,900],[1366,768],[1024,768],[390,844],[320,568]]){
    await page.setViewportSize({width,height})
    await page.evaluate(async()=>{await document.fonts.ready;window.scrollTo(0,0)})
    await page.screenshot({path:`${visualOut}/V2-${width}x${height}-inicial.png`,animations:'disabled'})
    await page.screenshot({path:`${visualOut}/V2-${width}x${height}-completa.png`,fullPage:true,animations:'disabled'})
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
     expect(await page.locator('.floor-viewport').evaluate(el=>el.clientHeight)).toBeGreaterThanOrEqual(width<768?240:width<1200?360:400)
    if(width===320){
      const gap=await page.evaluate(()=>{
      const roster=document.querySelector('.room-roster-toggle').getBoundingClientRect()
      const zoom=document.querySelector('.scene-tools .scene-tool').getBoundingClientRect()
      return {roster:[roster.left,roster.right,roster.width,roster.height],zoom:[zoom.left,zoom.right],gap:zoom.left-roster.right}
      })
      expect(gap.gap,`320px roster/zoom gap: ${JSON.stringify(gap)}`).toBeGreaterThanOrEqual(4)
      expect(gap.roster[2]).toBeGreaterThanOrEqual(44)
      expect(gap.roster[3]).toBeGreaterThanOrEqual(44)
    }
    if(width<768)expect(await page.evaluate(()=>{
      const floor=document.querySelector('.floor-viewport').getBoundingClientRect()
      const nav=document.querySelector('.sidebar').getBoundingClientRect()
      return Math.max(0,Math.min(floor.bottom,nav.top)-Math.max(0,floor.top))
    }),`visible floor at ${width}px`).toBeGreaterThanOrEqual(240)
  }
  const mobileAudit=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
  expect(mobileAudit.violations).toHaveLength(0)
  for(const [width,minHeight] of [[767,240],[768,360],[1199,360],[1200,380]]){
    await page.setViewportSize({width,height:800})
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
    expect(await page.locator('.floor-viewport').evaluate(el=>el.clientHeight)).toBeGreaterThanOrEqual(minHeight)
  }
  await page.setViewportSize({width:683,height:800})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
  await expect(page.locator('.floor-viewport')).toBeVisible()
  const savedStates=data.tasks.map(t=>t.status)
  data.tasks.filter(t=>t.project_id===project_id).forEach(t=>t.status='in_review')
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.reload()
  const meetingNames=['Xip','Hogar','Infraestructura','Seguridad','Desarrollo']
  const meetingPoints=[[48,47],[57,39],[67,40],[77,47],[68,57]]
  const insideRoom=(x,y)=>{
    const polygon=[[5.25,39.42],[50,23.65],[94.75,39.42],[50,92.5]]
    let inside=false
    for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
      const [xi,yi]=polygon[i],[xj,yj]=polygon[j]
      if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside
    }
    return inside
  }
  const meetingTrace=[]
  await expect.poll(async()=>{
    const points=await page.locator('.floor-viewport .pod').evaluateAll(nodes=>nodes.map(el=>[el.querySelector('strong').textContent,parseFloat(el.style.left),parseFloat(el.style.top)]))
    meetingTrace.push(points)
    return points
  },{timeout:10000}).toEqual(meetingNames.map((name,i)=>[name,...meetingPoints[i]]))
  expect(meetingTrace.length).toBeGreaterThan(1)
  const outsideTrace=meetingTrace.flatMap(snapshot=>snapshot.map(([,x,y])=>[x,y])).filter(([x,y])=>!insideRoom(x,y))
  expect(outsideTrace,`movement outside room: ${JSON.stringify(outsideTrace.slice(0,8))}`).toHaveLength(0)
  const stopped=await page.locator('.floor-viewport .pod').evaluateAll(nodes=>nodes.map(el=>[parseFloat(el.style.left),parseFloat(el.style.top)]))
  expect(new Set(stopped.map(point=>point.join(','))).size).toBe(stopped.length)
  expect(stopped.every(([x,y])=>insideRoom(x,y))).toBeTruthy()
  await page.evaluate(()=>{window.__studioRealDateNow=Date.now;Date.now=()=>8400})
  data.tasks.filter(t=>t.project_id===project_id).forEach(t=>t.status='completed')
  const updatedTasks=page.waitForResponse(response=>response.url().endsWith('/api/tasks')&&response.ok())
  await page.getByRole('button',{name:'Actualizar datos'}).click()
  await updatedTasks
  const loungeNames=['Xip','Hogar','Infraestructura','Seguridad','Desarrollo']
  const loungePoints=[[68,61],[72,66],[77,59],[82,50],[88,42]]
  const loungeTrace=[]
  await expect.poll(async()=>{
    const points=await page.locator('.floor-viewport .pod').evaluateAll(nodes=>nodes.map(el=>[el.querySelector('strong').textContent,parseFloat(el.style.left),parseFloat(el.style.top)]))
    loungeTrace.push(points)
    return points
  },{timeout:10000}).toEqual(loungeNames.map((name,i)=>[name,...loungePoints[i]]))
  const homePoints=[[64,51],[18,37],[43,37],[26,62],[51,70]]
  await page.evaluate(()=>{Date.now=()=>0})
  const returnTrace=[]
  await expect.poll(async()=>{
    const points=await page.locator('.floor-viewport .pod').evaluateAll(nodes=>nodes.map(el=>[el.querySelector('strong').textContent,parseFloat(el.style.left),parseFloat(el.style.top)]))
    returnTrace.push(points)
    return points
  },{timeout:10000}).toEqual(loungeNames.map((name,i)=>[name,...homePoints[i]]))
  for(const [label,trace] of [['lounge',loungeTrace],['return',returnTrace]]){
    expect(trace.length).toBeGreaterThan(1)
    const outside=trace.flatMap(snapshot=>snapshot.map(([,x,y])=>[x,y])).filter(([x,y])=>!insideRoom(x,y))
    expect(outside,`${label} route outside room: ${JSON.stringify(outside.slice(0,8))}`).toHaveLength(0)
  }
  await page.evaluate(()=>{Date.now=window.__studioRealDateNow;delete window.__studioRealDateNow})
  data.tasks.forEach((task,i)=>task.status=savedStates[i])
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload()
  data.tasks[2].status='blocked'
  await page.reload()
  await expect(page.locator('.pod.blocked')).toContainText('Bloqueado')
  data.tasks[2].status='failed'
  await page.reload()
  await expect(page.locator('.pod.failed')).toContainText('Fallido')
  data.tasks[2].status='in_review'
  await page.reload()
  await expect(page.locator('.pod.in_review .say')).toHaveText('?')
  for(const task of data.tasks.filter(t=>t.project_id===project_id&&t.id!=='review-root'))task.status='completed'
  await page.reload()
  await expect(page.getByRole('region',{name:'Resumen del proyecto'})).toContainText('0')
  await expect(page.locator('.profile strong')).toHaveText('En revisión')
  await expect(page.locator('.job')).toContainText('4 de 4 aportaciones terminadas')
  await page.setViewportSize({width:1440,height:900})
  offline=true
  await page.getByRole('button',{name:'Actualizar datos'}).click()
  await expect(page.locator('.offline-banner')).toContainText('últimos datos')
  await expect(page.getByRole('button',{name:'Encargar tarea'})).toBeDisabled()
  offline=false
  await page.getByRole('button',{name:'Actualizar datos'}).click()
  await expect(page.locator('.connection')).toContainText('Conectado')
  for(const a of agents){
   await page.locator('.pod').filter({hasText:a.name}).click()
   await page.locator('.bot summary').click()
   await expect(page.locator('.bot code')).toHaveText('telegram.'+a.id)
   await page.getByText('Simular /start').click()
   await expect(page.getByRole('status')).toContainText('Soy '+a.name+'.')
 }
 await page.locator('.pod').filter({hasText:'Infraestructura'}).click()
 const audit=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
 console.log(audit.violations.map(v=>[v.id,v.nodes[0].target,v.nodes[0].failureSummary]))
 await page.getByLabel('Reproducir actividad').click()
  await page.getByLabel('Pausar').click()
  await page.getByLabel('Paso del historial').press('End')
  const recordedMax=await page.getByLabel('Paso del historial').getAttribute('max')
  events.push({id:99,project_id,action:'task.failed',correlation_id:'0',resource:'2',
    agent_id:'infraestructura',created_at:new Date().toISOString()})
  await page.getByRole('button',{name:'Actualizar datos'}).click()
  await expect(page.getByLabel('Paso del historial')).toHaveAttribute('max',recordedMax)
  await expect(page.locator('.playback')).toContainText('Infraestructura')
  await page.getByText('Volver',{exact:true}).click()
  await expect(page.locator('.playback')).toContainText('10 eventos guardados')
  await page.setViewportSize({width:1440,height:900})
 await page.getByRole('button',{name:'Alejar plano'}).click()
 await expect(page.locator('.zoom-value')).toHaveText('75%')
  await page.getByRole('button',{name:'Acercar plano'}).click()
  await expect(page.locator('.zoom-value')).toHaveText('100%')
  await page.getByRole('button',{name:'Acercar plano'}).click()
  await expect(page.locator('.zoom-value')).toHaveText('125%')
  const floorViewport=page.locator('.floor-viewport')
  await expect.poll(()=>floorViewport.evaluate(el=>el.scrollWidth>el.clientWidth)).toBeTruthy()
  await page.getByRole('button',{name:'Centrar plano'}).click()
  await expect.poll(()=>floorViewport.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0)
  await page.getByRole('button',{name:'Alejar plano'}).click()
  await expect(page.locator('.zoom-value')).toHaveText('100%')
  for(let turn=0;turn<3;turn++){
    await page.getByRole('button',{name:'Acercar plano'}).click()
    await page.getByRole('button',{name:'Centrar plano'}).click()
    const target=page.locator('.floor-viewport .pod').filter({hasText:'Xip'})
    const hit=await target.evaluate(el=>{
      const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
      return hit===el||el.contains(hit)
    })
    expect(hit).toBeTruthy()
    await target.click()
    await expect(page.locator('.profile h2')).toHaveText('Xip')
    await page.getByRole('button',{name:'Alejar plano'}).click()
  }
  await page.getByRole('button',{name:'Pantalla completa'}).click()
  await expect.poll(()=>page.evaluate(()=>document.fullscreenElement!==null)).toBeTruthy()
  await page.keyboard.press('Escape')
  await expect.poll(()=>page.evaluate(()=>document.fullscreenElement===null)).toBeTruthy()
 await page.getByRole('button',{name:'Ver equipo'}).click()
 await expect(page.locator('.room-roster').getByRole('button',{name:'Xip',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Ocultar equipo'}).click()
 await page.getByRole('button',{name:/1 por revisar/}).click()
  await expect(page.getByLabel('Filtrar tareas por estado')).toHaveValue('in_review')
  await expect(page.locator('.task-card')).toHaveCount(1)
  await expect(page.locator('.task-card')).toContainText('manual de recuperación')
  await expect(page.locator('.task-card')).not.toContainText('Otro proyecto')
  await page.getByLabel('Filtrar tareas por agente').selectOption('infraestructura')
  await expect(page.locator('.task-card')).toHaveCount(0)
  await page.getByLabel('Filtrar tareas por agente').selectOption('xip')
  await expect(page.locator('.task-card')).toHaveCount(1)
 await page.getByRole('group',{name:'Vista de tareas'}).getByRole('button',{name:'Lista'}).click()
 await expect(page.locator('.task-list-view .task-card')).toHaveCount(1)
 await page.getByRole('navigation',{name:'Navegación principal'}).getByRole('button',{name:'La oficina'}).click()
  await page.getByRole('button',{name:'Conversar'}).click()
  await expect(page.getByRole('dialog',{name:'Conversación con Xip'})).toBeVisible()
  await page.getByLabel('Mensaje para Xip').fill('Borrador de prueba que debe permanecer privado')
  await page.locator('.chat-agent').filter({hasText:'Hogar'}).click()
  await expect(page.getByLabel('Mensaje para Hogar')).toHaveValue('')
  await page.getByLabel('Mensaje para Hogar').fill('Borrador distinto de Hogar')
  await page.locator('.chat-agent').filter({hasText:'Xip'}).click()
  await expect(page.getByLabel('Mensaje para Xip')).toHaveValue('Borrador de prueba que debe permanecer privado')
  await page.getByLabel('Proyecto activo').selectOption('empty')
  await expect(page.getByLabel('Mensaje para Xip')).toHaveValue('')
  await page.getByLabel('Proyecto activo').selectOption(project_id)
  await expect(page.getByLabel('Mensaje para Xip')).toHaveValue('Borrador de prueba que debe permanecer privado')
  await page.getByRole('button',{name:'Encargar o programar'}).click()
  const taskFromChat=page.getByRole('dialog',{name:'Una nueva colaboración'})
  await expect(taskFromChat.getByLabel('¿Qué quieres preparar?')).toHaveValue('Borrador de prueba que debe permanecer privado')
  await taskFromChat.getByRole('button',{name:'Cancelar'}).click()
  await page.getByRole('button',{name:'Cerrar chat'}).click()
  await page.getByRole('button',{name:'Conversar'}).click()
  await expect(page.getByLabel('Mensaje para Xip')).toHaveValue('Borrador de prueba que debe permanecer privado')
  await page.getByLabel('Conversación privada').check()
  await expect(page.getByLabel('Mensaje para Xip')).toHaveValue('')
  await page.getByLabel('Mensaje para Xip').fill('Solo borrador privado de Xip')
  await page.getByLabel('Conversación privada').uncheck()
  await expect(page.getByLabel('Mensaje para Xip')).toHaveValue('Borrador de prueba que debe permanecer privado')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog',{name:'Conversación con Xip'})).toHaveCount(0)
  await expect(page.locator('.monitor>.secondary')).toBeFocused()
  await page.setViewportSize({width:390,height:844})
  const mobileXip=page.locator('.floor-viewport .pod').filter({hasText:'Xip'})
  await mobileXip.click()
  await expect(page.locator('.monitor.mobile-expanded')).toBeVisible()
  await page.locator('.monitor').getByRole('button',{name:'Conversar'}).click()
  await expect(page.getByRole('dialog',{name:'Conversación con Xip'})).toBeVisible()
  await page.getByLabel('Mensaje para Xip').fill('Borrador móvil conservado')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog',{name:'Conversación con Xip'})).toHaveCount(0)
  await page.locator('.monitor').getByRole('button',{name:'Conversar'}).click()
  await expect(page.getByLabel('Mensaje para Xip')).toHaveValue('Borrador móvil conservado')
  await page.getByRole('button',{name:'Cerrar chat'}).click()
  await expect(page.locator('.monitor').getByRole('button',{name:'Conversar'})).toBeFocused()
  await page.getByRole('button',{name:'Cerrar',exact:true}).click()
  await expect(mobileXip).toBeFocused()
  await page.setViewportSize({width:1440,height:900})
  await page.getByRole('button',{name:'Cerrar sesión de la oficina'}).click()
  await expect(page.getByRole('heading',{name:'Bienvenido a la oficina'})).toBeVisible()
  await page.getByLabel('Contraseña').fill('demo-password')
  await page.getByRole('button',{name:'Entrar a la oficina'}).click()
  await expect(page.getByRole('heading',{name:'Tu oficina'})).toBeVisible()
  await page.getByRole('button',{name:'Conversar'}).click()
  await expect(page.getByLabel('Mensaje para Xip')).toHaveValue('')
  await page.getByRole('button',{name:'Cerrar chat'}).click()
   await page.getByLabel('Proyecto activo').selectOption('empty')
   await expect(page.locator('.pod')).toHaveCount(1)
   await expect(page.locator('.playback')).toContainText('Selecciona un puesto')
   await expect(page.locator('.job progress')).toHaveCount(0)
  await expect(page.getByRole('button',{name:'Encargar tarea'})).toBeDisabled()
  await page.getByRole('button',{name:'Nuevo agente'}).click()
  const cancelDialog=page.getByRole('dialog',{name:'Nuevo agente'})
  await cancelDialog.getByLabel('Nombre').fill('No se guardará')
  await cancelDialog.getByLabel('Función').fill('Prueba del formulario sin guardar')
  for(let refresh=0;refresh<2;refresh++){
    await page.waitForResponse(response=>response.url().endsWith('/api/agents')&&response.ok(),{timeout:10000})
    await expect(cancelDialog.getByLabel('Nombre')).toHaveValue('No se guardará')
    await expect(cancelDialog.getByLabel('Función')).toHaveValue('Prueba del formulario sin guardar')
  }
  await cancelDialog.getByRole('button',{name:'Cancelar'}).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(agents).toHaveLength(5)
  await page.getByRole('button',{name:'Nuevo agente'}).click()
  const privateDialog=page.getByRole('dialog')
 await privateDialog.getByLabel('Nombre').fill('Viajes')
 await privateDialog.getByLabel('Función').fill('Organiza itinerarios')
 await privateDialog.getByLabel('Palabras clave').fill('tren, vuelos')
 await expect(privateDialog.getByRole('checkbox')).not.toBeChecked()
 await privateDialog.getByRole('button',{name:'Crear agente'}).click()
 await expect(page.locator('.chat-header h2')).toHaveText('Viajes')
 expect(agents.at(-1).keywords).toEqual(['tren','vuelos'])
 expect(agents.at(-1).project_id).toBeNull()
  await expect(page.getByLabel('Conversación privada')).toBeChecked()
  await expect(page.getByLabel('Conversación privada')).toBeDisabled()
  await page.getByRole('navigation',{name:'Navegación principal'}).getByRole('button',{name:'La oficina'}).click()
  await expect(page.getByLabel('Proyecto activo')).toHaveValue('empty')
  await expect(page.locator('.pod')).toHaveCount(1)
  await page.getByLabel('Proyecto activo').selectOption(project_id)
 await expect(page.getByRole('region',{name:'Resumen del proyecto'})).toContainText('5')
 await page.getByRole('button',{name:'Nuevo agente'}).click()
 const sharedDialog=page.getByRole('dialog')
  await sharedDialog.getByLabel('Nombre').fill('Viajes')
  await sharedDialog.getByLabel('Función').fill('Organiza itinerarios compartidos')
  await sharedDialog.getByLabel('Palabras clave').fill('tren, vuelos')
  await sharedDialog.getByRole('checkbox').check()
  await sharedDialog.getByLabel('Peinado').selectOption('curly')
  await sharedDialog.getByLabel('Accesorio').selectOption('glasses')
  await sharedDialog.getByRole('button',{name:'Crear agente'}).click()
  await expect(sharedDialog.getByRole('alert')).toContainText('Ya existe un agente')
  await sharedDialog.getByLabel('Nombre').fill('Viajes del equipo')
  await sharedDialog.getByRole('button',{name:'Crear agente'}).click()
 await expect(page.locator('.profile h2')).toHaveText('Viajes del equipo')
 await expect(page.locator('.room-switch select option')).toHaveCount(2)
  await expect(page.locator('.room-switch select')).toHaveValue('1')
  await expect(page.locator('.pod')).toHaveCount(2)
  await page.locator('.floor-viewport .pod').filter({hasText:'Xip'}).click()
  await expect(page.locator('.profile h2')).toHaveText('Xip')
  await expect(page.locator('.room-switch select')).toHaveValue('1')
  await expect(page.getByRole('region',{name:'Resumen del proyecto'})).toContainText('6')
  expect(agents.at(-1).appearance).toMatchObject({hairstyle:'curly',accessory:'glasses'})
  await page.reload()
  await expect(page.getByRole('region',{name:'Resumen del proyecto'})).toContainText('6')
  await page.locator('.room-switch select').selectOption('1')
  await page.locator('.floor-viewport .pod').filter({hasText:'Viajes del equipo'}).click()
  await expect(page.locator('.profile h2')).toHaveText('Viajes del equipo')
  expect(agents.at(-1).appearance).toMatchObject({hairstyle:'curly',accessory:'glasses'})
  await page.setViewportSize({width:1366,height:768})
  await page.screenshot({path:`${visualOut}/V3-1366x768-room-2.png`,animations:'disabled'})
  await page.setViewportSize({width:390,height:844})
  await page.screenshot({path:`${visualOut}/V3-390x844-room-2.png`,animations:'disabled'})
  await page.locator('.floor-viewport .pod').filter({hasText:'Xip'}).click()
  await expect(page.locator('.profile h2')).toHaveText('Xip')
  await expect(page.locator('.room-switch select')).toHaveValue('1')
  await page.setViewportSize({width:390,height:844})
  const selectedPod=page.locator('.floor-viewport .pod').filter({hasText:'Xip'})
  await selectedPod.click()
  await expect(page.locator('.monitor.mobile-expanded')).toBeVisible()
  await page.getByRole('button',{name:'Cerrar',exact:true}).click()
  await expect(page.locator('.monitor.mobile-expanded')).toHaveCount(0)
  await expect(selectedPod).toBeFocused()
  await page.setViewportSize({width:1440,height:900})
 const extraAgents=Array.from({length:26},(_,i)=>({
   id:'limit-'+String(i+1).padStart(2,'0'),
   name:'AgenteSinEspaciosNombre'+String(i+1).padStart(17,'0'),
   color:i%2?'#ffffff':'#000000',department:'Departamento extenso de demostración',
   function:i===0?'F'.repeat(240):'Comprueba el límite de ancho y la selección por nombre largo',
   appearance:{hairstyle:['short','curly','long','bob'][i%4],hair_color:'#79442b',accessory:['none','glasses','headset','cap'][i%4]}
 }))
 expect(extraAgents[0].name).toHaveLength(40)
 expect(extraAgents[0].function).toHaveLength(240)
 agents.push(...extraAgents)
 data.projects[0].agents.push(...extraAgents.map(a=>a.id))
 await page.reload()
 await expect(page.getByRole('region',{name:'Resumen del proyecto'})).toContainText('32')
 await expect(page.locator('.room-switch select option')).toHaveCount(8)
 const seen=[]
 for(let roomIndex=0;roomIndex<8;roomIndex++){
   await page.locator('.room-switch select').selectOption(String(roomIndex))
   const names=await page.locator('.floor-viewport .pod strong').allTextContents()
   expect(names.filter(name=>name!=='Xip')).toHaveLength(roomIndex===7?3:4)
   seen.push(...names.filter(name=>name!=='Xip'))
 }
 expect(seen).toHaveLength(31)
 expect(new Set(seen).size).toBe(31)
 for(const a of agents.filter(a=>a.id!=='xip'&&data.projects[0].agents.includes(a.id)))expect(seen.filter(name=>name===a.name)).toHaveLength(1)
  data['auth/me']={role:'agent',username:'hogar',agent_id:'hogar'}
  data.tasks=[tasks[1]]
  await page.reload()
  await expect(page.locator('.pod')).toHaveCount(1)
  await expect(page.locator('.team-list button')).toHaveCount(1)
  await expect(page.locator('.bot')).toHaveCount(0)
  await expect(page.getByRole('button',{name:'Nuevo agente'})).toHaveCount(0)
  await expect(page.getByRole('button',{name:'Aprobar decisión y completar'})).toHaveCount(0)
  data['auth/me']={username:'propietario',role:'owner'}
  data.tasks=[]
  data.events=[]
  await page.reload()
  await page.getByLabel('Proyecto activo').selectOption('empty')
  await expect(page.locator('.pod')).toHaveCount(1)
  await expect(page.getByRole('region',{name:'Resumen del proyecto'})).toContainText('1')
  await expect(page.getByRole('region',{name:'Resumen del proyecto'})).toContainText('0')
  await expect(page.locator('.job')).toContainText('Aún no hay una colaboración')
  await expect(page.locator('.job progress')).toHaveCount(0)
  await expect(page.locator('.playback')).toContainText('Selecciona un puesto')
  await expect(page.locator('.room-switch select')).toHaveCount(0)
  await expect(page.getByRole('button',{name:'Encargar tarea'})).toBeDisabled()
  await expect(page.getByRole('button',{name:'Nuevo agente'})).toBeVisible()
  const emptyOut='../artifacts/visual/entrega-1/iteracion-16'
  await fs.mkdir(emptyOut,{recursive:true})
  await page.setViewportSize({width:1366,height:768})
  await page.evaluate(()=>window.scrollTo(0,0))
  await page.screenshot({path:`${emptyOut}/V1-1366x768-inicial.png`,animations:'disabled'})
  await page.setViewportSize({width:390,height:844})
  await page.screenshot({path:`${emptyOut}/V1-390x844-inicial.png`,animations:'disabled'})
  await page.setViewportSize({width:320,height:568})
  await page.screenshot({path:`${emptyOut}/V1-320x568-inicial.png`,animations:'disabled'})
  const emptyAudit=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
  expect(emptyAudit.violations).toHaveLength(0)
   expect(errors).toEqual([])
   expect(audit.violations).toHaveLength(0)
   expect(mobileAudit.violations).toHaveLength(0)
  expect(emptyAudit.violations).toHaveLength(0)
 console.log('PASS studio')
} finally {await browser.close()}
