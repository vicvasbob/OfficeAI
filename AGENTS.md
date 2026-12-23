# Oficina IA — development instructions

- This repository is a local MVP with fictional data and a deterministic adapter.
  Phases 5/6 (real connectors and actions) are not authorized by the MVP plan.
- Never read or copy homelab secrets into this app, prompts, tests, logs or exports.
  `.env`, `backups/` and `artifacts/` stay out of Git and source archives.
- Keep PostgreSQL as the only editable source of structured memory/rules.
- Check scope and membership before context retrieval. Shared task results must
  exclude private agent notebooks. An agent principal cannot choose another agent.
- Documents use proposed versions and owner approval with expected-version checks.
  Do not auto-approve model output or grant permissions through chat text.
- Add SQL migrations, never edit applied migrations. Keep checks/FKs and indexes.
- Use only Compose project `oficina-ia-dev`. Do not restart or change other services.
  Web publication remains `127.0.0.1:38080`, not LAN/public.
- Run `docker compose --profile test run --rm --build tests` for backend changes.
  Tests are hard-guarded to `APP_MODE=test`, host `db`, database `oficina_test`.
- Build frontend with `npm ci && npm run build`. Browser checks:
  `python3 scripts/e2e.py`; screenshots/reports go to the excluded artifacts folder.
- Recovery acceptance: `python3 scripts/verify_recovery.py`; only its own stack is
  restarted. Never restore over `oficina`, delete its volume, or share full dumps.
- Update docs/progress.md with actual test evidence and remaining limitations.
