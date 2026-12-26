from sqlalchemy import Column, String, Text, Integer, DateTime, ForeignKey, Boolean, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB
from .db import Base, uid, now


class Agent(Base):
    __tablename__ = 'agents'
    id = Column(String, primary_key=True)
    name = Column(String, nullable=False)
    function = Column(Text, nullable=False)
    department = Column(String, nullable=False)
    color = Column(String, nullable=False)
    keywords = Column(JSONB, nullable=False, default=list)
    created_at = Column(DateTime(timezone=True), nullable=False, default=now)
    appearance = Column(JSONB, nullable=False, default=dict)


class User(Base):
    __tablename__ = 'users'
    id = Column(String, primary_key=True, default=uid)
    username = Column(String, nullable=False, unique=True)
    password_hash = Column(Text, nullable=False)
    role = Column(String, nullable=False)
    agent_id = Column(String, ForeignKey('agents.id'))


class LoginSession(Base):
    __tablename__ = 'login_sessions'
    token_hash = Column(String, primary_key=True)
    user_id = Column(String, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)


class Project(Base):
    __tablename__ = 'projects'
    id = Column(String, primary_key=True, default=uid)
    name = Column(String, nullable=False)
    summary = Column(Text, nullable=False)
    status = Column(String, nullable=False, default='active')
    created_at = Column(DateTime(timezone=True), nullable=False, default=now)


class Membership(Base):
    __tablename__ = 'memberships'
    project_id = Column(String, ForeignKey('projects.id', ondelete='CASCADE'), primary_key=True)
    agent_id = Column(String, ForeignKey('agents.id'), primary_key=True)
    can_propose = Column(Boolean, nullable=False, default=True)


class Document(Base):
    __tablename__ = 'documents'
    id = Column(String, primary_key=True, default=uid)
    kind = Column(String, nullable=False)
    title = Column(String, nullable=False)
    scope = Column(String, nullable=False)
    agent_id = Column(String, ForeignKey('agents.id'))
    project_id = Column(String, ForeignKey('projects.id'))
    head_version = Column(Integer, nullable=False, default=0)
    sequence = Column(Integer, nullable=False, default=0)
    archived = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=now)


class DocumentVersion(Base):
    __tablename__ = 'document_versions'
    id = Column(String, primary_key=True, default=uid)
    document_id = Column(String, ForeignKey('documents.id', ondelete='CASCADE'), nullable=False)
    version = Column(Integer, nullable=False)
    base_version = Column(Integer, nullable=False)
    content = Column(Text, nullable=False)
    reason = Column(Text, nullable=False)
    source = Column(Text, nullable=False)
    status = Column(String, nullable=False, default='proposed')
    author_id = Column(String, ForeignKey('users.id'), nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=now)
    approved_at = Column(DateTime(timezone=True))
    __table_args__ = (UniqueConstraint('document_id', 'version'),)


class Knowledge(Base):
    __tablename__ = 'knowledge'
    id = Column(String, primary_key=True, default=uid)
    scope = Column(String, nullable=False)
    agent_id = Column(String, ForeignKey('agents.id'))
    project_id = Column(String, ForeignKey('projects.id'))
    content = Column(Text, nullable=False)
    source = Column(Text, nullable=False)
    kind = Column(String, nullable=False, default='knowledge')
    status = Column(String, nullable=False, default='proposed')
    verified_at = Column(DateTime(timezone=True))
    expires_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), nullable=False, default=now)
    author_id = Column(String, ForeignKey('users.id'), nullable=False)
    supersedes_id = Column(String, ForeignKey('knowledge.id', ondelete='SET NULL'))
    revision = Column(Integer, nullable=False, default=1)
    topic_key = Column(String)


class Conversation(Base):
    __tablename__ = 'conversations'
    id = Column(String, primary_key=True, default=uid)
    agent_id = Column(String, ForeignKey('agents.id'), nullable=False)
    project_id = Column(String, ForeignKey('projects.id'))
    user_id = Column(String, ForeignKey('users.id'), nullable=False)
    title = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=now)


class Message(Base):
    __tablename__ = 'messages'
    id = Column(String, primary_key=True, default=uid)
    conversation_id = Column(String, ForeignKey('conversations.id', ondelete='CASCADE'), nullable=False)
    role = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    sources = Column(JSONB, nullable=False, default=list)
    created_at = Column(DateTime(timezone=True), nullable=False, default=now)


class Task(Base):
    __tablename__ = 'tasks'
    id = Column(String, primary_key=True, default=uid)
    project_id = Column(String, ForeignKey('projects.id'), nullable=False)
    parent_id = Column(String, ForeignKey('tasks.id'))
    agent_id = Column(String, ForeignKey('agents.id'), nullable=False)
    user_id = Column(String, ForeignKey('users.id'), nullable=False)
    requested_agent_id = Column(String, ForeignKey('agents.id'))
    interval_hours = Column(Integer)
    next_run_at = Column(DateTime(timezone=True))
    schedule_id = Column(String, ForeignKey('tasks.id'))
    objective = Column(Text, nullable=False)
    route_reason = Column(Text)
    status = Column(String, nullable=False, default='pending')
    result = Column(Text)
    sources = Column(JSONB, nullable=False, default=list)
    origin = Column(String, nullable=False, default='web')
    idempotency_key = Column(String, nullable=False, unique=True)
    attempts = Column(Integer, nullable=False, default=0)
    lease_id = Column(String)
    lease_until = Column(DateTime(timezone=True))
    decision_id = Column(String, ForeignKey('documents.id'))
    created_at = Column(DateTime(timezone=True), nullable=False, default=now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=now)


class AuditEvent(Base):
    __tablename__ = 'audit_events'
    id = Column(Integer, primary_key=True, autoincrement=True)
    actor = Column(String, nullable=False)
    action = Column(String, nullable=False)
    resource = Column(String, nullable=False)
    project_id = Column(String, ForeignKey('projects.id'))
    agent_id = Column(String, ForeignKey('agents.id'))
    correlation_id = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=now)

