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

La sala es un plano: ala de trabajo con un cubículo y mesa por departamento, sala de reunión y descanso, más un hueco para otro departamento. Si hay trabajo, el especialista camina a su mesa y Xip pasa a la reunión. El dibujo es propio; no copia las ilustraciones de referencia ni simula una herramienta externa.

- `npm run build` correcto.
- `frontend/studio.test.mjs` con Chrome local: PASS. Cinco puestos, un rastro activo, reproducción, proyecto vacío y vista de un agente. Sin desbordamiento a 1440, 1024, 390 y 320 px. Axe sin hallazgos en la vista evaluada.
