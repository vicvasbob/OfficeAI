import hashlib
import json
import logging
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta
from typing import Literal

from fastapi import FastAPI, Depends, HTTPException, Request, Response, Header
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import select, text, or_, and_, delete, literal, union_all, func, case
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from .adapter import draft
from .dispatch import route, authorized_members
from .db import session, now, uid
from .models import (Agent, User, LoginSession, Project, Membership, Document,
    DocumentVersion, Knowledge, Conversation, Message, Task, AuditEvent)
from .security import (current_user, require_owner, agent_access, project_access,
    scope_access, visibility, password_ok, DUMMY_HASH, make_session, token_hash)
from .core import (serialize, event, create_document, propose_version,
                   approve_version, context)

app = FastAPI(title='Oficina IA · MVP local', version='0.1.0', docs_url='/api/docs', openapi_url='/api/openapi.json')
attempts = defaultdict(deque)


@app.middleware('http')
async def request_boundary(request: Request, call_next):
    if request.method not in ['GET', 'HEAD', 'OPTIONS'] and request.headers.get('x-office-request') != '1':
        return JSONResponse({'detail':'Petición sin protección de origen'}, status_code=403)
    try:
        response = await call_next(request)
    except Exception as exc:
        reference=uid()
        # Avoid SQL parameter dumps or submitted content in unexpected errors.
        logging.getLogger('office').error('Office request failed: %s reference=%s',type(exc).__name__,reference)
        response=JSONResponse({'detail':'No se pudo completar la operación. Referencia: '+reference},status_code=500)
    response.headers['Cache-Control'] = 'no-store'
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['X-Frame-Options'] = 'DENY'
    return response


@app.exception_handler(RequestValidationError)
async def validation_error(request, exc):
    # Do not echo submitted password/content in a validation error or log.
    return JSONResponse({'detail':[{'field':'.'.join(map(str,e['loc'])), 'message':e['msg']}
                                   for e in exc.errors()]}, status_code=422)


class Input(BaseModel):
    model_config = ConfigDict(extra='forbid')


class Login(Input):
    username: str = Field(min_length=1, max_length=80)
    password: str = Field(min_length=1, max_length=200)


class Scope(Input):
    scope: Literal['global','agent','project']
    agent_id: str | None = None
    project_id: str | None = None


class DocumentInput(Scope):
    kind: Literal['rule','decision'] = 'rule'
    title: str = Field(min_length=3, max_length=160)
    content: str = Field(min_length=3, max_length=12000)
    reason: str = Field(min_length=3, max_length=1200)
    source: str = Field(min_length=3, max_length=400)


class Revision(Input):
    expected_version: int = Field(ge=0)


class Correction(Revision):
    content: str = Field(min_length=3, max_length=12000)
    reason: str = Field(min_length=3, max_length=1200)
    source: str = Field(min_length=3, max_length=400)


class KnowledgeInput(Scope):
    content: str = Field(min_length=3, max_length=8000)
    source: str = Field(min_length=3, max_length=400)
    kind: Literal['knowledge','observation'] = 'knowledge'
    expires_at: datetime | None = None
    supersedes_id: str | None = None
    topic_key: str | None = Field(default=None, min_length=2, max_length=100)


MAX_MEMBERS = 32


class AgentAppearance(Input):
    skin: Literal['#ffdbc4','#efbc91','#cb8963','#995f43','#704533'] | None = None
    hairstyle: Literal['short','curly','long','bob'] = 'short'
    hair_color: Literal['#35443f','#79442b','#8b6038','#6a4d75'] = '#35443f'
    accessory: Literal['none','glasses','headset','cap'] = 'none'


class AgentInput(Input):
    model_config = ConfigDict(str_strip_whitespace=True)
    name: str = Field(min_length=1, max_length=40)
    function: str = Field(min_length=3, max_length=240)
    department: str = Field(default='', max_length=48)
    color: str = Field(default='#24694e', pattern=r'^#[0-9a-fA-F]{6}$')
    keywords: list[str] = Field(default_factory=list, max_length=20)
    project_id: str | None = Field(default=None, min_length=1)
    appearance: AgentAppearance = Field(default_factory=AgentAppearance)

    @field_validator('keywords')
    @classmethod
    def normalize_keywords(cls, words):
        if any(not word or len(word)>60 for word in words):
            raise ValueError('Cada palabra clave debe tener entre 1 y 60 caracteres')
        return list(dict.fromkeys(word.casefold() for word in words))


class ProjectInput(Input):
    name: str = Field(min_length=3, max_length=120)
    summary: str = Field(min_length=3, max_length=2000)
    agents: list[str] = Field(min_length=1, max_length=MAX_MEMBERS)


class ChatInput(Input):
    agent_id: str
    project_id: str | None = None
    title: str = Field(default='Conversación nueva', min_length=1, max_length=100)


class MessageInput(Input):
    content: str = Field(min_length=1, max_length=8000)


class ScheduleState(Input):
    enabled: bool


class TaskInput(Input):
    requested_agent_id: str | None = Field(default=None,min_length=1)
    interval_hours: Literal[1,24,168] | None = None
    project_id: str
    objective: str = Field(min_length=5, max_length=3000)


class TaskState(Input):
    status: Literal['blocked','pending','failed']


def get_document(db, user, doc_id, write=False):
    doc = db.get(Document, doc_id)
    if not doc:
        raise HTTPException(404, 'Documento no encontrado')
    scope_access(db, user, doc.scope, doc.agent_id, doc.project_id, propose=write)
    return doc


def task_access(db, user, task):
    if not task:
        raise HTTPException(404, 'Tarea no encontrada')
    project_access(db, user, task.project_id)
    if user.role != 'owner' and user.agent_id != task.agent_id:
        raise HTTPException(403, 'Tarea de otro agente')


@app.get('/api/health')
def health(db: Session = Depends(session)):
    db.execute(text('SELECT 1'))
    return {'ok':True, 'mode':'simulated'}


@app.post('/api/auth/login')
def login(data: Login, request: Request, response: Response, db: Session = Depends(session)):
    key = request.client.host if request.client else 'local'
    stamp = time.monotonic()
    recent = attempts[key]
    while recent and recent[0] < stamp-60:
        recent.popleft()
    if len(recent) >= 20:
        raise HTTPException(429, 'Demasiados intentos. Espera un minuto')
    recent.append(stamp)
    if len(attempts) > 1024:
        attempts.clear()
    user = db.scalar(select(User).where(User.username == data.username))
    valid = password_ok(user.password_hash if user else DUMMY_HASH, data.password)
    if not user or not valid:
        raise HTTPException(401, 'Usuario o contraseña incorrectos')
    token = make_session(db, user)
    db.commit()
    response.set_cookie('office_session', token, httponly=True, samesite='strict',
                        secure=False, max_age=43200, path='/')
    return serialize(user, ['password_hash'])


@app.post('/api/auth/logout')
def logout(request: Request, response: Response, db: Session = Depends(session)):
    db.execute(delete(LoginSession).where(LoginSession.token_hash == token_hash(request.cookies.get('office_session',''))))
    db.commit()
    response.delete_cookie('office_session', path='/')
    return {'ok':True}


@app.get('/api/auth/me')
def me(user: User = Depends(current_user)):
    return serialize(user, ['password_hash'])


def directory_order():
    from .seed import AGENTS
    initial = {a[0]: i for i,a in enumerate(AGENTS)}
    return case(initial, value=Agent.id, else_=len(initial)), Agent.created_at, Agent.id


@app.get('/api/agents')
def agents(user: User = Depends(current_user), db: Session = Depends(session)):
    rows = db.scalars(select(Agent).order_by(*directory_order())).all()
    return [serialize(a) for a in rows]


class Decoration(Input):
    kind: Literal['print', 'clock', 'rug']
    x: int = Field(strict=True, ge=1, le=28)
    y: int = Field(strict=True, ge=1, le=17)
    rotation: int = Field(strict=True, ge=0, le=270, multiple_of=90)


class LayoutInput(Input):
    expected_version: int = Field(strict=True, ge=0)
    theme: Literal['warm', 'modern', 'future']
    seats: list[str] = Field(max_length=4)
    items: list[Decoration] = Field(max_length=12)

    @field_validator('items')
    @classmethod
    def valid_cells(cls, items):
        used = set()
        for item in items:
            cell = item.x, item.y
            # Wall gaps and flat corridor tiles in office/world.ts.
            valid = (item.y == 9 and item.x in (2, 7, 10, 15, 22, 27) if item.kind == 'rug'
                     else item.y == 1 and item.x in (1, 6, 8, 14, 21, 28))
            if not valid or cell in used:
                raise ValueError('Posición no disponible para esta decoración')
            used.add(cell)
        return items


def room_seats(db, user, project_id, room):
    # Match visibleMembers and Studio: filter before slicing the ordered directory.
    if 0 <= room < (MAX_MEMBERS + 3) // 4:
        query = (select(Agent.id).join(Membership, Membership.agent_id == Agent.id)
                 .where(Membership.project_id == project_id, Agent.id != 'xip'))
        if user.role != 'owner':
            query = query.where(Agent.id == user.agent_id)
        ids = db.scalars(query.order_by(*directory_order()).offset(room * 4).limit(4)).all()
        if ids or room == 0:
            return ids
    raise HTTPException(404, 'Sala no encontrada')


@app.get('/api/projects/{project_id}/rooms/{room}/layout')
def room_layout(project_id: str, room: int, user: User = Depends(current_user), db: Session = Depends(session)):
    project_access(db, user, project_id)
    ids = room_seats(db, user, project_id, room)
    row = db.execute(text('SELECT version, theme, seats, items FROM room_layouts '
                          'WHERE project_id=:project AND room=:room'),
                     {'project': project_id, 'room': room}).mappings().one_or_none()
    if not row:
        return dict(version=0, theme=('warm', 'modern', 'future')[room % 3], seats=ids, items=[])
    # Keep custom ordering when newly created specialists fill the room.
    seats = [aid for aid in row.seats if aid in ids]
    return {**row, 'seats': seats + [aid for aid in ids if aid not in seats]}


@app.put('/api/projects/{project_id}/rooms/{room}/layout')
def save_layout(project_id: str, room: int, data: LayoutInput,
                user: User = Depends(current_user), db: Session = Depends(session)):
    require_owner(user)
    project = db.get(Project, project_id, with_for_update=True)
    if not project or project.status != 'active':
        raise HTTPException(404, 'Proyecto activo no encontrado')
    if sorted(data.seats) != sorted(room_seats(db, user, project_id, room)):
        raise HTTPException(422, 'Los puestos deben incluir a cada especialista de esta sala una vez')
    key = {'project': project_id, 'room': room}
    version = db.scalar(text('SELECT version FROM room_layouts WHERE project_id=:project AND room=:room'), key) or 0
    if version != data.expected_version:
        raise HTTPException(409, 'Otra sesión cambió la distribución. Recarga la sala antes de guardar.')
    layout = data.model_dump(exclude={'expected_version'})
    db.execute(text("""
        INSERT INTO room_layouts(project_id, room, version, theme, seats, items)
        VALUES (:project, :room, :version, :theme, CAST(:seats AS jsonb), CAST(:items AS jsonb))
        ON CONFLICT (project_id, room) DO UPDATE SET version=excluded.version,
            theme=excluded.theme, seats=excluded.seats, items=excluded.items
    """), {**key, 'version': version + 1, 'theme': data.theme,
           'seats': json.dumps(data.seats), 'items': json.dumps(layout['items'])})
    event(db, user.id, 'layout.saved', f'{project_id}:{room}', project_id)
    db.commit()
    return {**layout, 'version': version + 1}


def editable_project(db, project_id):
    project = db.get(Project, project_id, with_for_update=True)
    if not project or project.status != 'active':
        raise HTTPException(404, 'Proyecto activo no encontrado')
    running = db.scalar(select(Task.id).where(Task.project_id==project_id,
                        Task.status.in_(['pending','in_progress'])).limit(1))
    if running:
        raise HTTPException(409,'Espera a que terminen las tareas para cambiar pertenencias')
    return project


@app.post('/api/agents', status_code=201)
def new_agent(data: AgentInput, user: User = Depends(current_user), db: Session = Depends(session)):
    require_owner(user)
    if data.project_id:
        editable_project(db, data.project_id)
        count = db.scalar(select(func.count()).select_from(Membership).where(
            Membership.project_id==data.project_id))
        if count >= MAX_MEMBERS:
            raise HTTPException(409, 'El proyecto admite hasta 32 agentes')
    agent = db.scalar(insert(Agent).values(id=uid(), name=data.name, function=data.function,
        department=data.department or data.name, color=data.color, keywords=data.keywords,
        appearance=data.appearance.model_dump(exclude_none=True))
        .on_conflict_do_nothing().returning(Agent))
    if not agent:
        raise HTTPException(409, 'Ya existe un agente con ese nombre')
    event(db,user.id,'agent.created',agent.id,agent_id=agent.id)
    if data.project_id:
        db.add(Membership(project_id=data.project_id,agent_id=agent.id,can_propose=True))
        event(db,user.id,'project.members_changed',data.project_id,data.project_id,agent.id)
    db.commit()
    return serialize(agent)


@app.get('/api/projects')
def projects(user: User = Depends(current_user), db: Session = Depends(session)):
    query = select(Project).order_by(Project.created_at)
    if user.role != 'owner':
        query = query.where(Project.id.in_(select(Membership.project_id).where(Membership.agent_id == user.agent_id)))
    return [{**serialize(p), 'agents':[m.agent_id for m in db.scalars(select(Membership).where(Membership.project_id == p.id))]}
            for p in db.scalars(query)]


@app.post('/api/projects', status_code=201)
def new_project(data: ProjectInput, user: User = Depends(current_user), db: Session = Depends(session)):
    require_owner(user)
    for aid in data.agents:
        agent_access(db,user,aid)
    p = Project(name=data.name,summary=data.summary)
    db.add(p); db.flush()
    for aid in sorted(set(data.agents)):
        db.add(Membership(project_id=p.id,agent_id=aid,can_propose=True))
    event(db,user.id,'project.created',p.id,p.id)
    db.commit()
    return {**serialize(p),'agents':sorted(set(data.agents))}


@app.put('/api/projects/{project_id}/members')
def members(project_id: str, data: ProjectInput, user: User = Depends(current_user), db: Session = Depends(session)):
    require_owner(user)
    p = editable_project(db, project_id)
    for aid in data.agents:
        agent_access(db,user,aid)
    p.name,p.summary=data.name,data.summary
    db.execute(delete(Membership).where(Membership.project_id==project_id))
    for aid in sorted(set(data.agents)):
        db.add(Membership(project_id=project_id,agent_id=aid,can_propose=True))
    event(db,user.id,'project.members_changed',p.id,p.id)
    db.commit()
    return {'ok':True}


@app.get('/api/documents')
def documents(kind: Literal['rule','decision'] | None = None, user: User = Depends(current_user), db: Session = Depends(session)):
    query=select(Document).where(visibility(Document,user,db)).order_by(Document.created_at.desc())
    if kind:
        query=query.where(Document.kind==kind)
    return [{**serialize(d), 'versions':[serialize(v) for v in db.scalars(select(DocumentVersion).where(DocumentVersion.document_id==d.id).order_by(DocumentVersion.version.desc()))]}
            for d in db.scalars(query)]


@app.post('/api/documents', status_code=201)
def new_document(data: DocumentInput, user: User = Depends(current_user), db: Session = Depends(session)):
    doc, version = create_document(db,user,**data.model_dump())
    db.commit()
    return {**serialize(doc),'versions':[serialize(version)]}


@app.post('/api/documents/{doc_id}/proposals',status_code=201)
def correct_document(doc_id: str, data: Correction, user: User = Depends(current_user), db: Session = Depends(session)):
    v=propose_version(db,user,doc_id,**data.model_dump())
    db.commit()
    return serialize(v)


@app.post('/api/versions/{version_id}/approve')
def approve(version_id: str,data: Revision,user: User = Depends(current_user),db: Session = Depends(session)):
    doc=approve_version(db,user,version_id,data.expected_version)
    db.commit()
    return serialize(doc)


@app.post('/api/versions/{version_id}/reject')
def reject(version_id: str,user: User = Depends(current_user),db: Session = Depends(session)):
    require_owner(user)
    version=db.get(DocumentVersion,version_id)
    if not version or version.status!='proposed':
        raise HTTPException(409,'La propuesta ya no está pendiente')
    version.status='rejected'
    doc=db.get(Document,version.document_id)
    event(db,user.id,doc.kind+'.rejected',doc.id,doc.project_id,doc.agent_id)
    db.commit()
    return {'ok':True}


@app.post('/api/documents/{doc_id}/archive')
def archive_document(doc_id: str,user: User = Depends(current_user),db: Session = Depends(session)):
    require_owner(user)
    doc=get_document(db,user,doc_id)
    doc.archived=True
    event(db,user.id,doc.kind+'.archived',doc.id,doc.project_id,doc.agent_id)
    db.commit()
    return {'ok':True}


@app.get('/api/knowledge')
def knowledge(user: User = Depends(current_user),db: Session = Depends(session)):
    return [{**serialize(k),'stale':bool(k.expires_at and k.expires_at<=now())}
            for k in db.scalars(select(Knowledge).where(visibility(Knowledge,user,db)).order_by(Knowledge.created_at.desc()))]


@app.post('/api/knowledge',status_code=201)
def add_knowledge(data: KnowledgeInput,user: User = Depends(current_user),db: Session = Depends(session)):
    scope_access(db,user,data.scope,data.agent_id,data.project_id,propose=True)
    if data.expires_at and data.expires_at.tzinfo is None:
        raise HTTPException(422,'La fecha necesita zona horaria')
    if data.supersedes_id:
        previous=db.get(Knowledge,data.supersedes_id)
        if not previous or (previous.scope,previous.agent_id,previous.project_id)!=(data.scope,data.agent_id,data.project_id):
            raise HTTPException(409,'La corrección debe conservar el ámbito de la fuente')
    k=Knowledge(**data.model_dump(),author_id=user.id,status='proposed')
    db.add(k); db.flush()
    event(db,user.id,'knowledge.proposed',k.id,k.project_id,k.agent_id)
    db.commit()
    return serialize(k)


@app.post('/api/knowledge/{note_id}/approve')
def approve_knowledge(note_id: str,data: Revision,user: User = Depends(current_user),db: Session = Depends(session)):
    require_owner(user)
    k=db.scalar(select(Knowledge).where(Knowledge.id==note_id).with_for_update())
    if not k or k.status!='proposed' or k.revision!=data.expected_version:
        raise HTTPException(409,'La nota cambió o ya fue revisada')
    if k.supersedes_id:
        old=db.scalar(select(Knowledge).where(Knowledge.id==k.supersedes_id).with_for_update())
        if not old or old.status!='verified':
            raise HTTPException(409,'Otra corrección sustituyó esta fuente')
        old.status='archived'; old.revision+=1
    k.status='verified'; k.verified_at=now(); k.revision+=1
    event(db,user.id,'knowledge.verified',k.id,k.project_id,k.agent_id)
    db.commit()
    return serialize(k)


@app.post('/api/knowledge/{note_id}/archive')
def archive_knowledge(note_id: str,user: User = Depends(current_user),db: Session = Depends(session)):
    require_owner(user)
    k=db.get(Knowledge,note_id)
    if not k:
        raise HTTPException(404,'Nota no encontrada')
    k.status='archived'; k.revision+=1
    event(db,user.id,'knowledge.archived',k.id,k.project_id,k.agent_id)
    db.commit()
    return {'ok':True}


@app.delete('/api/knowledge/{note_id}')
def remove_knowledge(note_id: str,user: User = Depends(current_user),db: Session = Depends(session)):
    require_owner(user)
    k=db.get(Knowledge,note_id)
    if not k:
        raise HTTPException(404,'Nota no encontrada')
    event(db,user.id,'knowledge.deleted',k.id,k.project_id,k.agent_id)
    db.delete(k); db.commit()
    return {'ok':True}


@app.get('/api/context')
def get_context(agent_id: str,project_id: str | None = None,q: str = '',budget: int = 6000,
                user: User = Depends(current_user),db: Session = Depends(session)):
    return context(db,user,agent_id,project_id,q,budget)


@app.get('/api/history')
def history(agent_id: str,project_id: str | None = None,q: str = '',offset: int = 0,
            user: User = Depends(current_user),db: Session = Depends(session)):
    agent_access(db,user,agent_id)
    if project_id is not None:
        project_access(db,user,project_id,agent_id)
    if offset<0 or len(q)>200:
        raise HTTPException(422,'Filtro de historial inválido')
    messages=select(Message.id,Message.created_at,Message.role,Message.content,
        Conversation.title).join(Conversation).where(Conversation.user_id==user.id,
        Conversation.agent_id==agent_id,Conversation.project_id==project_id)
    entries=messages
    if project_id:
        results=select(Task.id,Task.updated_at,literal('task'),Task.result,Task.objective).where(
            Task.agent_id==agent_id,Task.project_id==project_id,Task.result.is_not(None),
            Task.status.in_(['completed','in_review']))
        entries=union_all(messages,results)
    rows=entries.subquery()
    query=select(rows)
    if q.strip():
        query=query.where(or_(rows.c.content.icontains(q.strip(),autoescape=True),
                              rows.c.title.icontains(q.strip(),autoescape=True)))
    items=db.execute(query.order_by(rows.c.created_at.desc(),rows.c.id).offset(offset).limit(11)).mappings().all()
    return {'items':[dict(item) for item in items[:10]],'more':len(items)>10}


@app.get('/api/conversations')
def conversations(agent_id: str,user: User = Depends(current_user),db: Session = Depends(session)):
    agent_access(db,user,agent_id)
    projects=select(Membership.project_id).where(Membership.agent_id==agent_id)
    return [serialize(c) for c in db.scalars(select(Conversation).where(
        Conversation.agent_id==agent_id,Conversation.user_id==user.id,
        or_(Conversation.project_id.is_(None),Conversation.project_id.in_(projects)))
        .order_by(Conversation.created_at.desc()))]


@app.post('/api/conversations',status_code=201)
def new_conversation(data: ChatInput,user: User = Depends(current_user),db: Session = Depends(session)):
    agent_access(db,user,data.agent_id)
    if data.project_id:
        project_access(db,user,data.project_id,data.agent_id)
    c=Conversation(**data.model_dump(),user_id=user.id)
    db.add(c); db.flush()
    event(db,user.id,'conversation.created',c.id,c.project_id,c.agent_id)
    db.commit()
    return serialize(c)


def conversation_access(db,user,conversation_id):
    c=db.get(Conversation,conversation_id)
    if not c or c.user_id!=user.id:
        raise HTTPException(404,'Conversación no encontrada')
    agent_access(db,user,c.agent_id)
    if c.project_id:
        project_access(db,user,c.project_id,c.agent_id)
    return c


@app.get('/api/conversations/{conversation_id}/messages')
def messages(conversation_id: str,user: User = Depends(current_user),db: Session = Depends(session)):
    conversation_access(db,user,conversation_id)
    return [serialize(m) for m in db.scalars(select(Message).where(Message.conversation_id==conversation_id).order_by(Message.created_at))]


@app.post('/api/conversations/{conversation_id}/messages')
def send_message(conversation_id: str,data: MessageInput,user: User = Depends(current_user),db: Session = Depends(session)):
    c=conversation_access(db,user,conversation_id)
    ctx=context(db,user,c.agent_id,c.project_id,data.content,rank_notes=True)
    reply,cited=draft(db.get(Agent,c.agent_id),data.content,ctx['sources'])
    human=Message(conversation_id=c.id,role='user',content=data.content)
    answer=Message(conversation_id=c.id,role='assistant',content=reply,sources=cited)
    db.add_all([human,answer])
    # Automatically recorded working notes remain PROPOSALS, not instructions.
    db.add(Knowledge(scope='agent',agent_id=c.agent_id,kind='observation',
        content='Nota de trabajo propuesta: '+data.content[:1000],source='conversation:'+c.id,
        status='proposed',author_id=user.id))
    event(db,user.id,'conversation.answered_simulated',c.id,c.project_id,c.agent_id)
    db.commit()
    return {'message':serialize(answer),'context':ctx}


@app.delete('/api/conversations/{conversation_id}')
def delete_conversation(conversation_id: str,user: User = Depends(current_user),db: Session = Depends(session)):
    c=conversation_access(db,user,conversation_id)
    # Remove automatically captured working notes together with the chat.
    db.execute(delete(Knowledge).where(Knowledge.source=='conversation:'+c.id))
    event(db,user.id,'conversation.deleted',c.id,c.project_id,c.agent_id)
    db.delete(c); db.commit()
    return {'ok':True}


@app.get('/api/tasks')
def tasks(user: User = Depends(current_user),db: Session = Depends(session)):
    query=select(Task).order_by(Task.created_at.desc())
    if user.role!='owner':
        query=query.where(Task.agent_id==user.agent_id,Task.project_id.in_(select(Membership.project_id).where(Membership.agent_id==user.agent_id)))
    return [serialize(t,['lease_id','lease_until','idempotency_key']) for t in db.scalars(query)]


@app.post('/api/tasks',status_code=201)
def new_task(data: TaskInput,idempotency_key: str = Header(min_length=8,max_length=150),
             user: User = Depends(current_user),db: Session = Depends(session)):
    agent_access(db,user,'xip')
    project_access(db,user,data.project_id,'xip',propose=True)
    if data.requested_agent_id or data.interval_hours:
        require_owner(user)
    if not route(data,authorized_members(db,data.project_id)).agents:
        raise HTTPException(422,'Falta autorización para un especialista necesario en este proyecto')
    due=now()+timedelta(hours=data.interval_hours) if data.interval_hours else None
    key=hashlib.sha256((user.id+':'+idempotency_key).encode()).hexdigest()
    ident=uid()
    result=db.execute(insert(Task).values(id=ident,project_id=data.project_id,
        agent_id='xip',user_id=user.id,objective=data.objective,idempotency_key=key,
        requested_agent_id=data.requested_agent_id,interval_hours=data.interval_hours,next_run_at=due,
        origin='web',status='pending',sources=[],attempts=0,created_at=now(),updated_at=now())
        .on_conflict_do_nothing(index_elements=['idempotency_key']).returning(Task.id)).scalar()
    t=db.scalar(select(Task).where(Task.idempotency_key==key))
    if t.project_id!=data.project_id or t.objective!=data.objective or t.requested_agent_id!=data.requested_agent_id or t.interval_hours!=data.interval_hours:
        raise HTTPException(409,'Esta clave de petición ya identifica otra tarea')
    if result:
        event(db,user.id,'task.pending',t.id,t.project_id,t.agent_id,t.id)
    db.commit()
    return serialize(t,['lease_id','lease_until','idempotency_key'])


@app.post('/api/tasks/{task_id}/schedule')
def schedule_state(task_id: str,data: ScheduleState,user: User = Depends(current_user),db: Session = Depends(session)):
    require_owner(user)
    plan=db.scalar(select(Task).where(Task.id==task_id).with_for_update())
    if not plan or not plan.interval_hours:
        raise HTTPException(404,'Programación no encontrada')
    if data.enabled and not route(plan,authorized_members(db,plan.project_id)).agents:
        raise HTTPException(403,'Revisa los permisos del proyecto')
    if data.enabled != bool(plan.next_run_at):
        plan.next_run_at=now()+timedelta(hours=plan.interval_hours) if data.enabled else None
        event(db,user.id,'schedule.resumed' if data.enabled else 'schedule.paused',plan.id,plan.project_id,'xip',plan.id)
    db.commit()
    return serialize(plan,['lease_id','lease_until','idempotency_key'])


@app.post('/api/tasks/{task_id}/state')
def task_state(task_id: str,data: TaskState,user: User = Depends(current_user),db: Session = Depends(session)):
    require_owner(user)
    t=db.scalar(select(Task).where(Task.id==task_id).with_for_update())
    task_access(db,user,t)
    allowed={'pending':{'blocked','failed'},'in_progress':{'blocked','failed'},
             'blocked':{'pending','failed'},'failed':{'pending'}}
    if data.status not in allowed.get(t.status,set()) or (data.status=='pending' and t.attempts>=3):
        raise HTTPException(409,'Transición no permitida o límite de reintentos alcanzado')
    if t.parent_id is None:
        children=db.scalars(select(Task).where(Task.parent_id==t.id).with_for_update()).all()
        for child in children:
            if child.status=='completed':
                continue
            if data.status=='pending' and child.attempts>=3:
                raise HTTPException(409,'Un especialista agotó los tres intentos; requiere una tarea nueva')
            child.status=data.status
            child.lease_id=None;child.lease_until=None;child.updated_at=now()
            event(db,user.id,'task.'+child.status,child.id,child.project_id,child.agent_id,t.id)
    elif data.status=='pending':
        parent=db.get(Task,t.parent_id)
        if parent.status=='blocked':
            parent.status='in_progress';parent.updated_at=now()
    t.status=data.status; t.lease_id=None; t.lease_until=None; t.updated_at=now()
    event(db,user.id,'task.'+t.status,t.id,t.project_id,t.agent_id,t.id)
    db.commit()
    return serialize(t,['lease_id','lease_until','idempotency_key'])


@app.post('/api/tasks/{task_id}/approve')
def approve_task(task_id: str,user: User = Depends(current_user),db: Session = Depends(session)):
    require_owner(user)
    t=db.scalar(select(Task).where(Task.id==task_id).with_for_update())
    task_access(db,user,t)
    if t.status=='completed':
        return serialize(t,['lease_id','lease_until','idempotency_key'])
    if t.status!='in_review' or not t.decision_id:
        raise HTTPException(409,'La tarea aún no está lista para revisión')
    v=db.scalar(select(DocumentVersion).where(DocumentVersion.document_id==t.decision_id,DocumentVersion.status=='proposed'))
    if v:
        approve_version(db,user,v.id,v.base_version)
    elif db.get(Document,t.decision_id).head_version==0:
        raise HTTPException(409,'La propuesta de decisión fue rechazada; requiere revisión')
    t.status='completed';t.updated_at=now()
    event(db,user.id,'task.completed',t.id,t.project_id,t.agent_id,t.id)
    db.commit()
    return serialize(t,['lease_id','lease_until','idempotency_key'])


@app.get('/api/events')
def events(after: int = 0,user: User = Depends(current_user),db: Session = Depends(session)):
    query=select(AuditEvent).where(AuditEvent.id>after).order_by(AuditEvent.id.desc()).limit(100)
    if user.role!='owner':
        projects=select(Membership.project_id).where(Membership.agent_id==user.agent_id)
        query=query.where(or_(AuditEvent.agent_id==user.agent_id,and_(AuditEvent.project_id.in_(projects),AuditEvent.agent_id.is_(None))))
    return [serialize(e) for e in db.scalars(query)]


@app.get('/api/export')
def export(format: Literal['json','markdown']='json',user: User = Depends(current_user),db: Session = Depends(session)):
    require_owner(user)
    data={'exported_at':now().isoformat(),'mode':'simulated',
          'agents':[serialize(x) for x in db.scalars(select(Agent))],
          'projects':[serialize(x) for x in db.scalars(select(Project))],
          'memberships':[serialize(x) for x in db.scalars(select(Membership))],
          'documents':[serialize(x) for x in db.scalars(select(Document))],
          'versions':[serialize(x) for x in db.scalars(select(DocumentVersion))],
          'knowledge':[serialize(x) for x in db.scalars(select(Knowledge))],
          'tasks':[serialize(x,['idempotency_key','lease_id','lease_until']) for x in db.scalars(select(Task))]}
    # No users, password hashes, sessions, tokens or conversation contents.
    if format=='json':
        body=json.dumps(data,ensure_ascii=False,indent=2)
        content_type='application/json'
    else:
        lines=['# Oficina IA · Exportación de memoria', '', 'Generado: '+data['exported_at'],'','Solo datos de demostración.']
        for doc in data['documents']:
            lines+=['','## '+doc['title'],'Ámbito: '+doc['scope']]
            for v in [v for v in data['versions'] if v['document_id']==doc['id']]:
                lines+=['',f"### Versión {v['version']} · {v['status']}",v['content'],'Fuente: '+v['source']]
        for note in data['knowledge']:
            lines+=['','## Nota · '+note['status'],note['content'],'Fuente: '+note['source']]
        for task in data['tasks']:
            lines+=['','## Tarea · '+task['status'],task['objective'],task['result'] or 'Sin resultado todavía']
        body='\n'.join(lines);content_type='text/markdown'
    return Response(body,media_type=content_type,headers={'Content-Disposition':f'attachment; filename="oficina-memoria.{"json" if format=="json" else "md"}"'})




