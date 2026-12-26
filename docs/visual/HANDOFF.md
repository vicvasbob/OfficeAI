# Relevo · motor pixel · 26-12-2026

La rama de trabajo es `visual/office-engine`. No está integrada en `main`.

Hecho: `web`, `api` y `worker` reconstruidos; migración `007_room_layouts.sql` aplicada; `dispatch.test.mjs` pasó contra http://127.0.0.1:38080. Siguiente acción: revisar reunión y descanso en esa web y no integrar en `main` hasta esa revisión. `scripts/e2e.py` sigue pendiente porque la imagen Playwright no terminó de descargarse.

Pendiente de cierre: profundidad real entre personajes y mobiliario, editor de muebles más allá de cuadros/relojes/alfombras, medición del `dist` final y teclado móvil nativo.

# Relevo · V0 · 26-12-2026

**Referencia lista para comparar; publicación pendiente de revisión.** Usar `artifacts/visual/V0/antes/metrics.json` y las imágenes `*-inicial.png` y `*-completa.png`. No reemplazar la carpeta. Material local excluido de Git. La [matriz](TEST_MATRIX.md) indica qué se ejecutó y qué falta.

## Hallazgos a reproducir

| Vista y evidencia local bajo `antes/` | Hallazgo | Comprobación siguiente |
|---|---|---|
| `oficina-1366x768-inicial.png` | Cabecera, resumen y segunda cabecera del plano dejan el inicio del dibujo en y≈353. Reproducción queda bajo el pliegue. Los nombres se confunden con los cantos de las mesas. | Compactar encabezados y separar etiquetas del fondo. Volver a medir área visible y comprobar Conversar y Encargar. |
| `oficina-1024x768-inicial.png` | Lateral de 205 px con texto en el intervalo reservado a iconos. | Revisar los cortes de 1000 y 1200 y nombres accesibles de la barra. |
| `oficina-320x568-inicial.png`, `oficina-390x844-inicial.png` | La barra presenta las primeras cuatro opciones y Más. Tareas queda en Más; Memoria y Proyectos se repiten. Se cortan nombres y estados. | Revisar `nth-child` en `style.css` y `nav.slice(2)` en `main.tsx`. Comprobar acciones de 44×44, ficha, lista y retorno de foco. |
| `acceso-320x568-inicial.png`, `chat-320x568-completa.png`, `chat-flotante-320x568-inicial.png` | El bloque de bienvenida deja la contraseña fuera del primer viewport. En Conversaciones el directorio desplaza el editor; en el panel flotante sí se ve. | Comparar alturas con teclado nativo y revisar el contraste de la ayuda vacía. |
| `reglas-390x844-inicial.png`, `proyectos-390x844-inicial.png`, `actividad-390x844-inicial.png` | Aviso, nombres de miembros y fechas se leen en texto pequeño. A 320 el primer registro de memoria queda bajo el pliegue. | Ensayar textos extensos, vacíos, zoom 200 % y navegación por teclado. |
| `revision-320x568-completa.png` | La raíz ficticia sin hijos imprime 0/0. El detalle aparece después de los filtros y tarjetas. | Mostrar un estado comprensible sin hijos y comprobar el acceso a la propuesta completa con datos integrados. |

## Riesgos de la entrega previa

Se leyeron los documentos base y se revisaron partes del árbol disponible. **No se ha podido cotejar el diff anterior**: la sesión delegada excluye Git, no se adjuntó parche y las fuentes cambian en paralelo. Las cantidades 20 modificados y 3 nuevos provienen del encargo. Solicitar a la sesión principal el parche previo y contenido de los nuevos sin secretos. Comparar por archivo, preservar autoría y comprobar que el paquete contiene los módulos importados y las migraciones necesarias.

- **Persistencia:** `005_agent_profiles.sql` añade términos e índice único sobre nombres normalizados; comprobar posibles duplicados antes de actualizar. `006_agent_appearance.sql` añade JSONB con valor por defecto `{}`; el contrato de opciones lo valida la API. Desplegar juntos esquema y modelos compatibles. La restauración documentada en [validation](../validation.md) cubría 001–002, no acredita 003–006.
- **Identidad:** en la referencia `Avatar.tsx` y `Studio.tsx` resuelven de modo distinto peinado y color cuando falta apariencia. Comparar perfiles antiguos y nuevos tras recargar. Validar que el directorio no se confunde con los miembros autorizados.
- **Permisos y rutas:** el alta exige propietario y pertenencia explícita. `dispatch.py` considera términos de miembros, `worker.py` recupera con `include_private=False`. Repetir pruebas de revocación, perfiles sin permiso y aislamiento de fuentes. La simulación del navegador no demuestra estos controles.
- **Pruebas:** la preparación inicial observada en `studio.test.mjs` tenía un hijo completado y dos pendientes, mientras que C-V2 requiere dos completados y uno pendiente. La captura V0 usa el 2/4 prescrito. Alinear el caso y verificar que las aserciones distingan contribuciones y contadores. El recorrido integrado de encargos escribe series ficticias; comprobar que acaben pausadas.
- **Material compartido:** mantener fuera `.env`, copias, capturas y resultados internos. Revisar la dirección privada del ejemplo SSH del README antes de compartir fuera del entorno local. No publicar la aplicación en LAN ni activar servicios externos.

## Siguiente sesión

1. Incorporar en [ROADMAP](ROADMAP.md) la ficha original de las tareas y completar la revisión del parche previo.
2. Repetir los defectos sobre una compilación identificada. La sesión principal gestiona instalación y compilación. Comparar imágenes al 100 % y repetir axe con el lateral desplazado hasta Cerrar sesión.
3. Ejecutar las pruebas aplicables de [AGENTS](../../AGENTS.md), incluida recuperación aislada si se entrega persistencia. Registrar evidencia real y límites en [progress](../progress.md). Esta auditoría solo ejecutó el script V0 local.
