# Arquitectura del MVP

```mermaid
flowchart LR
  U[Propietario] -->|loopback / túnel SSH| W[React · Nginx]
  W --> A[FastAPI · autenticación y permisos]
  A --> C[Recuperación de contexto autorizada]
  C --> D[(PostgreSQL)]
  A --> D
  A --> S[Adaptador simulado de chat]
  Q[Trabajador simulado] -->|leases / SKIP LOCKED| D
  Q --> C
  Q --> R[Resultados y propuesta de decisión]
  R --> D
  D -->|consulta de eventos| A
```

## Fronteras

1. El navegador no lleva claves de modelos ni credenciales del homelab.
2. La sesión identifica un usuario propietario o un principal ligado a un agente.
   La API valida cada ámbito y pertenencia antes de recuperar contenido.
3. Las entradas de chat y los documentos son datos; no se interpretan como
   instrucciones administrativas o cambios de permisos.
4. El adaptador solo devuelve textos deterministas. Crear propuestas y aprobarlas
   son operaciones diferentes, con autorización de servidor. La puerta es `draft`:
   entra el objetivo y las fuentes ya autorizadas; sale texto y los identificadores
   citados. El servidor descarta cualquier identificador ajeno a ese conjunto, y
   también el historial. La propuesta no contiene un agente, un permiso ni un efecto.
5. El trabajador es código del servidor: delega solo en miembros del proyecto,
   no recibe una lista de permisos desde el texto del objetivo.
6. La colaboración compartida recupera únicamente reglas y conocimiento globales
   y del proyecto, no notas privadas de especialistas.

## Modelo persistente

- `agents`: cinco perfiles iniciales y altas del propietario vía `POST /api/agents`.
  Nombre único, función, departamento, color y términos literales. El servidor
  asigna el identificador y, solo si se indica `project_id`, crea en la misma
  transacción la pertenencia y su evento. No se crean cuentas ni procesos.
- `users`, `login_sessions`: identidad, vínculo del principal y sesiones revocables.
- `projects`, `memberships`: ámbitos compartidos y permiso explícito de propuesta.
- `documents`, `document_versions`: raíces de reglas/decisiones y sus versiones.
  `kind=rule` equivale a RuleVersion; `kind=decision` a Decision. Las decisiones
  requieren un proyecto. Una versión aprobada por documento mediante índice parcial.
- `knowledge`: observaciones/conocimiento, fuente, verificación, caducidad,
  corrección y tema opcional para contrastar fuentes.
- `conversations`, `messages`: conversaciones independientes y fuentes utilizadas.
- `tasks`: árbol máximo de un nivel, estado, lease, intentos, resultado, decisión
  y, en la raíz, el motivo comprobable del enrutado.
- `audit_events`: actor, acción, recurso, fecha y correlación; sin contenido de chats.
- `schema_migrations`: migraciones ordenadas y checksum de cada archivo aplicado.

Los ámbitos llevan checks de consistencia y claves foráneas: global sin propietario
de ámbito; agente con FK a agente; proyecto con FK a proyecto. Índices por ámbito,
estado, expiración y pertenencia. PostgreSQL FTS tiene un índice GIN en español.

## Versionado y contradicciones

Crear o corregir una regla produce una versión propuesta. La API bloquea la raíz,
asigna número y guarda la versión anterior como base. Aprobar exige que la base y
la versión esperada coincidan con la vigente; la anterior queda sustituida. Dos
aprobaciones concurrentes no pueden sobrescribirse silenciosamente.

Varias propuestas pendientes originan una advertencia, nunca dos instrucciones
activas. Conocimiento distinto con el mismo `topic_key` genera aviso y conserva
las fuentes verificadas para revisión. No existe análisis semántico general: dos
textos sobre temas no etiquetados pueden contradecirse sin detección automática.

## Recuperación de contexto

El servidor comprueba primero identidad y pertenencia. Recupera reglas/decisiones
vigentes, después conocimiento verificado no caducado y tareas pendientes del
agente/proyecto. La búsqueda textual parametrizada no amplía ámbitos. Un presupuesto
de caracteres limita los fragmentos serializados; los tokens se estiman con /4.
Se muestran fuente, ámbito, fecha y fragmentos omitidos; una propuesta no está vigente.

## Colaboración y reintentos

Una petición con `Idempotency-Key` identifica una única tarea por usuario y no
puede reutilizarse con otro objetivo. Al delegar, la raíz guarda por qué se eligió
a cada especialista: las palabras que coincidieron, o que no hubo coincidencia y
se mantuvo el especialista pedido. Si los hijos ya existen, ese motivo no se
reescribe. Xip crea una tarea por especialista seleccionado (hasta 31 por
proyecto). Los términos de perfiles nuevos solo participan en proyectos
autorizados; los dominios originales siguen exigiendo sus permisos. El
trabajador reclama con `FOR UPDATE SKIP LOCKED`, guarda un lease de 15 segundos
y un identificador de ejecución. Al finalizar vuelve a bloquear y comprueba el
lease: un ejecutor antiguo no puede escribir después de una recuperación.

La síntesis, su decisión propuesta y la transición a revisión se confirman en
la misma transacción. Aprobar la decisión no ejecuta cambios externos. La cola
se conserva al reiniciar; una lease caducada puede recuperarse hasta tres intentos.
La pausa invalida leases de los hijos no completados y la reanudación reutiliza
el mismo árbol, sin volver a delegar ni duplicar resultados confirmados.

Los eventos que ve la interfaz son consultas periódicas a la tabla de auditoría.
No se simulan movimientos del panel como si fueran ejecuciones de herramientas.
