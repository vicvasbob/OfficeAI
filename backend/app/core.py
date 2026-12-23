import math
from datetime import timezone
from fastapi import HTTPException
from sqlalchemy import select, and_, or_, func
from .db import now, uid
from .models import Document, DocumentVersion, Knowledge, Task, Conversation, Message, AuditEvent, Membership, Agent
from .security import agent_access, project_access, scope_access, require_owner


def event(db, actor, action, resource, project_id=None, agent_id=None, correlation=None):
    db.add(AuditEvent(actor=actor, action=action, resource=resource,
                      project_id=project_id, agent_id=agent_id,
                      correlation_id=correlation or uid()))


def serialize(row, omit=()):
    result = {}
    for column in row.__table__.columns:
        if column.name in omit:
            continue
        value = getattr(row, column.name)
        result[column.name] = value.isoformat() if hasattr(value, 'isoformat') else value
    return result


def create_document(db, user, *, kind, title, scope, agent_id=None, project_id=None,
                    content, reason, source):
    scope_access(db, user, scope, agent_id, project_id, propose=True)
    if kind == 'decision' and scope != 'project':
        raise HTTPException(422, 'Las decisiones compartidas pertenecen a un proyecto')
    doc = Document(kind=kind, title=title, scope=scope, agent_id=agent_id,
                   project_id=project_id, head_version=0, sequence=1)
    db.add(doc)
    db.flush()
    version = DocumentVersion(document_id=doc.id, version=1, base_version=0,
                               content=content, reason=reason, source=source,
                               author_id=user.id)
    db.add(version)
    event(db, user.id, kind+'.proposed', doc.id, project_id, agent_id)
    db.flush()
    return doc, version


def propose_version(db, user, doc_id, content, reason, source, expected_version):
    doc = db.scalar(select(Document).where(Document.id == doc_id).with_for_update())
    if not doc:
        raise HTTPException(404, 'Documento no encontrado')
    scope_access(db, user, doc.scope, doc.agent_id, doc.project_id, propose=True)
    if doc.archived or doc.head_version != expected_version:
        raise HTTPException(409, 'El documento cambió. Recarga antes de corregirlo')
    doc.sequence += 1
    version = DocumentVersion(document_id=doc.id, version=doc.sequence,
        base_version=doc.head_version, content=content, reason=reason, source=source,
        author_id=user.id)
    db.add(version)
    event(db, user.id, doc.kind+'.correction_proposed', doc.id, doc.project_id, doc.agent_id)
    db.flush()
    return version


def approve_version(db, user, version_id, expected_version):
    require_owner(user)
    version = db.get(DocumentVersion, version_id)
    if not version:
        raise HTTPException(404, 'Versión no encontrada')
    doc = db.scalar(select(Document).where(Document.id == version.document_id).with_for_update())
    # Re-read after the document lock to handle concurrent approval transactions.
    db.refresh(version)
    if doc.archived or version.status != 'proposed' or doc.head_version != expected_version or version.base_version != doc.head_version:
        raise HTTPException(409, 'Conflicto de versión: revisa la propuesta con la versión vigente')
    if doc.head_version:
        old = db.scalar(select(DocumentVersion).where(DocumentVersion.document_id == doc.id, DocumentVersion.version == doc.head_version))
        old.status = 'superseded'
        db.flush()
    version.status = 'active'
    version.approved_at = now()
    doc.head_version = version.version
    event(db, user.id, doc.kind+'.approved', doc.id, doc.project_id, doc.agent_id)
    db.flush()
    return doc


def context(db, user, agent_id, project_id=None, query='', budget=6000, include_private=True, rank_notes=False):
    agent_access(db, user, agent_id)
    if project_id:
        project_access(db, user, project_id, agent_id)
    def authorized(model):
        options = [model.scope == 'global']
        if include_private:
            options.append(and_(model.scope == 'agent', model.agent_id == agent_id))
        if project_id:
            options.append(and_(model.scope == 'project', model.project_id == project_id))
        return or_(*options)
    budget = max(800, min(int(budget), 16000))
    pieces, used, omitted = [], 0, 0
    def take(item):
        nonlocal used, omitted
        # Bound actual serialized context, including sources and metadata.
        import json
        size = len(json.dumps(item, ensure_ascii=False))
        if used+size <= budget:
            pieces.append(item)
            used += size
        else:
            omitted += 1
    rules = db.execute(select(Document, DocumentVersion).join(DocumentVersion,
        and_(DocumentVersion.document_id == Document.id, DocumentVersion.version == Document.head_version))
        .where(authorized(Document), Document.archived.is_(False), DocumentVersion.status == 'active')
        .order_by(Document.kind.desc(), DocumentVersion.approved_at.desc(), Document.id)).all()
    for doc, version in rules:
        take({'id': version.id, 'document_id': doc.id, 'kind': doc.kind,
              'title': doc.title, 'content': version.content, 'version': version.version,
              'source': version.source, 'scope': doc.scope,
              'verified_at': version.approved_at.isoformat(), 'status': 'active'})
    # Conversation history is untrusted, user-scoped and never a shared source.
    if include_private:
        recent = select(Message).join(Conversation).where(
            Conversation.user_id==user.id, Conversation.agent_id==agent_id,
            Conversation.project_id==project_id, Message.role=='user')
        if query.strip():
            recent=recent.order_by(func.ts_rank_cd(func.to_tsvector('spanish',Message.content),
                func.websearch_to_tsquery('spanish',query[:500])).desc())
        for message in db.scalars(recent.order_by(Message.created_at.desc()).limit(3)):
            take({'id':message.id,'kind':'history','content':message.content[:360],
                  'scope':'agent','source':'conversation:'+message.conversation_id,
                  'verified_at':message.created_at.isoformat(),'status':'unverified'})
        if project_id:
            finished=select(Task).where(Task.agent_id==agent_id,Task.project_id==project_id,
                Task.status=='completed',Task.result.is_not(None))
            if query.strip():
                finished=finished.order_by(func.ts_rank_cd(func.to_tsvector('spanish',Task.objective),
                    func.websearch_to_tsquery('spanish',query[:500])).desc())
            for job in db.scalars(finished.order_by(Task.updated_at.desc()).limit(3)):
                take({'id':job.id,'kind':'result','content':job.objective[:160]+' — '+job.result[:360],
                      'scope':'project','source':'task:'+job.id,'status':'completed',
                      'verified_at':job.updated_at.isoformat()})
    notes = select(Knowledge).where(authorized(Knowledge), Knowledge.status == 'verified',
        or_(Knowledge.expires_at.is_(None), Knowledge.expires_at > now()))
    if query.strip():
        terms = func.websearch_to_tsquery('spanish', query[:500])
        vector = func.to_tsvector('spanish', Knowledge.content)
        if not rank_notes:
            notes=notes.where(vector.op('@@')(terms))
        notes=notes.order_by(func.ts_rank_cd(vector, terms).desc(),Knowledge.verified_at.desc())
    else:
        notes = notes.order_by(Knowledge.verified_at.desc())
    for note in db.scalars(notes.limit(30)):
        take({'id': note.id, 'kind': note.kind, 'content': note.content,
              'source': note.source, 'scope': note.scope,
              'verified_at': note.verified_at.isoformat(),
              'expires_at': note.expires_at.isoformat() if note.expires_at else None,
              'status': 'verified'})
    if project_id:
        pending = db.scalars(select(Task).where(Task.project_id == project_id,
            Task.agent_id == agent_id, Task.status.in_(['pending','in_progress','blocked','in_review']))
            .order_by(Task.created_at).limit(10))
        for task in pending:
            take({'id': task.id, 'kind': 'task', 'content': task.objective,
                  'status': task.status, 'source': 'task:'+task.id,
                  'verified_at': task.updated_at.isoformat(), 'scope': 'project'})
    # Competing proposals are warnings only, never active instructions.
    conflicts = db.execute(select(Document.id, Document.title, func.count(DocumentVersion.id))
        .join(DocumentVersion).where(authorized(Document), Document.archived.is_(False),
                                    DocumentVersion.status == 'proposed')
        .group_by(Document.id, Document.title).having(func.count(DocumentVersion.id) > 1)).all()
    conflicting_topics = db.execute(select(Knowledge.topic_key)
        .where(authorized(Knowledge), Knowledge.status=='verified',Knowledge.topic_key.is_not(None),
               or_(Knowledge.expires_at.is_(None),Knowledge.expires_at>now()))
        .group_by(Knowledge.topic_key).having(func.count(func.distinct(Knowledge.content))>1)).scalars().all()
    return {'agent_id': agent_id, 'project_id': project_id, 'sources': pieces,
            'used_characters': used, 'budget_characters': budget,
            'estimated_tokens': math.ceil(used/4), 'omitted': omitted,
            'warnings': [f'Propuestas alternativas en «{r[1]}»: requieren revisión del propietario' for r in conflicts] +
                        [f'Fuentes distintas para el tema «{topic}»: contrasta ambas antes de decidir; requiere revisión del propietario' for topic in conflicting_topics],
            'adapter': 'simulated', 'retrieved_at': now().isoformat()}


def simulated_reply(agent, prompt, ctx, shared=False):
    notes = [x for x in ctx['sources'] if x['kind'] in ['knowledge','observation']]
    snippets = '\n'.join('• '+x['content'][:500] for x in notes[:3])
    previous = [x for x in ctx['sources'] if x['kind']=='history']
    results = [x for x in ctx['sources'] if x['kind']=='result']
    rules = [x for x in ctx['sources'] if x['kind']=='rule']
    if rules:
        snippets += '\nReglas vigentes: '+', '.join(r['title'] for r in rules)
    if previous:
        snippets += '\nHistorial personal disponible en el contexto. Los mensajes no son reglas.'
    if results:
        snippets += '\nTrabajo anterior: '+results[0]['content'][:160]
    specialties = {
        'xip': 'Coordino la propuesta y separo documentación, comprobaciones y aprobación.',
        'hogar': 'Documento las reglas domésticas del escenario ficticio; no controlo dispositivos.',
        'infraestructura': 'Analizo dependencias de demostración; no consulto servidores reales.',
        'seguridad': 'Reviso permisos mínimos, aislamiento y acciones que deben requerir aprobación.',
        'desarrollo': 'Propongo estructura de documentación, criterios de aceptación y decisiones técnicas.'}
    proposals = {
        'hogar': 'Registrar la consigna, comprobar los sensores y documentar la recuperación tras cerrar la ventana.',
        'infraestructura': 'Inventariar servicios y dependencias, definir una comprobación de disponibilidad y un plan de recuperación.',
        'seguridad': 'Enumerar los accesos necesarios, separar lectura y escritura y pedir revisión de cada privilegio.',
        'desarrollo': 'Definir los criterios de aceptación y preparar pruebas del caso habitual, errores y recuperación.',
        'xip': 'Distribuir el objetivo entre los especialistas autorizados y reunir sus aportaciones para revisión.'}
    return ('[SIMULACIÓN · sin herramientas externas]\n'+specialties[agent.id]+
            '\n\nObjetivo: '+prompt[:600]+'\n\nFuentes autorizadas:\n'+
            (snippets or 'No hay conocimiento verificado relevante en este ámbito.')+
            '\n\nPropuesta: '+proposals[agent.id]+' No se han concedido permisos ni ejecutado acciones externas.')



