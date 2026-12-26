from concurrent.futures import ThreadPoolExecutor

from test_office import agent_client


URL = '/api/projects/oficina-demo/rooms/0/layout'
SEATS = ['hogar', 'infraestructura', 'seguridad', 'desarrollo']
PRINT = dict(kind='print', x=6, y=1, rotation=90)
RUG = dict(kind='rug', x=10, y=9, rotation=180)
LAYOUT = dict(expected_version=0, theme='modern', seats=SEATS[::-1], items=[PRINT, RUG])


def test_layout_permissions_and_isolation(owner):
    with agent_client('hogar') as member:
        assert member.put(URL, json=LAYOUT).status_code == 403
        assert owner.put(URL, json=LAYOUT).status_code == 200
        assert member.get(URL).json() == dict(version=1, theme='modern', seats=['hogar'], items=[PRINT, RUG])
        project = owner.post('/api/projects', json=dict(
            name='Otro proyecto', summary='Solo coordinación', agents=['xip'])).json()
        other = URL.replace('oficina-demo', project['id'])
        assert member.get(other).status_code == 403
        assert owner.get(other).json() == dict(version=0, theme='warm', seats=[], items=[])
        assert owner.put(other, json=LAYOUT).status_code == 422
        assert owner.put(other, json={**LAYOUT, 'seats': []}).status_code == 200
        assert owner.get(other).json()['seats'] == []
        assert owner.get(other.replace('/0/', '/1/')).status_code == 404


def test_layout_disjoint_members_and_revocation(owner):
    def create(name, agents):
        project = owner.post('/api/projects', json=dict(
            name=name, summary='Equipo parcial', agents=agents)).json()
        return URL.replace('oficina-demo', project['id'])

    left = create('Equipo uno', ['seguridad', 'xip', 'hogar'])
    right = create('Equipo dos', ['desarrollo', 'infraestructura'])
    assert owner.get(left).json()['seats'] == ['hogar', 'seguridad']
    assert owner.get(right).json()['seats'] == ['infraestructura', 'desarrollo']
    body = {**LAYOUT, 'seats': ['seguridad', 'hogar']}
    assert owner.put(right, json=body).status_code == 422
    assert owner.put(left, json=body).status_code == 200
    assert owner.get(left).json()['seats'] == body['seats']
    assert owner.get(right).json()['version'] == 0
    with agent_client('hogar') as member:
        assert member.get(left).json()['seats'] == ['hogar']
        assert member.get(right).status_code == 403
        assert owner.put(left.split('/rooms/')[0]+'/members', json=dict(
            name='Equipo uno', summary='Cambio de equipo', agents=['seguridad','desarrollo'])).status_code == 200
        assert member.get(left).status_code == 403
    assert owner.get(left).json()['seats'] == ['seguridad', 'desarrollo']
    assert owner.put(left, json={**body, 'expected_version': 1}).status_code == 422


def test_layout_version_race(owner):
    for version in (0, 1):
        body = {**LAYOUT, 'expected_version': version}
        with ThreadPoolExecutor(2) as pool:
            results = list(pool.map(lambda _: owner.put(URL, json=body).status_code, range(2)))
        assert sorted(results) == [200, 409]
        assert owner.get(URL).json()['version'] == version + 1


def test_layout_invalid_changes_are_atomic(owner):
    assert owner.get(URL.replace('/0/', '/1/')).status_code == 404
    for change in [
        dict(seats=['xip', *SEATS[1:]]), dict(seats=SEATS[:-1]), dict(seats=['hogar'] * 4),
        dict(theme='invalid'), dict(items=[PRINT, PRINT]), dict(items=[{**PRINT, 'kind': 'desk'}]),
        dict(items=[{**PRINT, 'rotation': 23}]), dict(items=[{**PRINT, 'x': 30}]),
        dict(items=[{**PRINT, 'y': 8}]), dict(items=[{**PRINT, 'kind': 'rug'}]),
        dict(items=[{**PRINT, 'label': 'texto'}]), dict(expected_version=False),
    ]:
        assert owner.put(URL, json={**LAYOUT, **change}).status_code == 422
    assert owner.get(URL).json()['version'] == 0


def test_layout_partial_room_growth(owner):
    second = URL.replace('/0/', '/1/')
    ids = []
    for name in ['Viajes', 'Compras', 'Agenda']:
        ids.append(owner.post('/api/agents', json=dict(
            name=name, function='Organizar planes', project_id='oficina-demo')).json()['id'])
        if len(ids) == 2:
            assert owner.put(second, json={**LAYOUT, 'seats': ids[::-1]}).status_code == 200
    assert owner.get(second).json()['seats'] == [ids[1], ids[0], ids[2]]
    with agent_client(ids[1]) as member:
        assert member.get(URL).json()['seats'] == [ids[1]]
        assert member.get(second).status_code == 404
    assert owner.put(second, json={**LAYOUT, 'expected_version': 1}).status_code == 422
    assert owner.get(URL).json()['version'] == 0
