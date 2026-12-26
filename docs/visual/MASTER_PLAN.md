# Oficina IA · Plan maestro visual

**26-12-2026 · V0–V10.** V0 se conserva en `bb70e39`, con `index-BEklzcyZ.js` servido. V1–V10 corresponden al trabajo posterior. La prioridad al abrir la oficina es identificar quién trabaja en el proyecto, llegar a las decisiones pendientes y conversar con el agente seleccionado. Quedan pendientes las pruebas finales de la integración.

## Alcance de la revisión

| Tareas | Resultado disponible | Cómo comprobarlo |
|---|---|---|
| V0–V1 | Referencia medida y tres prototipos comparados. Se elige el taller cálido. | [Cotejo de la base](DECISIONS.md), [dirección de arte](ART_DIRECTION.md). |
| V2–V4 | Canvas 2D con PixiJS bajo demanda, plano ortogonal original y sprites por perfil. | [Catálogo](ASSET_CATALOG.md), [animación](ANIMATION_SYSTEM.md). Comparar las dos rutas de renderizado. |
| V5–V6 | Búsqueda en anchura y recorridos por estado, proyecto y colaboración. | [Navegación](NAVIGATION_SYSTEM.md). Observar rutas completas y cambios de tarea. |
| V7–V9 | Interfaz global, edición de distribución por sala y ambiente opcional. | Probar ambos temas, teclado, aislamiento, guardado concurrente, luz y sonido. |
| V10 | Banco de pruebas sobre `dist` con 45 combinaciones de tamaño y población. | [Método y límites](PERFORMANCE.md). Registrar informe y revisar capturas. |

El plano actual usa 30 × 19 celdas de 32 px y una vista cenital ortogonal. La escena isométrica del plan previo queda como referencia V0. React conserva la navegación, permisos de interfaz, controles HTML y acciones. La simulación representa estados existentes; no escribe tareas ni eventos de trabajo. La distribución se guarda en PostgreSQL por proyecto y sala mediante la migración `007_room_layouts.sql`.

## Cómo retomar

1. Consultar el [relevo](HANDOFF.md) y el [registro de tareas](ROADMAP.md). Seleccionar una tarea y su caso de prueba antes de modificar la interfaz.
2. Contrastar los [criterios](ACCEPTANCE_CRITERIA.md) con la [matriz](TEST_MATRIX.md). Guardar cada iteración por separado y comparar el primer viewport con V0. Verificar también el recorrido real del control con ratón, teclado y móvil.
3. Medir el coste con el mismo escenario y método de la [referencia](PERFORMANCE.md). Registrar decisiones en [DECISIONS](DECISIONS.md), cambios y evidencia en [CHANGELOG](CHANGELOG.md) y el resultado integrado en [progress](../progress.md).

## Contrato de producto

- **Acceso y navegación:** acceso local privado, estado de conexión visible, proyecto identificable y salida de sesión accesible. En móvil, Oficina, Chat, Tareas y Más.
- **Oficina:** plano proporcional, ficha del agente y alternativa por lista. Mostrar solo miembros visibles autorizados en el contador. Contar identificadores distintos en curso, incluidas raíces, y solo raíces en revisión del proyecto. Calcular avance con los hijos de la raíz elegida. Distinguir directo, reproducción, datos antiguos y demostración.
- **Conversaciones y tareas:** conservar borradores por agente y ámbito. Encargar exige confirmación. Mostrar aportaciones, fuentes y propuesta completa antes de la aprobación explícita. Mantener el acceso a la decisión vigente.
- **Memoria, proyectos y actividad:** identificar fuente, versión, pertenencia y alcance sin depender del color; legibilidad con texto extenso, estados vacíos y errores.

## Autoridad y límites

Rigen [AGENTS](../../AGENTS.md), [README](../../README.md), [arquitectura](../architecture/overview.md), [plan visual](../PLAN_REDISENO_VISUAL.md) y [progreso](../progress.md). El plan previo organiza cinco entregas y denomina **casos** a V1–V8. En esta carpeta se antepone `C-` a esos casos para distinguirlos del registro de trabajo V0–V10.

El alcance sigue siendo el MVP local, con adaptador determinista y datos ficticios. Solo `oficina-ia-dev` y publicación `127.0.0.1:38080`. PostgreSQL conserva la memoria y reglas editables. Identidad, pertenencia y ámbito se validan en servidor antes de recuperar contexto. El texto no concede permisos. Un agente solo actúa como sí mismo. Las colaboraciones excluyen cuadernos privados. Las versiones propuestas requieren aprobación del propietario y comprobación de versión. Las fases 5/6 del MVP siguen fuera de alcance.
