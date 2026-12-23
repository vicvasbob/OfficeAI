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
   status:['in_progress','completed','in_progress','pending','pending'][i],result:i===1?'Informe de confort':null}))
 const events=[[0,'pending'],[1,'delegated'],[2,'delegated'],[3,'delegated'],[4,'delegated'],[0,'in_progress'],[1,'in_progress'],[1,'completed'],[2,'in_progress']].map(([i,s],id)=>({
   id,project_id,action:'task.'+s,correlation_id:'0',resource:String(i),agent_id:agents[i].id,created_at:new Date().toISOString()
 })).reverse()
 const data={'auth/me':{username:'propietario',role:'owner'},agents,tasks,events,projects:[
   {id:project_id,name:'Oficina de demostración',agents:agents.map(a=>a.id)},{id:'empty',name:'Otro proyecto',agents:['xip']}]}
 await page.route('**/*',route=>{
   const {origin,pathname}=new URL(route.request().url())
   if(origin!=='http://127.0.0.1:38080'){errors.push(origin);return route.abort()}
   if(pathname.startsWith('/api/'))return route.fulfill({json:data[pathname.slice(5)]??[]})
   return route.fulfill({path:'dist'+(pathname==='/'?'/index.html':pathname)})
 })
 await page.goto('http://127.0.0.1:38080')
 await expect(page.locator('.pod')).toHaveCount(5)
 await expect(page.locator('.trails path')).toHaveCount(0)
  const before=await page.locator('.pod.in_progress').first().evaluate(el=>el.style.left)
  await page.waitForTimeout(1600)
  const after=await page.locator('.pod.in_progress').first().evaluate(el=>el.style.left)
  expect(before).not.toBe(after)
 await fs.mkdir('../artifacts',{recursive:true})
 for(const a of agents){
   await page.locator('.pod').filter({hasText:a.name}).click()
   await page.locator('.bot summary').click()
   await expect(page.locator('.bot code')).toHaveText('telegram.'+a.id)
   await page.getByText('Simular /start').click()
   await expect(page.getByRole('status')).toContainText('Soy '+a.name+'.')
 }
 await page.locator('.pod').filter({hasText:'Infraestructura'}).click()
 for(const width of [1440,1024,390,320]){
   await page.setViewportSize({width,height:960})
   await page.screenshot({path:'../artifacts/studio-'+width+'.png'})
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy()
 }
 const audit=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
 console.log(audit.violations.map(v=>[v.id,v.nodes[0].target,v.nodes[0].failureSummary]))
 await page.getByLabel('Reproducir actividad').click()
 await page.getByLabel('Pausar').click()
 await page.getByLabel('Paso del historial').press('End')
 await expect(page.locator('.playback')).toContainText('Infraestructura')
 await page.getByText('Volver',{exact:true}).click()
 await page.getByLabel('Proyecto activo').selectOption('empty')
 await expect(page.locator('.trails path')).toHaveCount(0)
 await expect(page.getByText('Nueva colaboración')).toBeDisabled()
 data['auth/me']={role:'agent',username:'hogar',agent_id:'hogar'}
 data.tasks=[tasks[1]]
 await page.reload()
 await expect(page.locator('.pod')).toHaveCount(1)
 await expect(page.locator('.bot')).toHaveCount(0)
 expect(errors).toEqual([])
 expect(audit.violations).toHaveLength(0)
 console.log('PASS studio')
} finally {await browser.close()}
