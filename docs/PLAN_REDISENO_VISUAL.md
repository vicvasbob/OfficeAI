# Plan de rediseño visual · Oficina IA

**Estado:** propuesta, 25 de diciembre de 2026. **Objetivo:** que al abrir la oficina se entienda quién está trabajando, qué requiere revisión y cómo hablar con un agente. El plano será el elemento visual principal y el resto de la interfaz facilitará esas tres acciones.

## Empieza aquí si retomas el trabajo

1. Lee `AGENTS.md`, este plan y el último registro de `docs/progress.md`. Ejecuta `git status --short`. Conserva los cambios ajenos. Las casillas indican trabajo **verificado**, no solo programado.
2. Empieza por la primera casilla sin marcar de la primera entrega abierta. Si no hay evidencia previa, empieza por **V0**. No mezcles un cambio de distribución con otro de ilustración o movimiento: hay que poder identificar qué rompió la pantalla.
3. Antes de editar, elige el caso de prueba y el criterio de cierre de esa casilla. Ejecuta el [ciclo de revisión](#ciclo-de-revisión-visual) después de cada cambio visible. Si falla, corrige esa pantalla antes de avanzar. Si falta una herramienta, registra «BLOQUEADO», el motivo y la próxima acción.
4. Prioridad cuando dos requisitos chocan: permisos y veracidad de los datos → controles utilizables → lectura → composición → decoración. Ejemplo: si una planta tapa un nombre, mueve la planta; no reduzcas la letra.
5. Las entregas 1–4 son el núcleo. El editor de apariencia y el tema oscuro son ampliaciones independientes. No cambies API, migraciones, dependencias ni conectores para resolver problemas de diseño. La única persistencia nueva prevista es la apariencia opcional de la entrega 5.

### Dónde tocar y qué preservar

| Archivo | Responsabilidad | Error que debes evitar |
|---|---|---|
| `frontend/src/main.tsx` | `App`, navegación, proyecto, permisos, `Chat`, `AgentFields` y formularios. | Crear dos chats con estados independientes o reiniciar formularios al refrescar datos. |
| `frontend/src/Studio.tsx` | Sala, selección, movimiento, reproducción, ficha y llamadas a `openChat`, `start`, `inspect`. | Fijar cinco IDs, mezclar tareas de proyectos o calcular el estado en vivo a partir de una grabación. |
| `frontend/src/style.css` y `studio.css` | Variables comunes y reglas de la escena, respectivamente. | Añadir más reglas contradictorias al final. Inspecciona estilos calculados y modifica la regla responsable. |
| `frontend/src/Avatar.tsx`, `TopDown` en `Studio.tsx` | Retrato y personaje. | Exigir un recurso hecho a mano para que se vea un perfil nuevo. |
| `frontend/studio.test.mjs` | Sirve `dist/` con API ficticia en Playwright. Aquí se preparan estados reproducibles. | Olvidar recompilar, cambiar datos reales para preparar capturas o sustituir una aserción fallida por una espera. |
| `frontend/e2e.mjs`, `frontend/dispatch.test.mjs` | Recorridos integrados contra la web local publicada. | Confundir `dist/` con la versión de Docker. Estas pruebas escriben datos de demostración. |

## Dirección visual

Oficina pixel art isométrica con madera clara, plantas, luz cálida y mobiliario reconocible. Interfaz exterior sencilla, verde bosque y superficies claras. Reservar la tipografía pixelada para rótulos decorativos. Usar texto normal para nombres, estados y acciones. Diferenciar agentes por silueta, accesorio y color; acompañar los estados con texto o iconos.

| Vista actual | Cambio prioritario | Cómo comprobarlo |
|---|---|---|
| El titular y los controles desplazan el plano hacia abajo. | Una cabecera con proyecto, resumen de actividad y «Nuevo agente». | A 1366 × 768 se ven el proyecto, la sala, el agente seleccionado y la acción principal sin desplazarse. |
| El plano repite nombres en mesa y personaje; «Infraestructura» se corta. | Una etiqueta por personaje y nombre completo en la ficha. | Se identifica al agente seleccionado aunque tenga un nombre de 40 caracteres. |
| En móvil se solapan etiquetas y la navegación tapa parte del plano. | Reservar espacio para la barra, permitir mover el plano y abrir una ficha inferior. | A 320 y 390 px todos los puestos se pueden seleccionar y ninguna acción queda tapada. |
| El panel destaca Telegram sin conectar y repite el objetivo. | Priorizar estado, conversación, encargo y revisión. Mover la simulación de Telegram a detalles. | Se puede abrir el chat o revisar una decisión sin buscar entre opciones secundarias. |
| El tablero reserva seis columnas aunque varias estén vacías. | Lista compacta y tablero con filtros; propuesta y fuentes por secciones. | Se llega desde el contador de pendientes a la propuesta correspondiente y se distingue qué se está aprobando. |

### V0 · Referencia de composición

Los siguientes bocetos fijan **orden, jerarquía y proporciones**. Los números son datos del caso V2, no texto fijo. Los controles entre corchetes son interactivos. Las capturas anteriores al rediseño sirven para detectar problemas, no son el diseño objetivo.

```text
ESCRITORIO · 1366 × 768 · propietario
┌──────────────────┬────────────────────────────────────────────────────────┐
│ oficina.ia       │ La oficina      [Casa del Bosque ▾]       ● Conectado │
│                  ├────────────────────────────────────────────────────────┤
│ ▸ La oficina     │ 5 agentes · 2 trabajando · [1 por revisar] [+ Agente] │
│   Conversaciones │ ┌──────────────────────────────────┐ ┌───────────────┐ │
│   Memoria        │ │ Sala 1 de 1          [−][+][⛶]  │ │ (avatar) Xip  │ │
│   Proyectos      │ │                                  │ │ Coordinando   │ │
│   Tareas  1      │ │   puestos        reunión         │ │ [Conversar]   │ │
│   Actividad      │ │       ╲        ╱                 │ │ [Encargar]    │ │
│                  │ │         Xip                      │ │ ───────────── │ │
│   Tu equipo      │ │       ╱        ╲                 │ │ Colaboración  │ │
│   …              │ │   puestos        descanso        │ │ ▰▰▱▱  2 de 4  │ │
│                  │ │                                  │ │ [Ver tarea]   │ │
│   Modo demo      │ │ [▷ Reproducir actividad]         │ │ [Detalles ▾]  │ │
│   Cerrar sesión  │ └──────────────────────────────────┘ └───────────────┘ │
└──────────────────┴────────────────────────────────────────────────────────┘
Debajo: actividad reciente. Evitar repetir todo el directorio en tarjetas.

MÓVIL · 390 × 844 · vista inicial    AL TOCAR UN PERSONAJE
┌──────────────────────────────┐    ┌──────────────────────────────┐
│ La oficina       [Proyecto ▾]│    │ Misma sala y mismo encuadre  │
│ 2 activos  [1 revisión]  [+] │    │ Personaje seleccionado       │
│ [Sala 1 ▾]  [Lista]  [−] [+] │    ├──────────────────────────────┤
│                              │    │ (avatar) Xip        [Cerrar] │
│       Plano proporcional     │    │ Coordinando · Proyecto       │
│       con desplazamiento     │    │ [Conversar]   [Encargar]     │
│                              │    │ Colaboración · 2 de 4        │
│ [▷ Actividad]                │    │ [Ver tarea]                  │
├──────────────────────────────┤    ├──────────────────────────────┤
│ Oficina  Chat  Tareas  Más   │    │ Oficina  Chat  Tareas  Más   │
└──────────────────────────────┘    └──────────────────────────────┘
```

**Medidas de partida** (px CSS, zoom 100 %). Ajusta dentro de estos límites; si necesitas salir de ellos, documenta la razón con una captura.

| Ancho | Distribución esperada |
|---|---|
| ≥ 1200 | Barra lateral 208–232; márgenes 24; separación 16–24. Del espacio restante, plano 68–72 % y ficha 28–32 % (mínimo 300). Cabecera y resumen juntos ≤ 152 de alto. A 1366 × 768, zona dibujada del plano ≥ 420 de alto y controles principales dentro del primer viewport. |
| 768–1199 | Barra de iconos 64–72 con nombres accesibles. Plano a todo el ancho útil, ficha debajo o superpuesta al seleccionarla. Nunca encoger dos columnas hasta cortar botones. |
| ≤ 767 | Una columna, márgenes 12–16. Barra inferior 60–72 más área segura del dispositivo. Reservar esa altura en el contenido y en la ficha. «Más» da acceso a Memoria, Proyectos y Actividad. A 320 × 568 se ven el selector, acceso a lista y al menos 240 de alto de plano. |

**Valores visuales iniciales:** fondo `#F5F7FA`, superficies `#FFFFFF`, lateral `#142D28`, texto `#182230`, secundario `#475569`, acción `#17664B` con texto blanco. Verde claro solo como acento. Espacios 4/8/12/16/24/32; radios 12–16 en paneles y 8–10 en controles. Una sola familia sans local o del sistema. Título 24–28, sección 18–20, cuerpo 14–16, metadatos y nombres ≥ 12. Contraste mínimo 4,5:1 en texto normal y 3:1 en controles y foco. No usar el color elegido por el usuario como fondo de texto sin medir contraste.

**Guía para dibujar la sala:** vista desde arriba en tres cuartos, baldosas con proporción 2:1, dos paredes posteriores y frente abierto. Luz desde arriba a la izquierda; sombras cortas hacia abajo a la derecha. Madera clara en puestos, alfombra azul apagada en reunión y verde suave en descanso. Cada escritorio debe leerse como mesa, monitor y silla sin necesidad de rótulo. Reservar pasillos y puntos de parada antes de decorar. Usar una única transformación para suelo, muebles, personajes y áreas pulsables. No estirar el SVG de forma independiente en X e Y. Ordenar por la altura de los pies en pantalla para que los objetos próximos tapen a los lejanos, pero dibujar foco y etiquetas por encima.

## Orden de ejecución

### 1. Composición y móvil · primera entrega utilizable

- [x] Guardar capturas de referencia de escritorio y móvil en `artifacts/`. Preparar ejemplos ficticios con 1, 5, 6 y 32 perfiles, nombres largos y proyectos sin tareas.
- [x] Definir variables de color, tipografía, espaciado, radios y foco en `frontend/src/style.css`. Usar una fuente local y comprobar contraste.
- [x] Compactar la cabecera de `main.tsx`. Mostrar agentes trabajando y decisiones en revisión del proyecto activo. Contar agentes únicos y tareas raíz, respectivamente. Vincular el segundo contador con Tareas.
- [x] Separar el estado actual del agente del resultado de la colaboración seleccionada: un trabajo anterior terminado no implica que siga ocupado. Distinguir datos sin conexión y reproducción histórica.
- [x] Reordenar la ficha y simplificar la lista de conversaciones rápidas. En móvil reservar espacio para la navegación y ofrecer selección por lista además del plano.

**Cierre:** se puede crear un sexto agente, localizarlo en su nueva sala, abrir su chat privado y volver al mismo proyecto sin perder la selección. Validar primero esta distribución con el plano actual.

### 2. Prototipo de la nueva oficina · decisión de diseño

- [x] Crear una escena estática original de una sala: cuatro mesas, puesto de Xip, mesa de reunión, rincón de descanso, plantas y ventanas. Preparar versiones de escritorio y móvil con la misma escena.
- [x] Probar una cuadrícula isométrica en SVG y CSS con botones HTML accesibles para los personajes. Mantener el plano proporcional al cambiar de tamaño y evitar que el mobiliario oculte zonas interactivas.
- [x] Diseñar un personaje base con accesorios intercambiables. Todo perfil nuevo debe recibir un aspecto válido a partir de sus datos actuales, sin registrar su ID en código.
- [x] Comparar el prototipo con la referencia: legibilidad de nombres, identificación de puestos, superficie útil y facilidad para abrir una conversación. Elegir escala y nivel de detalle antes de producir el resto de los recursos.

**Cierre:** maqueta navegable con cinco agentes y una segunda sala. Si la perspectiva dificulta seleccionar puestos en móvil, usar una vista más cercana con desplazamiento y conservar la lista accesible.

### 3. Movimiento y colaboración · integrar la escena

- [ ] Extraer de `frontend/src/Studio.tsx` la distribución de puestos, los recorridos y la representación de personajes. Mantener los permisos y las acciones en la aplicación.
- [x] Definir rutas transitables y posiciones distintas en la reunión y el descanso. Evitar que varios agentes terminen en el mismo punto o atraviesen muebles.
- [x] Asociar escritura, coordinación, bloqueo y revisión a tareas o eventos existentes. Usar animación ambiental discreta para el descanso. No representar acciones externas ni inventar actividad.
- [x] Añadir controles de zoom, centrar y pantalla completa. Conservar la sala al seleccionar a Xip y señalar actividad en otras salas.
- [x] Respetar `prefers-reduced-motion`, pausar la animación fuera de pantalla y mantener la reproducción histórica diferenciada de la vista actual.

**Cierre:** observar una colaboración desde la delegación hasta la revisión, cambiar de sala y reproducir los eventos. Con movimiento reducido debe estar disponible la misma información. Probar 32 miembros sin animar salas ocultas.

### 4. Conversaciones, tareas y revisión

- [x] Reutilizar `Chat` en un panel lateral de escritorio y una vista completa en móvil. Conservar el borrador al cerrar y volver al mismo agente y ámbito; nunca trasladarlo a otro proyecto o chat privado.
- [x] Dar protagonismo al mensaje y agrupar contexto y fuentes en detalles desplegables. Identificar simulación y ámbito junto al encabezado.
- [x] Incorporar vista de lista en móvil, filtros por agente y estado, participantes y progreso. Permitir ocultar columnas vacías en escritorio.
- [x] En revisión, mostrar el objetivo, las aportaciones y las fuentes con títulos legibles. Mantener el texto íntegro accesible antes de aprobar y la aprobación explícita del propietario.

**Cierre:** completar el flujo «conversar → encargar → revisar → aprobar → consultar decisión» con ratón, teclado y móvil. Verificar que cambiar de agente o proyecto no mezcla conversaciones ni fuentes.

### 5. Personalización · después de validar el flujo principal

- [x] Añadir opciones de peinado, ropa y accesorios con vista previa en «Nuevo agente». Conservar el alta rápida con solo nombre y función. Reutilizar el retrato en sala, chat, tareas y directorio.
- [x] Si se persiste la apariencia, añadir una migración SQL y validación de servidor para opciones permitidas. Dar valores por defecto a perfiles existentes. Mantener PostgreSQL como fuente editable.
- [ ] Extender el estilo a acceso, memoria, proyectos y actividad. Evaluar tema oscuro y luz nocturna después de comprobar el contraste del tema claro.

**Cierre:** los agentes existentes y los nuevos muestran una identidad consistente después de recargar. Los elementos decorativos no dificultan leer estados ni utilizar los controles.

## Casos reproducibles y resultado esperado

Prepara estos casos en la API ficticia de `studio.test.mjs` o en un módulo de pruebas que reutilice sus rutas. No incorpores un selector de datos ficticios a la aplicación. Mantén fechas, orden y nombres estables. Con 32 perfiles hay **31 especialistas + Xip**, no 32 especialistas. Los escenarios V1–V8 son pruebas, no fases.

| Caso | Preparación exacta | Pasa si… |
|---|---|---|
| V1 · Sin trabajo | Solo Xip en el directorio y proyecto, sin tareas ni eventos. | Se ve Xip, cero trabajando y cero revisiones. No hay `0/0`, selector de sala vacío ni reproducción activa. Se explica por qué no se puede colaborar y el propietario puede crear un agente. |
| V2 · Actividad | Cinco miembros. Raíz A `in_progress` de Xip, dos hijos `completed`, uno `in_progress` de Infraestructura y uno `pending`. Otra raíz B `in_review`. Añadir una raíz en revisión de otro proyecto. | Aparecen 5 miembros, 2 trabajando (Xip e Infraestructura), 1 por revisar y progreso de A 2/4. El contador abre B, nunca la tarea ajena. Si se selecciona B, el resumen en vivo no cambia. |
| V3 · Crecimiento | Crear «Viajes» como sexto perfil sin marcar acceso al proyecto. Seleccionar después a Xip en esa sala. | Sala 2 contiene solo Xip y Viajes. Xip no cambia de sala al seleccionarlo. Viajes tiene chat privado, sin encargos del proyecto. El contador de miembros sigue en 5. Al autorizarlo en Proyectos sube a 6 y aparece como responsable. |
| V4 · Límites | 32 miembros, nombre de 40 caracteres sin espacios, función de 240 y objetivo largo. Probar colores blanco y negro. | Ocho salas; la última tiene tres especialistas y Xip. Cada especialista aparece exactamente una vez al recorrerlas. Nombre completo en ficha y nombre accesible. Las tarjetas crecen sin invadir botones. |
| V5 · Estados | Cambiar una tarea por separado a `blocked`, `failed`, `in_review` y `completed`. Conservar una colaboración anterior terminada. | Bloqueo, error y revisión tienen texto e icono distintos. Solo una raíz en revisión suma al contador. Al acabar todo, nadie figura trabajando. «Terminado» se refiere a la tarea, no a la disponibilidad general. |
| V6 · Historial | Iniciar la reproducción de A, pausar, avanzar, recibir un evento nuevo y volver al directo. | Se indica «Reproducción» y paso actual. El evento nuevo no altera la secuencia grabada. Al volver se muestra el último estado real. La consulta periódica no cambia la sala ni el foco. |
| V7 · Red y errores | Retrasar la carga inicial, cortar la red tras cargar, recuperar y provocar un 409 por nombre repetido. | Cargando no se confunde con equipo vacío. Sin red se indican últimos datos, se impide enviar y se conserva el borrador. Al volver no hay duplicados. El 409 se explica dentro del formulario y permite corregir el nombre. |
| V8 · Privacidad | Usuario vinculado a Hogar y, por separado, propietario. Cambiar proyecto, agente y ámbito con un borrador sin enviar. | El usuario de Hogar solo puede actuar como Hogar; no tiene alta, gestión de permisos ni aprobación. El borrador solo reaparece en su conversación y ámbito originales. Al cerrar sesión no queda texto visible al siguiente usuario. |

**Regla de conteo:** en el resumen del proyecto contar miembros visibles autorizados; para «trabajando», IDs distintos de tareas `in_progress` del proyecto, incluidas las raíces; para «por revisar», solo raíces `in_review`. Para el progreso usar únicamente hijos de la raíz seleccionada. No fabricar totales de oficina para un usuario con visibilidad parcial: rotular «Mi actividad». Diferenciar el tamaño del directorio del número de miembros del proyecto.

## Ciclo de revisión visual

Ejecutar tras cada cambio de cabecera, escena, ficha, diálogo o navegación. La primera vez guardar `antes`; después usar `iteracion-01`, `iteracion-02`, etc. No sobrescribir la referencia para que una diferencia desaparezca.

1. **Preparar.** Desde `frontend/`, ejecutar `npm ci` al empezar o si cambia el lockfile. En Windows usar `npm.cmd` si PowerShell bloquea `npm`. Comprobar que Chromium está disponible para Playwright o definir `CHROMIUM_PATH` con la ruta de Chrome local.
2. **Compilar y abrir.** Ejecutar `npm run build` y después `node studio.test.mjs`. La prueba usa `dist/`, no el servidor Vite. Si no se ven los cambios, verificar primero la compilación, la ruta servida y el escenario seleccionado.
3. **Capturar.** Ampliar el script antes de la primera entrega: hoy no genera toda esta matriz. Para la comparación estática usar `es-ES`, escala 1, fecha fija en los datos, movimiento reducido y posiciones deterministas. Esperar las fuentes y el estado esperado, no un número arbitrario de segundos. Guardar una captura del viewport **sin desplazarse** y otra de página completa. Abrir diálogos y fichas en capturas separadas.
4. **Mirar las imágenes al 100 %.** Comparar antes y después lado a lado. Recorrer de arriba abajo: cabecera → contadores → plano → personaje seleccionado → ficha → navegación. Comprobar cada esquina, títulos largos, contraste y qué queda bajo las barras fijas. Una captura de página completa no demuestra que la acción quepa en la primera pantalla.
5. **Interactuar.** Pulsar los controles visibles sin `force`, repetir con Tab, Enter y Escape. Revisar foco, selección y retorno. Repetir con movimiento normal y observar al menos un trayecto completo y una reunión. Una captura quieta no prueba el movimiento.
6. **Corregir y repetir.** Anotar problema, ancho y causa. Cambiar una cosa, volver a compilar, repetir el caso fallido y el ancho vecino. Al pasar, ejecutar la matriz de cierre de la entrega y los casos ya aprobados afectados. No ocultar fallos con `overflow-x:hidden` en la página, escalando toda la aplicación, eliminando etiquetas accesibles o debilitando pruebas.
7. **Registrar.** Guardar evidencias en `artifacts/visual/entrega-N/iteracion-NN/V2-1366x768-inicial.png` y equivalentes. En `docs/progress.md` usar la plantilla inferior. Si no puedes abrir las capturas, escribe «revisión visual pendiente»; no marques la casilla.

### Comprobaciones automáticas que debe añadir el implementador

Ejemplo para integrar dentro de `studio.test.mjs`, después de cargar V2 y antes de pulsar nada. `page`, `expect` y `fs` ya existen en el archivo. Adaptar los selectores si se extraen componentes, sin perder la comprobación. Este fragmento **no está instalado**; no sustituye la inspección visual.

```js
const out = '../artifacts/visual/entrega-1/iteracion-01'
await fs.mkdir(out, {recursive:true})
await page.emulateMedia({reducedMotion:'reduce'})
for (const [width,height] of [[1440,900],[1366,768],[1024,768],[390,844],[320,568]]) {
  await page.setViewportSize({width,height})
  await page.evaluate(async () => { await document.fonts.ready; window.scrollTo(0,0) })
  await expect(page.locator('.pod')).toHaveCount(5)
  await expect(page.locator('.profile h2')).toHaveText('Xip')
  const file = `${out}/V2-${width}x${height}`
  await page.screenshot({path:`${file}-inicial.png`, animations:'disabled'})
  await page.screenshot({path:`${file}-completa.png`, fullPage:true, animations:'disabled'})
  expect(await page.evaluate(() => {
    const root = document.documentElement
    return root.scrollWidth - root.clientWidth
  })).toBeLessThanOrEqual(1)
  if (width >= 1200) {
    const chat = page.locator('.monitor').getByRole('button',{name:/conversar|abrir conversación/i})
    await expect(chat).toBeInViewport({ratio:1})
    await chat.click({trial:true}) // comprueba que recibe el clic sin abrir el chat
  }
}
```

Usar un contexto separado para las pruebas de movimiento o restaurar `reducedMotion:'no-preference'`. Para diálogos y barras fijas comprobar también que el centro del botón recibe el clic mediante `document.elementFromPoint` **antes de cualquier desplazamiento automático**. El desbordamiento permitido del plano debe quedar contenido dentro de su propio visor.

## Criterios de aceptación por entrega

Cada fila es obligatoria para cerrar su entrega. Verificar a 1440 × 900, 1366 × 768, 1024 × 768, 390 × 844 y 320 × 568 el caso V2 y las pantallas modificadas. Para V1 y V3–V8 usar al menos 1366 × 768 y 390 × 844 cuando corresponda a la entrega. Si se modifican puntos de corte, probar también 767/768 y 1199/1200 px. No exigir que todos los estados existan en una única captura.

| Entrega | Casos mínimos | Criterios de cierre adicionales |
|---|---|---|
| 1 · Distribución | V1–V5, V7, V8 | Cumple medidas V0. Cero controles tapados y cero scroll horizontal de página. «Nuevo agente» visible para propietario; alta con dos campos, error corregible y cancelar sin alta. Ficha móvil cerrable y foco devuelto al personaje. Tras dos refrescos de datos no se pierde el formulario. |
| 2 · Escena | V1–V4 | Se reconocen cinco puestos, reunión y descanso sin rótulos descriptivos. Ningún nombre superpuesto en reposo. Personajes diferenciables sin color. Seleccionar cada uno desde el plano y la lista muestra la misma ficha. Muebles y personajes mantienen proporciones al cambiar de ancho. |
| 3 · Movimiento | V2, V4–V7 | Observar ida y vuelta de cada puesto. Nadie cruza muros, ocupa la misma silla ni queda atrapado. Al alejar, acercar y centrar tres veces, áreas de clic y personajes coinciden. Escape sale de pantalla completa. Con movimiento reducido no hay desplazamientos continuos y se conserva el estado. |
| 4 · Trabajo | V2, V3, V5–V8 | Desde la oficina se abre el chat del seleccionado en una acción. El contador lleva a revisiones filtradas. La tarea muestra autor, progreso y fuentes desplegables; se lee la propuesta íntegra antes de aprobar. En móvil se puede enviar con teclado abierto y cerrar sin perder el contexto. Una aprobación produce una sola decisión. |
| 5 · Apariencia | V1, V3, V4, V8 | El alta simple sigue funcionando sin abrir el editor. Vista previa, ficha y retrato coinciden tras recargar. Revisar acceso, memoria, proyectos y actividad con textos largos y estados vacíos. Si hay tema oscuro, repetir contraste, foco y V2 en ambos temas. |

**Fallos que impiden cerrar cualquier entrega:** error JavaScript no controlado, permiso incorrecto, datos de otro ámbito, pérdida de texto, control inaccesible, solapamiento que impide leer o pulsar, estado ficticio presentado como real, regresión en una prueba relacionada o falta de evidencia. Un resultado axe limpio por sí solo no prueba que la pantalla sea usable.

### Plantilla para retomar la sesión

```text
Fecha / entrega / casilla:
Resultado: APTO | FALLA | BLOQUEADO | PENDIENTE DE REVISIÓN VISUAL
Versión probada: commit, cambios locales y origen (dist simulado o web Docker)
Casos, tamaños, navegador y modo de movimiento:
Comandos ejecutados y resultados reales:
Capturas antes/después revisadas (rutas locales):
Defecto observado → causa → ajuste → resultado al repetir:
Pendiente y siguiente acción concreta:
```

## Validación integrada de cada entrega

- **Pantallas:** 1440, 1366 × 768, 1024, 390 y 320 px. Probar teclado, foco visible, zoom del navegador al 200 %, movimiento reducido y controles táctiles de al menos 44 × 44 px en acciones principales.
- **Estados:** oficina vacía de trabajo, colaboración activa, bloqueada, en revisión, terminada, desconexión y reproducción. Comparar propietario y usuario vinculado a un agente. Probar un perfil sin acceso al proyecto.
- **Pruebas:** `npm ci` y `npm run build` en `frontend/`; ampliar `studio.test.mjs` y `dispatch.test.mjs` según el flujo. Ejecutar `python3 scripts/e2e.py` desde la raíz o el recorrido equivalente con Node y Chrome local si falta Python. Revisar axe y capturas manualmente.
- **Si cambia el backend:** `docker compose --profile test run --rm --build tests`. Para cambios de persistencia, validar también recuperación con `python3 scripts/verify_recovery.py` en el entorno previsto.
- **Evidencia:** guardar capturas y resultados en `artifacts/`, registrar comprobaciones y limitaciones en `docs/progress.md`. Mantener el entorno local y simulado de las fases 0–4 del MVP.

**Decisión al terminar la entrega 2:** comparar V2 y V3 con la entrega 1 en escritorio y móvil. Si la perspectiva provoca recortes o empeora la selección, corregir escala, pasillos y cámara antes de animar. Mantener el plano anterior como referencia hasta superar las comprobaciones; no dar por buena una ilustración solo por su nivel de detalle.
