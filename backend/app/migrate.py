"""Ordered, transactional SQL migrations, checksum-checked and serialized."""
import hashlib
from pathlib import Path
from sqlalchemy import text
from .db import engine


def migrate():
    directory = Path(__file__).resolve().parents[1] / 'migrations'
    with engine.begin() as conn:
        conn.execute(text('SELECT pg_advisory_xact_lock(6712301)'))
        conn.execute(text('CREATE TABLE IF NOT EXISTS schema_migrations (version text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())'))
        for path in sorted(directory.glob('*.sql')):
            raw = path.read_bytes()
            # Windows checkouts may flip CRLF. The SQL is unchanged; accept either ending.
            text_lf = raw.replace(b'\r\n', b'\n')
            digest = hashlib.sha256(text_lf).hexdigest()
            known = {digest, hashlib.sha256(raw).hexdigest(), hashlib.sha256(text_lf.replace(b'\n', b'\r\n')).hexdigest()}
            old = conn.execute(text('SELECT checksum FROM schema_migrations WHERE version=:v'), {'v': path.name}).scalar()
            if old:
                if old not in known:
                    raise RuntimeError('Applied migration was changed: ' + path.name)
                continue
            conn.exec_driver_sql(path.read_text())
            conn.execute(text('INSERT INTO schema_migrations(version,checksum) VALUES(:v,:c)'), {'v': path.name, 'c': digest})


if __name__ == '__main__':
    migrate()
    print('Migrations ready')
