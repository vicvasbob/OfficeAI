"""Generate local development credentials without printing them."""
import os
import pathlib
import secrets

root = pathlib.Path(__file__).resolve().parents[1]
path = root / '.env'
if path.exists():
    print('.env already exists; preserved')
else:
    fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    with os.fdopen(fd, 'w') as f:
        f.write('POSTGRES_PASSWORD=' + secrets.token_urlsafe(32) + '\n')
        f.write('ADMIN_USERNAME=propietario\nADMIN_PASSWORD=' + secrets.token_urlsafe(24) + '\nOFFICE_PORT=38080\n')
    print('Private .env created (mode 600); no credentials printed')
