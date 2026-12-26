"""Durable, bounded SIMULATED execution. No external connectors or model keys.

Claims use PostgreSQL row locks and expiring leases. Computation can repeat
after interruption, but its result, decision and transition events commit in
one transaction. Nothing outside this database is an execution side effect.
"""
import time
from types import SimpleNamespace
from datetime import timedelta
from sqlalchemy import select, or_, and_
from sqlalchemy.orm import aliased
from .db import SessionLocal, uid, now
from .models import Task, Membership, Agent, User, DocumentVersion
from .dispatch import route, authorized_members, schedule_due
from .adapter import draft
from .core import context, create_document, event


def recover_leases(db):
    expired=db.scalars(select(Task).where(Task.parent_id.is_not(None),
        Task.status=='in_progress',Task.lease_until<=now()).with_for_update(skip_locked=True))
    for task in expired:
        task.status='pending' if task.attempts<3 else 'failed'
        task.lease_id=None;task.lease_until=None;task.updated_at=now()
        event(db,'worker','task.lease_recovered' if task.status=='pending' else 'task.failed',
              task.id,task.project_id,task.agent_id,task.id)


def claim_one():
    with SessionLocal.begin() as db:
        recover_leases(db)
        parents=select(Task.id).where(Task.parent_id.is_(None),Task.status=='in_progress')
        task=db.scalar(select(Task).where(Task.status=='pending',Task.attempts<3,
            or_(Task.parent_id.is_(None),Task.parent_id.in_(parents)))
            .order_by(Task.created_at).with_for_update(skip_locked=True).limit(1))
        if not task:
            return None
        if task.parent_id is None:
            decision=route(task,authorized_members(db,task.project_id))
            agents=decision.agents
            requested=task.requested_agent_id
            if requested and requested!='xip' and agents!=(requested,):
                event(db,requested,'task.consulted_xip',task.id,task.project_id,requested,task.id)
                db.flush()
            existing=db.scalars(select(Task).where(Task.parent_id==task.id)).all()
            if not existing:
                task.route_reason=decision.reason
            if not agents:
                task.status='blocked';task.result='Falta autorización para Xip o para algún especialista necesario.'
            else:
                if not existing:
                    for aid in agents:
                        child=Task(project_id=task.project_id,parent_id=task.id,
                            agent_id=aid,user_id=task.user_id,objective=task.objective,
                            origin='xip',idempotency_key=task.id+':'+aid)
                        db.add(child);db.flush()
                        event(db,'xip','task.delegated',child.id,child.project_id,aid,task.id)
                task.status='in_progress'
            task.updated_at=now()
            event(db,'xip','task.'+task.status,task.id,task.project_id,'xip',task.id)
            return ('coordinator',task.id,None)
        member=db.get(Membership,(task.project_id,task.agent_id))
        if not member or not member.can_propose:
            task.status='blocked';task.updated_at=now()
            event(db,'worker','task.permission_blocked',task.id,task.project_id,task.agent_id,task.id)
            return ('blocked',task.id,None)
        task.status='in_progress';task.attempts+=1
        task.lease_id=uid();task.lease_until=now()+timedelta(seconds=15)
        task.updated_at=now()
        event(db,task.agent_id,'task.in_progress',task.id,task.project_id,task.agent_id,task.parent_id)
        return ('specialist',task.id,task.lease_id)


def finish_claim(task_id,lease_id):
    with SessionLocal.begin() as db:
        task=db.scalar(select(Task).where(Task.id==task_id).with_for_update())
        if not task or task.status!='in_progress' or task.lease_id!=lease_id:
            return False
        parent=db.get(Task,task.parent_id)
        if parent.status!='in_progress':
            task.status='blocked';task.lease_id=None;task.lease_until=None
            return False
        # A server-created child has explicit, bounded delegation to this
        # specialist. Do not impersonate via a user-supplied request field.
        principal=SimpleNamespace(id=task.user_id,role='agent',agent_id=task.agent_id)
        # A shared project result NEVER embeds an agent's private notebook.
        ctx=context(db,principal,task.agent_id,task.project_id,'',6000,include_private=False)
        task.result,task.sources=draft(db.get(Agent,task.agent_id),task.objective,ctx['sources'])
        task.status='completed';task.updated_at=now()
        task.lease_id=None;task.lease_until=None
        event(db,task.agent_id,'task.completed',task.id,task.project_id,task.agent_id,task.parent_id)
        return True


def aggregate_finished():
    with SessionLocal.begin() as db:
        roots=db.scalars(select(Task).where(Task.parent_id.is_(None),Task.status=='in_progress')
                         .with_for_update(skip_locked=True)).all()
        for root in roots:
            children=db.scalars(select(Task).where(Task.parent_id==root.id).order_by(Task.agent_id)).all()
            if not children:
                continue
            if any(c.status in ['failed','blocked'] for c in children):
                root.status='blocked';root.updated_at=now()
                event(db,'xip','task.blocked',root.id,root.project_id,'xip',root.id)
                continue
            if not all(c.status=='completed' for c in children):
                continue
            root.result='Propuesta de colaboración · pendiente de aprobación\n\n'+'\n\n'.join(
                db.get(Agent,c.agent_id).name+'\n'+c.result for c in children)
            sources={s['id']:s for c in children for s in c.sources}
            root.sources=list(sources.values())
            if not root.decision_id:
                doc,_=create_document(db,db.get(User,root.user_id),kind='decision',
                    title='Propuesta · '+root.objective[:100],scope='project',project_id=root.project_id,
                    content=root.result,reason='Síntesis de especialistas simulados; requiere revisión del propietario',
                    source='task:'+root.id)
                root.decision_id=doc.id
            root.status='in_review';root.updated_at=now()
            event(db,'xip','task.in_review',root.id,root.project_id,'xip',root.id)


def work_once():
    schedule_due()
    aggregate_finished()
    claimed=claim_one()
    if claimed and claimed[0]=='specialist':
        finish_claim(claimed[1],claimed[2])
    aggregate_finished()
    return claimed


if __name__=='__main__':
    print('Simulated worker ready; no external actions enabled',flush=True)
    while True:
        try:
            work_once()
        except Exception as exc:
            # Never log objective, contexts, credentials or exception SQL params.
            print('Worker cycle failed ('+type(exc).__name__+'); lease will recover',flush=True)
        time.sleep(1)

