"""Check this local app's source/logs/exposure without printing secret values."""
import json
import pathlib
import subprocess

root=pathlib.Path(__file__).resolve().parents[1]
values=dict(line.split('=',1) for line in (root/'.env').read_text().splitlines() if line and not line.startswith('#'))
secret_values=[v.encode() for k,v in values.items() if 'PASSWORD' in k and len(v)>12]
excluded={'.git','node_modules','.pytest_cache','__pycache__','artifacts','backups','dist'}
paths=[p for p in root.rglob('*') if p.is_file() and not any(x in excluded for x in p.relative_to(root).parts)
       and p.name!='.env' and not p.name.endswith('.tsbuildinfo')]
leaks=[]
for path in paths:
    raw=path.read_bytes()
    if any(secret in raw for secret in secret_values):leaks.append(str(path.relative_to(root)))
logs=subprocess.check_output(['docker','compose','logs','--no-color','api','worker','web'],cwd=root)
assert not any(secret in logs for secret in secret_values),'Credential value found in local application logs'
assert not leaks, 'Credential value found in source: '+','.join(leaks)
containers=json.loads(subprocess.check_output(['docker','inspect',*[f'oficina-ia-dev-{s}-1' for s in ['db','api','worker','web']]]))
exposure=[]
for container in containers:
    service=container['Config']['Labels']['com.docker.compose.service']
    ports=container['NetworkSettings']['Ports']
    mounts=container.get('Mounts',[])
    assert not any('docker.sock' in x.get('Source','') for x in mounts)
    assert not container['HostConfig']['Privileged']
    if service=='web':
        assert ports.get('80/tcp')==[{'HostIp':'127.0.0.1','HostPort':values.get('OFFICE_PORT','38080')}]
    else:
        assert not any(v for v in ports.values())
    assert all(n.startswith('oficina-ia-dev_') for n in container['NetworkSettings']['Networks'])
    exposure.append({'service':service,'running':container['State']['Running'],
                     'public_ports':False,'loopback_only':service=='web',
                     'docker_socket':False,'privileged':False})
assert all(x['running'] for x in exposure)
report={'source_files_scanned':len(paths),'current_credential_values_in_source':False,
        'current_credential_values_in_application_logs':False,'services':exposure,
        'scope':'Local MVP check, not a penetration test or production security certification'}
(root/'artifacts').mkdir(exist_ok=True)
(root/'artifacts/delivery-checks.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
