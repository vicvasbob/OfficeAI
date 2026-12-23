import hashlib
import secrets
from datetime import timedelta
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError, InvalidHashError
from fastapi import Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session
from .db import session, now
from .models import User, LoginSession, Membership, Agent, Project

hasher = PasswordHasher()
DUMMY_HASH = hasher.hash(secrets.token_urlsafe(24))


def password_ok(encoded, password):
    try:
        return hasher.verify(encoded, password)
    except (VerificationError, InvalidHashError):
        return False


def token_hash(token):
    return hashlib.sha256(token.encode()).hexdigest()


def make_session(db, user):
    token = secrets.token_urlsafe(40)
    db.add(LoginSession(token_hash=token_hash(token), user_id=user.id,
                        expires_at=now()+timedelta(hours=12)))
    return token


def current_user(request: Request, db: Session = Depends(session)):
    token = request.cookies.get('office_session', '')
    login = db.get(LoginSession, token_hash(token))
    if not login or login.expires_at <= now():
        raise HTTPException(401, 'Inicia sesión para continuar')
    user = db.get(User, login.user_id)
    if not user:
        raise HTTPException(401, 'Sesión inválida')
    return user


def require_owner(user):
    if user.role != 'owner':
        raise HTTPException(403, 'Requiere revisión del propietario')


def agent_access(db, user, agent_id):
    if not db.get(Agent, agent_id):
        raise HTTPException(404, 'Agente no encontrado')
    if user.role != 'owner' and user.agent_id != agent_id:
        raise HTTPException(403, 'No puedes suplantar otro agente')


def project_access(db, user, project_id, agent_id=None, propose=False):
    if not db.get(Project, project_id):
        raise HTTPException(404, 'Proyecto no encontrado')
    target = agent_id if agent_id else user.agent_id
    if user.role == 'owner' and not agent_id:
        return
    member = db.get(Membership, (project_id, target))
    if not member or (propose and not member.can_propose):
        raise HTTPException(403, 'El agente no tiene permiso en este proyecto')


def scope_access(db, user, scope, agent_id=None, project_id=None, propose=False):
    if scope == 'agent' and agent_id and not project_id:
        agent_access(db, user, agent_id)
    elif scope == 'project' and project_id and not agent_id:
        project_access(db, user, project_id, propose=propose)
    elif scope == 'global' and not agent_id and not project_id:
        if propose:
            require_owner(user)
    else:
        raise HTTPException(422, 'Ámbito inválido o ambiguo')


def visibility(model, user, db):
    from sqlalchemy import or_, and_
    if user.role == 'owner':
        return True
    projects = select(Membership.project_id).where(Membership.agent_id == user.agent_id)
    return or_(model.scope == 'global',
               and_(model.scope == 'agent', model.agent_id == user.agent_id),
               and_(model.scope == 'project', model.project_id.in_(projects)))
