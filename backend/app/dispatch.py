"""Local routing policy. Chat text cannot specify principals or permissions."""
import re
from datetime import timedelta
from sqlalchemy import select, or_
from .db import SessionLocal, now
from .models import Task, Membership
from .core import event

DOMAINS = {
    'hogar': r'calefacción|temperatura|termostatos?|domótica|luces|hogar|persianas?',
    'infraestructura': r'servidor(?:es)?|docker|red(?:es)?|infraestructura|discos?|backups?|nas',
    'seguridad': r'permisos?|privacidad|seguridad|accesos?|contraseñas?|riesgos?',
    'desarrollo': r'código|desarrollo|programación|software|frontend|backend|api|bugs?',
}


def route(task, members):
    available = sorted(members - {'xip'})
    requested = task.requested_agent_id
    if 'xip' not in members or (requested and requested not in members):
        return []
    if not requested:  # Existing team collaboration
        return available
    found = [aid for aid, pattern in DOMAINS.items()
             if re.search(r'\b(?:'+pattern+r')\b', task.objective.casefold())]
    if not found:
        return available if requested == 'xip' else [requested]
    return found if set(found) <= members else []


def authorized_members(db, project_id):
    return set(db.scalars(select(Membership.agent_id).where(
        Membership.project_id==project_id, Membership.can_propose.is_(True)).with_for_update(read=True)))


def schedule_due():
    with SessionLocal.begin() as db:
        stamp=now()
        due=db.scalars(select(Task).where(Task.next_run_at<=stamp)
            .order_by(Task.next_run_at).limit(25).with_for_update(skip_locked=True)).all()
        for plan in due:
            if not route(plan, authorized_members(db, plan.project_id)):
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

