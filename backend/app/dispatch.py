"""Local routing policy. Chat text cannot specify principals or permissions."""
import re
from dataclasses import dataclass
from datetime import timedelta
from sqlalchemy import select, or_
from .db import SessionLocal, now
from .models import Agent, Task, Membership
from .core import event

DOMAINS = {
    'hogar': r'calefacción|temperatura|termostatos?|domótica|luces|hogar|persianas?',
    'infraestructura': r'servidor(?:es)?|docker|red(?:es)?|infraestructura|discos?|backups?|nas',
    'seguridad': r'permisos?|privacidad|seguridad|accesos?|contraseñas?|riesgos?',
    'desarrollo': r'código|desarrollo|programación|software|frontend|backend|api|bugs?',
}


@dataclass(frozen=True)
class Route:
    agents: tuple
    reason: str


def _label(words):
    label = ', '.join(dict.fromkeys(words))
    return label if len(label) <= 120 else label[:117].rstrip() + '…'


def route(task, members):
    """Return specialists and a checkable reason. An empty route grants nothing."""
    available = tuple(sorted(members.keys() - {'xip'}))
    requested = task.requested_agent_id
    if 'xip' not in members or (requested and requested not in members):
        return Route((), 'Falta autorización para Xip o para el especialista pedido.')
    if not requested:
        return Route(available, 'Colaboración de equipo: todos los especialistas autorizados, sin clasificar un tema.')
    hits = []
    # Built-in domains still require permission. Extra terms are local to the
    # project's authorized profiles and are always literal, never regex code.
    patterns = DOMAINS.copy()
    for aid in available:
        words = members[aid].keywords
        if words:
            patterns[aid] = '|'.join(map(re.escape, sorted(words, key=len, reverse=True)))
    for aid, pattern in patterns.items():
        found = re.findall(r'(?<!\w)(?:'+pattern+r')(?!\w)', task.objective.casefold())
        if found:
            hits.append((aid, found))
    if not hits:
        if requested == 'xip':
            return Route(available, 'Sin coincidencia; Xip reparte al equipo autorizado.')
        return Route((requested,), 'Sin coincidencia; se mantuvo ' + members[requested].name + '.')
    agents = tuple(aid for aid, _ in hits)
    label = _label(word for _, found in hits for word in found)
    if set(agents) <= set(members):
        if requested != 'xip' and agents != (requested,):
            return Route(agents, 'Enrutado por: ' + label + '. Consultó a Xip; no se mantuvo ' + members[requested].name + '.')
        return Route(agents, 'Enrutado por: ' + label + '.')
    return Route((), 'Falta autorización para un especialista necesario.')


def authorized_members(db, project_id):
    rows = db.scalars(select(Agent).join(Membership).where(
        Membership.project_id==project_id, Membership.can_propose.is_(True))
        .with_for_update(read=True, of=Membership))
    return {agent.id: agent for agent in rows}


def schedule_due():
    with SessionLocal.begin() as db:
        stamp=now()
        due=db.scalars(select(Task).where(Task.next_run_at<=stamp)
            .order_by(Task.next_run_at).limit(25).with_for_update(skip_locked=True)).all()
        for plan in due:
            if not route(plan, authorized_members(db, plan.project_id)).agents:
                plan.next_run_at=None
                event(db,'worker','schedule.paused',plan.id,plan.project_id,'xip',plan.id)
                continue
            previous=plan.next_run_at
            period=timedelta(hours=plan.interval_hours)
            plan.next_run_at=previous+period*((stamp-previous)//period+1)
            busy=db.scalar(select(Task.id).where(or_(Task.id==plan.id,Task.schedule_id==plan.id),
                Task.status.in_(['pending','in_progress'])).limit(1))
            if busy:
                event(db,'worker','schedule.skipped',plan.id,plan.project_id,'xip',plan.id)
                continue
            job=Task(project_id=plan.project_id,user_id=plan.user_id,agent_id='xip',
                requested_agent_id=plan.requested_agent_id,objective=plan.objective,
                origin='schedule',schedule_id=plan.id,idempotency_key=plan.id+':'+previous.isoformat())
            db.add(job)
            db.flush()
            event(db,'worker','task.pending',job.id,job.project_id,'xip',job.id)

