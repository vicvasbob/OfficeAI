# Decisiones de la auditoría

| Fecha / ID | Decisión | Motivo y consecuencia |
|---|---|---|
| 26-12-2026 / D01 | Identificar V0 por `bb70e39`, el recurso servido `index-BEklzcyZ.js` y los hashes de `metrics.json`. | Permite distinguir la base validada de la integración posterior y conservar la referencia local. |
| 26-12-2026 / D02 | Interceptar todas las rutas y servir ejemplos deterministas desde memoria. | Se pueden comparar estados sin escribir en la oficina. No verifica autorización de servidor, concurrencia ni persistencia. |
| 26-12-2026 / D03 | Registrar por separado geometría visible, contraste automático, inspección de capturas y movimiento. | Un visor puede tener la altura prevista y quedar parcialmente fuera de pantalla. Una tasa de callbacks estable no descarta colisiones. |
| 26-12-2026 / D04 | Distinguir casos C-V1…C-V8 de tareas V0…V10 y entregas antiguas 1…5. | La numeración del plan anterior no determina los nombres ni el estado de las tareas nuevas. |
| 26-12-2026 / D05 | Adoptar el [taller cálido](ART_DIRECTION.md) ortogonal como tema inicial. | Las tres paletas comparten huellas y anclajes. La escena isométrica queda en V0. |
| 26-12-2026 / D06 | Compartir capas entre Canvas 2D y PixiJS, con controles HTML. | Se puede dibujar antes de inicializar WebGL y mantener interacción por teclado con ambos motores. |
| 26-12-2026 / D07 | Separar trayectos visuales de tareas y permisos. | La búsqueda en anchura resuelve el tránsito. `Studio` obtiene proyecto, estado y raíz; la animación no cambia la disponibilidad real. |
| 26-12-2026 / D08 | Separar preferencias de interfaz y distribución compartida. | Tema de interfaz y barra compacta son locales; el diseño de sala usa PostgreSQL, propietario y versión esperada. |

Prevalecen permisos y veracidad, uso de controles, lectura, composición y finalmente decoración. Los cambios de distribución, ilustración y movimiento se comparan por separado. El origen de los datos y la revisión explícita del propietario son requisitos de arquitectura.

## Cotejo de V0 para publicación

`git show bb70e39` y listado por estado: **23 archivos, 20 modificados y 3 nuevos; 1.431 inserciones y 337 eliminaciones**. El commit `bb70e395bce07f0360a9223ad7fdcf9a04a149db` conserva la base anterior al nuevo motor.

| Archivos cotejados | Cambio y riesgo que conviene comprobar |
|---|---|
| `README.md`, `docs/architecture/overview.md`, `docs/progress.md`, `docs/PLAN_REDISENO_VISUAL.md` (nuevo) | Alta, pertenencias, capacidad, plan y evidencia histórica. Distinguir esa validación de la del motor nuevo. |
| `backend/app/adapter.py`, `dispatch.py`, `worker.py` | Perfiles dinámicos, palabras literales y adaptación del trabajador. Mantener el filtro de miembros antes de enrutar y la exclusión de notas privadas en resultados compartidos. |
| `backend/app/main.py`, `models.py` | Alta por propietario, orden de directorio, pertenencia opcional, límite de 32 y validación de apariencia. Probar carrera de altas, nombres repetidos y cambios de permisos con trabajo activo. |
| `migrations/005_agent_profiles.sql`, `migrations/006_agent_appearance.sql` (ambas nuevas) | Índice único normalizado y campos JSONB. Revisar duplicados anteriores y valores por defecto al actualizar perfiles existentes. |
| `frontend/src/Avatar.tsx`, `api.ts`, `telegram.ts` | Retratos y tipos de apariencia, identificadores locales por perfil. Comprobar coherencia de perfiles antiguos; la vista previa no incorpora transporte. |
| `frontend/src/Studio.tsx`, `main.tsx`, `studio.css`, `style.css` | Salas, plano SVG anterior, navegación, alta, chat y tablero. Repetir aislamiento de borradores y contrastar los defectos móviles de V0. |
| `frontend/dispatch.test.mjs`, `e2e.mjs`, `studio.test.mjs` | Chat flotante, cantidades dinámicas y cobertura ficticia de salas. En el arranque de `studio.test.mjs` de V0 hay un hijo completado; la referencia C-V2 de la auditoría prepara dos para comprobar 2/4. |
| `scripts/verify_recovery.py`, `tests/test_office.py` | Recuperación según especialistas autorizados y pruebas de altas, apariencia y enrutado. La verificación de las 11 tablas de la base no incluye la nueva `room_layouts` de V8. |

PixiJS, `frontend/src/office/`, el banco V10 y la migración 007 pertenecen a la integración posterior. El cotejo de V0 no acredita su compilación, ejecución ni restauración.
