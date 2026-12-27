"""Development-only restart/crash/backup/restore acceptance test.

Touches ONLY Compose project oficina-ia-dev and an isolated restore database
inside its own PostgreSQL container. Never deletes the development volume or
an existing database. Secrets are neither printed nor passed as CLI values.
"""
import datetime
import hashlib
import http.cookiejar
import json
import os
import pathlib
import subprocess
import time
import urllib.request
import uuid

ROOT=pathlib.Path(__file__).resolve().parents[1]
VALUES=dict(line.split('=',1) for line in (ROOT/'.env').read_text().splitlines() if line and not line.startswith('#'))
BASE='http://127.0.0.1:'+VALUES.get('OFFICE_PORT','38080')
HTTP=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
checks=[]


def command(*args,input=None):
    result=subprocess.run(['docker','compose',*args],cwd=ROOT,input=input,capture_output=True,check=True)
    return result.stdout


def request(path,data=None):
    req=urllib.request.Request(BASE+'/api'+path,
        data=json.dumps(data).encode() if data is not None else None,
        headers={'Content-Type':'application/json','X-Office-Request':'1'})
    with HTTP.open(req,timeout=10) as r:
        return json.load(r)


def until(predicate,seconds=50):
    deadline=time.monotonic()+seconds
    while time.monotonic()<deadline:
        try:
            value=predicate()
            if value:return value
        except Exception:
            pass
        time.sleep(1)
    raise AssertionError('Development acceptance condition timed out')


def passed(name):
    checks.append(name);print('PASS',name,flush=True)


def verify_existing(baseline,latest):
    for collection in ['documents','versions','knowledge','projects','tasks']:
        current={row['id']:row for row in latest[collection]}
        assert all(current.get(row['id'])==row for row in baseline[collection]),collection


def fingerprints(database):
    assert database=='oficina' or database.startswith('oficina_restore_')
    program='''import json,sys,hashlib
from sqlalchemy import create_engine
from app.db import engine
e=create_engine(engine.url.set(database=sys.argv[1]))
tables=['agents','projects','memberships','documents','document_versions','knowledge','tasks','conversations','messages','audit_events','schema_migrations','room_layouts']
out={}
with e.connect() as c:
 for table in tables:
  rows=c.exec_driver_sql('SELECT row_to_json(t)::text FROM '+table+' t ORDER BY row_to_json(t)::text').scalars().all()
  out[table]={'rows':len(rows),'sha256':hashlib.sha256('\\n'.join(rows).encode()).hexdigest()}
print(json.dumps(out))
'''
    return json.loads(command('exec','-T','api','python','-c',program,database))


def main():
    request('/auth/login',{'username':VALUES['ADMIN_USERNAME'],'password':VALUES['ADMIN_PASSWORD']})
    initial=request('/export')
    assert any(d['head_version']>=2 for d in initial['documents']), 'Run browser rule correction checks first'
    assert any(t['status']=='completed' and not t['parent_id'] for t in initial['tasks']), 'Run browser collaboration first'
    assert not [t for t in initial['tasks'] if t['status'] in ['pending','in_progress']], 'Finish local demo tasks first'
    command('stop','worker')
    created=None
    try:
        key='restart-'+str(uuid.uuid4())
        req=urllib.request.Request(BASE+'/api/tasks',data=json.dumps({'project_id':'oficina-demo','objective':'DEMO: verificar recuperación de colaboración tras reinicio'}).encode(),headers={'Content-Type':'application/json','X-Office-Request':'1','Idempotency-Key':key})
        with HTTP.open(req) as response:created=json.load(response)
        program='''import json
from app.worker import claim_one
root=claim_one(); child=claim_one()
print(json.dumps({'root':root,'child':child}))
'''
        claims=json.loads(command('exec','-T','api','python','-c',program))
        assert claims['root'][1]==created['id'] and claims['child'][0]=='specialist'
        saved=request('/export')
        command('restart','db')
        until(lambda:subprocess.run(['docker','compose','exec','-T','db','pg_isready','-U','oficina','-d','oficina'],cwd=ROOT,capture_output=True).returncode==0)
        command('restart','api')
        until(lambda:request('/health').get('ok'))
        # Reuse the pre-restart HttpOnly cookie: session persisted in PostgreSQL.
        after=request('/export')
        verify_existing(saved,after)
        passed('API + PostgreSQL restart preserves approved rules, history, decisions, tasks and authenticated session')
        conversation=request('/conversations',{'agent_id':'hogar','project_id':'oficina-demo','title':'DEMO: contexto recuperado tras reinicio'})
        answer=request('/conversations/'+conversation['id']+'/messages',{'content':'calefacción'})
        messages=request('/conversations/'+conversation['id']+'/messages')
        saved_answer=next(m for m in messages if m['id']==answer['message']['id'])
        sources=saved_answer['sources']
        previous_decisions={d['id'] for d in initial['documents'] if d['kind']=='decision' and d['head_version']>0}
        assert any(s.get('document_id') in previous_decisions for s in sources)
        assert any(s['kind']=='rule' and s.get('version',0)>=2 for s in sources)
        passed('A new conversation after restart persists citations to an approved decision and the corrected rule')
        command('start','worker')
        def ready():
            rows=request('/tasks')
            root=next(t for t in rows if t['id']==created['id'])
            return (root,rows) if root['status']=='in_review' else None
        root,rows=until(ready,seconds=50)
        children=[t for t in rows if t['parent_id']==created['id']]
        expected={m['agent_id'] for m in initial['memberships']
                  if m['project_id']=='oficina-demo' and m['can_propose'] and m['agent_id']!='xip'}
        assert {t['agent_id'] for t in children}==expected and len(children)==len(expected)
        assert all(t['status']=='completed' for t in children)
        recovered=next(t for t in children if t['id']==claims['child'][1])
        assert recovered['attempts']==2
        assert any(s.get('document_id') in previous_decisions for s in recovered['sources'])
        decision=[d for d in request('/documents?kind=decision') if d['id']==root['decision_id']]
        assert len(decision)==1 and len(decision[0]['versions'])==1
        events=request('/events')
        assert len([e for e in events if e['resource']==recovered['id'] and e['action']=='task.completed'])==1
        passed('Interrupted specialist lease resumes after restart with one result, one decision and no duplicated completion')
        assert request('/tasks/'+root['id']+'/approve',{})['status']=='completed'
        verify_existing(initial,request('/export'))
        passed('A fresh post-restart request retrieves the previous approved rule correction and completed collaboration')
    finally:
        command('start','worker')

    stamp=datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    backups=ROOT/'backups';backups.mkdir(exist_ok=True,mode=0o700)
    archive=backups/('oficina-'+stamp+'.dump')
    dump=command('exec','-T','db','pg_dump','-U','oficina','-d','oficina','--format=custom','--no-owner','--no-acl')
    fd=os.open(archive,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
    with os.fdopen(fd,'wb') as f:f.write(dump)
    assert dump.startswith(b'PGDMP')
    target='oficina_restore_'+stamp.lower()
    before=fingerprints('oficina')
    command('exec','-T','db','createdb','-U','oficina',target)
    command('exec','-T','db','pg_restore','-U','oficina','--dbname='+target,'--exit-on-error','--no-owner','--no-acl',input=dump)
    restored=fingerprints(target)
    assert restored==before
    passed(f'Fresh restore database matches {len(before)} table fingerprints, including conversations and room layouts')
    summary={'checked_at':stamp,'checks':checks,'backup_file':str(archive.relative_to(ROOT)),
             'backup_bytes':len(dump),'backup_sha256':hashlib.sha256(dump).hexdigest(),
             'restore_database':target,'table_fingerprints':before,
             'production_services_modified':False}
    (ROOT/'artifacts').mkdir(exist_ok=True)
    (ROOT/'artifacts/recovery-results.json').write_text(json.dumps(summary,indent=2)+'\n')
    print('RECOVERY_ACCEPTANCE_COMPLETE',len(checks),'checks',flush=True)


if __name__=='__main__':main()
