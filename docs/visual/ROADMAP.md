# Registro de tareas V0–V10

Fecha de corte: 26-12-2026. «Implementado» indica código o entregable disponible. «Parcial» identifica la parte que aún requiere completar o verificar. Los resultados de V0 y las pruebas aisladas no acreditan el cierre integrado de V1–V10. Las rutas cortas de la escena parten de `frontend/src/office/`.

| ID | Objetivo | Módulo responsable | Dependencia | Criterios / prueba | Resultado y evidencia | Próxima acción |
|---|---|---|---|---|---|---|
| V0 | Conservar y medir la base | `bb70e39`, `artifacts/v0.mjs` | `dist` servido `index-BEklzcyZ.js` | AC-01–05, C-V2 | **Implementado.** 23 archivos cotejados, 38 pruebas backend, `npm ci` y build correctos, `PASS studio`, 206 PNG. [Matriz](TEST_MATRIX.md) | Comparar el resultado final con `antes` y repetir contraste. |
| V1 | Elegir dirección visual | [ART_DIRECTION](ART_DIRECTION.md) | V0 | Comparar cinco figuras, puertas, reserva y zonas comunes con el mismo encuadre | **Implementado.** Tres prototipos 960×608: cálido, moderno y futurista. Elegido `warm`. | Revisar legibilidad con etiquetas en móvil. |
| V2 | Mostrar una misma escena en Canvas y PixiJS | `Office.tsx`, `renderer.ts`, `gpu.ts` | V1, PixiJS 8 | AC-11; inicio, cambio de motor y desmontaje | **Implementado.** Canvas inicial, importación diferida de PixiJS/WebGL y controles HTML. | Registrar `data-renderer` y comparar con WebGL desactivado. |
| V3 | Dibujar el plano modular y sus obstáculos | `world.ts` | V1–V2 | AC-07, AC-11; comprobar destinos y celdas libres | **Implementado.** [Catálogo](ASSET_CATALOG.md): 278 celdas libres alcanzables y 16 destinos distintos en prueba aislada. | Revisar solapamientos y anclajes con las tres paletas. |
| V4 | Animar personajes por perfil | `characters.ts`, `renderer.ts` | V2–V3 | AC-07, AC-10; cuatro direcciones y ocho fotogramas | **Implementado.** [Animación](ANIMATION_SYSTEM.md): 9.728 dibujos aislados sin desbordamientos. | Comparar sprite, retrato y foco con mobiliario, zoom y perfiles nuevos. |
| V5 | Calcular rutas por búsqueda en anchura (BFS) | `simulation.ts`, `world.ts` | V3–V4 | AC-08; obstáculos, reservas, cruces, ida y vuelta | **Implementado.** [Navegación](NAVIGATION_SYSTEM.md): ocho pruebas aisladas y tipos estrictos correctos. | Observar el tránsito integrado en ocho salas. |
| V6 | Vincular visitas y movimientos a la tarea | `Studio.tsx`, `Office.tsx`, `simulation.ts` | V5, tareas y eventos | AC-12; C-V2, C-V5–V7 | **Implementado.** `group` identifica la raíz en curso del proyecto; reproducción separada. | Probar dos raíces simultáneas, cambio de estado, corte de red y vuelta al directo. |
| V7 | Unificar la interfaz global | `frontend/src/main.tsx`, `style.css`, `studio.css` | V0, V2 | AC-01–06, AC-09–10, AC-13 | **Parcial.** Buscador, avisos, tema oscuro y barra compacta presentes; falta comprobar todas las pantallas frente a V0. | Repetir axe, navegación, teclado móvil, foco y recorrido hasta la decisión. |
| V8 | Editar distribución por proyecto y sala | `LayoutEditor.tsx`, `layout.css`, `backend/app/main.py`, migración 007 | V3, V7, PostgreSQL | AC-14; `tests/test_layout.py` | **Implementado.** Vista previa, orden, tema, decoración en posiciones válidas, deshacer y guardado versionado. | Probar recarga, cancelación, carrera 409, permisos y recuperación con `room_layouts`. |
| V9 | Añadir ambiente opcional | `ambience.ts`, `Office.tsx` | V2, V4, V6 | AC-15; pausa, silencio y luz nocturna | **Implementado.** Partículas, iluminación y efectos Web Audio por gesto; sonido apagado al entrar. | Verificar activación, pausa al ocultar, movimiento reducido y cierre. |
| V10 | Medir y comparar el conjunto | `frontend/visual-benchmark.mjs` | V2–V9 y `dist` final | AC-16; nueve tamaños × cinco poblaciones | **Parcial.** [Banco implementado](PERFORMANCE.md); informe final por validar. | Ejecutar la matriz, revisar errores y capturas e identificar el motor usado. |

## Regresión del plan anterior

1. Composición: ajustar la navegación y el contraste detectados en V0; repetir AC-01 a AC-06.
2. Escena: comparar C-V2 y C-V3 con la composición anterior, revisar escala y selección por lista y plano (AC-07).
3. Movimiento: comprobar separación de recorridos, distribución y representación; observar ciclos completos y cambios de sala con 32 miembros (AC-08). Ver [navegación](NAVIGATION_SYSTEM.md).
4. Trabajo: verificar el recorrido completo hasta la decisión y el teclado móvil nativo (AC-09).
5. Apariencia: comprobar coherencia tras recargar, textos extensos y pantallas secundarias vacías (AC-10).

En cada actualización registrar fecha, entrega y casilla; resultado; versión y origen; casos, tamaños, navegador y movimiento; comandos y resultados; rutas revisadas antes y después; defecto, causa, ajuste y repetición; próximo paso. Usar la [plantilla del plan](../PLAN_REDISENO_VISUAL.md#plantilla-para-retomar-la-sesión).
