# Navegación y estados individuales

`frontend/src/office/simulation.ts` mantiene una simulación local por sala visible.
La aplicación aporta solo las personas visibles y su estado. Los gestos son una
representación visual: no generan eventos, encargos ni cambios de disponibilidad.

## Contrato de la escena

- Conservar una instancia de `Simulation` entre fotogramas y refrescos.
  `update(dt, people, paused)` recibe segundos y una lista de `{id, seat, status}`.
  Cada ID y puesto debe ser único. Xip ocupa el 0 y los especialistas el 1–4.
  Se descartan los ausentes; un cambio de puesto crea un personaje en el nuevo puesto.
- La salida conserva el orden de entrada. Cada `{id, x, y, action, direction}` sitúa
  los pies en celdas, con `(0,0)` en el centro de la primera. El renderizador hace
  la conversión a píxeles `((x + 0.5) * 32, (y + 0.5) * 32)` una sola vez.
- `paused=true` sitúa a todos en sus puestos, en `idle` mirando hacia abajo, y
  descarta el recorrido. Se usa para movimiento reducido y reproducción. Para
  ocultar temporalmente la escena basta con dejar de avanzar el reloj y reanudar
  con el delta del nuevo fotograma, sin acumular el tiempo oculto.
- El reloj avanza en pasos de 1/60 s. La semilla de cada personaje depende de
  su ID y asiento. El orden de actualización es estable por puesto. Ni la hora
  del sistema ni la frecuencia de consulta de tareas gobiernan los gestos.

## Tránsito

`world.ts` aporta `blocked[y][x]` (30 × 19), `desks`, `meeting` y `lounge`.
Una búsqueda en anchura prueba vecinos cardinales hasta alcanzar la parada
asignada o una celda contigua al interlocutor. Excluye el exterior, el mobiliario,
los puestos ajenos, las celdas ocupadas y las rutas todavía reservadas.

Cada caminante interpola entre centros a 3–3,6 celdas/s. Conserva el origen
hasta alcanzar el siguiente centro; así nadie puede cruzarlo en sentido contrario.
Al cambiar de estado acaba el paso en curso antes de calcular otro camino.
Si el paso está ocupado, espera y reintenta tras 0,2–0,5 s. Reservar el recorrido
completo puede alargar la espera ante una puerta estrecha. Una zona desconectada
del mapa requiere corregir `world.ts`: el personaje no salta el obstáculo.

## Decisiones individuales

| Entrada | Comportamiento |
|---|---|
| `in_progress` | Escritura, ratón, lectura y reflexión. Xip sale tras 1,4–2,4 s al iniciar el trabajo en su puesto. Visita por turnos a especialistas activos presentes en sus mesas. Si no hay ninguno, consulta la zona de reunión. |
| Visita | Al llegar, ambos se miran. Xip señala, habla, escucha y entrega; el especialista escucha y responde. Si el anfitrión deja de trabajar o desaparece, Xip vuelve. |
| `in_review` | Cada participante va a su parada de reunión y permanece allí leyendo o pensando hasta que cambie el estado. |
| `blocked`, `permission_blocked`, `failed`, `pending` | Regreso al puesto. Reflexión o preocupación ante bloqueos y fallos; lectura o espera para pendientes. Los indicadores de estado exacto corresponden a la interfaz. |
| `completed`, vacío, `idle` | Descansos escalonados con café, estiramiento y regreso al puesto. Una transición a completado en el puesto permite una celebración breve; cargar trabajo histórico ya terminado no la dispara. |

`Studio` restringe los estados al proyecto y pasa `group` (ID de la raíz activa).
Solo hay visitas entre participantes del mismo grupo; un cambio cancela la visita.

## Verificación aislada

Desde `frontend/`, con las dependencias ya instaladas:

```sh
node simulation.test.mjs
node node_modules/typescript/bin/tsc --noEmit --target es2022 --moduleResolution bundler --module esnext --strict --skipLibCheck src/office/simulation.ts
```

El 26-12-2026 pasaron 8 pruebas y la comprobación estricta de tipos. Esbuild
empaqueta en memoria el modelo con el plano real y, para probar la contención,
con una pared de una sola puerta. Se muestrean trayectos a 30 Hz, obstáculos,
distancia entre centros, idas y vueltas, visitas interrumpidas, descansos,
reproducción estática, distintas cadencias y 32 perfiles en ocho salas.
La comprobación de etiquetas, siluetas y áreas pulsables pertenece a la revisión
visual integrada en navegador.
