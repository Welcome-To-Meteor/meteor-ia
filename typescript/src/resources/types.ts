/**
 * Tipos públicos de los recursos. En una iteración futura se generan del spec
 * (`openapi-typescript`); por ahora se tipan a mano las formas que el SDK expone.
 */

export interface Paginated<T> {
  data: T[];
  has_more: boolean;
  /** Solo en los recursos que lo calculan (p.ej. contactos). Los paginados por
   *  cursor puro (Runs, §3.9) no devuelven total. */
  total?: number;
}

// — Runs (§3.10) —

/** `cancelled` desde el contrato 3.156.0: alguien lo canceló con `runs.cancel()`. */
export type RunStatus = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';

export type RunEventType =
  | 'run.started'
  | 'run.step'
  | 'run.output'
  | 'run.completed'
  | 'run.failed'
  | 'run.cancelled';

export interface RunEvent {
  type: RunEventType;
  data: unknown;
  /**
   * `true` si el evento no viene de una ejecución en vivo: repetiste el stream con
   * la misma `Idempotency-Key`, el run ya había terminado y el API devolvió su
   * resultado guardado (entonces `data` es el run completo).
   */
  replayed?: true;
}

/**
 * Un paso público del trace de un Run (proyección whitelist, §3.10). Es la forma
 * del `data` de los eventos `run.step` (del stream y de `Run.events`). Curación
 * estricta: nunca expone prompts, `tool_input` crudo, costos ni tokens.
 */
export interface RunStep {
  type: 'iteration' | 'text' | 'tool_use' | 'tool_result';
  iteration: number;
  /** Nombre de la tool (solo en `tool_use`/`tool_result`). */
  tool_name?: string;
  /** Etiqueta legible del actor (orquestador o Met especialista). */
  actor?: string;
  /** Tools ofrecidas al modelo en este step (solo en `iteration`). */
  tools_offered?: string[];
}

/**
 * Breakdown de Energía consumida por un Run, cara al dueño (§3.10). `cost_usd` es
 * lo que se cobró (nunca el costo de proveedor ni el margen internos) y `model` es
 * el nombre de marca. Espeja `RunEnergy` del backend (`api-runs.service.ts`).
 */
export interface RunEnergy {
  cost_usd: number;
  executions: number;
  by_model: Array<{ model: string; cost_usd: number; count: number }>;
}

export interface Run {
  id: string;
  object: 'run';
  status: RunStatus;
  met: string | null;
  input: string;
  output: string | null;
  error: string | null;
  conversation_id: number | null;
  livemode: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
  completed_at: string | null;
  events?: RunEvent[];
  /** Energía consumida por el run. Solo en el detalle (`runs.get`), no en `runs.list`. */
  energy?: RunEnergy;
  /**
   * `true` si el run dejó una acción esperando la aprobación de una persona
   * (publicar, cobrar, facturar…). Al crearlo y en el detalle; no en `runs.list`.
   */
  awaiting_approval?: boolean;
  /** Las acciones que dejó esperando, con su `approval_id` (léelas con `met.approvals.get`). */
  approvals?: RunApproval[];
  /**
   * Lo que costó ESTE run, en USD (la Energía debitada por sus ejecuciones). Solo
   * en el detalle (`runs.retrieve`). `null` mientras corre y si no hay ejecuciones
   * registradas con su id (runs anteriores al 22-oct-2026, o uno que falló antes de
   * llegar al modelo). Puede crecer unos minutos después de `completed_at`.
   */
  cost_final_usd?: number | null;
}

/** Una acción que un Run dejó esperando aprobación. */
export interface RunApproval {
  approval_id: string;
  action: string;
  status: 'pending' | 'approved' | 'rejected' | 'executed' | 'failed';
  requested_at: string;
}

/**
 * Un adjunto de entrada de un Run (imagen, documento, audio, etc.). Va por `url`
 * o por `base64`, uno de los dos:
 * - `url`: https, alojada y accesible por el backend.
 * - `base64` (con `mime_type`): imagen PNG, JPEG o WebP y PDF, hasta 5 MB cada
 *   uno, 4 por run y 15 MB en total; Meteor los guarda en privado y el Met los lee
 *   igual que por URL. Texto (`text/*`, JSON, XML, SVG) hasta 200 KB: entra al
 *   mensaje con su nombre. Otro tipo o tamaño se rechaza con 400
 *   `invalid_attachment`, sin crear el run.
 */
export interface RunAttachment {
  /** URL del adjunto (alojada y accesible por el backend). Sin `base64`. */
  url?: string;
  /** Contenido en base64 (acepta el prefijo `data:<mime>;base64,`). Sin `url`. */
  base64?: string;
  /**
   * Tipo del adjunto. Guía cómo el Met lo interpreta: `image` y `pdf` los ve tal cual.
   * `document` está deprecado: con un PDF (`application/pdf` o URL `.pdf`) el servidor lo recibe
   * como `pdf`; con otro archivo, como antes. Usa `pdf` o `file`.
   */
  kind?: 'image' | 'pdf' | 'document' | 'audio' | 'video' | 'file';
  mime_type?: string;
  name?: string;
  [key: string]: unknown;
}

export interface CreateRunParams {
  input: string;
  /**
   * Met a ejecutar: id o nombre. Un Met explícito inválido se rechaza. Si se
   * omite, usa el vínculo de la conversación o el orquestador; tool_policy:none
   * siempre exige un Met válido y nunca habilita tools ni auto-ruteo.
   */
  met?: string;
  /**
   * Met directo aislado: sin skills ni contexto dinámico del workspace. `none`
   * no usa herramientas; `cotizador` solo las de lectura y cálculo del cotizador.
   */
  tool_policy?: 'none' | 'cotizador';
  conversation_id?: number;
  /** Adjuntos de entrada (imágenes, documentos, audio) que el Met puede leer. */
  attachments?: RunAttachment[];
  /** Workspace destino (si la key opera varios, ej. partner). Default: el del cliente. */
  workspaceId?: number;
}

export interface RunCapabilities {
  object: 'run_capabilities';
  policy_version: 1;
  /** Políticas que soporta la plataforma. Si tu cuenta puede usarlas: `effective.tool_policies`. */
  tool_policies: Array<'none' | 'cotizador'>;
  native_attachment_kinds: ['pdf', 'image'];
  /** Versión de la forma de la respuesta (contrato 3.150.0: `2`, que agregó `effective`). */
  capabilities_version?: number;
  /** Lo que tu cuenta y tu llave pueden usar ahora (contrato 3.150.0). */
  effective?: RunEffectiveCapabilities;
}

/** `capabilities().effective`: calculado en cada petición, sin consumir Energía. */
export interface RunEffectiveCapabilities {
  object: 'effective_run_capabilities';
  workspace_id: number;
  computed_at: string;
  api_key: {
    owner_type: 'workspace' | 'partner' | 'staff';
    env: 'live' | 'test';
    livemode: boolean;
    scopes: string[];
    /** Herramientas que la llave puede invocar por MCP e `integrations`. `null` = sin lista. */
    tool_allowlist: string[] | null;
    /**
     * Presupuesto de TODA la llave (en una de partner, la suma de todas sus cuentas, al
     * precio de Meteor). Los montos son `null` si no se pudieron leer ahora.
     */
    energy_budget: {
      energy_budget_usd: number | null;
      /** `true` = al llegar al presupuesto la API corta con `429 budget_exceeded`. Solo llaves de cuenta. */
      hard_stop: boolean;
      energy_spent_usd: number | null;
      /** 00:00 del día 1 en hora de Colombia, en ISO con zona. */
      period_start: string;
    } | null;
  } | null;
  /** Solo con una llave `met_test_`. */
  test_mode: {
    daily_run_cap: number;
    runs_today: number | null;
    runs_remaining: number | null;
    resets_at: string;
  } | null;
  tool_policies: Array<{
    id: 'none' | 'cotizador';
    /** `null` si no se pudo verificar ahora (`reason: 'check_failed'`). */
    available: boolean | null;
    reason: 'catalog_empty' | 'check_failed' | null;
  }>;
  /** Niveles de razonamiento de los Mets, por su nombre. */
  levels: Array<{ id: 'agil' | 'brillante' | 'genio'; name: string }>;
  limits: {
    /** Tope por minuto de la llave en cada operación (igual a `X-RateLimit-Limit`). */
    requests_per_minute: number;
    /** Tope diario del workspace (igual a `X-Daily-*`). `null` = sin tope o sin leer. */
    daily_requests: { limit: number; remaining: number; resets_at: string } | null;
    monthly_quota: number | null;
    /** Solo llave de partner en una cuenta: dos bolsas; frena la primera que se llene. */
    monthly_quota_split: { key: number | null; account: number | null } | null;
    /** Bloque abierto: puede traer campos nuevos. */
    [extra: string]: unknown;
  };
  /** Rutas de los campos que no se pudieron leer: su `null` no significa «sin tope». */
  unavailable: string[];
}

export interface RunListParams {
  limit?: number;
  starting_after?: string;
  /** Filtra por estado del run. */
  status?: RunStatus;
  /** Solo los runs de esta conversación de memoria. */
  conversation_id?: number;
  workspaceId?: number;
}

// — Agents (§F1.7b) —

/** Tier comercial del modelo del Met: Ágil (rápido), Brillante (default), Genio (máx capacidad). */
export type AgentTier = 'agil' | 'brillante' | 'genio';

export interface Agent {
  id: number;
  object: 'agent';
  name: string;
  title: string | null;
  mission: string | null;
  instructions: string | null;
  active: boolean;
  /** Tools desactivadas para este Met (nombres finales, ej. `mcp_meteor_list_items`). */
  disabled_tools: string[];
  /** Modelo resuelto del Met, o `null` si usa el default de la plataforma. Para elegirlo se manda el tier (`agil`/`brillante`/`genio`), no este id. */
  model: string | null;
  /** Tier comercial derivado del modelo, o `null`. */
  tier: AgentTier | null;
  /** «Escribiendo…» mientras el Met responde: `heredar` usa el ajuste del workspace. */
  whatsapp_typing?: AgentWhatsappTyping;
  created_at: string | null;
  /** Llave externa con que lo reconoce tu código (`create`/`update` con `external_key`). `null` si no tiene. */
  external_key?: string | null;
  /** Reglas del Met sobre sus herramientas (`bloqueos`, `traspasos`). `null` si no tiene. */
  tool_rules?: AgentToolRules | null;
}

/**
 * Reglas de un Met sobre sus herramientas, aplicadas en código y no por el prompt.
 * `bloqueos`: no ejecutar `herramienta` si la última lectura de `segun` dice que no.
 * `traspasos`: pasar a una persona cuando `herramienta` tuvo éxito o quedó bloqueada, o
 * cuando la respuesta del Met calza con `si_responde` (`cuando: 'respuesta'`).
 */
export interface AgentToolRules {
  bloqueos?: Array<{
    herramienta: string;
    segun: string;
    campo: string;
    si_coincide: string;
    sin_lectura?: 'bloquear' | 'permitir';
    vigencia_minutos?: number;
    motivo: string;
  }>;
  traspasos?: Array<{
    herramienta?: string;
    cuando?: 'exito' | 'bloqueada' | 'respuesta';
    si_responde?: string;
    motivo: string;
    resumen: string;
    asignar_a?: string;
  }>;
}

/** Una regla de traspaso del contrato de calidad: el Met cita `code` al pasar la conversación a una persona. */
export interface AgentHandoffRule {
  code: string;
  description?: string | null;
  /** Qué prueba exige Meteor: `message` (una de las `keywords` en el mensaje del cliente), `attachment` o `judgment`. */
  evidence: 'message' | 'attachment' | 'judgment';
  keywords?: string[];
}

export interface AgentHandoffRules {
  object: 'agent_handoff_rules';
  agent_id: number;
  rules: AgentHandoffRule[];
  /** Versión del contrato de calidad; sube con cada cambio. `null` si aún no tiene. */
  version: number | null;
}

/** «Escribiendo…» de un Met: `heredar` (default), `si` o `no`. El nodo `agent.handoff` manda por encima. */
export type AgentWhatsappTyping = 'heredar' | 'si' | 'no';

export interface CreateAgentParams {
  name: string;
  title?: string;
  mission?: string;
  instructions?: string;
  /** Modelo del Met: un tier (`agil`/`brillante`/`genio`) o el model id exacto de un tier. */
  model?: string;
  /** «Escribiendo…» mientras el Met responde. */
  whatsapp_typing?: AgentWhatsappTyping;
  /** Llave externa única en el workspace para reconocer el Met desde tu código (409 si otro ya la tiene). */
  external_key?: string;
  workspaceId?: number;
}

export interface UpdateAgentParams {
  name?: string;
  title?: string;
  mission?: string;
  instructions?: string;
  active?: boolean;
  /** Modelo del Met: un tier (`agil`/`brillante`/`genio`) o el model id exacto de un tier. */
  model?: string;
  /**
   * Nombres de tools a deshabilitar para este Met. Los nombres válidos salen de
   * `met.agents.tools(agentId)` (campo `name`). Deshabilitar una tool no la
   * desvincula: la deja fuera del set que el LLM puede llamar. Se ocultan del
   * catálogo del LLM y se rechazan en runtime.
   */
  disabled_tools?: string[];
  /** «Escribiendo…» mientras el Met responde: `heredar`, `si` o `no`. */
  whatsapp_typing?: AgentWhatsappTyping;
  /** Llave externa única en el workspace; `null` la quita. */
  external_key?: string | null;
  /** Reemplaza las reglas de herramientas del Met; `{}` las quita. Una regla mal formada responde 400. */
  tool_rules?: AgentToolRules;
}

/**
 * Una herramienta disponible para un Met, con su origen. Sirve para descubrir
 * qué nombres pasar a `agents.update({ disabled_tools })`.
 */
export interface AgentTool {
  /** Nombre de la tool tal como el LLM la ve (el que va en `disabled_tools`). */
  name: string;
  /** De dónde viene la tool. */
  source: 'collection' | 'skill' | 'function' | 'internal';
  description: string | null;
  /** `true` si ya está deshabilitada para este Met. */
  disabled: boolean;
}

// — Integrations (§3.13) —

export interface Integration {
  id: string;
  object: 'integration';
  name: string;
  description: string | null;
  connected: boolean;
  connection_status: string | null;
  last_tested_at: string | null;
}

// — Contacts (CRM) — rutas planas: operan sobre el workspace de la key —

/**
 * Los campos de un contacto, como los devuelve la API: los del sistema llevan `$`
 * y los personalizados van con su `field_key` (descúbrelos con
 * `GET /variables/contact-fields`).
 */
export interface ContactData {
  $name?: string | null;
  $first_name?: string | null;
  $last_name?: string | null;
  $phone?: string | null;
  $email?: string | null;
  $status?: string | null;
  $tags?: string[];
  $channel_id?: number | null;
  $user_ns?: string | null;
  $assigned_user_id?: number | null;
  $autopilot_enabled?: boolean;
  /** `false` = se dio de baja; las difusiones lo excluyen. */
  $subscribed?: boolean;
  $last_message_at?: string | null;
  [field_key: string]: unknown;
}

/**
 * Un contacto. El nombre, el teléfono y el correo viven en `data`
 * (`contacto.data.$phone`), no en la raíz: hasta la 0.13.1 este tipo los
 * declaraba en la raíz y siempre llegaban `undefined`.
 */
export interface Contact {
  id: number;
  /** Colección `_contacts` del workspace a la que pertenece. */
  collection_id: number;
  data: ContactData;
  /** Canal por el que se conversa con este contacto (resuelto desde `data.$channel_id`). */
  channel_id: number | null;
  channel_name?: string | null;
  channel_type?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  /**
   * Enlace que abre la conversación del contacto en Met. Estable: no cambia si
   * el workspace cambia de nombre. Pide sesión en Met con acceso al contacto.
   */
  app_url?: string | null;
  [key: string]: unknown;
}

/**
 * Respuesta de `contacts.create`. El status es 201 en los dos casos: lo que
 * distingue si se creó es `created`.
 */
export type CreateContactResult = Contact & {
  /** `false` = ya existía un contacto con esa identidad en el canal y se devolvió sin cambiarlo. */
  created: boolean;
  /** Por qué se consideró el mismo contacto (solo cuando `created` es `false`). */
  matched_by?: 'user_ns';
};

/**
 * Definición de un campo personalizado de contacto (`met.variables`).
 *
 * Ojo con la convención de claves en `Contact`/`items.data`: los campos de
 * SISTEMA llevan `$` (`$name`, `$status`), los PERSONALIZADOS van con su
 * `field_key` PELADO (`etapa`, `monto`).
 */
export interface ContactFieldDefinition {
  id: number;
  field_key: string;
  label: string;
  type: 'text' | 'number' | 'boolean' | 'date' | 'datetime' | 'json' | 'select' | 'currency';
  description: string | null;
  /** `select`: opciones válidas. `currency`: un elemento con el código ISO (`['COP']`). */
  options: string[];
  /** Lista dependiente: `field_key` del campo de lista del que depende, o `null`. */
  parent_field_key?: string | null;
  /** `{ opción: opción del padre }`. Una opción sin entrada se ofrece siempre. */
  option_parents?: Record<string, string>;
}

export interface WorkspaceVariable {
  id: number;
  name: string;
  label?: string | null;
  type: string;
  value?: unknown;
  description?: string | null;
  /** `true` si el valor se guarda cifrado (no vuelve en claro en `list()`). */
  is_encrypted?: boolean;
}

export interface CreateVariableParams {
  name: string;
  /** Tipo del valor. Default `'text'`. */
  type?: string;
  value: unknown;
  description?: string;
  /** Guarda el valor cifrado (para tokens/secretos). Mapea a `is_encrypted` en el wire. */
  encrypted?: boolean;
}

export interface UpdateVariableParams {
  value?: unknown;
  description?: string;
  encrypted?: boolean;
}

/**
 * Una entrada de la historia del contacto. `type` es el discriminador — no hay
 * que inferir nada de la forma de `data`.
 */
export interface TimelineEntry {
  type: 'field_change' | 'system_event' | 'note' | 'task' | 'contact_created';
  id: string;
  created_at: string;
  actor_user_id: number | null;
  title: string;
  data: Record<string, unknown>;
}

/** Totales del embudo por etapa. Los contactos sin etapa van en `__no_value__`. */
export interface PipelineSummary {
  stage_field: string;
  amount_field: string;
  stages: Array<{ stage: string; contacts: number; amount: number }>;
}

export interface CreateContactParams {
  /** phone o email es obligatorio (lo exige el upstream CRM). */
  phone?: string;
  email?: string;
  name?: string;
  first_name?: string;
  last_name?: string;
  gender?: string;
  image?: string;
  /**
   * Canal donde nace el contacto. Si se omite, el primero de
   * `GET /contacts/creatable-channels` (WhatsApp directo antes que Meteor CRM).
   */
  channel_id?: number;
}

/**
 * Cambios a un contacto. La forma de la API es `{ data: { $first_name: 'Ana' } }`.
 * Por compatibilidad, `name`, `first_name`, `last_name`, `email` y `phone` en la
 * raíz también se aceptan: el SDK los pasa a `data` (`$name`, `$first_name`…)
 * antes de enviar, y cualquier otra clave de la raíz va a `data` tal cual.
 */
export interface UpdateContactParams {
  data?: Partial<ContactData>;
  /** @deprecated Usa `data.$name`. */
  name?: string;
  /** @deprecated Usa `data.$first_name`. */
  first_name?: string;
  /** @deprecated Usa `data.$last_name`. */
  last_name?: string;
  /** @deprecated Usa `data.$email`. */
  email?: string;
  /** @deprecated Usa `data.$phone`. */
  phone?: string;
  [key: string]: unknown;
}

export interface ContactMessage {
  id: number;
  content: string | null;
  direction?: 'in' | 'out' | string;
  created_at?: string | null;
  [key: string]: unknown;
}

/** Línea en la que un contacto tiene mensajes, ordenada por actividad reciente. */
export interface ContactLine {
  line_id: string;
  name: string | null;
  account_name: string | null;
  channel_id: number | null;
  messages: number;
  last_message_at: string | null;
}

export interface ContactNote {
  id: number;
  content: string;
  created_at?: string | null;
  [key: string]: unknown;
}

// — Webhooks entrantes — rutas por workspace —

export interface Webhook {
  id: number;
  name: string;
  description: string | null;
  binding_type: 'task' | 'generic';
  verifier_type: 'hmac_sha256' | 'none';
  enabled: boolean;
  url?: string;
  /** El secret HMAC solo se devuelve UNA vez (al crear o al rotar). */
  secret?: string;
  created_at?: string | null;
  /** Configuración de la recepción (ver `UpdateWebhookParams.binding_target`). */
  binding_target?: Record<string, unknown> | null;
  dedupe_events?: boolean;
  /** Configuración de sincronizar contactos; `null` si está apagada. Viene en `retrieve` y `update`. */
  contact_sync?: Record<string, unknown> | null;
  /** El flujo que dispara, si está conectado a uno. */
  connected_flow?: { id: string; name?: string | null; [key: string]: unknown } | null;
  [key: string]: unknown;
}

export interface CreateWebhookParams {
  name: string;
  binding_type: 'task' | 'generic';
  verifier_type: 'hmac_sha256' | 'none';
  description?: string;
  /** Requerido si binding_type='task'. */
  task_id?: number;
  signature_header?: string;
  dedupe_events?: boolean;
  workspaceId?: number;
}

export interface UpdateWebhookParams {
  name?: string;
  description?: string;
  enabled?: boolean;
  /**
   * Configuración de la recepción. Se reemplaza entera: lee la actual (`retrieve`) y manda
   * todas sus claves. En un webhook `generic`: `clave_compartida` (`{ variable, cabecera, campo }`:
   * el endpoint verifica la clave contra esa variable del workspace y la oculta) y
   * `campos_ocultos` (rutas del cuerpo que no se guardan ni llegan al flujo).
   */
  binding_target?: Record<string, unknown>;
  /** Un aviso repetido (mismo `event_id`) responde 2xx sin volver a correr el flujo. */
  dedupe_events?: boolean;
  /**
   * Sincronizar contactos: busca o crea el contacto de cada evento, guarda los campos y responde su
   * referencia. Reemplaza la configuración completa; `null` la quita. El webhook tiene que verificar
   * a quien llama (`hmac_sha256` o `binding_target.clave_compartida`).
   */
  contact_sync?: Record<string, unknown> | null;
}

export interface WebhookEvent {
  id: number | string;
  received_at?: string | null;
  status?: string;
  [key: string]: unknown;
}

// — Webhooks salientes (suscripciones, §3.11) —

/** Tipos de evento saliente del catálogo. Abierto a nuevos tipos vía `string`. */
export type WebhookEventType =
  | 'run.completed'
  | 'run.failed'
  | 'run.cancelled'
  | 'channel.run.completed'
  | 'channel.run.failed'
  | 'contact.created'
  | 'contact.updated'
  | 'contact.message.received'
  | 'conversation.handoff'
  | 'task.completed'
  | 'billing.threshold'
  | 'app.authorized'
  | 'app.revoked'
  | 'snapshot.published'
  | 'snapshot.install.completed'
  | 'snapshot.install.failed'
  | 'approval.requested'
  | 'approval.decided'
  | 'booking.created'
  | 'booking.updated'
  | 'booking.cancelled'
  | 'task.created'
  | 'task.updated'
  | 'channel.line.connected'
  | 'channel.line.failed'
  | 'channel.disconnected'
  | 'channel.health_updated'
  // eslint-disable-next-line @typescript-eslint/ban-types
  | (string & {});

export interface WebhookSubscription {
  id: string;
  url: string;
  enabled_events: string[];
  description?: string | null;
  status?: string;
  /** Solo en la respuesta de creación (una vez): verifica entregas con `constructEvent`. */
  secret?: string;
  created_at?: string | null;
  [key: string]: unknown;
}

export interface CreateWebhookSubscriptionParams {
  url: string;
  /** Tipos a escuchar, o `['*']` para todos. */
  enabled_events: WebhookEventType[];
  description?: string;
}

/**
 * Lo que se puede cambiar de un endpoint sin tocar su secreto. Al menos un campo.
 * `enabled_events` REEMPLAZA la lista completa: para sumar un evento, manda la
 * lista actual más el nuevo. `description: null` la borra.
 */
export interface UpdateWebhookSubscriptionParams {
  url?: string;
  enabled_events?: WebhookEventType[];
  description?: string | null;
}

export interface WebhookDelivery {
  id: string;
  event_type?: string;
  status?: string;
  attempts?: number;
  created_at?: string | null;
  [key: string]: unknown;
}

// — Tasks (tareas agénticas) — id es string (uuid/slug) —

export interface Task {
  id: string;
  name: string;
  status: string;
  description?: string | null;
  created_at?: string | null;
  [key: string]: unknown;
}

export interface CreateTaskParams {
  name: string;
  description?: string;
  [key: string]: unknown;
  workspaceId?: number;
}


// — Collections + Items (datos estructurados) —

export interface Collection {
  id: number;
  name: string;
  slug?: string | null;
  folder_id?: number | null;
  /**
   * Si el Met puede leer esta colección como fuente de datos (default `true` en
   * el backend). Ponla en `false` para colecciones internas que no querés que el
   * Met consulte.
   */
  expose_to_agent?: boolean;
  created_at?: string | null;
  [key: string]: unknown;
}

export interface CreateCollectionParams {
  name: string;
  folder_id?: number;
  /** Expone la colección al Met como fuente de datos. Default `true` en el backend. */
  expose_to_agent?: boolean;
  [key: string]: unknown;
}

export interface UpdateCollectionParams {
  name?: string;
  folder_id?: number;
  /** Expone la colección al Met como fuente de datos. Default `true` en el backend. */
  expose_to_agent?: boolean;
  [key: string]: unknown;
}

// — Folders (organización de colecciones; ids UUID) —

export interface Folder {
  id: string;
  name: string;
  description?: string | null;
  /** Carpeta padre (UUID) o `null` si está en la raíz. */
  parent_folder_id?: string | null;
  visibility?: 'private' | 'visible' | 'listed' | string;
  created_at?: string | null;
  [key: string]: unknown;
}

export interface CreateFolderParams {
  name: string;
  description?: string;
  /** UUID de la carpeta padre; omitir para crear en la raíz. */
  parent_folder_id?: string | null;
  visibility?: 'private' | 'visible' | 'listed';
  [key: string]: unknown;
}

export type UpdateFolderParams = Partial<CreateFolderParams>;

export interface Item {
  id: number;
  collection_id?: number | null;
  name?: string | null;
  status?: string | null;
  data?: Record<string, unknown>;
  /**
   * Valores resueltos de los campos-fórmula del item (aditivo). `data[campo]`
   * conserva la fórmula cruda "=…"; `computed[campo]` trae su resultado numérico.
   * Solo presente si el item tiene fórmulas same-row resolubles. Un `PUT` con
   * `data` preserva la fórmula (no usar `computed` para escribir).
   */
  computed?: Record<string, number>;
  created_at?: string | null;
  [key: string]: unknown;
}

// — Files (adjuntos de items) —

/**
 * Un archivo adjunto a un item (tabla `item_files`). `download_url` (signed, TTL
 * 7 días) solo viene al crear (`files.upload`/`files.attachUrl`); para una descarga
 * estable con auth usá `files.download(id)`.
 */
export interface MetFile {
  id: number;
  item_id: number;
  filename: string;
  original_name: string;
  mime_type: string;
  size: number;
  storage_path: string;
  created_by?: number | null;
  created_at?: string | null;
  download_url?: string | null;
  [key: string]: unknown;
}

// — Functions (herramientas del Met) —
//
// Una Función IA es UNA tool que el Met puede llamar. Su handler es un flujo
// (`flow_id`); para que el Met llame a un endpoint HTTP propio, ese flujo lleva
// un nodo `http.request` (ver `met.flows`). El SDK expone campos en inglés y
// los mapea al contrato del wire.

export interface FunctionParameter {
  /** Nombre en inglés — entra al JSON schema de la tool como propiedad. */
  name: string;
  description?: string;
  required?: boolean;
  type?: 'string' | 'number' | 'boolean';
  /** Lista cerrada de valores permitidos (enum del schema). null/[] = libre. */
  enum_values?: string[] | null;
  /** `field_key` del contacto donde persistir el valor recolectado (null = no guardar). */
  save_to?: string | null;
}

/**
 * Handler HTTP directo de una Función: el Met llama a tu endpoint sin armar un
 * flujo. Los argumentos que el Met recolecta viajan como body JSON. Los secretos
 * NO se guardan en crudo: el token de auth y el secreto de firma se referencian
 * por nombre de variable del workspace (créalas con `met.variables`).
 */
export interface FunctionHttpConfig {
  url: string;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Headers estáticos NO sensibles. */
  headers?: Record<string, string>;
  /** Variable del workspace con un Bearer token (se envía como `Authorization`). */
  auth_workspace_variable?: string;
  /** Variable del workspace con el secreto para firmar `X-Met-Signature` (verifica con `met.tools`). */
  sign_secret_variable?: string;
  /** Timeout en ms (default 30s, tope 60s). */
  timeout_ms?: number;
}

export interface AgentFunction {
  id: number;
  object: 'function';
  name: string;
  description: string;
  /** Guía de cuándo/cómo el Met debe usar la herramienta. */
  prompt: string;
  parameters: FunctionParameter[];
  /** Tools that must succeed earlier in the current turn. */
  required_tools: string[];
  /** UUID del flujo handler. `null` = sin flujo. */
  flow_id: string | null;
  /** Handler HTTP directo. `null` = sin handler HTTP. Un handler (flow_id o http) es necesario para invocar. */
  http: FunctionHttpConfig | null;
  active: boolean;
}

export interface CreateFunctionParams {
  name: string;
  description?: string;
  prompt?: string;
  parameters?: FunctionParameter[];
  required_tools?: string[];
  /** Handler A: un flujo (`met.flows`). */
  flow_id?: string | null;
  /** Handler B: un endpoint HTTP directo tuyo (sin flujo). */
  http?: FunctionHttpConfig | null;
  active?: boolean;
  workspaceId?: number;
}

export interface UpdateFunctionParams {
  name?: string;
  description?: string;
  prompt?: string;
  parameters?: FunctionParameter[];
  required_tools?: string[];
  flow_id?: string | null;
  http?: FunctionHttpConfig | null;
  active?: boolean;
  workspaceId?: number;
}

// — Flows (Meteor Flows) —

export interface FlowNode {
  id: string;
  type: string;
  [key: string]: unknown;
}

export interface FlowEdge {
  source: string;
  target: string;
  id?: string;
  [key: string]: unknown;
}

/** Lienzo de un flujo: nodos + conexiones. Es lo que va en `draft_definition`. */
export interface FlowDefinition {
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export interface Flow {
  id: string;
  name: string;
  description?: string | null;
  slug?: string | null;
  status?: string;
  draft_definition?: FlowDefinition | null;
  published_definition?: FlowDefinition | null;
  created_at?: string | null;
  [key: string]: unknown;
}

export interface CreateFlowParams {
  name: string;
  description?: string;
  slug?: string;
  workspaceId?: number;
}

export interface UpdateFlowParams {
  name?: string;
  description?: string;
  slug?: string;
  /** Reemplaza el lienzo borrador. Publica con `met.flows.publish()`. */
  draft_definition?: FlowDefinition;
  workspaceId?: number;
}

// — Imágenes y video (§ generación multimedia) —
//
// La generación/edición de imágenes y video debita energía al workspace y corre
// con la key live (scope `integrations:execute`). El resultado es una URL alojada.

export interface GeneratedImage {
  /** URL de la imagen generada (alojada por Meteor). */
  url: string;
  /** Formato del archivo (`png`, `jpeg`, `webp`, …). */
  format: string;
  size_bytes?: number;
  /**
   * Nivel con que se generó: `agil`, `brillante` o `genio` (`null` si no se pudo
   * determinar). Desde el contrato 3.55.0 es el nivel, nunca el modelo del proveedor.
   */
  model: 'agil' | 'brillante' | 'genio' | null;
  /** Energía debitada al workspace por esta operación. */
  energy_debited?: number;
}

export interface GeneratedVideo {
  /** URL del video generado (alojado por Meteor). */
  url: string;
  format: string;
  /** Nivel con que se generó (`agil`, `brillante` o `genio`), o `null`. Ver `GeneratedImage.model`. */
  model: 'agil' | 'brillante' | 'genio' | null;
  duration_seconds: number;
  energy_debited?: number;
}

export interface GenerateImageParams {
  prompt: string;
  model?: string;
  /** Relación de aspecto, p.ej. `'1:1'`, `'16:9'`, `'9:16'`. */
  aspect_ratio?: string;
  workspaceId?: number;
}

export interface EditImageParams {
  prompt: string;
  /** Imagen base a editar, en base64. */
  image_base64: string;
  model?: string;
  workspaceId?: number;
}

export interface GenerateVideoParams {
  prompt: string;
  /** Imagen inicial opcional (base64) para animar. */
  image_base64?: string;
  duration_seconds?: number;
  model?: string;
  workspaceId?: number;
}

// — Canales / WhatsApp saliente (`met.channels.whatsapp`, scope `channels:send`) —
//
// Todos los envíos van a un `contact_id` del CRM (no a un número crudo) por el
// canal WhatsApp `channelId` del workspace de la key.

/** Botón interactivo de respuesta rápida (1 a 3 por mensaje). */
export interface WhatsAppButton {
  /** ID que vuelve en el webhook cuando el usuario lo toca. */
  id: string;
  /** Texto visible (máx. 20 chars). */
  title: string;
}

/** Fila de un mensaje tipo lista. */
export interface WhatsAppListRow {
  id: string;
  /** Máx. 24 chars. */
  title: string;
  /** Máx. 72 chars. */
  description?: string;
}

/** Sección (agrupa filas) de un mensaje tipo lista. */
export interface WhatsAppListSection {
  /** Máx. 24 chars. */
  title?: string;
  /** 1 a 10 filas. */
  rows: WhatsAppListRow[];
}

export interface WhatsAppReactionParams {
  sender_line_id?: string;
  contact_id: number;
  /** `wa_message_id` del mensaje a reaccionar. */
  wa_message_id: string;
  /** Emoji, o `''` para quitar la reacción previa. */
  emoji: string;
}

export interface WhatsAppReplyParams {
  sender_line_id?: string;
  contact_id: number;
  /** `wa_message_id` del mensaje que se cita. */
  wa_message_id: string;
  body: string;
}

export interface WhatsAppLocationParams {
  sender_line_id?: string;
  contact_id: number;
  latitude: number;
  longitude: number;
  name?: string;
  address?: string;
}

export interface WhatsAppContactCardParams {
  sender_line_id?: string;
  contact_id: number;
  full_name: string;
  /** E.164 recomendado (`+573001112233`). */
  phone: string;
  email?: string;
  organization?: string;
}

export interface WhatsAppTemplateParams {
  /**
   * Código de verificación (OTP): exige una plantilla APPROVED de categoría
   * AUTHENTICATION en la cuenta de la línea; no reactiva el Met ni guarda el código.
   * Disponible para todas las cuentas (Meteor puede apagarlo en una). Guía:
   * https://developers.meteor.com.co/guias/codigos-otp-whatsapp.html
   */
  purpose?: 'authentication';
  contact_id: number;
  /** Nombre exacto de la plantilla HSM aprobada en Meta. */
  template_name: string;
  /** Código de idioma; Meta es estricto: `'es'`, `'es_CO'`, `'en_US'`. */
  language: string;
  /** Components (header/body/buttons con sus parameters) como los define Meta. */
  components?: Array<Record<string, unknown>>;
  /**
   * Línea desde la que se envía (`phone_number_id` de Meta, de `listLines`).
   * En una cuenta con atención por línea es obligatorio para mensajes comerciales.
   * Fuera de ese modo, omitido = resolución habitual del contacto.
   */
  sender_line_id?: string;
  /** Valida y devuelve el mensaje resuelto sin enviarlo. */
  dry_run?: boolean;
}

/** Una línea de WhatsApp del canal (`GET /channels/{id}/whatsapp/lines`). */
export interface WhatsAppSenderLine {
  /** Lo que se pasa en `sender_line_id`. */
  sender_line_id: string;
  display_phone_number: string | null;
  alias: string | null;
  verified_name: string | null;
  waba_id: string;
  waba_name: string | null;
  /** Encendida en Meteor y operativa en Meta. */
  can_send: boolean;
  is_active: boolean;
  status: 'registered' | 'coexistence' | 'code_not_verified' | 'code_expired' | 'not_registered';
  quality_rating: string | null;
  /** Por donde sale un envío sin `sender_line_id` a quien nunca escribió. */
  is_default: boolean;
}

export interface WhatsAppButtonsParams {
  sender_line_id?: string;
  contact_id: number;
  body_text: string;
  /** 1 a 3 botones de respuesta rápida. */
  buttons: WhatsAppButton[];
  header_text?: string;
  footer_text?: string;
}

export interface WhatsAppListParams {
  sender_line_id?: string;
  contact_id: number;
  body_text: string;
  /** Texto del botón que abre la lista (máx. 20 chars). */
  button_text: string;
  /** 1 a 10 secciones. */
  sections: WhatsAppListSection[];
  header_text?: string;
  footer_text?: string;
}

/** Resultado de un envío por WhatsApp. */
export interface WhatsAppSendResult {
  /** `wa_message_id` asignado por Meta si el envío se despachó. */
  wa_message_id?: string;
  /**
   * Avisos de un envío que salió pero podría no llegar (contrato 3.141.0). Hoy:
   * `whatsapp_unverified`, una plantilla al teléfono de la ficha de un contacto
   * que llegó por otro canal. Confirma la entrega con `messageStatus()`.
   */
  warnings?: Array<{ code: string; message: string }>;
  [key: string]: unknown;
}

// — Conversaciones (lectura; scope `conversations:read`) —
//
// Sirve para leer la conversación que un Run referencia por `conversation_id`.
// Enviar mensajes NO es público: el camino de ejecución es `met.runs` (§3.10).

export interface Conversation {
  id: number;
  title?: string | null;
  created_at?: string | null;
  [key: string]: unknown;
}

export interface ConversationMessage {
  id: number;
  role?: string;
  content?: string | null;
  created_at?: string | null;
  [key: string]: unknown;
}

// — Broadcasts / Difusiones (`channels:read` para leer, `channels:send` para crear) —

/** Operador de una condición de segmento. */
export type SegmentOperator =
  | 'equals' | 'not_equals' | 'contains' | 'starts_with' | 'gt' | 'lt'
  | 'is_true' | 'is_false' | 'is_set' | 'is_not_set' | 'is_any_of'
  | 'has_tag' | 'between'
  | 'received_template' | 'not_received_template';

/** Una condición del segmento; todas se combinan con AND. */
export interface SegmentCondition {
  /** Clave en `data`: `$status`, `$city`, `$tags`, o un campo personalizado. */
  field: string;
  operator: SegmentOperator;
  /**
   * Array para `is_any_of`; `[desde, hasta]` para `between`. Con
   * `received_template`/`not_received_template`, `field` es el nombre de la
   * plantilla y `value` la ventana en días (`'1'`–`'365'`); los envíos fallidos no cuentan.
   */
  value?: string | string[];
}

export interface Broadcast {
  id: string;
  name?: string;
  status?: string;
  flow_id?: string;
  send_mode?: 'now' | 'scheduled' | 'manual' | 'recurring';
  created_at?: string | null;
  /**
   * Destinatarios con acuse `delivered` o `read`, aunque su flujo siga esperando
   * (p. ej. un botón). `sent_count` y `failed_count` cuentan flujos terminados.
   * En `list()` es `null` mientras WhatsApp no confirmó nada de la difusión.
   */
  delivered_count?: number | null;
  /** Solo en `list()`: a cuántos no les llegó (flujo fallido o rechazo de Meta). `null` como arriba. */
  undelivered_count?: number | null;
  [key: string]: unknown;
}

/** Valor de una `{{n}}` de la plantilla: un campo del contacto (`$name`) o un texto fijo. */
export interface BroadcastTemplateVariable {
  campo?: string;
  /** Va tal cual: sin referencias (`@{…}`, `$contact.…`, `$workspace.…`). Para un dato del contacto, `campo`. */
  fijo?: string;
}

/**
 * Una plantilla aprobada que sale directo a un segmento. Meteor crea y publica
 * el flujo de dos pasos que la envía: no hace falta armarlo ni tener los scopes
 * de flujos.
 */
export interface BroadcastTemplate {
  /** `phone_number_id` de la línea de WhatsApp que envía. */
  line_id: string;
  template_name: string;
  template_language: string;
  /** Valores de `{{1}}…{{n}}` del cuerpo, en orden. */
  variables?: BroadcastTemplateVariable[];
  /** Solo si la plantilla lleva imagen, video o documento en el encabezado. `link` es una dirección https fija. */
  encabezado?: { formato: 'IMAGE' | 'VIDEO' | 'DOCUMENT'; link: string };
  /** Nombre del flujo que se crea. Por defecto «Difusión · <nombre> (plantilla)». */
  flow_name?: string;
}

export interface CreateBroadcastParams {
  name: string;
  /** UUID del flujo publicado a ejecutar por cada contacto. Va este o `template`. */
  flow_id?: string;
  /** En vez de `flow_id`: una plantilla aprobada que sale directo al segmento. */
  template?: BroadcastTemplate;
  /** Condiciones del segmento (AND). Vacío = todos los contactos. */
  filters?: SegmentCondition[];
  /** Tope de envíos por minuto (1–400; por defecto 60). */
  throttle_per_minute?: number;
  /** `now` (default), `scheduled`, `manual` o `recurring`. */
  send_mode?: 'now' | 'scheduled' | 'manual' | 'recurring';
  /** ISO 8601. Solo con `send_mode: 'scheduled'`. */
  scheduled_at?: string | null;
  recurrence?: 'none' | 'daily' | 'weekly' | 'monthly';
  /** Hora local `HH:MM` (24h). Solo `recurring`. */
  recurrence_time?: string;
  /** Día de semana 0–6 (dom–sáb). Solo `weekly`. */
  recurrence_dow?: number;
  /** Día del mes 1–31. Solo `monthly`. */
  recurrence_dom?: number;
  /** Zona horaria IANA (default `America/Bogota`). */
  timezone?: string;
}

export type UpdateBroadcastParams = Partial<CreateBroadcastParams>;

/** Conteo de contactos que cumplen un segmento (preview; no crea nada). */
export interface BroadcastPreviewCount {
  count: number;
  /**
   * De `count`, cuántos quedarían silenciados (piloto en pausa, apagado o
   * «Hablar con humano»): su flujo corre, pero no se les envía nada.
   */
  silenced_count?: number;
  [key: string]: unknown;
}

// — Automations (§ disparadores) —

export interface Automation {
  id: string;
  name: string;
  trigger_type: string;
  action_kind: string | null;
  enabled: boolean;
  flow_id: string | null;
  /** @deprecated Siempre `null`: una automatización ya no dispara tareas (contrato 3.55.0). Se retira el 2027-04-22. */
  task_id: string | null;
  collection_id: number | null;
  conditions: Record<string, unknown> | null;
  action_config: Record<string, unknown> | null;
  description: string | null;
  icon: string | null;
  [key: string]: unknown;
}

export interface CreateAutomationParams {
  /** Nombre visible de la automatización. */
  name: string;
  /** Evento que la dispara (item.created, contact.tagged, webhook, cron, …). */
  trigger_type: string;
  /** Qué hace al dispararse: `flow` (el default) o `ai_field`. */
  action_kind?: 'flow' | 'ai_field' | (string & {});
  /** Flujo a ejecutar (con `action_kind: 'flow'`). */
  flow_id?: string;
  /**
   * @deprecated Una automatización ya no dispara tareas: el servidor lo acepta y
   * lo ignora. Se retira el 2027-04-22 (contrato 3.55.0).
   */
  task_id?: string;
  collection_id?: number;
  /** Filtro que debe cumplirse para ejecutar la acción. */
  conditions?: Record<string, unknown>;
  action_config?: Record<string, unknown>;
  description?: string;
  icon?: string;
  enabled?: boolean;
  workspaceId?: number;
}

export type UpdateAutomationParams = Partial<Omit<CreateAutomationParams, 'workspaceId'>>;

// — Skills (§ capacidades empaquetadas) —

export interface Skill {
  id: string;
  name?: string;
  slug?: string;
  description?: string | null;
  active?: boolean;
  [key: string]: unknown;
}

export interface SkillStatus {
  id?: string;
  active?: boolean;
  /** Si le faltan credenciales para operar. */
  needs_credentials?: boolean;
  [key: string]: unknown;
}

// — Reminders (envíos de plantilla WhatsApp agendados) —

export interface Reminder {
  id: number;
  contact_id: number;
  scheduled_for: string;
  status?: string;
  message?: string | null;
  note?: string | null;
  created_at?: string | null;
  [key: string]: unknown;
}

export interface CreateReminderParams {
  contact_id: number;
  /** ISO 8601. Con offset/Z = instante absoluto; sin offset se interpreta en la tz del workspace. */
  scheduled_for: string;
  /** Texto del recordatorio (se inyecta como `{{1}}` en la plantilla por defecto). */
  message?: string;
  note?: string;
  channel_id?: number;
  /** Plantilla HSM explícita; si falta se usa la por defecto del workspace. */
  template_name?: string;
  language?: string;
  namespace?: string;
  variables?: Record<string, string>;
}

export type UpdateReminderParams = Partial<CreateReminderParams>;

// — Workspace assets (mediateca) —

export interface WorkspaceAsset {
  id: string;
  name?: string | null;
  /** Carpeta de la mediateca (UUID) o `null` en la raíz. */
  folder_id?: string | null;
  mime_type?: string | null;
  size?: number | null;
  url?: string | null;
  /** Origen del asset: `upload`, `item_upload`, `generated`, `flow_run`. */
  source?: string | null;
  created_at?: string | null;
  [key: string]: unknown;
}

// — Identidad de la key (`GET /me`) —

/** Quién es el dueño de una API key. */
export type ApiKeyOwnerType = 'workspace' | 'partner' | 'staff';

/**
 * La key con la que llega el request, tal como la ve el servidor. Nunca trae el
 * secreto ni nada con que reconstruirlo: `id` es el identificador que muestra el
 * panel, no una credencial.
 */
export interface IdentityApiKey {
  id: string;
  object: 'api_key';
  owner_type: ApiKeyOwnerType;
  env: 'live' | 'test';
  /**
   * Scopes de la key, ordenados. En keys `staff` (credenciales internas del CLI
   * de Meteor) estos valores son permisos del panel, no scopes de la API pública.
   */
  scopes: string[];
  /** Techo efectivo de requests por minuto (el más estricto entre key y plan). `null` = sin tope. */
  rate_limit_rpm: number | null;
  /** Cupo del mes en curso, con el mismo criterio. `null` = sin tope. */
  monthly_quota: number | null;
}

/**
 * Respuesta de `met.me.retrieve()`. Es la única fuente confiable del workspace
 * sobre el que estás operando: la config local dice lo que escribiste, esto dice
 * lo que el servidor resolvió.
 */
export interface Identity {
  object: 'identity';
  /** `false` si la key es `met_test_`. Espeja `api_key.env`. */
  livemode: boolean;
  api_key: IdentityApiKey;
  /** El workspace que este request opera, o `null` si no opera ninguno. */
  workspace: { object: 'workspace'; id: number; slug: string | null } | null;
  /** El partner dueño de la key, o `null` si no es una key de partner. */
  partner: { object: 'partner'; id: string } | null;
}
