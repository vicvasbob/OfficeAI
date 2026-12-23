# Plan de ejecución — Oficina IA

## 1. Objetivo

Construir una oficina visual autohospedada para organizar agentes, memoria, reglas, proyectos y tareas. El primer entregable será una aplicación local funcional con datos de demostración. La memoria persistente y la colaboración verificable tienen prioridad.

Este documento es una guía para un agente de desarrollo. Ejecutar las fases en orden, registrar avances y verificar los criterios de aceptación. No hay despliegue ni cambios de producción autorizados por este plan.

## 2. Alcance y decisiones iniciales

- Interfaz en español, estilo combinado de oficina ilustrada y panel profesional, adaptable a móvil.
- Cinco agentes lógicos desde el inicio. No requieren cinco modelos ni cinco contenedores.
- Xip coordina y asigna tareas. Hogar documenta domótica. Infraestructura analiza servicios y dependencias. Seguridad revisa riesgos y permisos. Desarrollo mantiene proyectos y decisiones técnicas.
- Stack inicial propuesto: React y TypeScript para la web, FastAPI para la API, PostgreSQL para persistencia y Docker Compose para el entorno local.
- Empezar con un adaptador simulado para agentes. Evaluar OpenClaw en una fase posterior y comprobar su versión y API antes de integrarlo.
- PostgreSQL será la fuente de verdad de reglas, decisiones, tareas y memoria estructurada. Markdown servirá para exportación y documentación. Evitar dos copias editables de la misma regla.
- n8n seguirá ejecutando automatizaciones existentes y Home Assistant mantendrá las reglas domésticas. No se modificarán durante el MVP.

### Fuera del MVP

Control de dispositivos, acceso al socket Docker, escrituras en servicios reales, envío de mensajes externos, despliegues de producción, banca y datos familiares sensibles. Telegram y las integraciones reales se incorporarán después de validar el núcleo.

## 3. Arquitectura

1. La web consume la API de oficina.
2. La API autentica al usuario y aplica permisos por agente y proyecto.
3. El servicio de contexto recupera reglas vigentes, conocimiento autorizado y tareas pertinentes.
4. El adaptador de ejecución recibe ese contexto y produce una respuesta o una propuesta de tarea.
5. La API valida y persiste cambios, registra su origen y emite eventos para la interfaz.

El motor de agentes no podrá concederse permisos. Las propuestas generadas por el modelo se tratarán como datos hasta su validación por la API. El adaptador simulado debe permitir probar el flujo sin claves de modelos.

## 4. Estructura orientativa

```text
oficina-ia/
  frontend/
  backend/
    app/
      agents/
      auth/
      context/
      rules/
      knowledge/
      projects/
      tasks/
      audit/
      integrations/
  migrations/
  tests/
  docs/
    architecture/
    decisions/
    progress.md
  compose.yaml
  .env.example
  .gitignore
  README.md
```

Ajustar la estructura si el repositorio existente lo requiere. Nunca guardar secretos en Git.

## 5. Modelo de datos

| Entidad | Campos mínimos |
| --- | --- |
| Agent | id, nombre, función, departamento, estado |
| RuleVersion | id de regla, versión, ámbito, contenido, motivo, estado, autor, fecha, versión anterior |
| Knowledge | id, ámbito, contenido, fuente, verificado_en, caduca_en, estado |
| Project | id, nombre, resumen, estado, agentes autorizados |
| Decision | id, proyecto, contenido, motivo, fuente, estado, versión anterior |
| Task | id, proyecto opcional, objetivo, responsable, estado, resultado, origen, fecha |
| Conversation / Message | id, agente, ámbito, usuario, fecha, contenido |
| AuditEvent | id, actor, acción, recurso, fecha, referencia de cambio |

Definir claves foráneas, índices por ámbito y estado y migraciones reproducibles. Los ámbitos privados se filtran en el servidor antes de recuperar contenido. Las tareas y decisiones compartidas exigen pertenencia al proyecto.

## 6. Reglas de memoria

- Separar instrucciones autorizadas, conocimiento, decisiones, observaciones y conversaciones.
- Cada agente tiene memoria privada. Compartir conocimiento mediante proyectos con permisos explícitos.
- Recuperar primero reglas vigentes del ámbito autorizado, después conocimiento relevante y tareas. Aplicar un presupuesto de contexto y mostrar las fuentes utilizadas.
- Guardar automáticamente notas de trabajo como propuestas. Las reglas y decisiones importantes requieren revisión del propietario antes de quedar vigentes.
- Una corrección crea una versión nueva y marca la anterior como sustituida. Usar control de versión para evitar sobrescrituras concurrentes.
- Si hay contradicciones, mostrar ambas fuentes y solicitar revisión. Los datos de estado en vivo se consultan en su origen cuando exista el conector.
- Fechar observaciones y definir caducidad según el tipo de dato. Una lectura antigua no debe presentarse como estado actual.
- Empezar con búsqueda textual en PostgreSQL. Evaluar embeddings después si aportan mejoras medibles. Mantener búsqueda textual como alternativa.
- Permitir inspeccionar, corregir, archivar y exportar memoria. Definir retención y eliminación de información sensible.

## 7. Fases de ejecución

### Fase 0 — Preparación

- [ ] Inspeccionar repositorio e instrucciones locales antes de editar.
- [ ] Crear estructura, README, configuración de ejemplo y exclusiones de Git.
- [ ] Configurar PostgreSQL y migraciones para desarrollo local.
- [ ] Añadir datos ficticios de los cinco agentes y un proyecto de demostración.
- [ ] Documentar decisiones técnicas y comandos de arranque.

Aceptación — El entorno local arranca desde las instrucciones del README y las migraciones funcionan sobre una base vacía.

### Fase 1 — Memoria y reglas

- [ ] Implementar modelos, API y validación de ámbitos.
- [ ] Implementar creación, consulta, propuesta de corrección, aprobación e historial de reglas.
- [ ] Implementar conocimiento con fuente y fecha de verificación.
- [ ] Crear recuperación de contexto autorizada con búsqueda textual.
- [ ] Añadir registro de cambios sin secretos ni contenido sensible innecesario.
- [ ] Probar persistencia tras reiniciar API y base de datos.

Aceptación — Una regla aprobada se recupera tras reiniciar. Una corrección sustituye la versión vigente y conserva el historial. Un agente sin permiso no puede recuperar contenido privado de otro.

### Fase 2 — Proyectos, chat y tareas

- [ ] Crear proyectos, decisiones y pertenencias.
- [ ] Guardar conversaciones individuales y mensajes.
- [ ] Implementar adaptador simulado para respuestas deterministas.
- [ ] Permitir a Xip crear y asignar tareas a especialistas.
- [ ] Registrar estados pendiente, en curso, bloqueada, en revisión, completada y fallida.
- [ ] Añadir límites de delegación y deduplicación de tareas.
- [ ] Recuperar tareas pendientes tras un reinicio sin ejecutar efectos duplicados.

Aceptación — Xip delega una tarea a Hogar y Desarrollo, reúne resultados y guarda la decisión aprobada en el proyecto.

### Fase 3 — Oficina visual

- [ ] Crear vista de oficina con cinco agentes, avatares, colores y estados.
- [ ] Añadir panel de colaboración que refleje eventos reales de tareas.
- [ ] Crear vistas de agente, chat, memoria, proyectos y tareas.
- [ ] Permitir revisar diferencias de reglas y aprobar cambios desde la web.
- [ ] Diseñar estados vacíos, errores, carga y navegación móvil.
- [ ] Verificar accesibilidad básica mediante teclado y contraste.

Aceptación — Desde la web se puede conversar, consultar una regla, corregirla y seguir una tarea entre agentes.

### Fase 4 — Validación y recuperación

- [ ] Añadir pruebas unitarias, de API y de flujo completo.
- [ ] Probar aislamiento de memoria, permisos y conflictos de versión.
- [ ] Probar reinicios, pérdida de conexión y reintentos.
- [ ] Crear copia de seguridad y restaurarla en una base de prueba.
- [ ] Revisar logs para detectar exposición de secretos.
- [ ] Documentar operación, limitaciones y resultados de pruebas.

Aceptación — Las pruebas pasan y una restauración de prueba recupera reglas, decisiones y tareas.

### Fase 5 — Integración progresiva

- [ ] Comprobar versión y capacidades del OpenClaw instalado en un entorno autorizado.
- [ ] Implementar adaptador de Gateway con sesiones separadas y autenticación de servidor.
- [ ] Definir cómo se entrega el contexto vigente y cómo se evita duplicar memoria editable.
- [ ] Conectar Home Assistant mediante herramientas de lectura acotadas.
- [ ] Conectar Infraestructura al proxy Docker de lectura existente, si se valida su alcance.
- [ ] Incorporar hallazgos de Seguridad y repositorios autorizados de Desarrollo.
- [ ] Integrar Telegram con usuarios y chats permitidos, evitando competir con el bot actual por las mismas actualizaciones.

Aceptación — La web y Telegram acceden al conocimiento autorizado del mismo proyecto. Las consultas reales muestran fuente y antigüedad. Ninguna integración tiene permisos de escritura por defecto.

### Fase 6 — Acciones controladas

- [ ] Diseñar pasarela de permisos por recurso, acción y agente.
- [ ] Definir aprobaciones explícitas con vigencia y límites.
- [ ] Comprobar estado esperado, deduplicación y resultado de cada acción.
- [ ] Empezar por una acción reversible y acotada aprobada por el propietario.
- [ ] Documentar recuperación y parada de tareas.

Aceptación — Una acción no autorizada se rechaza; una autorizada queda registrada y verificada. La configuración de producción requiere autorización específica.

## 8. Caso de prueba principal

Solicitud — «Xip, prepara una propuesta para documentar la calefacción del apartamento».

1. Xip crea una tarea del proyecto Oficina IA.
2. Hogar consulta conocimiento de demostración y aporta las reglas existentes.
3. Desarrollo redacta una propuesta de documentación.
4. Seguridad revisa los permisos propuestos y emite observaciones.
5. Xip presenta el resultado para aprobación.
6. La decisión aprobada queda versionada.
7. Tras reiniciar, una conversación nueva recupera la decisión y el estado de la tarea.

## 9. Seguridad y operación

- Usar autenticación antes de exponer la aplicación fuera del entorno local.
- Mantener credenciales en el servidor y fuera de prompts, repositorios y logs.
- Validar permisos en API y conectores. Un espacio de trabajo separado por sí solo no garantiza aislamiento.
- Tratar contenido externo como datos sin autoridad para cambiar reglas o permisos.
- Separar permisos de lectura, propuesta y ejecución.
- No entregar a agentes acceso administrativo general a Docker, Home Assistant ni cuentas personales.
- No enviar mensajes a terceros ni efectuar cambios de producción sin autorización concreta.
- Registrar acciones con identificadores de correlación y resultados, evitando datos personales innecesarios.

## 10. Criterio de entrega del MVP

El MVP estará listo al completar las fases 0 a 4. Debe permitir explorar los cinco agentes, conversar con el adaptador simulado, mantener memoria independiente, corregir reglas, gestionar proyectos y completar una colaboración persistente. Las integraciones reales quedan pendientes de la fase 5.

## 11. Instrucciones para ejecutar este plan

1. Leer las instrucciones del repositorio y revisar el estado existente.
2. Implementar la siguiente fase pendiente con cambios pequeños y verificables.
3. Ejecutar las pruebas relevantes y corregir fallos.
4. Registrar en docs/progress.md lo completado, las pruebas y los bloqueos.
5. Documentar decisiones que alteren la arquitectura.
6. Continuar con la fase siguiente cuando se cumplan sus criterios de aceptación.

Si falta una credencial, autorización de producción o decisión irreversible, detener únicamente la parte dependiente y continuar el trabajo independiente. No afirmar que una integración funciona sin una prueba verificable.
