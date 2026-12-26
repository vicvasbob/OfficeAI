# Matriz de pruebas

## Evidencia V0 · 26-12-2026

Base `bb70e39` ([23 archivos cotejados](DECISIONS.md#cotejo-de-v0-para-publicación)). Validación registrada para esta base: **38 pruebas backend superadas**, `npm ci` y `npm run build` correctos, `node studio.test.mjs` → `PASS studio`. Recurso servido: `index-BEklzcyZ.js`. La auditoría ampliada de contraste se ejecutó por separado y cubrió estados distintos.

Desde la raíz, `node artifacts/v0.mjs antes` ejecutado con Playwright y Chrome 159.0.8154.59. Para repetir, sustituir `antes` por un nombre nuevo: la carpeta debe estar sin crear. El script local está excluido de la entrega. Capturas en `artifacts/visual/V0/antes/<vista>-<ancho>x<alto>-{inicial,completa}.png`. Directorio `ensayo` de la primera pasada, con los mismos recursos de aplicación. Se consultó una selección de imágenes de ambas pasadas; queda pendiente la revisión individual del conjunto al 100 %.

Entorno `es-ES`, zona Europe/Madrid, datos del 25-12-2026, escala 1, movimiento reducido para capturas y normal para [muestreo](PERFORMANCE.md). Acceso sin sesión y propietario ficticio. Se interceptaron recursos y API en el navegador; ninguna petición llegó al servidor. Oficina como C-V2: cinco miembros, dos activos, una revisión propia y otra ajena, progreso 2/4. Hay una regla, una decisión, una nota, dos proyectos, cinco eventos y chat vacío.

| Vistas (prefijos de fichero) | Tamaños | Muestras | axe |
|---|---|---:|---|
| acceso, oficina, chat, reglas, conocimiento, decisiones, proyectos, tareas, actividad | 1440×900, 1366×768, 1024×768, 390×844, 320×568 | 45 | 45 análisis |
| alta, chat-flotante, historial, correccion, regla, nota, decision, proyecto, permisos, colaboracion, revision | Los cinco | 55 | No |
| ficha | 1024×768, 390×844, 320×568 | 3 | No |

**103 estados, 206 PNG, cero `pageerror`, cero muestras con `scrollWidth > clientWidth`.** axe con `wcag2a`, `wcag2aa`, `wcag21aa`: 38 análisis sin alertas y 7 con `color-contrast`. Chat vacío en cinco tamaños (4,11:1), salida de sesión en oficina y chat a 1024 y 1366 (1,3:1 informado por axe; verificar fondo efectivo al desplazarse). Nueve coincidencias en total. Las capturas de historial pueden mostrar carga; no se probó la búsqueda. La captura completa conserva barras fijas y no demuestra oclusión permanente. No se enviaron formularios.

## Regresión exigida por el plan previo

| Caso | Preparación y comprobación | Entregas del plan previo |
|---|---|---|
| C-V1 | Solo Xip, sin eventos, cero actividad y revisión, sin 0/0, alta disponible. | 1, 2, 5 |
| C-V2 | Comprobar 5/2/1 y 2/4, abrir revisión propia y conservar resumen en directo. | 1, 2, 3, 4 |
| C-V3 | Viajes en segunda sala sin acceso, chat privado, seleccionar Xip y autorizar explícitamente. | 1, 2, 4, 5 |
| C-V4 | 32 miembros en ocho salas, nombre continuo de 40, función de 240, objetivo largo, blanco y negro. | 1, 2, 3, 5 |
| C-V5 | Bloqueo, fallo, revisión y finalización por separado; distinguir pasado y ocupación actual. | 1, 3, 4 |
| C-V6 | Pausar, avanzar, recibir evento sin alterar grabación y volver a directo con foco y sala. | 3, 4 |
| C-V7 | Carga retenida, desconexión, recuperación sin duplicados y 409 corregible. | 1, 3, 4 |
| C-V8 | Propietario y Hogar; ámbitos, permisos, borradores y cierre de sesión. | 1, 4, 5 |

Repetir C-V2 y pantallas modificadas en los cinco tamaños; otros casos al menos a 1366×768 y 390×844. Añadir 767/768 y 1199/1200 si cambian los cortes. Aplicar [criterios](ACCEPTANCE_CRITERIA.md) y pruebas integradas de [AGENTS](../../AGENTS.md). La cobertura histórica de [progress](../progress.md) no sustituye la verificación de una compilación nueva.

## Integración posterior a `bb70e39`

| Tareas | Evidencia disponible | Prueba final pendiente |
|---|---|---|
| V1–V3 | [Tres prototipos](ART_DIRECTION.md), [geometría](ASSET_CATALOG.md) y adaptadores Canvas/PixiJS | AC-11 en ambos motores, con zoom, cambio de sala, escala móvil y pantalla completa. |
| V4–V6 | [9.728 dibujos](ANIMATION_SYSTEM.md) sin desbordamientos y [ocho pruebas de simulación](NAVIGATION_SYSTEM.md) documentadas | Desde `frontend/`, `node simulation.test.mjs` y `node studio.test.mjs` sobre el conjunto final. Observar visitas, cambios de raíz, interrupciones y colisiones con etiquetas. |
| V7 | Buscador, avisos y preferencias de interfaz en `main.tsx` | AC-13; repetir los estados de V0 en claro y oscuro, axe, zoom, teclado y flujos integrados de chat, encargo y decisión. |
| V8 | `tests/test_layout.py` cubre permisos, revocación, carrera de versiones, validación atómica y crecimiento | Ejecutar la suite backend final y probar guardado, cancelación, recarga y 409 en navegador. Verificar `room_layouts` en una restauración aislada. |
| V9 | Efectos y controles en `ambience.ts` y `Office.tsx` | AC-15 con sonido activado y apagado, foco fuera de la escena, pestaña oculta, movimiento reducido y sin Web Audio. |
| V10 | [Banco de rendimiento](PERFORMANCE.md) preparado | `node frontend/visual-benchmark.mjs` desde la raíz; revisar 45 combinaciones, informe y capturas. |

Para el cierre, ejecutar `npm ci` y `npm run build` en `frontend/`. Desde la raíz, `docker compose --profile test run --rm --build tests`, `python3 scripts/e2e.py` y `python3 scripts/verify_recovery.py` en el entorno previsto. Completar el recorrido de encargos con `node dispatch.test.mjs` desde `frontend/`. Registrar por separado versión servida, resultados y rutas de evidencia.
