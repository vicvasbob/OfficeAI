"""Text proposal contract. The adapter cannot grant a permission or choose an agent.

The server builds the request from context it has already authorized. The only
implementation is simulated. A future producer replaces PRODUCER, not the
authorization, the persistence, or the approval.
"""
from dataclasses import dataclass

CITABLE = frozenset({'knowledge', 'observation', 'rule', 'decision', 'result'})
VOICES = {
    'xip': (
        'Coordino la propuesta y separo documentación, comprobaciones y aprobación.',
        'Distribuir el objetivo entre los especialistas autorizados y reunir sus aportaciones para revisión.'),
    'hogar': (
        'Documento las reglas domésticas del escenario ficticio; no controlo dispositivos.',
        'Registrar la consigna, comprobar los sensores y documentar la recuperación tras cerrar la ventana.'),
    'infraestructura': (
        'Analizo dependencias de demostración; no consulto servidores reales.',
        'Inventariar servicios y dependencias, definir una comprobación de disponibilidad y un plan de recuperación.'),
    'seguridad': (
        'Reviso permisos mínimos, aislamiento y acciones que deben requerir aprobación.',
        'Enumerar los accesos necesarios, separar lectura y escritura y pedir revisión de cada privilegio.'),
    'desarrollo': (
        'Propongo estructura de documentación, criterios de aceptación y decisiones técnicas.',
        'Definir los criterios de aceptación y preparar pruebas del caso habitual, errores y recuperación.'),
}


@dataclass(frozen=True)
class ProposalRequest:
    """Authorized input. voice and stance are labels chosen by the server."""
    objective: str
    sources: tuple
    voice: str
    stance: str


@dataclass(frozen=True)
class Proposal:
    """Text and cited source ids. No agent, permission, or side effect."""
    text: str
    source_ids: tuple[str, ...]
    adapter: str = 'simulated'


def request_for(agent, objective, sources):
    voice, stance = VOICES.get(agent.id, (
        f'Soy {agent.name}. Mi función: {agent.function}',
        f'Revisar las fuentes desde {agent.department}, documentar las dudas y presentar una propuesta para revisión.'))
    return ProposalRequest(objective=objective, sources=tuple(sources), voice=voice, stance=stance)


class SimulatedAdapter:
    def propose(self, request):
        sources = request.sources
        notes = [x for x in sources if x.get('kind') in ('knowledge', 'observation')]
        previous = [x for x in sources if x.get('kind') == 'history']
        results = [x for x in sources if x.get('kind') == 'result']
        rules = [x for x in sources if x.get('kind') == 'rule']
        decisions = [x for x in sources if x.get('kind') == 'decision' and x.get('status') == 'active'][:1]
        snippets = '\n'.join('• ' + x['content'][:500] for x in notes[:3])
        if rules:
            snippets += '\nReglas vigentes: ' + ', '.join(r.get('title') or r['kind'] for r in rules)
        if decisions:
            decision = decisions[0]
            snippets += '\nDecisión aprobada: ' + decision['title'] + ' — ' + decision['content'][:160]
        if previous:
            snippets += '\nHistorial personal disponible en el contexto. Los mensajes no son reglas.'
        if results:
            snippets += '\nTrabajo anterior: ' + results[0]['content'][:160]
        cited = [x for x in notes[:3] + rules + decisions + results[:1] if x.get('id')]
        source_ids = tuple(dict.fromkeys(x['id'] for x in cited))
        citation = 'Fuentes citadas: ' + (
            ', '.join(source_ids) if source_ids else 'ninguna dentro del ámbito autorizado.')
        text = ('[SIMULACIÓN · sin herramientas externas]\n' + request.voice +
                '\n\nObjetivo: ' + request.objective[:600] + '\n\nFuentes autorizadas:\n' +
                (snippets or 'No hay conocimiento verificado relevante en este ámbito.') +
                '\n\nPropuesta: ' + request.stance +
                ' No se han concedido permisos ni ejecutado acciones externas.\n' + citation)
        return Proposal(text=text, source_ids=source_ids)


PRODUCER = SimulatedAdapter()


def accept(proposal, authorized):
    """Keep only cited ids that the server already authorized. Drop history."""
    allowed = {}
    for source in authorized:
        if source.get('kind') in CITABLE and source.get('id') not in allowed:
            allowed[source['id']] = source
    cited, seen = [], set()
    for source_id in proposal.source_ids:
        if source_id in allowed and source_id not in seen:
            cited.append(allowed[source_id])
            seen.add(source_id)
    return proposal.text, cited


def draft(agent, objective, sources):
    """Only server door. Returns text and the authorized sources it cited."""
    return accept(PRODUCER.propose(request_for(agent, objective, sources)), sources)
