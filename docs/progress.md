# Progreso — Oficina IA

## Alcance autorizado

23-12-2026: Víctor confirmó construir el MVP local de las fases 0–4 del plan.
No autoriza producción, integraciones reales ni acciones en servicios del homelab.

## Fase 0 — Preparación

- [x] Inspeccionado el entorno: no existía proyecto Oficina IA ni instrucciones
  descendientes. No se modificaron los repositorios o servicios existentes.
- [x] Estructura, exclusiones, README y configuración de ejemplo.
- [x] PostgreSQL propio, migraciones reproducibles y datos ficticios de cinco agentes.
- [x] Entorno API/worker/web separado; credenciales locales fuera de código y logs.
- [x] Arranque y migraciones sobre base vacía comprobados por tests.

## Fase 1 — Memoria y reglas

- [x] Ámbitos, pertenencias, validación API y filtrado previo a recuperación.
- [x] Propuestas, correcciones, aprobación, rechazo, archivo e historial.
- [x] Fuentes, verificación, caducidad, búsqueda textual y presupuesto de contexto.
- [x] Revisiones concurrentes con conflicto 409, una sola versión activa.
- [x] Observaciones automáticas como propuestas y fuentes conflictivas etiquetadas.
- [x] Auditoría sin credenciales ni cuerpos de conversaciones.
- [x] Reinicio real: sesión, reglas, historial y decisiones recuperados; una nueva conversación recupera la decisión y la regla corregida.

## Fase 2 — Proyectos, chat y tareas

- [x] Proyectos, pertenencias y decisiones versionadas.
- [x] Conversaciones separadas y adaptador determinista.
- [x] Xip delega solo en especialistas autorizados; agrega y propone decisión.
- [x] Estados, pausa/reanudación, deduplicación, límites y leases recuperables.
- [x] Pruebas de API de interrupción, doble confirmación y permisos.
- [x] Colaboración completa validada en Chromium y recuperación real de un especialista interrumpido, sin duplicar resultados.

## Fase 3 — Oficina visual

- [x] Oficina ilustrada, cinco avatares, estados y actividad persistida.
- [x] Conversaciones, fuentes, memoria, diferencias, proyectos y tablero de tareas.
- [x] Formularios con revisión, estados vacíos, errores y desconexión.
- [x] Compilación TypeScript/Vite y comprobación visual en escritorio.
- [x] 11 comprobaciones E2E superadas, vista móvil de 390 px sin desbordamiento horizontal y siete vistas sin fallos axe detectados.

## Fase 4 — Validación y recuperación

- [x] Pruebas API de aislamiento, aprobación concurrente, sesiones, ámbito,
  caducidad, contexto, chat, deduplicación, recuperación de leases y exportación.
- [x] 26 pruebas de API/PostgreSQL superadas (10,17 s en la ejecución final).
- [x] Capturas y flujo completo de login, reglas, corrección, chat, contexto, delegación, aprobación, proyecto y reconexión.
- [x] Cinco comprobaciones de recuperación real, con tarea interrumpida, sesión persistida y conversación nueva.
- [x] pg_dump privado y pg_restore en base nueva: coinciden las huellas de las 11 tablas comprobadas, incluidas conversaciones.
- [x] Revisados fuente, logs, publicación loopback, ausencia de socket Docker, documentación y paquete fuente sin secretos.

## Evidencia final

- API/PostgreSQL: **26/26 superadas**. Queda una advertencia no bloqueante de deprecación de Starlette/AnyIO en TestClient; no afecta al resultado.
- Navegador: **11/11 comprobaciones**, cero errores JavaScript y siete vistas con cero infracciones axe WCAG A/AA detectadas. Incluye teclado básico y diseño móvil a 390 px.
- Recuperación: **5/5 comprobaciones**; reinicio real de db/API, lease de especialista recuperada, decisión no duplicada, nueva conversación con fuentes vigentes y restauración íntegra de 11 tablas.
- Build TypeScript/Vite correcto y npm audit sin vulnerabilidades detectadas en las dependencias instaladas (Vite 6.4.6). No se usó `audit fix --force` ni se tocaron herramientas globales.
- Cuatro contenedores del proyecto en marcha, web exclusivamente en `127.0.0.1:38080`, sin publicaciones de API/worker/DB, sin privilegios ni socket Docker.
- Credenciales actuales no aparecen en los archivos fuente revisados ni en logs de API/worker/web. `.env` y backups completos quedan privados y fuera de la entrega.
- Evidencia reproducible: `tests/`, `frontend/e2e.mjs`, `scripts/verify_recovery.py`, `scripts/check_delivery.py`. Resultados y capturas locales: `artifacts/`. Resumen compartible: `docs/validation.md`.
- No se ha modificado producción, Home Assistant, n8n, OpenClaw, DNS, NPM ni las redes existentes. El entorno de desarrollo y sus datos ficticios son nuevos.

## Resultado

**MVP fases 0–4 completado.** Interfaz utilizable, memoria persistente independiente,
reglas/decisiones revisables y colaboración de demostración verificable. No se
presenta el adaptador simulado como inteligencia de un modelo real ni una consulta
a la casa. Tampoco se promete detección semántica general de contradicciones,
certificación de seguridad/accesibilidad o exactly-once para futuras acciones externas.

## Fases 5 y 6

Pendientes, fuera del encargo. No hay conectores reales ni pasarela de ejecución.

## Sala interactiva y vista previa de Telegram

La oficina conserva la vista al crear una colaboración. Los puestos, las rutas y el avance reflejan la colaboración seleccionada del proyecto activo. La reproducción usa una copia de los eventos disponibles al iniciarla. La API devuelve hasta 100 eventos recientes, por lo que un historial antiguo puede estar incompleto. La consulta habitual se realiza cada 2,5 s.

El propietario puede probar /start en cinco identificadores locales (telegram.xip, telegram.hogar, telegram.infraestructura, telegram.seguridad y telegram.desarrollo). Son identificadores de interfaz, sin bots registrados ni credenciales. Para la fase 5 queda implementar el transporte en el servidor, vincular cada bot a un único agente y validar identidad, permisos y pertenencia antes de obtener contexto. El texto entrante nunca seleccionará un agente ni aprobará propuestas.

Validación de esta copia en Windows

- npm ci --no-audit y npm run build correctos. No se ejecutó auditoría de dependencias en esta revisión.
- Desde frontend, node studio.test.mjs con CHROMIUM_PATH apuntando al ejecutable local pasó con API ficticia. Se comprobaron una ruta activa, los cinco destinos de prueba, pausa y navegación del historial, cambio de proyecto, vista de agente y ausencia de desbordamiento a 1440, 1024, 390 y 320 px. Axe sin hallazgos en la vista de 320 px evaluada.
- Capturas en artifacts/studio-*.png. Demo autónoma en artifacts/oficina.html con ejemplo ficticio. Chromium verificó la carga de cinco puestos y el reinicio del ejemplo. La demo no guarda cambios ni incluye el chat completo.
- No se ejecutó la prueba integral scripts/e2e.py. Falta python3 en PATH y esta copia no tiene .env ni servicios activos de oficina-ia-dev. No hubo cambios de backend, migraciones ni servicios externos.

## Encargos directos, historial y programación local

Se inició oficina-ia-dev con credenciales aleatorias nuevas en .env excluido. La web está en 127.0.0.1:38080. La migración 003 añade destino, serie y próximo turno en tasks. El historial consulta mensajes y trabajos existentes en PostgreSQL. El alcance y las limitaciones de las recurrencias están documentados en README.md.

- docker compose --profile test run --rm --build tests completó 33 pruebas con 1 advertencia de deprecación de Starlette. Incluye destinatario, consulta a Xip, memoria aislada, búsqueda paginada, eliminación, concurrencia de turnos, pausa y retirada de permisos.
- npm ci --no-audit y npm run build correctos. La imagen de la web también compiló con npm ci y npm run build.
- Chromium local ejecutó frontend/studio.test.mjs y frontend/dispatch.test.mjs. Se verificaron el historial entre conversaciones, el aislamiento de la conversación privada, la derivación de Hogar a Infraestructura, la recuperación del resultado y la pausa y reanudación. Los dos encargos de prueba recurrentes quedan pausados y en revisión.
- La suite frontend/e2e.mjs se lanzó directamente con Node y CHROMIUM_PATH porque no hay python3 en PATH. Tras corregir el nombre accesible de Tareas con elementos pendientes, pasaron los 11 controles y las 7 vistas evaluadas por axe sin hallazgos. Las pruebas crean datos ficticios en la oficina local. Evidencia en artifacts/e2e-results.json y artifacts/encargos.png.
- No se repitió la restauración de copias en esta revisión. La ejecución y clasificación de temas siguen simuladas. El historial no se transforma en reglas y las tareas compartidas excluyen mensajes y cuadernos privados. Sin servicios externos.

## Contrato del adaptador y motivo de enrutado

La puerta de texto es `draft`: entra el objetivo y las fuentes ya autorizadas; sale texto y los identificadores citados. El servidor descarta un identificador ajeno a ese conjunto y el historial. La propuesta no elige agente, permiso ni efecto. El simulador sigue siendo la única implementación. La migración `004_route_reason.sql` guarda en la tarea raíz el motivo del enrutado. No se reescribe si los hijos ya existen.

- `docker compose --profile test run --rm --build tests` completó 35 pruebas en 12,51 s, con 1 advertencia de deprecación de Starlette. Incluye citas inventadas por el adaptador, especialista mantenido sin coincidencia, colaboración de equipo y el conteo de migraciones.
- `npm run build` correcto (TypeScript y Vite 6.4.6).
- No se repitió la restauración ni el recorrido de navegador. La clasificación sigue siendo por palabras y puede equivocarse; ahora el motivo queda visible en la tarea. Sin servicios externos.

## Oficina pixel

La sala ya no dibuja líneas hacia Xip. Los agentes caminan por el plano: teclean en su mesa, se juntan en la reunión y los que no tienen trabajo pasan por el descanso. El paso sigue el estado real de la tarea.

- `npm run build` correcto.
- `frontend/studio.test.mjs` con Chrome local: PASS. Cinco puestos, un rastro activo, reproducción, proyecto vacío y vista de un agente. Sin desbordamiento a 1440, 1024, 390 y 320 px. Axe sin hallazgos en la vista evaluada.

## Alta de especialistas desde la oficina

El propietario puede crear perfiles con nombre y función, color, departamento y palabras clave opcionales. La migración 005 conserva los perfiles existentes. La pertenencia al proyecto activo requiere marcar la casilla. Cada proyecto admite hasta 32 agentes y la oficina añade salas de cuatro especialistas con Xip disponible en todas.

- `docker compose --profile test run --rm --build tests`: 37 superadas en 11,70 s, con una advertencia de Starlette. Incluye chat privado, control de altas, nombres duplicados, asignación por término y reparto entre cinco especialistas.
- `npm ci` y `npm run build` correctos. `frontend/studio.test.mjs` en Chrome con API simulada: PASS. Alta del sexto perfil a 320 px, selección automática de su puesto, cambio de sala, chat privado y restricción por rol. Axe sin hallazgos en la vista evaluada.
- Actualizados API, worker y web de `oficina-ia-dev`. La API está saludable y la publicación sigue en `127.0.0.1:38080`.
- `frontend/e2e.mjs` directamente con Node y Chrome local (sin Python 3 disponible en PATH): 11 controles superados contra la oficina local, sin errores JavaScript ni hallazgos axe en las siete vistas evaluadas.
- No se repitió la restauración. El perfil es lógico, el simulador usa textos deterministas y la clasificación personalizada compara términos literales. Esta entrega permite crear perfiles y gestionar sus permisos; no incluye editar ni borrar perfiles.

## Rediseño visual · validación en curso

- Se reorganizó la portada con resumen del proyecto, revisión navegable, navegación «Más» móvil, plano interactivo, ficha y selección de equipo. El resumen calcula miembros visibles autorizados y agentes únicos con tareas `in_progress`.
- La suite `frontend/studio.test.mjs` usa V2 ficticio: cinco miembros, dos agentes trabajando, una raíz propia en revisión y otra raíz ajena. Comprueba el contador, filtro hacia la revisión propia, lista/tablero, zoom, selección de equipo, borrador del chat lateral al cerrar/abrir y ausencia de scroll horizontal en 1440, 1366, 1024, 390 y 320 px. Se observa el movimiento normal antes de activar `prefers-reduced-motion`.
- Capturas del V2 en `artifacts/visual/entrega-1/iteracion-12/` (viewport y página completa). Revisadas visualmente 1366×768, 390×844 y 320×568; el visor conserva al menos 240 px visibles por encima de la barra inferior a 320 px. Build Vite/TypeScript correcto; `node studio.test.mjs` terminó `PASS studio`, sin errores JavaScript ni infracciones axe.
- La escena sigue siendo una maqueta SVG de vista superior, no una oficina isométrica final. El V2 demuestra composición básica; no se ha cerrado la matriz V1–V8, los 32 perfiles, cruces de ámbitos, estados de fallo/desconexión, teclado completo ni cierre/foco del chat.
- Se inició la persistencia de apariencia (migración 006 y validación de opciones del servidor) antes de cerrar las entregas 1–4. `docker compose --profile test run --rm --build tests`: 38 pruebas superadas y una advertencia deprecada de Starlette. La personalización todavía requiere pruebas de navegador con recarga y una revisión visual independiente.
- **Estado:** entrega 1 abierta; entregas 2–5 pendientes de completar. No interpretar las capturas o el PASS de `studio.test.mjs` como aceptación integral del plan.

## Rediseño visual · validación posterior

- Capturas V1 (un solo Xip y sin tareas) en `artifacts/visual/entrega-1/iteracion-16/`; V2 en `artifacts/visual/entrega-2/iteracion-06/`. Revisadas a 1366×768, 1440×900, 1024×768, 390×844 y 320×568. La escena usa una sala isométrica SVG original: cuatro mesas, puesto de coordinación, reunión, descanso, ventanas y plantas; los botones de los agentes siguen siendo HTML accesible.
- La suite ficticia de `frontend/studio.test.mjs` pasó `PASS studio`. Verifica V1–V8, autenticación inicial retenida, 5/6/32 miembros, ocho salas y 31 especialistas únicos, estados y conteos, recorridos muestreados hasta cinco posiciones distintas de reunión dentro del suelo, reproducción aislada, desconexión y recuperación, 409 corregible, ámbitos y borradores por agente/proyecto, borrado al cerrar sesión, restricciones del agente vinculado, apariencia del agente tras recargar, fullscreen/Escape, tres ciclos de zoom/centrado, ficha y retorno de foco, controles táctiles y límites 767/768/1199/1200 px. Axe sin infracciones en los estados V2, móvil y V1 vacío comprobados.
- `npm.cmd run build`: TypeScript y Vite correctos. `docker compose --profile test run --rm --build tests`: 38 superadas en 33,87 s; una advertencia no bloqueante de alias deprecado en Starlette.
- Chromium local contra `127.0.0.1:38080`: `frontend/e2e.mjs` pasó 11 comprobaciones, sin errores JavaScript y sin infracciones axe en login, oficina, memoria, chat móvil, tareas, proyectos y oficina móvil. `frontend/dispatch.test.mjs`: PASS; incluye chat desde el plano, encargo, pausa/reanudación y consulta de resultado/historial. La suite se ejecutó con Node porque `python3` no está instalado; las credenciales se tomaron del `.env` solo en memoria y no se mostraron.
- Se añadió el acceso a «Encargar o programar» también al chat flotante; al crear la colaboración desde ese panel la interfaz abre Tareas. Los diálogos ahora exponen su título como nombre accesible.
- **Estado real:** V1–V8 y el prototipo visual tienen cobertura de navegador, pero las entregas 1–5 no se cierran aún. Falta observar ciclos completos de reunión y descanso en cada trayecto y con 32 miembros; también queda una revisión visual de Memoria, Proyectos y Actividad con textos extensos y probar teclado móvil nativo (Chromium solo usó viewport móvil). La escena es ilustración vectorial original, no sprites isométricos animados finales. Sin conectores ni acciones externas.

## Motor pixel de la oficina

- Rama `visual/office-engine`. La base previa quedó en `bb70e39`; la distribución persistida, en `2b7e6f5`. El plano publicado en `main` (`192abd7`) sigue siendo la versión anterior.
- La sala usa arte pixel original de 960×608, personajes de 32×48 con 19 gestos y cuatro direcciones, y un simulador por agente. Xip solo visita a quien comparte la tarea en curso. Reunión y descanso tienen asientos separados. El sonido empieza apagado.
- `node simulation.test.mjs`: 9/9. `npm.cmd run build` correcto. `node studio.test.mjs`: `PASS studio`, sin infracciones axe en los estados comprobados. `docker compose --profile test run --rm --build tests`: 43 superadas. Tras reconstruir `web`, `api` y `worker`, http://127.0.0.1:38080 sirve `index-BeDrUZZC.js` y `dispatch.test.mjs` pasó.
- Inspeccionadas `artifacts/visual/engine/live-1440.png` y `live-390.png` del `dist` actual. Se leen cubículos, reunión, descanso y el nombre del agente seleccionado. Los controles de seguimiento, luz, sonido y distribución quedan visibles. El motor activo en esa captura fue PixiJS (`data-renderer=pixi`).
- La profundidad pinta de nuevo escritorios, plantas y tramos de pared por delante de quien tiene los pies detrás. `depth-seated.png` muestra a los cinco sentados con el monitor visible; `depth-move.png` muestra a Xip en el pasillo, sin cruzar el escritorio. `studio.test.mjs` volvió a pasar.
- La matriz `frontend/visual-benchmark.mjs` pasó 45/45 sobre el `dist` de esta versión (`artifacts/benchmark/2026-12-26T20-53-27.514Z/`): 0 errores, 0 px de desbordamiento, FPS 58–60 y clic 29–31 ms. No mide GPU ni un teléfono real.
- `frontend/e2e.mjs` con Chrome local contra http://127.0.0.1:38080: 11 comprobaciones, sin errores JavaScript y sin infracciones axe. Capturas en `artifacts/e2e-cierre/`. `scripts/e2e.py` no se usa aquí porque su imagen Docker no terminó de descargarse. Sin conectores externos.
- Los postes de los tabiques entran en el orden de profundidad. Una sala sin distribución guardada usa tema según su número, y la barra muestra el ala. 43 pruebas de backend y `studio.test.mjs` pasaron otra vez.
- `verify_recovery.py`: 5 comprobaciones superadas, incluida la restauración en una base nueva con las 12 tablas y `room_layouts`. Una decisión más larga que el presupuesto quedaba fuera del contexto; ahora se reserva una cita corta sin ocultar la regla vigente. 43 pruebas de backend.

## 27-12-2026 — Citas de decisiones y despliegue sincronizado

- El adaptador simulado menciona y cita la primera decisión activa del contexto autorizado. La prueba de regresión comprueba que la decisión aprobada se guarda como fuente tanto en el chat como en un encargo, y que una propuesta sin aprobar queda fuera.
- 44 pruebas de backend superadas. Se reconstruyeron `api` y `worker` juntos en `oficina-ia-dev` y se verificó que ambos ejecutan los mismos archivos de contexto y adaptador. La API local responde en modo simulado.
- `verify_recovery.py`: 5 comprobaciones superadas. La conversación recuperada guarda la cita de una decisión aprobada y de la regla corregida; el especialista que reanuda el encargo guarda también la cita. La restauración aislada coincide en 12 tablas. Los resultados históricos conservan las fuentes con las que fueron generados.
