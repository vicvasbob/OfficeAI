import os
from datetime import timedelta
from sqlalchemy import select, text
from .db import SessionLocal, now
from .models import Agent, User, Project, Membership, Knowledge
from .security import hasher
from .core import create_document, approve_version, event

AGENTS = [
 ('xip','Xip','Coordina proyectos y reúne resultados','Coordinación','#24694e'),
 ('hogar','Hogar','Documenta domótica y confort','Hogar','#bd663e'),
 ('infraestructura','Infraestructura','Analiza servicios y dependencias','Infraestructura','#5974a0'),
 ('seguridad','Seguridad','Revisa riesgos, privacidad y permisos','Seguridad','#8a659e'),
 ('desarrollo','Desarrollo','Mantiene proyectos y decisiones técnicas','Desarrollo','#a07f30'),
]
DEMO_PROJECT = 'oficina-demo'


def seed():
    with SessionLocal.begin() as db:
        db.execute(text('SELECT pg_advisory_xact_lock(6712302)'))
        for aid, name, function, dept, color in AGENTS:
            if not db.get(Agent, aid):
                db.add(Agent(id=aid, name=name, function=function, department=dept, color=color))
        db.flush()
        username = os.environ.get('ADMIN_USERNAME', 'propietario')
        user = db.scalar(select(User).where(User.username == username))
        if not user:
            password = os.environ.get('ADMIN_PASSWORD','')
            if len(password) < 16:
                raise RuntimeError('Set a local ADMIN_PASSWORD of at least 16 characters')
            user = User(username=username, password_hash=hasher.hash(password), role='owner')
            db.add(user)
            db.flush()
        # Existing projects/data are never reseeded or overwritten on restart.
        if db.get(Project, DEMO_PROJECT):
            return
        project = Project(id=DEMO_PROJECT, name='Casa del Bosque · Demo',
            summary='Escenario ficticio para documentar la calefacción de un apartamento. Ningún dato procede de tu casa.', status='active')
        db.add(project)
        db.flush()
        for aid, *_ in AGENTS:
            db.add(Membership(project_id=project.id, agent_id=aid, can_propose=True))
        db.flush()
        doc, version = create_document(db, user, kind='rule', title='Proponer antes de ejecutar',
            scope='global', content='Los agentes solo pueden leer datos de demostración y proponer cambios. El propietario aprueba las reglas y decisiones importantes.',
            reason='Límite inicial del MVP', source='Plan de demostración · datos ficticios')
        approve_version(db, user, version.id, 0)
        for content in [
            'DEMO: el apartamento ficticio tiene un termostato y dos sensores de temperatura. El modo noche usa una consigna de 18 °C.',
            'DEMO: la ventana del salón ficticio pausa la calefacción. Documentar la recuperación tras cerrar la ventana antes de proponer cambios.',
            'DEMO: la documentación se organizará en reglas, dependencias, pruebas y recuperación. Home Assistant seguirá siendo el ejecutor doméstico en una integración futura.',
        ]:
            db.add(Knowledge(scope='project', project_id=project.id, content=content,
                source='Manual ficticio de Casa del Bosque · v1', status='verified',
                kind='knowledge', verified_at=now(), expires_at=now()+timedelta(days=30), author_id=user.id))
        for aid, *_ in AGENTS:
            db.add(Knowledge(scope='agent', agent_id=aid,
                content='Nota privada DEMO de '+aid+': revisar las fuentes antes de compartir conclusiones.',
                source='Cuaderno privado de demostración', status='verified', kind='observation',
                verified_at=now(), author_id=user.id))
        event(db, user.id, 'demo.initialized', project.id, project.id)


if __name__ == '__main__':
    seed()
    print('Demo seed ready; existing data preserved')
