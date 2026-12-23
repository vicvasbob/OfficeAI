# Validación del MVP — 23-12-2026

## Resultado

- 26 pruebas API/PostgreSQL superadas; una advertencia de deprecación no bloqueante.
- Compilación TypeScript/Vite correcta.
- 11 comprobaciones integrales en Chromium superadas; cero errores JavaScript.
- Siete vistas verificadas con axe, sin infracciones WCAG A/AA detectadas en esa ejecución. Es revisión automática parcial, no certificación completa.
- Cinco comprobaciones de recuperación real y restauración superadas.
- Copia privada pg_dump restaurada en una base nueva; coincidencia de filas y huellas SHA-256 en 11 tablas. El dump no se incluye en el paquete fuente.
- Servicios locales sin privilegios ni socket Docker; publicación exclusiva en loopback.
- Revisión de valores de credenciales actuales en fuente y logs: sin coincidencias.

## Flujo de navegador

- Login and five-agent office load from the authenticated API
- Keyboard can focus the application controls
- Background polling preserves scope and unsaved form input
- Create, review, correct, compare and approve a versioned rule through the UI
- Persisted chat and inspectable source context work from the browser
- Xip delegates to four specialists, collects results and persists an approved decision
- Connection loss is visible and polling resumes after reconnection
- Create a project and assign explicit agent memberships from the UI
- 390px mobile layout has working navigation and no page-level horizontal overflow
- Collaboration panel and activity are backed by persisted task events
- No browser JavaScript errors during the complete flow

## Recuperación

- API + PostgreSQL restart preserves approved rules, history, decisions, tasks and authenticated session
- A NEW conversation after restart retrieves an approved decision and the corrected rule with provenance
- Interrupted specialist lease resumes after restart with one result, one decision and no duplicated completion
- A fresh post-restart request retrieves the previous approved rule correction and completed collaboration
- Fresh restore database exactly matches all 11 application/migration table fingerprints, including conversations

## Tablas de la restauración

- `agents`: 5 filas; contenido coincidente.
- `projects`: 2 filas; contenido coincidente.
- `memberships`: 10 filas; contenido coincidente.
- `documents`: 6 filas; contenido coincidente.
- `document_versions`: 7 filas; contenido coincidente.
- `knowledge`: 10 filas; contenido coincidente.
- `tasks`: 15 filas; contenido coincidente.
- `conversations`: 2 filas; contenido coincidente.
- `messages`: 4 filas; contenido coincidente.
- `audit_events`: 72 filas; contenido coincidente.
- `schema_migrations`: 2 filas; contenido coincidente.

## Comandos reproducibles

```bash
docker compose --profile test run --rm --build tests
cd frontend
npm ci
npm run build
cd ..
python3 scripts/e2e.py
python3 scripts/verify_recovery.py
python3 scripts/check_delivery.py
```

El flujo E2E deja datos ficticios en el entorno de desarrollo. Las pruebas API
solo limpian `oficina_test`; el script de restauración crea una base nueva y no
sobrescribe `oficina`. No se han conectado servicios reales ni desplegado producción.

## Capturas

- [Oficina de escritorio](screenshots/oficina-escritorio.png)
- [Oficina móvil](screenshots/oficina-movil.png)
- [Colaboración y aprobación](screenshots/colaboracion.png)
