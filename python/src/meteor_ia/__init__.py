"""SDK oficial de Python para la API de Meteor — infraestructura agéntica como servicio.

Uso::

    from meteor_ia import Met

    met = Met(os.environ["MET_API_KEY"], workspace_id=7)
    run = met.runs.create("Resume los leads de hoy", met="ventas")
    print(run["output"])

    for event, data in met.runs.stream("Hola"):
        print(event, data)

Server-side only: la API key es secreta, nunca la expongas en el browser.
"""
from __future__ import annotations

from typing import Optional

from ._client import (
    DEFAULT_BASE_URL,
    DEFAULT_PARTNER_BASE_URL,
    VERSION,
    MetClient,
    _SIN_ELEGIR,
)
from .errors import (
    MetAgentError,
    MetApiError,
    MetAuthError,
    MetError,
    MetInvalidRequestError,
    MetRateLimitError,
    MetWaitTimeoutError,
    QUOTA_ERROR_CODES,
    is_quota_error_code,
)
from .partner import PartnerNamespace
from .resources import (
    AgendaResource,
    AgentGroupsResource,
    AiFieldsResource,
    VideosResource,
    StudioResource,
    ApprovalsResource,
    GroupsResource,
    RoutinesResource,
    AgentsResource,
    AssetsResource,
    AutomationsResource,
    BillingResource,
    BroadcastsResource,
    BusinessResource,
    AudioResource,
    PauseResource,
    SupportResource,
    ChannelsResource,
    CollectionsResource,
    ConversionsResource,
    CustomConnectorsResource,
    SitesResource,
    WorkspacesResource,
    ContactsResource,
    ContactTagsResource,
    ConversationsResource,
    EventsResource,
    FilesResource,
    FlowsResource,
    FoldersResource,
    FunctionsResource,
    ImagesResource,
    IntegrationsResource,
    Identity,
    IdentityApiKey,
    ItemsResource,
    LeadAdsResource,
    MeResource,
    PlanLimitAddon,
    PlanLimitResource,
    PlanLimits,
    PlanLimitsPlan,
    RemindersResource,
    RUN_CREATE_TIMEOUT,
    RunsResource,
    SkillsResource,
    SlugsResource,
    SnapshotsResource,
    TasksResource,
    TeamResource,
    VariablesResource,
    WebhooksResource,
    WebWidgetResource,
)
from .webhooks import (
    MetSignatureVerificationError,
    construct_event,
    verify_webhook_signature,
)

__version__ = VERSION

__all__ = [
    "Met",
    "MetClient",
    "MetError",
    "MetAuthError",
    "MetInvalidRequestError",
    "MetRateLimitError",
    "MetWaitTimeoutError",
    "MetAgentError",
    "MetApiError",
    "QUOTA_ERROR_CODES",
    "is_quota_error_code",
    "RUN_CREATE_TIMEOUT",
    "MetSignatureVerificationError",
    "Identity",
    "IdentityApiKey",
    "PlanLimits",
    "PlanLimitsPlan",
    "PlanLimitResource",
    "PlanLimitAddon",
    "construct_event",
    "verify_webhook_signature",
    "__version__",
]


class Met:
    """Cliente del SDK de Meteor."""

    def __init__(
        self,
        api_key: str,
        *,
        base_url: Optional[str] = None,
        partner_base_url: Optional[str] = None,
        max_retries: int = 2,
        timeout: Optional[float] = _SIN_ELEGIR,
        workspace_id: Optional[int] = None,
    ):
        self.client = MetClient(
            api_key,
            base_url=base_url,
            max_retries=max_retries,
            timeout=timeout,
            workspace_id=workspace_id,
        )
        self.runs = RunsResource(self.client)
        self.conversions = ConversionsResource(self.client)
        self.sites = SitesResource(self.client)
        self.workspaces = WorkspacesResource(self.client)
        self.agents = AgentsResource(self.client)
        self.agent_groups = AgentGroupsResource(self.client)
        self.functions = FunctionsResource(self.client)
        self.flows = FlowsResource(self.client)
        self.contacts = ContactsResource(self.client)
        self.contact_tags = ContactTagsResource(self.client)
        self.events = EventsResource(self.client)
        self.tasks = TasksResource(self.client)
        self.collections = CollectionsResource(self.client)
        self.items = ItemsResource(self.client)
        self.files = FilesResource(self.client)
        self.folders = FoldersResource(self.client)
        self.reminders = RemindersResource(self.client)
        self.slugs = SlugsResource(self.client)
        self.assets = AssetsResource(self.client)
        self.variables = VariablesResource(self.client)
        self.business = BusinessResource(self.client)
        self.images = ImagesResource(self.client)
        #: Notas de voz con la voz de un Met; debita Energía (scope ``audio:generate``).
        self.audio = AudioResource(self.client)
        #: Tickets de soporte con el equipo de Meteor (``support:read`` / ``support:write``).
        self.support = SupportResource(self.client)
        #: La pausa de toda la cuenta: el Met o los envíos (scope ``pause:manage``).
        self.pause = PauseResource(self.client)
        self.snapshots = SnapshotsResource(self.client)
        self.channels = ChannelsResource(self.client)
        self.conversations = ConversationsResource(self.client)
        self.broadcasts = BroadcastsResource(self.client)
        self.automations = AutomationsResource(self.client)
        self.skills = SkillsResource(self.client)
        #: Agenda: servicios agendables, huecos libres y citas de tus contactos
        #: (scopes ``agenda:read`` / ``agenda:write``).
        self.agenda = AgendaResource(self.client)
        #: Las acciones que un Met dejó esperando la aprobación de una persona
        #: (scope ``approvals:read``). Solo lectura: aprobar o rechazar se hace en Met.
        self.approvals = ApprovalsResource(self.client)
        #: Las rutinas disponibles en el negocio, con sus pasos y caminos (scope
        #: ``routines:read``). Solo lectura: empezarlas es en Met.
        self.routines = RoutinesResource(self.client)
        #: Los grupos de personas y Mets de la persona, con sus miembros (scope
        #: ``groups:read``). Solo lectura.
        self.groups = GroupsResource(self.client)
        #: El widget de chat web: apariencia, bienvenida, Met y dominios
        #: (scopes ``channels:read`` / ``channels:write``).
        self.web_widget = WebWidgetResource(self.client)
        #: Formularios de Meta (Lead Ads) conectados, en lectura; los leads llegan
        #: por ``lead.received`` (scope ``contacts:read``).
        self.lead_ads = LeadAdsResource(self.client)
        #: Campo IA: llenar una celda o una columna con IA; cobra Energía
        #: (scope ``items:generate``).
        self.ai_fields = AiFieldsResource(self.client)
        #: Videos animados de plantilla; cobra Energía por segundo entregado
        #: (scope ``images:generate``).
        self.videos = VideosResource(self.client)
        #: Meteor Studio: recetas y estilos de autor (scopes ``agents:read`` / ``agents:write``),
        #: los proyectos de Clip (``files:read`` / ``files:write``) y la voz con tiempos
        #: (``audio:generate``, la única que debita Energía).
        self.studio = StudioResource(self.client)
        #: Las personas del workspace: id, nombre, correo, rol y si está activa
        #: (scope ``members:read``).
        self.team = TeamResource(self.client)
        #: Introspección de la key: con qué identidad entras (``GET /me``). Es de
        #: dónde sale el workspace real cuando no quieres depender de lo que
        #: configuraste localmente.
        self.me = MeResource(self.client)
        self.billing = BillingResource(self.client)
        self.integrations = IntegrationsResource(self.client)
        #: Conectores propios: el servidor MCP de tu negocio por su URL, con sus
        #: acciones (``integrations:read`` / ``integrations:manage``). Los de Conexiones.
        self.custom_connectors = CustomConnectorsResource(self.client)
        self.webhooks = WebhooksResource(self.client)
        #: API propia de Partners (§3.14). Solo funciona con keys de partner.
        self.partner = PartnerNamespace(
            api_key,
            partner_base_url=partner_base_url,
            max_retries=max_retries,
            timeout=timeout,
            workspace_id=workspace_id,
        )

    def construct_event(self, payload, signature, secret, tolerance_sec: int = 300):
        """Verifica y parsea un evento saliente (webhook). Ver ``meteor_ia.construct_event``."""
        return construct_event(payload, signature, secret, tolerance_sec)
