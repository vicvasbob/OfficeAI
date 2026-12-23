# ADR 001 — MVP local, determinista y con una fuente de verdad

Estado: aceptada dentro del encargo de fases 0–4. Fecha: 23-12-2026.

## Decisiones

- React/TypeScript + FastAPI + PostgreSQL y Compose, conforme al plan aprobado.
- Proyecto nuevo en `projects/oficina-ia`; no existía repositorio previo.
- Componentes Python pequeños (`models`, `security`, `core`, `worker`, `main`)
  en lugar de crear carpetas vacías por cada dominio desde el inicio.
- Migraciones SQL congeladas con checksum y transacciones en lugar de inferir
  el esquema desde modelos mutables durante el arranque.
- Tabla de documentos/versiones compartida para reglas y decisiones: misma
  revisión optimista, índice de versión activa e historial, con restricciones
  adicionales para decisiones de proyecto.
- Cola en PostgreSQL, no un nuevo Redis/broker. La unidad de persistencia y
  deduplicación coincide con la unidad de aprobación y auditoría.
- Adaptador sin red, sin credenciales de modelos ni herramientas del homelab.
- Red interna de backend y una frontal solo para publicar Nginx en loopback.
  Una red Docker exclusivamente interna no publicaba el puerto en este host;
  se añadió el frente aislado sin conectar redes de servicios existentes.
- Sesiones servidor y Argon2 mediante librerías establecidas. El MVP HTTP es
  exclusivamente loopback; HTTPS/OIDC y endurecimiento de exposición externa
  se dejan para una autorización de despliegue independiente.
- Markdown es exportación de solo lectura, no una segunda copia editable de reglas.
- El contexto compartido no contiene memorias privadas, aunque las consulte el
  propio especialista en conversaciones privadas.
- La detección inicial de conflictos es explícita (propuestas alternativas y
  temas etiquetados), no una promesa de comprensión semántica sin modelo.

## Consecuencias

El flujo puede probarse sin coste de modelos ni acceso a casa. La calidad de las
respuestas es deliberadamente limitada, pero persistencia y autorización son
reales y verificables. El propietario conserva aprobación final. La fase 5 deberá
definir el contrato de un adaptador real y evitar duplicar memoria editable con
OpenClaw antes de conectar ningún servicio.
