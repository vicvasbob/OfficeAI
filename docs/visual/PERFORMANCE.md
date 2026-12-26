# Rendimiento · referencia V0

26-12-2026, base `bb70e39`, recurso servido `index-BEklzcyZ.js`, Chrome 159.0.8154.59 sin interfaz en Windows, Playwright, `frontend/dist`. API simulada en memoria, recursos interceptados, cinco agentes en una sala. Resultados brutos y SHA-256: `artifacts/visual/V0/antes/metrics.json`. Una muestra por tamaño, sin limitación de CPU ni red. Las cifras sirven para comparar en este equipo.

| Recurso | Bytes | Bytes gzip local |
|---|---:|---:|
| index.html | 428 | 306 |
| index-BEklzcyZ.js | 268141 | 81865 |
| index-CzZUISXJ.css | 53042 | 12393 |
| Total | 321611 | 94564 |

`gzipSync` por archivo; no se ha medido la compresión de Nginx. La oficina tenía 537 elementos DOM en cada ancho.

| Viewport | `loadEventEnd` ms | Visor ancho × alto | Alto visible | rAF/s | p95 intervalo ms | Configuraciones observadas |
|---|---:|---:|---:|---:|---:|---:|
| 1440×900 | 16,6 | 782,9 × 420 | 420 | 60,0 | 16,8 | 33 |
| 1366×768 | 16,1 | 731,7 × 420 | 415,4 | 59,7 | 16,9 | 20 |
| 1024×768 | 19,4 | 773 × 450,5 | 417,4 | 60,0 | 16,9 | 28 |
| 390×844 | 17,9 | 364 × 280,8 | 280,8 | 60,0 | 16,9 | 11 |
| 320×568 | 18,1 | 298 × 252 | 250,2 | 60,0 | 16,8 | 33 |

El alto visible excluye el área tapada por la barra inferior. `loadEventEnd` mide el evento de carga de la recarga autenticada; no mide cuándo termina la petición de datos o cuándo se puede interactuar. Se tomaron 180 intervalos entre callbacks de `requestAnimationFrame` por tamaño con movimiento normal, ninguno superior a 50 ms. Las configuraciones cuentan combinaciones distintas de `left/top` de los cinco personajes. La cadencia del navegador no mide los fotogramas de los sprites, el coste de CPU ni el número de pasos del motor.

## V10 · Banco implementado, resultados finales pendientes

Desde la raíz, tras compilar el frontend final, ejecutar `node frontend/visual-benchmark.mjs`. Cada ejecución crea `artifacts/benchmark/<fecha-ISO>/report.json` y capturas. El script carga una sola instantánea de `dist`, intercepta la API y usa un contexto nuevo por combinación. Registra el motor observado en `renderer` cuando hay escena. Para comparar Canvas y PixiJS hay que confirmar cuál se activó en cada ejecución.

| Dimensión | Método |
|---|---|
| Tamaños | 320×568, 390×844, 768×1024, 1024×768, 1366×768, 1440×900, 1920×1080, 2560×1440 y 3840×2160. |
| Poblaciones | 0, 5, 10, 20 y 50 perfiles. En cada sala, máximo cuatro especialistas y Xip. 50 es una carga sintética; el límite de proyecto sigue siendo 32. |
| Movimiento | Primera sala, al menos 1.500 ms. `fps` de callbacks rAF, `maxFrameMs` y posiciones distintas por botón de personaje. La muestra comprueba movimiento hacia la reunión. |
| Coste | `cpuPct`: proporción de tiempo ocupado del hilo principal según CDP `TaskDuration`. `heapMiB`: memoria usada del montón JS al final. No representan la CPU ni la memoria de todo el equipo. |
| Interacción | `readyMs` tras las comprobaciones iniciales y fuentes. `clickMs` desde el evento hasta el fotograma posterior a seleccionar Hogar o abrir el alta sin agentes. Capturas y clic con movimiento reducido. |
| Revisión | Verificar `errors`, `overflowPx`, `rooms`, la estabilidad de posiciones en modo reducido y la correspondencia visual de los controles. El script señala desbordamientos superiores a 1 px. |

La muestra V0 usa C-V2 y V10 prepara revisión de los primeros cinco perfiles. `readyMs` no equivale a `loadEventEnd`, ni `maxFrameMs` al p95. Para una comparación directa repetir la [matriz](TEST_MATRIX.md) con los mismos datos, navegador, métrica y movimiento. Comprobar por separado 32 miembros, pestaña oculta y escena fuera de vista.
