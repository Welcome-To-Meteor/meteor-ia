import { MetClient, type MetClientOptions } from './core/client.js';
import { RunsResource } from './resources/runs.js';
import { ApprovalsResource } from './resources/approvals.js';
import { GroupsResource } from './resources/groups.js';
import { RoutinesResource } from './resources/routines.js';
import { AgentsResource } from './resources/agents.js';
import { FunctionsResource } from './resources/functions.js';
import { FlowsResource } from './resources/flows.js';
import { IntegrationsResource } from './resources/integrations.js';
import { ContactsResource } from './resources/contacts.js';
import { EventsResource } from './resources/events.js';
import { WebhooksResource } from './resources/webhooks.js';
import { BillingResource } from './resources/billing.js';
import { TasksResource } from './resources/tasks.js';
import { CollectionsResource } from './resources/collections.js';
import { ItemsResource } from './resources/items.js';
import { FilesResource } from './resources/files.js';
import { FoldersResource } from './resources/folders.js';
import { RemindersResource } from './resources/reminders.js';
import { SlugsResource } from './resources/slugs.js';
import { AssetsResource } from './resources/assets.js';
import { AgentGroupsResource } from './resources/agent-groups.js';
import { ContactTagsResource } from './resources/contact-tags.js';
import { SnapshotsResource } from './resources/snapshots.js';
import { ConversionsResource } from './resources/conversions.js';
import { SitesResource } from './resources/sites.js';
import { CustomConnectorsResource } from './resources/custom-connectors.js';
import { AgendaResource } from './resources/agenda.js';
import { WebWidgetResource } from './resources/web-widget.js';
import { LeadAdsResource } from './resources/lead-ads.js';
import { AiFieldsResource } from './resources/ai-fields.js';
import { VideosResource } from './resources/videos.js';
import { StudioResource } from './resources/studio.js';
import { WorkspacesResource } from './resources/workspaces.js';
import { ToolsResource } from './resources/tools.js';
import { VariablesResource } from './resources/variables.js';
import { BusinessResource } from './resources/business.js';
import { SupportResource } from './resources/support.js';
import { PauseResource } from './resources/pause.js';
import { AudioResource } from './resources/audio.js';
import { ImagesResource } from './resources/images.js';
import { ChannelsResource } from './resources/channels.js';
import { ConversationsResource } from './resources/conversations.js';
import { BroadcastsResource } from './resources/broadcasts.js';
import { AutomationsResource } from './resources/automations.js';
import { SkillsResource } from './resources/skills.js';
import { TeamResource } from './resources/team.js';
import { MeResource } from './resources/identity.js';
import { PartnerNamespace } from './resources/partner/index.js';

export * from './core/errors.js';
export { MetWaitTimeoutError, DEFAULT_WAIT_TIMEOUT_MS, type WaitOptions } from './core/wait.js';
export { RUN_TERMINAL_STATUSES, RUN_CREATE_TIMEOUT_MS } from './resources/runs.js';
export type { Approval, ApprovalStatus, ApprovalListParams } from './resources/approvals.js';
export type { Group, GroupListParams, GroupMessage, GroupMessageListParams } from './resources/groups.js';
export type { Routine, RoutineRun } from './resources/routines.js';
export type { ExecutionsQuery, ConsumptionBy } from './resources/billing.js';
export { FLOW_RUN_TERMINAL_STATUSES } from './resources/flows.js';
export { AI_FIELD_RUN_TERMINAL_STATUSES } from './resources/ai-fields.js';
export { VIDEO_RENDER_TERMINAL_STATUSES } from './resources/videos.js';
export type { LeadFormPage } from './resources/lead-ads.js';
export type { CustomConnector, CustomConnectorTemplate } from './resources/custom-connectors.js';
export type { MetClientOptions } from './core/client.js';
export type {
  PartnerAccountRef,
  PartnerBalanceRecharge,
  PartnerEnergyAccount,
  PartnerEnergyAccountDetail,
  PartnerEnergyAssignment,
  PartnerEnergyBalance,
  PartnerEnergyMovement,
  PartnerExecutionCharge,
  PartnerEnergyPage,
  PartnerEnergyPeriod,
  PartnerEnergyReturn,
} from './resources/partner/energy.js';
export type {
  PartnerWebhookDelivery,
  PartnerWebhookEndpoint,
  PartnerWebhookEndpointCreated,
  PartnerWebhookEvent,
  PartnerWebhookEventType,
} from './resources/partner/webhook-endpoints.js';
export * from './resources/types.js';
export { constructEvent, verifyWebhookSignature, MetSignatureVerificationError, type MetWebhookEvent } from './core/webhooks-verify.js';
export type { MetToolArguments, MetToolCall } from './resources/tools.js';
export { VERSION } from './version.js';
export { OAuth } from './resources/oauth.js';
export type {
  AgendaAvailabilityRule,
  AgendaBookingStatus,
  AgendaEventTypeFields,
  AgendaModality,
  AgendaResourceFields,
  AgendaResourceKind,
  CreateAgendaBlockParams,
  CreateAgendaBookingParams,
  CreateAgendaOverrideParams,
  ListAgendaBookingsParams,
} from './resources/agenda.js';
export type {
  OAuthOptions,
  AuthorizeUrlParams,
  OAuthTokens,
  ExchangeCodeParams,
  RefreshTokenParams,
} from './resources/oauth.js';

/**
 * Cliente del SDK de Meteor.
 *
 * ```ts
 * import Met from '@meteor.ia/sdk';
 * const met = new Met(process.env.MET_API_KEY!, { workspaceId: 7 });
 * const run = await met.runs.create({ met: 'ventas', input: 'Resume los leads de hoy' });
 * for await (const ev of met.runs.stream({ input: 'Hola' })) console.log(ev.type, ev.data);
 * ```
 *
 * Server-side only: la API key es secreta, nunca la expongas en el browser.
 */
export class Met {
  readonly client: MetClient;
  readonly runs: RunsResource;
  readonly agents: AgentsResource;
  /** Grupos de Mets: agrupan agentes y gestionan membresías de usuarios. */
  readonly agentGroups: AgentGroupsResource;
  /** Funciones IA: las herramientas que un Met puede llamar (§functions). */
  readonly functions: FunctionsResource;
  /** Meteor Flows: el lienzo que ejecuta la lógica de una Función IA. */
  readonly flows: FlowsResource;
  readonly integrations: IntegrationsResource;
  /**
   * Conectores propios: el servidor MCP de tu negocio, por su URL, con sus acciones
   * (scopes `integrations:read` / `integrations:manage`). Los mismos de Conexiones.
   */
  readonly customConnectors: CustomConnectorsResource;
  readonly contacts: ContactsResource;
  /** Definiciones de etiquetas de contacto del workspace (crear/renombrar/borrar). */
  readonly contactTags: ContactTagsResource;
  /** Feed de eventos del workspace en vivo (`met listen`) + historial. */
  readonly events: EventsResource;
  readonly webhooks: WebhooksResource;
  readonly billing: BillingResource;
  readonly tasks: TasksResource;
  readonly collections: CollectionsResource;
  readonly items: ItemsResource;
  /** Archivos adjuntos a los items de una colección (subir/adjuntar-por-URL/descargar). */
  readonly files: FilesResource;
  /** Carpetas que organizan colecciones (jerarquía, mover, reordenar, buscar). */
  readonly folders: FoldersResource;
  /** Recordatorios: envíos de plantilla WhatsApp agendados a un contacto. */
  readonly reminders: RemindersResource;
  /** Resolución de slugs/códigos a recursos + edición de slugs (URLs amigables). */
  readonly slugs: SlugsResource;
  /** Mediateca del workspace: assets sueltos + sus carpetas (`assets.folders`). */
  readonly assets: AssetsResource;
  readonly snapshots: SnapshotsResource;
  /** Variables del workspace + campos personalizados del CRM (y sus opciones). */
  readonly variables: VariablesResource;
  /** «Mi negocio»: la descripción y el prompt del negocio que leen todos los Mets. */
  readonly business: BusinessResource;
  /**
   * Generación y edición de imágenes y video. Debita energía al workspace y usa
   * la key live `met_live_` (scope `integrations:execute`).
   */
  readonly images: ImagesResource;
  /** Notas de voz con la voz de un Met; debita Energía (scope `audio:generate`). */
  readonly audio: AudioResource;
  /** Tickets de soporte con el equipo de Meteor (scopes `support:read` / `support:write`). */
  readonly support: SupportResource;
  /** La pausa de toda la cuenta: el Met o los envíos automáticos (scope `pause:manage`). */
  readonly pause: PauseResource;
  /** Helpers para endpoints HTTP que Meteor invoca como tools (§4.10, verificación HMAC). */
  readonly tools: ToolsResource;
  /** API propia de Partners (§3.14). Solo funciona con keys de partner. */
  readonly partner: PartnerNamespace;
  /** Canales de mensajería: envío saliente por WhatsApp (scope `channels:send`). */
  readonly channels: ChannelsResource;
  /** Lectura de conversaciones (la que un Run referencia por `conversation_id`). */
  readonly conversations: ConversationsResource;
  /** Difusiones: ejecutar un flujo sobre un segmento de contactos. */
  readonly broadcasts: BroadcastsResource;
  /** Disparadores "cuando pase X, hacé Y" (flujos/tareas por evento). */
  readonly automations: AutomationsResource;
  /** Skills: capacidades empaquetadas (tools/MCPs) activables y vinculables a un Met. */
  readonly skills: SkillsResource;
  /** Las personas del workspace: id, nombre, correo, rol y si está activa (scope `members:read`). */
  readonly team: TeamResource;
  /** Conversiones Meta (CAPI): reportar un hito que pasa por la compuerta (scope `conversions:write`). */
  readonly conversions: ConversionsResource;
  /** Sitios estáticos: publicar un sitio ya construido, con versiones y vuelta atrás (scopes `sites:write` / `sites:read`). */
  readonly sites: SitesResource;
  /** Agenda: servicios, recursos, horario, huecos libres y citas de tus contactos (scopes `agenda:read` / `agenda:write`). */
  readonly agenda: AgendaResource;
  /**
   * Las acciones que un Met dejó esperando la aprobación de una persona (scope
   * `approvals:read`). Solo lectura: aprobar o rechazar se hace en Met.
   */
  readonly approvals: ApprovalsResource;
  /**
   * Las rutinas disponibles en el negocio, con sus pasos y caminos (scope
   * `routines:read`). Solo lectura: empezarlas es en Met.
   */
  readonly routines: RoutinesResource;
  /**
   * Los grupos de personas y Mets de la persona, con sus miembros (scope
   * `groups:read`). Solo lectura.
   */
  readonly groups: GroupsResource;
  /** El widget de chat web: apariencia, bienvenida, Met y dominios (scopes `channels:read` / `channels:write`). */
  readonly webWidget: WebWidgetResource;
  /** Formularios de Meta (Lead Ads) conectados, en lectura; los leads llegan por `lead.received` (scope `contacts:read`). */
  readonly leadAds: LeadAdsResource;
  /** Campo IA: llenar una celda o una columna con IA, cobra Energía (scope `items:generate`). */
  readonly aiFields: AiFieldsResource;
  /** Videos animados de plantilla con la marca del negocio; cobra Energía por segundo entregado (scope `images:generate`). */
  readonly videos: VideosResource;
  /** Meteor Studio: recetas y estilos de autor (`agents:read` / `agents:write`), los proyectos de Clip (`files:read` / `files:write`) y la voz con tiempos (`audio:generate`, la única que debita Energía). */
  readonly studio: StudioResource;
  /**
   * Introspección de la key: con qué identidad entras (`GET /me`). Es de dónde
   * sale el workspace real cuando no quieres depender de lo que configuraste.
   */
  readonly me: MeResource;

  /** Crear cuentas de Met desde tu producto (scope `workspaces:provision`, solo llaves de partner). */
  readonly workspaces: WorkspacesResource;

  constructor(apiKey: string, options: MetClientOptions = {}) {
    this.client = new MetClient(apiKey, options);
    this.runs = new RunsResource(this.client);
    this.agents = new AgentsResource(this.client);
    this.agentGroups = new AgentGroupsResource(this.client);
    this.functions = new FunctionsResource(this.client);
    this.flows = new FlowsResource(this.client);
    this.integrations = new IntegrationsResource(this.client);
    this.customConnectors = new CustomConnectorsResource(this.client);
    this.contacts = new ContactsResource(this.client);
    this.contactTags = new ContactTagsResource(this.client);
    this.events = new EventsResource(this.client);
    this.webhooks = new WebhooksResource(this.client);
    this.billing = new BillingResource(this.client);
    this.tasks = new TasksResource(this.client);
    this.collections = new CollectionsResource(this.client);
    this.items = new ItemsResource(this.client);
    this.files = new FilesResource(this.client);
    this.folders = new FoldersResource(this.client);
    this.reminders = new RemindersResource(this.client);
    this.slugs = new SlugsResource(this.client);
    this.assets = new AssetsResource(this.client);
    this.snapshots = new SnapshotsResource(this.client);
    this.conversions = new ConversionsResource(this.client);
    this.sites = new SitesResource(this.client);
    this.agenda = new AgendaResource(this.client);
    this.approvals = new ApprovalsResource(this.client);
    this.routines = new RoutinesResource(this.client);
    this.groups = new GroupsResource(this.client);
    this.webWidget = new WebWidgetResource(this.client);
    this.leadAds = new LeadAdsResource(this.client);
    this.aiFields = new AiFieldsResource(this.client);
    this.videos = new VideosResource(this.client);
    this.studio = new StudioResource(this.client);
    this.workspaces = new WorkspacesResource(this.client);
    this.variables = new VariablesResource(this.client);
    this.business = new BusinessResource(this.client);
    this.images = new ImagesResource(this.client);
    this.audio = new AudioResource(this.client);
    this.support = new SupportResource(this.client);
    this.pause = new PauseResource(this.client);
    this.tools = new ToolsResource();
    this.channels = new ChannelsResource(this.client);
    this.conversations = new ConversationsResource(this.client);
    this.broadcasts = new BroadcastsResource(this.client);
    this.automations = new AutomationsResource(this.client);
    this.skills = new SkillsResource(this.client);
    this.team = new TeamResource(this.client);
    this.me = new MeResource(this.client);
    this.partner = new PartnerNamespace(apiKey, options);
  }
}

export default Met;
export { MetClient };
