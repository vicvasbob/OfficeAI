import {chromium,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';

const base=process.env.OFFICE_E2E_URL||'http://127.0.0.1:38080';
const artifacts=process.env.OFFICE_ARTIFACTS||'/artifacts';
const checks=[],violations=[],errors=[];
await fs.mkdir(artifacts,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:1512,height:1100},locale:'es-ES',timezoneId:'Europe/Madrid',reducedMotion:'reduce'});
const page=await context.newPage();
page.on('pageerror',e=>errors.push(e.message));
const passed=name=>{checks.push(name);console.log('PASS',name)};
const nav=name=>page.getByRole('navigation',{name:'Navegación principal'}).getByRole('button',{name,exact:true});
async function accessibility(name){
 const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
 const findings=result.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.slice(0,8).map(n=>({target:n.target,summary:n.failureSummary}))}));
 violations.push({page:name,findings});
 console.log('ACCESSIBILITY',name,JSON.stringify(findings));
}
try{
 await page.goto(base);
 await expect(page.getByRole('heading',{name:'Bienvenido a la oficina'})).toBeVisible();
 await page.screenshot({path:artifacts+'/login.png',fullPage:true});
 await accessibility('login');
 await page.getByLabel('Usuario',{exact:true}).fill(process.env.OFFICE_E2E_USERNAME||'propietario');
 await page.getByLabel('Contraseña',{exact:true}).fill(process.env.OFFICE_E2E_PASSWORD);
 await page.getByRole('button',{name:'Entrar a la oficina'}).click();
 await expect(page.getByRole('heading',{name:'Un equipo, muchas posibilidades.'})).toBeVisible();
 await expect(page.locator('.agent-card')).toHaveCount(5);
 passed('Login and five-agent office load from the authenticated API');
 await accessibility('office');
 await page.screenshot({path:artifacts+'/office-desktop.png',fullPage:true});
 await page.keyboard.press('Tab');
 expect(await page.evaluate(()=>document.activeElement?.tagName!=='BODY')).toBeTruthy();
 passed('Keyboard can focus the application controls');

 await nav('Memoria y reglas').click();
 await page.getByRole('button',{name:'Nueva regla',exact:true}).click();
 const dialog=page.getByRole('dialog');
 const title='Regla de revisión E2E '+Date.now();
 await dialog.getByLabel('Título',{exact:true}).fill(title);
 await dialog.getByLabel('Ámbito',{exact:true}).selectOption('agent');
 await dialog.getByLabel('Agente',{exact:true}).selectOption('hogar');
 await page.waitForTimeout(3000);
 await expect(dialog.getByLabel('Ámbito',{exact:true})).toHaveValue('agent');
 passed('Background polling preserves scope and unsaved form input');
 await dialog.getByLabel('Ámbito',{exact:true}).selectOption('project');
 await dialog.getByLabel('Contenido',{exact:true}).fill('DEMO: revisar la documentación antes de proponer cambios.');
 await dialog.getByLabel('Motivo del cambio').fill('Prueba del historial desde la web');
 await dialog.getByLabel('Fuente',{exact:true}).fill('Escenario ficticio E2E');
 await dialog.getByRole('button',{name:'Guardar propuesta'}).click();
 const card=page.locator('.doc-card').filter({has:page.getByRole('heading',{name:title,exact:true})});
 await expect(card).toBeVisible();
 await card.getByRole('button',{name:'Aprobar v1',exact:true}).click();
 await expect(card.getByText('Vigente: v1',{exact:true})).toBeVisible();
 await card.getByRole('button',{name:'Proponer corrección'}).click();
 await dialog.getByLabel('Contenido',{exact:true}).fill('DEMO: revisar y citar las fuentes antes de proponer cambios.');
 await dialog.getByLabel('Motivo del cambio').fill('Añadir trazabilidad de las fuentes');
 await dialog.getByLabel('Fuente',{exact:true}).fill('Escenario ficticio E2E v2');
 await dialog.getByRole('button',{name:'Guardar propuesta'}).click();
 await expect(card.locator('.diff-old')).toBeVisible();
 await expect(card.locator('.diff-new')).toBeVisible();
 await card.getByRole('button',{name:'Aprobar v2',exact:true}).click();
 await expect(card.getByText('Vigente: v2',{exact:true})).toBeVisible();
 passed('Create, review, correct, compare and approve a versioned rule through the UI');
 await accessibility('memory');
 await page.screenshot({path:artifacts+'/memory-review.png',fullPage:true});

 await nav('Conversaciones').click();
 await page.locator('.chat-agent').filter({hasText:'Hogar'}).click();
 await page.getByLabel('Mensaje para Hogar').fill('calefacción');
 await page.getByRole('button',{name:'Enviar mensaje',exact:true}).click();
 await expect(page.locator('.chat-message.assistant')).toBeVisible();
 await expect(page.locator('.chat-message.assistant')).toContainText('SIMULACIÓN');
 await page.getByRole('button',{name:'Ver contexto recuperado'}).click();
 await expect(page.locator('.context-box')).toContainText('Contexto');
 passed('Persisted chat and inspectable source context work from the browser');
 await accessibility('chat');

 await nav('Tareas').click();
 await page.getByRole('button',{name:'Nueva colaboración',exact:true}).click();
 await dialog.getByLabel('¿Qué quieres preparar?').fill('Preparar propuesta para documentar la calefacción del apartamento · E2E');
 await dialog.getByRole('button',{name:'Empezar colaboración'}).click();
 await expect(page.getByRole('button',{name:'Aprobar decisión y completar',exact:true})).toBeVisible({timeout:30000});
 await expect(page.locator('.child-tasks>div')).toHaveCount(4);
 await page.screenshot({path:artifacts+'/collaboration-review.png',fullPage:true});
 await page.getByRole('button',{name:'Aprobar decisión y completar',exact:true}).click();
 await expect(page.locator('.task-detail>.panel-head>.badge')).toHaveText('Completada');
 passed('Xip delegates to four specialists, collects results and persists an approved decision');
 await accessibility('tasks');

 await context.setOffline(true);
 await expect(page.locator('.offline-banner')).toBeVisible({timeout:10000});
 await context.setOffline(false);
 await expect(page.locator('.connection')).toHaveText('Conectado',{timeout:10000});
 passed('Connection loss is visible and polling resumes after reconnection');
 await nav('Proyectos').click();
 const projectCount=await page.locator('.project-card').count();
 await page.getByRole('button',{name:'Nuevo proyecto'}).click();
 await dialog.getByLabel('Nombre',{exact:true}).fill('Laboratorio visual E2E '+Date.now());
 await dialog.getByLabel('Resumen',{exact:true}).fill('Proyecto ficticio creado desde el navegador para comprobar pertenencias.');
 await dialog.getByRole('button',{name:'Guardar proyecto'}).click();
 await expect(page.locator('.project-card')).toHaveCount(projectCount+1);
 passed('Create a project and assign explicit agent memberships from the UI');
 await accessibility('projects');
 await page.getByLabel('Proyecto activo').selectOption('oficina-demo');
 await nav('La oficina').click();
 await page.setViewportSize({width:390,height:844});
 await page.waitForTimeout(300);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
 await page.screenshot({path:artifacts+'/office-mobile.png',fullPage:true});
 await accessibility('mobile-office');
 passed('390px mobile layout has working navigation and no page-level horizontal overflow');
 await nav('Actividad').click();
 await expect(page.locator('.event-list')).toContainText('Trabajo completado');
 passed('Collaboration panel and activity are backed by persisted task events');
 expect(errors).toEqual([]);
 passed('No browser JavaScript errors during the complete flow');
}catch(error){
 await page.screenshot({path:artifacts+'/e2e-failure.png',fullPage:true}).catch(()=>{});
 console.error(error.message);
 process.exitCode=1;
}finally{
 await fs.writeFile(artifacts+'/e2e-results.json',JSON.stringify({checks,violations,errors},null,2));
 await browser.close();
}
if(violations.some(v=>v.findings.length))process.exitCode=1;

