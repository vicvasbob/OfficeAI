import os
import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from fastapi.testclient import TestClient

# Hard stop before ANY destructive test reset. No production URL is accepted.
assert os.environ.get('APP_MODE') == 'test'
url=make_url(os.environ['DATABASE_URL'])
assert url.database == 'oficina_test' and url.host=='db'
admin=create_engine(url.set(database='postgres'),isolation_level='AUTOCOMMIT')
with admin.connect() as conn:
    if not conn.execute(text("SELECT 1 FROM pg_database WHERE datname='oficina_test'")).scalar():
        conn.exec_driver_sql('CREATE DATABASE oficina_test')
admin.dispose()

from app.migrate import migrate
from app.seed import seed
from app.db import engine, SessionLocal
from app.models import User
from app.main import app, attempts
from sqlalchemy import select

migrate()


@pytest.fixture(autouse=True)
def clean_db():
    with engine.begin() as conn:
        conn.exec_driver_sql('TRUNCATE audit_events, tasks, messages, conversations, knowledge, document_versions, documents, memberships, projects, login_sessions, users, agents RESTART IDENTITY CASCADE')
    attempts.clear()
    seed()


@pytest.fixture
def client():
    with TestClient(app,headers={'X-Office-Request':'1'}) as c:
        yield c


@pytest.fixture
def owner(client):
    response=client.post('/api/auth/login',json={'username':'propietario','password':os.environ['ADMIN_PASSWORD']})
    assert response.status_code==200
    return client


@pytest.fixture
def db():
    with SessionLocal() as s:
        yield s
