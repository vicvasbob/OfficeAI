# Continuación del rediseño · 26-12-2026

La oficina pixel está en `main` (`dc46779`) y en http://127.0.0.1:38080. Este plan cierra lo que el plan maestro dejó sin verificar. No reabre el motor ni los conectores.

## Orden

| ID | Trabajo | Hecho cuando |
|---|---|---|
| C1 | Recorrido real con Chrome local, sin la imagen Docker de Playwright | `e2e.mjs` termina sin errores de página y las capturas se han mirado |
| C2 | Banco de rendimiento sobre el `dist` que sirve la web | 45 casos, 0 desbordamientos, informe en `artifacts/benchmark/` |
| C3 | Relevos y progreso dicen la verdad | `HANDOFF.md` ya no afirma que la rama está fuera de `main` |
| C4 | Pantallas administrativas en escritorio y móvil | Login, memoria, tareas y actividad revisadas en captura |
| C5 | Profundidad continua | Una persona detrás de una planta o un poste queda tapada por ese mueble |
| C6 | La oficina crece | Un departamento nuevo ocupa una sala, no solo un puesto reordenado |
| C7 | Recuperación | `verify_recovery.py` incluye `room_layouts` y pasa en su base aislada |

## Resultado de esta ejecución

- C1 verificado. `node e2e.mjs` con Chrome local contra http://127.0.0.1:38080: 11 comprobaciones, sin errores JavaScript y sin infracciones axe en las pantallas analizadas. Capturas en `artifacts/e2e-cierre/`.
- C2 verificado. `node frontend/visual-benchmark.mjs`: 45/45, 0 errores y 0 px de desbordamiento. FPS 58–60, clic 29–31 ms, heap 3,1–8,2 MiB. Informe `artifacts/benchmark/2026-12-26T20-53-27.514Z/`. No mide GPU ni un teléfono real.
- C3 y C4: el relevo se corrige en el mismo cambio. Escritorio, memoria y oficina móvil se han mirado. La captura a página completa pinta la barra fija encima del contenido; no se toma como solapamiento real.
- C5 parcial. Los postes de los tabiques también tapan a quien tiene los pies detrás. No es todavía un orden de cada píxel del mueble.
- C6 parcial. La planta muestra el ala y los departamentos. Una sala nueva sin distribución guardada usa el tema cálido, moderno o futurista según su número. No construye una planta distinta.
- C7 verificado. `verify_recovery.py`: 5 comprobaciones, incluida la copia en una base nueva con `room_layouts`. La causa era el presupuesto: las decisiones largas no cabían y quedaban fuera. Ahora se reserva una cita corta de la decisión vigente.

## Fuera de este cierre

No se añaden conectores reales, no se editan migraciones ya aplicadas y no se publica la web fuera de `127.0.0.1`.
