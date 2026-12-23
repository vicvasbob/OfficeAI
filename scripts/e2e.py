"""Run the browser checks in the available isolated Playwright image.

Credentials are passed via the process environment, never command arguments.
Only this development application's localhost URL is opened by the tests.
"""
import os
import pathlib
import subprocess

root=pathlib.Path(__file__).resolve().parents[1]
values=dict(line.split('=',1) for line in (root/'.env').read_text().splitlines() if line and not line.startswith('#'))
env=dict(os.environ,OFFICE_E2E_PASSWORD=values['ADMIN_PASSWORD'],OFFICE_E2E_USERNAME=values['ADMIN_USERNAME'])
(root/'artifacts').mkdir(exist_ok=True)
subprocess.run(['docker','run','--rm','--network','host','--ipc','host',
    '-e','OFFICE_E2E_PASSWORD','-e','OFFICE_E2E_USERNAME',
    '-v',str(root/'frontend')+':/work:ro','-v',str(root/'artifacts')+':/artifacts',
    '-w','/work','mcr.microsoft.com/playwright:v1.61.1-noble',
    'node','e2e.mjs'],env=env,check=True)
