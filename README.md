# Oficina IA

MVP local en español para organizar agentes lógicos, memoria, reglas,
proyectos, conversaciones y colaboración persistente. **El adaptador es simulado**:
no necesita claves de modelos ni se conecta a servicios reales. Los estados de
tareas, los eventos y los cambios de memoria sí proceden de PostgreSQL.

## Arranque local

Requisitos: Docker Engine y Compose v2; Python 3 para generar la configuración.

```bash
python3 scripts/init_env.py
docker compose up -d --build
docker compose ps
```

Abre **http://127.0.0.1:38080**. La cuenta inicial se configura en el archivo
privado `.env`: `ADMIN_USERNAME` y `ADMIN_PASSWORD`. El generador asigna una
contraseña aleatoria y no la imprime. Lee ese archivo localmente para iniciar
sesión; no lo compartas ni lo subas a Git. El bootstrap no modifica la contraseña
de una cuenta que ya existe. No hay acceso anónimo al contenido de la oficina.

La web solo escucha en loopback. Desde otro equipo, abre un túnel SSH al servidor:

```bash
ssh -N -L 38080:127.0.0.1:38080 victor@192.168.3.106
```

Después abre `http://127.0.0.1:38080` en **ese equipo**. Sustituye la dirección si
accedes por otro nombre SSH. No se ha creado DNS, proxy público, VPN, portal ni
exposición LAN para esta aplicación. No se ha cambiado Home Assistant ni n8n.

## Añadir un especialista

1. Como propietario, abre **La oficina → Nuevo agente**.
2. Escribe **nombre** y **función**. Por ejemplo: «Viajes» y «Organiza itinerarios y compara rutas».
3. Opcionalmente elige color, departamento y palabras clave, por ejemplo `tren, vuelos, alojamiento`. Si quieres que participe en el proyecto activo, marca la casilla de autorización.
4. Pulsa **Crear agente**. La oficina abre su sala y selecciona su puesto. Ya puedes conversar sin reiniciar ni editar archivos.

El agente empieza sin proyectos si no marcas la casilla. Para añadirlo después, usa **Proyectos → Editar permisos**. Al autorizarlo podrá leer y proponer, y participará en «Todo el equipo», incluidas las próximas ejecuciones de series. El alta no crea credenciales. Xip sigue siendo el coordinador.

Los términos personalizados son literales, de hasta 60 caracteres cada uno (máximo 20). Se comparan sin distinguir mayúsculas y solo en proyectos autorizados. Para cubrir variantes escribe, por ejemplo, `tren, trenes`. El simulador usa la función como presentación; no entrena un modelo.

## Qué puedes hacer

- **Oficina:** explorar Xip, Hogar, Infraestructura, Seguridad, Desarrollo y los
  nuevos especialistas. Cada sala tiene cuatro puestos y acceso a Xip.
- **Conversaciones:** hablar con el adaptador determinista de cada agente,
  consultar las fuentes y ver su contexto; elegir conversación privada o proyecto.
  Las notas automáticas quedan como propuestas privadas, no como instrucciones.
- **Memoria y reglas:** proponer, revisar y aprobar reglas; corregirlas conservando
  versiones; comparar la vigente con la propuesta; rechazar y archivar.
- **Conocimiento:** registrar fuente, fecha de verificación y caducidad; verificar,
  archivar o eliminar. Un tema opcional permite señalar distintas fuentes sobre
  el mismo dato para revisión. Corregir vía API conserva el enlace a la fuente
  sustituida. No existe detección semántica general de contradicciones.
- **Proyectos:** crear ámbitos y elegir explícitamente los agentes autorizados.
- **Tareas:** pedir a Xip una colaboración, seguir a los especialistas, pausar o
  reintentar dentro de los límites y aprobar la decisión resultante.
- **Actividad:** inspeccionar eventos de cambios, sin contraseñas ni mensajes.
- **Exportación:** descargar memoria en Markdown o JSON. No incluye cuentas,
  hashes de contraseña, sesiones ni contenidos de conversaciones.

### Recorrido principal

En «Tareas», crea una colaboración en «Casa del Bosque · Demo»:
«Prepara una propuesta para documentar la calefacción del apartamento».
Xip delega en los especialistas autorizados (cuatro en el proyecto ficticio),
reúne resultados y deja una decisión **en revisión**. Abre las aportaciones y
fuentes y pulsa «Aprobar decisión y completar». Después consulta la decisión
versionada en Memoria. Un reinicio conserva su contenido y la tarea.

## Arquitectura y permisos

- React 19 + TypeScript + Vite; frontend estático servido por Nginx.
- FastAPI + SQLAlchemy + psycopg; PostgreSQL 16 como única fuente editable.
- Trabajador independiente con cola PostgreSQL, bloqueos de fila, leases y
  deduplicación. Los cuatro servicios pertenecen a `oficina-ia-dev`.
- Red interna para API, base de datos y trabajador; una red frontal adicional
  solo para que la web pueda publicar su puerto de loopback. Sin socket Docker,
  rutas personales, credenciales de servicios ni volúmenes del homelab.
- Sesiones opacas de servidor, cookie HttpOnly/SameSite Strict, contraseñas
  Argon2 y revisión del propietario. El HTTP sin cookie Secure es exclusivo de
  este entorno loopback: cualquier despliegue futuro necesita HTTPS y revisión.
- Un principal de agente está ligado en servidor a un único `agent_id`. No puede
  escoger otro mediante un parámetro ni aprobar reglas, decisiones o pertenencias.
  El propietario puede revisar todos los ámbitos, pero recuperar contexto como un
  agente no expone la memoria privada de otros.
- Las respuestas de colaboradores compartidas no incluyen cuadernos privados.
  El modelo simulado no ejecuta herramientas ni concede permisos.

Detalles: [arquitectura](docs/architecture/overview.md),
[decisiones técnicas](docs/decisions/001-mvp-local.md) y
[progreso y aceptación](docs/progress.md) y
[plan de rediseño visual](docs/PLAN_REDISENO_VISUAL.md).

## Pruebas

```bash
# Migraciones sobre una base de pruebas separada; aislamiento y flujo de API.
docker compose --profile test run --rm --build tests

# Compilación y pruebas de navegador con Chromium aislado.
cd frontend
npm ci
npm run build
cd ..
python3 scripts/e2e.py

# Tras el flujo E2E: interrumpe un trabajo, reinicia SOLO este entorno y
# restaura una copia en una base nueva de prueba. No borra el volumen original.
python3 scripts/verify_recovery.py
```

Los tests de API usan exclusivamente `oficina_test` en el contenedor `db` del
proyecto y se niegan a limpiar cualquier otro destino. Los tests E2E escriben
datos ficticios en la oficina de desarrollo para dejar ejemplos visibles.
El script de recuperación añade otra colaboración de demostración y genera
`backups/` y `artifacts/recovery-results.json`.

`artifacts/` contiene capturas y resultados del navegador. La validación axe es
automática y parcial, no una certificación completa de accesibilidad. El informe
de progreso distingue pruebas ejecutadas y limitaciones.

## Persistencia, copias y operación

```bash
docker compose logs --tail 40 api worker
docker compose stop
docker compose start
```

El volumen `oficina-ia-dev_office_pg` conserva los datos. No uses `down -v` para
una parada normal. Las migraciones SQL ordenadas son transaccionales y comprueban
su checksum; no edites una migración ya aplicada: añade la siguiente.

El script de recuperación crea un `pg_dump` privado, lo restaura con
`pg_restore --exit-on-error` en una base nueva `oficina_restore_*` y compara
huellas de las 11 tablas de contenido/migración. Nunca restaura sobre la oficina
original. Las copias completas incluyen material de autenticación de la base:
`backups/` debe permanecer privado (directorio 700, archivos 600), fuera de Git y
de cualquier paquete compartido. No hay copias programadas ni retención automática
instaladas para este prototipo.

Un especialista puede recalcular un resultado tras una caída, pero un lease
obsoleto no puede confirmarlo: resultado y evento se guardan atómicamente. No se
afirma exactly-once para futuras herramientas externas; esas integraciones aún
no existen. Cada proyecto admite hasta 32 agentes, con una tarea hija por
especialista seleccionado, sin delegación recursiva y con
tres intentos por especialista. Una tarea bloqueada no se ejecuta hasta reanudarla.

Retención inicial: indefinida para datos ficticios; borrado manual de notas y
conversaciones desde la web, archivado de documentos con historial. No introducir
datos familiares sensibles. Una política de retención real y borrado verificable
de copias debe aprobarse antes de la fase de integraciones.

## Límites deliberados

Fases 5 y 6 **no implementadas ni autorizadas**: OpenClaw/Gateway, Telegram,
Home Assistant, n8n, Docker, bancos, reservas y acciones reales. Tampoco se ha
configurado producción. El sistema no sabe el estado real de tu casa: el contenido
inicial es ficticio, está marcado DEMO y tiene fuente y fecha.

Las aprobaciones se resuelven por versión esperada y bloqueo de fila: si otra
revisión gana, la API responde 409 y exige recargar. Una decisión rechazada puede
revisarse creando y aprobando otra propuesta en Memoria antes de completar la tarea.
La búsqueda inicial es textual PostgreSQL, sin embeddings ni dependencias de claves
de modelos. Los costes y las capacidades de agentes reales quedan para la fase 5.

## Encargos, historial y recurrencia locales

En Conversaciones, elige un agente y el proyecto. El chat consulta las reglas vigentes, decisiones y notas verificadas aplicables. Recupera hasta tres mensajes anteriores del usuario y tres trabajos completados del especialista, según el espacio disponible. **Buscar historial** permite localizar mensajes y respuestas completos del mismo usuario y trabajos del agente en ese ámbito. En conversación privada solo se consulta el historial privado. Los mensajes históricos son datos sin verificar. La eliminación de una conversación retira sus mensajes y las notas automáticas asociadas.

Para crear trabajo compartido escribe un borrador en un chat de proyecto y pulsa **Encargar o programar**. Revisa el objetivo antes de confirmar. La opción de Xip selecciona especialistas por palabras clave. Un encargo directo conserva el especialista si no se identifica otro tema. Si detecta otra especialidad consulta a Xip y queda constancia en Actividad. Con Xip, un tema desconocido llega al equipo autorizado. **Todo el equipo** mantiene la colaboración original. Si falta un permiso necesario se rechaza la operación. Las tareas compartidas solo usan fuentes de proyecto y globales.

El propietario puede iniciar una tarea única o una serie cada 1, 24 o 168 horas. La primera ejecución empieza al confirmar. En Tareas se puede pausar la serie o reanudarla a partir de un intervalo nuevo. Pausar no interrumpe trabajos ya creados. Se requiere el worker local. Tras una parada se recupera como máximo un turno vencido por serie. Se omiten turnos solapados y se pausa la serie si faltan permisos. Cada resultado sigue el flujo de propuesta y revisión. La clasificación es determinista y puede equivocarse. La tarea muestra el motivo: las palabras que coincidieron, o que no hubo coincidencia y se mantuvo el especialista pedido. No hay acciones externas ni conexión a OpenClaw o Telegram.
