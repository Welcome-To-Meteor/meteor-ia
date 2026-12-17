/* eslint-disable */
// GENERADO POR scripts/sdk-types.mjs — NO EDITAR A MANO.
//
// Un tipo por cada schema del contrato público (openapi.public.json).
// Se regenera con `npm run sdk:types`; `npm run sdk:types:check` falla si
// quedó desincronizado. Cambiar esto a mano se pierde en la próxima corrida.
//
// Contrato 3.167.0 · 744 schemas.

export type AccountAccessCheckDto = {
  /** `true` si la cuenta no puede operar. `null` si no se pudo comprobar (`status: error`). */
  blocked: boolean | null;
  /** Los cupos de la cuenta. `null` si no se pudo comprobar (`status: error`). */
  limits: AccountAccessLimitsDto | null;
  /** Por qué está bloqueada: `trial_expired`, `plan_inactive`, `plan_deactivated`, `period_expired`, `contacts_limit`, `over_limit`, `suspended` o `provider_unpaid` (el partner que le cobra a la cuenta la suspendió o su plan con él está en mora). */
  reason: "trial_expired" | "plan_inactive" | "plan_deactivated" | "period_expired" | "contacts_limit" | "over_limit" | "suspended" | "provider_unpaid" | null;
  /** `healthy`: todo bien. `degraded`: opera con algo que revisar. `unhealthy`: no está operando. `not_connected`: no tiene ese componente conectado. `error`: Meteor no pudo comprobarlo; no significa que la cuenta esté mal, reintenta después de `retry_after`. */
  status: "healthy" | "degraded" | "unhealthy" | "not_connected" | "error";
  /** Estado de la suscripción. `energy_depleted` deja la cuenta en `degraded`: no está bloqueada, pero sus Mets no responden hasta que tenga saldo. */
  subscription_status: string | null;
};

export type AccountAccessLimitsDto = {
  /** Contactos que incluye el plan, con los paquetes activos. `0` = sin tope. Con la suscripción en `active`, `trial` o `grace_period` y un plan de tope estricto, la cuenta se bloquea al llegar a este número (`contacts_used >= contacts_max`) y vuelve a operar al quedar por debajo. En un plan de tope blando, o con la suscripción en otro estado (por ejemplo `energy_depleted`), llegar no la bloquea. */
  contacts_max: number;
  /** Contactos que cuenta el tope. */
  contacts_used: number;
};

export type AccountChannelsCheckDto = {
  /** Lo mismo que `GET /workspaces/{workspaceId}/channels/status`. Vacío si `status` es `error`. */
  channels: ChannelStatusDto[];
  /** Por qué no está `healthy`: un código del catálogo de la guía «Estado de los canales». */
  reason: string | null;
  /** `healthy`: todo bien. `degraded`: opera con algo que revisar. `unhealthy`: no está operando. `not_connected`: no tiene ese componente conectado. `error`: Meteor no pudo comprobarlo; no significa que la cuenta esté mal, reintenta después de `retry_after`. */
  status: "healthy" | "degraded" | "unhealthy" | "not_connected" | "error";
};

export type AccountClosureDto = {
  approved_at?: Record<string, unknown> | null;
  /** Meteor la congeló: no se puede revertir ni aprobar hasta que revise el caso. */
  frozen?: boolean;
  id?: number;
  object: string;
  requested_at?: string;
  /** Hasta cuándo puedes revertirla y exportar los datos. */
  reversible_until?: string;
  reverted_at?: Record<string, unknown> | null;
  /** `none`: nunca la pediste. `requested`: en los 30 días, reversible. `expired`: venció, espera la revisión de Meteor. `approved`: Meteor aprobó el borrado. `reverted`: se revirtió. */
  status: "none" | "requested" | "expired" | "approved" | "reverted";
  workspace_id?: number;
};

export type AccountHealthChecksDto = {
  access: AccountAccessCheckDto;
  channels: AccountChannelsCheckDto;
};

export type AccountHealthDto = {
  checks: AccountHealthChecksDto;
  /** Solo si algún componente no se pudo comprobar. */
  error: AccountHealthErrorDto | null;
  name: string | null;
  object: "account_health";
  /** Si algún componente no se pudo comprobar, cuántos segundos esperar antes de volver a consultar. `null` si se comprobaron todos. Puede venir con `status: unhealthy`, cuando otro componente sí está mal. */
  retry_after: number | null;
  /** La peor entre sus componentes; un `unhealthy` comprobado pesa más que un `error`. `healthy`: todo bien. `degraded`: opera con algo que revisar. `unhealthy`: no está operando. `not_connected`: no tiene ese componente conectado. `error`: Meteor no pudo comprobarlo; no significa que la cuenta esté mal, reintenta después de `retry_after`. */
  status: "healthy" | "degraded" | "unhealthy" | "not_connected" | "error";
  /** Cuándo se hizo esta comprobación. Los canales salen de lo último que Meteor sincronizó (`last_synced_at`). */
  timestamp: string;
  workspace_id: number;
};

export type AccountHealthErrorDto = {
  code: "health_check_failed";
  message: string;
};

export type AccountHealthListPageDto = {
  data: AccountHealthDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type AccountPauseDto = {
  object: "account_pause";
  /** Si la pausa está vigente. */
  paused: boolean;
  /** Cuándo la pusiste. ISO 8601. */
  paused_at: string | null;
  /** El motivo que enviaste. */
  reason: string | null;
  workspace_id: number;
};

export type ActivateIntegrationDto = {
  credentials?: {
    [clave: string]: unknown;
  };
};

export type ActiveMcpResponseDto = {
  /** Cuándo se activó en el workspace. `null` si el dato no quedó registrado. */
  activated_at: string | null;
  /** Quién lo activó. `null` si el usuario ya no existe. */
  activated_by: number | null;
  /** `@handle` del ítem del MCP. `null` si el ítem ya no existe. */
  code: string | null;
  /** Resultado de la última prueba de conexión. `null` si nunca se probó. */
  connection_status: string | null;
  created_at: string | null;
  descripcion: string;
  /** Endpoint propio del workspace, si sobreescribe al del catálogo. */
  endpoint_override: string | null;
  /** `id` de la fila de configuración, **no** el id del ítem del MCP. */
  id: number;
  /** Clave de integración: `native_handler` para MCP nativos, `http:<mcp_id>` para los HTTP. `null` en filas legacy sin backfill. */
  integration_key: string | null;
  is_active: boolean;
  last_tested_at: string | null;
  /** Config del MCP: `mcp_type`, `native_handler`, `tools_cache` y `credentials_required`. `credentials_required` son los **nombres** de las credenciales que el MCP pide (la UI los usa para pintar el formulario). Nombres, nunca valores: los valores viven en la columna `credentials`, que no sale por este endpoint. */
  mcp_data: {
    [clave: string]: unknown;
  };
  /** ID del ítem del MCP. Es `VARCHAR` en la tabla, aunque referencie un `items.id`. */
  mcp_id: string;
  /** Nombre mostrable, resuelto del ítem, del `mcp_data` o del registro nativo. */
  nombre: string;
  updated_at: string | null;
  workspace_id: number;
};

export type ActiveSkillResponseDto = {
  activated_at: string | null;
  /** Quién la activó. `null` si el usuario ya no existe. */
  activated_by: number | null;
  created_at: string | null;
  /** `id` de la fila de configuración, **no** el id del ítem de la habilidad. */
  id: number;
  is_active: boolean;
  /** ID del ítem de la habilidad. Es `VARCHAR` en la tabla. */
  skill_id: string;
  updated_at: string | null;
  workspace_id: number;
};

export type AddAgentGroupMemberDto = {
  user_id: number;
};

export type AddonResponseDto = {
  /** `one_time` se paga una vez; `recurring` se cobra cada período. */
  addon_type: "one_time" | "recurring";
  /** Agrupador para mostrarlos ordenados. */
  category: string;
  created_at: string;
  description: string | null;
  display_order: number;
  /** Peticiones de API por día que suma cada unidad al tope diario del workspace. */
  grants_api_daily?: number;
  /** Ejecuciones de automatización por día que suma cada unidad. */
  grants_automation_daily?: number;
  /** Declarada pero sin efecto: la dimensión por minuto quedó fuera del modelo. */
  grants_automation_rpm?: number;
  /** Obsoleta: grant mensual del modelo anterior, se conserva por compatibilidad. */
  grants_automation_runs?: number;
  /** Minutos de llamada al mes que suma cada unidad (sube el tope; el consumo lo paga la Energía). */
  grants_call_minutes?: number;
  /** Contactos que suma cada unidad. */
  grants_contacts: number;
  /** Miembros que suma cada unidad. */
  grants_members: number;
  /** Cuentas de Meta (Facebook e Instagram) que suma cada unidad. */
  grants_meta_accounts?: number;
  /** Líneas de WhatsApp que suma cada unidad. */
  grants_wa_lines?: number;
  /** Cuentas de WhatsApp Business que suma cada unidad. */
  grants_wabas?: number;
  id: number;
  name: string;
  /** Planes que NO ven ni compran este complemento. `null` = ninguno. */
  oculto_en_planes?: string[] | null;
  /** Precio por unidad, en USD. */
  price_usd: number;
  /** Identificador estable del complemento. */
  slug: string;
  /** Si trae planes, solo las cuentas en esos planes ven y compran este complemento. `null` = se ofrece a todos los planes. */
  solo_planes?: string[] | null;
  status: "active" | "inactive";
  stripe_price_id: string | null;
  /** Cómo se llama una unidad de este complemento. */
  unit_label: string | null;
  updated_at: string;
};

export type AgendaAvailabilityListResponseDto = {
  data: AgendaAvailabilityRuleResponseDto[];
  has_more: boolean;
  object: "list";
};

export type AgendaAvailabilityRuleInputDto = {
  /** Hora local del workspace en formato HH:MM (24 h), por ejemplo 09:00. */
  end_time: string;
  /** Hora local del workspace en formato HH:MM (24 h), por ejemplo 09:00. */
  start_time: string;
  /** Día de la semana: 0 = domingo … 6 = sábado. */
  weekday: number;
};

export type AgendaAvailabilityRuleResponseDto = {
  end_time: string;
  id: number;
  object: "availability_rule";
  /** `null` = horario general del negocio. */
  resource_id: number | null;
  start_time: string;
  weekday: number;
};

export type AgendaBlockDeletedResponseDto = {
  deleted: boolean;
  id: number;
  object: "agenda_block";
};

export type AgendaBlockListResponseDto = {
  data: AgendaBlockResponseDto[];
  has_more: boolean;
  object: "list";
};

export type AgendaBlockResponseDto = {
  created_at: string;
  ends_at: string;
  id: number;
  object: "agenda_block";
  resource_id: number | null;
  starts_at: string;
  title: string | null;
};

export type AgendaBookingListResponseDto = {
  data: AgendaBookingResponseDto[];
  /** `true` si hay más; pide la siguiente página con `starting_after` = el `id` de la última. */
  has_more: boolean;
  object: "list";
};

export type AgendaBookingResponseDto = {
  /** `true` si la cita ya está en el calendario conectado (Google u Outlook). */
  calendar_synced: boolean;
  contact_id: number;
  created_at: string;
  /** Quién la creó: `met` (un Met), `human` (el panel o una API key) o `contact`. */
  created_by: "met" | "human" | "contact";
  ends_at: string;
  event_type_id: number;
  id: number;
  /** Sede o dirección de la cita presencial. */
  location: string | null;
  modality: "in_person" | "virtual";
  notes: string | null;
  object: "booking";
  resource_id: number;
  starts_at: string;
  status: "confirmed" | "cancelled" | "rescheduled" | "no_show" | "completed";
  updated_at: string;
  /** Enlace de la videollamada, cuando la cita es virtual y el calendario conectado lo creó. */
  video_call_url: string | null;
};

export type AgendaEventTypeListResponseDto = {
  data: AgendaEventTypeResponseDto[];
  has_more: boolean;
  object: "list";
};

export type AgendaEventTypeResponseDto = {
  buffer_after_min: number;
  buffer_before_min: number;
  description: string | null;
  /** Duración de la cita en minutos. Es la que se reserva: no se elige al crear. */
  duration_min: number;
  id: number;
  /** `false` = retirado: no se ofrece ni se puede reservar, pero sus citas se conservan. */
  is_active: boolean;
  /** `both` acepta las dos; al reservar se elige `in_person` o `virtual`. */
  modality: "in_person" | "virtual" | "both";
  /** Nombre del servicio tal como lo ve el cliente («Consulta inicial»). */
  name: string;
  object: "event_type";
  price: number | null;
  /** Recursos que atienden este servicio. Vacío = cualquier recurso activo. */
  resource_ids: number[];
};

export type AgendaOverrideListResponseDto = {
  data: AgendaOverrideResponseDto[];
  has_more: boolean;
  object: "list";
};

export type AgendaOverrideResponseDto = {
  date: string;
  end_time: string | null;
  id: number;
  is_closed: boolean;
  object: "agenda_override";
  resource_id: number | null;
  start_time: string | null;
};

export type AgendaResourceListResponseDto = {
  data: AgendaResourceResponseDto[];
  has_more: boolean;
  object: "list";
};

export type AgendaResourceResponseDto = {
  address: string | null;
  id: number;
  /** `false` = retirado: deja de atender citas nuevas; las suyas se conservan. */
  is_active: boolean;
  /** `staff` = una persona, `location` = una sede, `asset` = una sala o equipo. */
  kind: "staff" | "location" | "asset";
  name: string;
  object: "agenda_resource";
  /** Zona horaria propia del recurso. `null` = la del workspace. */
  timezone: string | null;
};

export type AgendaSlotListResponseDto = {
  data: AgendaSlotResponseDto[];
  /** `true` si el rango tenía más de 200 huecos: pide un rango más corto. */
  has_more: boolean;
  object: "list";
};

export type AgendaSlotResponseDto = {
  ends_at: string;
  /** El inicio, legible en la zona horaria del workspace. */
  label: string;
  object: "slot";
  resource_id: number;
  resource_kind: "staff" | "location" | "asset";
  resource_name: string;
  /** Inicio en UTC. Pásalo **tal cual** en `starts_at` al reservar. */
  starts_at: string;
};

export type AgentAvailableSkillDto = {
  /** `false` si el usuario la pausó. */
  activo: boolean;
  descripcion: string | null;
  /** Logo de la habilidad. `null` si no tiene. */
  foto_principal: string | null;
  /** ID del item de la habilidad. */
  id: number;
  /** `true` si este Met ya la tiene vinculada. */
  linked: boolean;
  /** Handler del primer MCP que pide credenciales, para abrir el formulario correcto. */
  mcp_handler: string | null;
  /** Cuántos MCP distintos trae la habilidad. */
  mcps_count: number;
  nombre: string;
  /** `workspace` = copia local ya contratada; `store` = plantilla global sin contratar. */
  origin: "workspace" | "store";
  /** Largo del prompt base, en caracteres. Va el largo y no el texto: el prompt es configuración interna de la habilidad, no parte de esta vista. */
  prompt_base_length: number;
  /** `true` si algún MCP de la habilidad pide credenciales para funcionar. */
  requires_credentials: boolean;
  /** Estado derivado, no persistido: `active` (lista para invocar tools), `pending_credentials` (su MCP necesita credenciales y faltan) o `inactive` (pausada por el usuario). */
  status: "active" | "pending_credentials" | "inactive";
};

export type AgentAvailableSkillsResponseDto = {
  skills: AgentAvailableSkillDto[];
};

export type AgentConfigRestoreResponseDto = {
  agent: AgentResponseDto;
  /** Si la restauración cambió algo. `false` cuando esa versión ya era la configuración de hoy: no se escribió nada ni se creó una versión, y `version` es la vigente. */
  changed: boolean;
  object: "agent_config_restore";
  /** Si también se restauró el prompt. Un Met que toma su prompt de otro (contratado de la tienda) no lo cambia por aquí, igual que al editarlo: queda en `false`. */
  prompt_restored: boolean;
  /** La versión nueva que dejó la restauración (`source: restore`). */
  version: AgentConfigVersionResponseDto;
};

export type AgentConfigVersionListResponseDto = {
  data: AgentConfigVersionSummaryDto[];
};

export type AgentConfigVersionPromptDto = {
  /** Huella (sha256) del prompt de esa versión. */
  hash: string;
  /** `true` si es el prompt que el Met tiene ahora. */
  is_current: boolean;
  /** La versión del historial del prompt con ese texto (`GET …/prompt-versions/{id}`). `null` si es el prompt actual o si no quedó en el historial. */
  prompt_version_id: number | null;
};

export type AgentConfigVersionResponseDto = {
  actor_kind: "user" | "api_key" | "met" | "system";
  /** Quién hizo el cambio, legible. */
  actor_label: string | null;
  /** Qué cambió frente a la versión anterior. `initial` es el estado que tenía el Met antes del primer cambio registrado. */
  changes: Array<"initial" | "prompt" | "disabled_tools" | "tool_rules" | "prompt_config" | "level" | "skills" | "functions">;
  /** Huella (sha256) de la configuración: dos versiones con la misma huella son la misma configuración. */
  config_hash: string;
  created_at: string;
  /** Herramientas apagadas en esta versión (claves de tool). */
  disabled_tools: string[];
  /** Funciones IA vinculadas en esta versión. */
  functions: AgentConfigVersionSkillDto[];
  id: number;
  /** Nivel con que corre el Met con esta configuración. `null` si usa el de la plataforma. */
  level: "agil" | "brillante" | "genio" | null;
  note: string | null;
  object: "agent_config_version";
  prompt: AgentConfigVersionPromptDto;
  /** Huella (sha256) del prompt de ese momento. */
  prompt_hash: string;
  /** Si esta versión salió de restaurar otra, cuál. */
  restored_from_version: number | null;
  skills: AgentConfigVersionSkillDto[];
  /** Por dónde llegó el cambio. */
  source: "panel" | "api" | "mcp" | "training" | "restore" | "bootstrap" | "system";
  /** Reglas del Met sobre sus herramientas en esta versión. `null` si no tenía. */
  tool_rules: {
    [clave: string]: unknown;
  } | null;
  /** Número de versión dentro del Met: 1 es la más vieja. */
  version: number;
};

export type AgentConfigVersionSkillDto = {
  id: number;
  /** Nombre actual de la habilidad o Función. `null` si ya no existe. */
  name: string | null;
};

export type AgentConfigVersionSummaryDto = {
  actor_kind: "user" | "api_key" | "met" | "system";
  /** Quién hizo el cambio, legible. */
  actor_label: string | null;
  /** Qué cambió frente a la versión anterior. `initial` es el estado que tenía el Met antes del primer cambio registrado. */
  changes: Array<"initial" | "prompt" | "disabled_tools" | "tool_rules" | "prompt_config" | "level" | "skills" | "functions">;
  /** Huella (sha256) de la configuración: dos versiones con la misma huella son la misma configuración. */
  config_hash: string;
  created_at: string;
  id: number;
  note: string | null;
  object: "agent_config_version";
  /** Huella (sha256) del prompt de ese momento. */
  prompt_hash: string;
  /** Si esta versión salió de restaurar otra, cuál. */
  restored_from_version: number | null;
  /** Por dónde llegó el cambio. */
  source: "panel" | "api" | "mcp" | "training" | "restore" | "bootstrap" | "system";
  /** Número de versión dentro del Met: 1 es la más vieja. */
  version: number;
};

export type AgentDisabledToolsResponseDto = {
  disabled_tools: string[];
};

export type AgentFunctionLinksResponseDto = {
  /** `function_id` de cada función vinculada, sin orden garantizado. */
  linked_ids: number[];
};

export type AgentGroupAssignmentRuleDto = {
  /** Clave del campo en la data del contacto: de sistema con `$` (`$region`), personalizada sin él. */
  field: string;
  /** `in` = es uno de; `contains` = contiene; `member` = el valor del campo nombra al asesor. */
  operator: "in" | "contains" | "member";
  /** Miembro del grupo que recibe el chat. `null` con `member`. */
  user_id?: number | null;
  /** Valores a comparar (sin distinguir mayúsculas ni tildes). Vacío con `member`. */
  values: string[];
};

export type AgentGroupAssignmentRuleResponseDto = {
  /** Clave del campo en la data del contacto (`$region`, `$city`, o un campo personalizado). */
  field: string;
  /** `in` = es uno de; `contains` = contiene; `member` = el valor del campo nombra al asesor. */
  operator: "in" | "contains" | "member";
  /** Miembro del grupo que recibe el chat. `null` cuando el operador es `member`. */
  user_id: number | null;
  values: string[];
};

export type AgentGroupMemberResponseDto = {
  email: string;
  /** ID del usuario miembro del grupo. */
  id: number;
  name: string;
};

export type AgentGroupOkResponseDto = {
  /** Siempre `true`. Si algo falla, la respuesta es un error, no `ok: false`. */
  ok: true;
};

export type AgentGroupResponseDto = {
  /** Reglas de asignación, en orden: cuando un chat del grupo necesita asesor (transferencia del Met, o un flujo que lo mete sin responsable), la primera que coincide con la data del contacto decide. Sin coincidencia, sigue el reparto normal. Vacío si el grupo no tiene reglas. */
  assignment_rules: AgentGroupAssignmentRuleResponseDto[];
  /** Asignación automática de chats (round-robin): cuando un flujo mete un chat sin asesor en este grupo, se reparte en rotación entre los miembros. Apagada por defecto. */
  auto_assign: boolean;
  created_at: string;
  id: number;
  /** Miembros del grupo, ordenados por nombre. Vacío si todavía no tiene ninguno. */
  members: AgentGroupMemberResponseDto[];
  /** Nombre del grupo. Es único dentro del workspace. */
  name: string;
  /** Cómo va la fila de cada tema, en el orden de `topics`. Vacío si el grupo no tiene temas. */
  topic_turns: AgentGroupTopicTurnResponseDto[];
  /** Turnos por tema (configuración avanzada): cada tema lleva su propio turno con los mismos miembros, y quien mete el chat al grupo (el Met o un flujo) dice el tema. Vacío = el grupo reparte en una sola fila. */
  topics: string[];
};

export type AgentGroupTopicTurnResponseDto = {
  /** Miembro que recibió el último chat de este tema. `null` si el tema todavía no repartió. */
  last_assigned_user_id: number | null;
  /** A quién le toca el próximo chat del tema. Si esa persona está «Ausente» al llegar el chat, pasa al siguiente. `null` si el grupo no tiene miembros. */
  next_user_id: number | null;
  topic: string;
};

export type AgentHandoffRulesResponseDto = {
  agent_id: number;
  /** Siempre `agent_handoff_rules`. */
  object: "agent_handoff_rules";
  rules: HandoffRuleResponseDto[];
  /** Versión del contrato de calidad del Met; sube con cada cambio. `null` si aún no tiene. */
  version: number | null;
};

export type AgentMcpDto = {
  foto_principal: string | null;
  /** ID del item MCP. */
  id: number;
  /** Handler del MCP nativo. `null` si es un MCP externo. */
  native_handler: string | null;
  nombre: string;
  /** Habilidades del Met que traen este MCP. */
  skill_refs: AgentMcpSkillRefDto[];
  tools: AgentMcpToolDto[];
};

export type AgentMcpSkillRefDto = {
  /** Allowlist declarada por esa habilidad. `null` = todas las tools. */
  enabled_tools: string[] | null;
  skill_id: number;
  skill_nombre: string;
};

export type AgentMcpsResponseDto = {
  /** Claves de tool desactivadas para este Met. Vacío si no hay ningún override. */
  disabled_tools: string[];
  mcps: AgentMcpDto[];
};

export type AgentMcpToolDto = {
  description: string;
  /** Nombre de la tool dentro del MCP. */
  name: string;
  /** Nombre final que ve el modelo. Es la clave que va en `disabled_tools`. */
  tool_key: string;
};

export type AgentMessageSplitDto = {
  delay_seconds: number | null;
  max_parts: number | null;
  mode: "heredar" | "apagado" | "parrafos";
};

export type AgentPauseStateDto = {
  /** Los Mets pausados. Vacío: todos los de la cuenta. */
  met_ids: number[];
  reason: string | null;
  /** Cuándo se puso. */
  set_at: string;
  /** `null`: no vence. */
  until: string | null;
};

export type AgentResponseDto = {
  /** `false` si el Met está en pausa (no atiende). */
  active: boolean;
  created_at: string | null;
  /** Tools que este Met NO verá, aunque se las traiga una skill o una Función. Son claves de tool (`mcp_<handler>_<tool>`), no nombres visibles. */
  disabled_tools: string[];
  /** Llave externa con que lo reconoce tu código. `null` si no tiene. */
  external_key: string | null;
  /** ID del Met. Es el mismo id del item en la colección `_mets`. */
  id: number;
  /** Prompt de sistema del Met, tal cual está configurado. `null` si no tiene. */
  instructions: string | null;
  /** Partir la respuesta de este Met: `mode` (`heredar`, `apagado` o `parrafos`), `max_parts` y `delay_seconds` (`null` = sin fijar: tope de 15 burbujas y la espera de la cuenta). Con `heredar` decide la cuenta; el nodo Met de un flujo manda por encima. */
  message_split: AgentMessageSplitDto;
  /** Para qué existe este Met. `null` si no se definió. */
  mission: string | null;
  /** Nivel del Met: `agil`, `brillante` o `genio` — el mismo valor que se manda al crearlo o actualizarlo. `null` si usa el default de la plataforma. Desde el 20-oct-2026 es el nivel y no el id técnico del modelo: qué modelo provee cada nivel lo decide y lo actualiza Meteor, sin cambiar tu integración. */
  model: "agil" | "brillante" | "genio" | null;
  /** Nombre con el que se lo invoca y con el que aparece en los selectores. */
  name: string;
  /** Siempre `agent`. Distingue el tipo de objeto en respuestas mezcladas. */
  object: "agent";
  /** Nivel comercial derivado del modelo. `null` si el Met no fija modelo. */
  tier: "agil" | "brillante" | "genio" | null;
  /** Cargo del Met, el subtítulo que lo describe en una línea. `null` si no tiene. */
  title: string | null;
  /** Reglas del Met sobre sus herramientas (`bloqueos` y `traspasos`), tal como se guardaron. `null` si no tiene. Ver `UpdateAgentDto.tool_rules`. */
  tool_rules: {
    [clave: string]: unknown;
  } | null;
  /** «Escribiendo…» mientras este Met prepara la respuesta: `heredar` (usa el ajuste del workspace, que solo aplica a WhatsApp), `si` o `no`. El nodo Met de un flujo manda por encima. */
  whatsapp_typing: "heredar" | "si" | "no";
};

export type AgentSkillBatchDto = {
  operations: AgentSkillBatchOperationDto[];
};

export type AgentSkillBatchOperationDto = {
  linked: boolean;
  operation_id: string;
  source_skill_id: number;
  target_skill_id: number;
};

export type AgentSkillLinkResponseDto = {
  agent_id: number;
  /** `true` tras vincular, `false` tras desvincular. Las dos operaciones son idempotentes. */
  linked: boolean;
  /** Siempre `agent_skill_link`. */
  object: "agent_skill_link";
  skill_id: number;
};

export type AgentSkillResponseDto = {
  /** `false` si la skill está pausada; sus tools no se le ofrecen al modelo. */
  active: boolean;
  description: string | null;
  /** ID de la skill. */
  id: number;
  name: string;
  /** Siempre `agent_skill`. */
  object: "agent_skill";
};

export type AgentToolResponseDto = {
  description: string | null;
  /** `true` si está desactivada para este Met: existe, pero no se le ofrece al modelo. */
  disabled: boolean;
  /** Nombre final que ve el modelo (`mcp_<handler>_<tool>` o el de la Función). */
  name: string;
  /** De dónde sale la tool: `function` (una Función IA del Met), `skill` (la trae un MCP de una skill vinculada), `collection` (nativa sobre colecciones e ítems) o `internal` (el resto de la gestión nativa). */
  source: "collection" | "skill" | "function" | "internal";
};

export type AgentToolsResponseDto = {
  tools: AgentToolResponseDto[];
};

export type AiFieldRunResponseDto = {
  collection_id: number;
  created_at: string;
  /** Celdas que fallaron (no se escribieron). */
  failed: number;
  field: string;
  finished_at: string | null;
  /** `true` si puede haber más filas después de las que tomó esta corrida. Para seguir, cuando termine vuelve a llamar con `starting_after` = `next_starting_after`: así no se repite ninguna fila, tampoco con `only_empty: false`. Con `item_ids` siempre es `false`. */
  has_more: boolean;
  /** Id opaco de la corrida. */
  id: string;
  /** `false` si la pidió una key `met_test_`. */
  livemode: boolean;
  /** Con `has_more: true`, el id desde el que sigue la próxima llamada (pásalo en `starting_after`). */
  next_starting_after: number | null;
  object: "ai_field_run";
  only_empty: boolean;
  /** Filas ya intentadas. */
  processed: number;
  /** Filas que tomó esta corrida. */
  requested: number;
  started_at: string | null;
  /** `queued` y `running` siguen; `completed` terminó todas las filas pedidas; `stopped` se detuvo antes (mira `stop_reason`); `failed` no pudo seguir. */
  status: "queued" | "running" | "completed" | "stopped" | "failed";
  /** `energy_depleted`: se acabó la Energía (recarga y vuelve a llamar); `plan_inactive`: el plan no está activo; `interrupted`: dejó de avanzar a mitad (el servidor se reinició); `error`: falló algo de nuestro lado. */
  stop_reason: "energy_depleted" | "plan_inactive" | "workspace_paused" | "account_closing" | "interrupted" | "error" | null;
  /** Celdas que quedaron escritas. Cada una se cobró en Energía. */
  succeeded: number;
};

export type AiFieldValueResponseDto = {
  collection_id: number;
  /** El `name` del campo IA. */
  field: string;
  item_id: number;
  object: "ai_field_value";
  /** Lo que quedó escrito en la celda. */
  value: string;
};

/** Sobre en el que viaja toda respuesta correcta de la API. El recurso está en `data`. Los SDKs oficiales lo desenvuelven por ti; un cliente hecho a mano tiene que leer `.data`. */
export type ApiEnvelope = {
  /** Siempre `true` en una respuesta 2xx. */
  success: true;
};

/** Cuerpo de error de la API pública. `error.type` es una lista cerrada de 5 valores que el SDK mapea 1:1 a clases de excepción; `error.code` es más específico y crece con el tiempo. `request_id` es buscable en el Workbench (Ajustes → Desarrolladores → Actividad → Registros). */
export type ApiError = {
  error: {
    /** Código específico, en inglés (contrato de máquina). Ej.: `invalid_api_key`, `missing_scope`, `quota_exceeded`, `test_mode_restricted`. */
    code: string;
    /** Datos para decidir sin leer `message`. Hoy solo en el tope de contactos (`reason: "contacts_limit"`): en el 403 `workspace_blocked` de una cuenta bloqueada por tope y en el 409 `contacts_limit_reached` de un alta que la dejaría en el tope. */
    details?: {
      /** Las salidas posibles, con su ruta cuando se hacen por API. */
      actions: Array<{
          action: "buy_contacts_pack" | "remove_contacts" | "check_health";
          addon_slug?: string;
          contacts_per_unit?: number;
          count?: number;
          method?: "GET" | "POST" | "DELETE";
          path?: string;
          /** `panel`: se hace en el panel de Meteor de la cuenta. */
          where?: "panel";
        }>;
      /** Tope del plan, con los paquetes activos. */
      contacts_max: number;
      /** Cuántos hay que sacar para volver a operar (o, en el 409, para que el alta quepa): la cuenta se bloquea al llegar al tope. */
      contacts_to_remove: number;
      /** Contactos que cuenta el tope. */
      contacts_used: number;
      /** Cuántos tiene por encima del tope (0 si está justo en él). */
      over_by: number;
      reason: "contacts_limit";
      workspace_id: number;
    };
    /** Texto en español, para que lo lea una persona. */
    message: string;
    /** Campo que causó el error, cuando aplica. */
    param?: string;
    /** Solo en `energy_depleted` (402): la página del panel de Met donde se recarga Energía (Facturación). Ábrela con una sesión del workspace. */
    recharge_url?: string;
    /** Solo en `idempotency_in_progress` (409) de un `POST /workspaces/{workspaceId}/runs` cuyo run ya se creó: su id. Léelo con `GET /runs/{id}` en vez de reintentar. */
    run_id?: string;
    /** Clase del error. Lista cerrada; el SDK la mapea a una excepción tipada. */
    type: "authentication_error" | "invalid_request_error" | "rate_limit_error" | "agent_error" | "api_error";
  };
  /** Identificador de la request. **Guárdalo**: es buscable en el Workbench y es lo primero que pide soporte. */
  request_id?: string;
  /** Siempre `false` en un error. */
  success: false;
};

export type ApprovalDto = {
  /** Qué acción es, en palabras («Publicar una imagen en Instagram», «Crear una factura en Siigo»). */
  action: string;
  /** Lo que pidió cambiar quien la devolvió (`rejection_reason: changes_requested`). */
  change_request: string | null;
  /** Cuándo se decidió (aprobada, rechazada o reemplazada). `null` mientras espera. */
  decided_at: string | null;
  /** Quién decidió. `null` mientras espera, y cuando la reemplazó otra solicitud (nadie la decidió). */
  decided_by: ApprovalPersonDto | null;
  /** Los mismos datos, uno por elemento («Monto: 120000», «Concepto: Plan mensual»). Sin URLs, ids, credenciales ni datos de contacto de clientes. */
  details: string[];
  /** Lo que redactó el Met (el texto o la instrucción de la pieza), hasta 2.000 caracteres. `null` si no hay. */
  draft: string | null;
  /** Id de la aprobación (UUID). Es el `approval_id` que trae la respuesta del Run. */
  id: string;
  /** `false` solo si la pidió un Run disparado con una key de test (`met_test_`). */
  livemode: boolean;
  /** Quién la pidió. */
  met: ApprovalMetDto;
  object: "approval";
  /** Dónde nació el pedido: `api_run` (un Run de la API; ver `run_id`), `routine` (un paso de una rutina), `channel` (atendiendo a un contacto por un canal) o `panel` (el chat del panel). */
  origin: "api_run" | "routine" | "channel" | "panel";
  preview: ApprovalPreviewDto;
  /** Solo con `status: rejected`: `rejected`, `changes_requested` (pidieron un cambio) o `replaced`. */
  rejection_reason: "rejected" | "changes_requested" | "replaced" | null;
  /** La aprobación más nueva que reemplazó a esta (`rejection_reason: replaced`). */
  replaced_by: string | null;
  /** Cuándo quedó esperando. */
  requested_at: string;
  /** Lo que salió al ejecutarla. `null` mientras no se ejecuta. */
  result: ApprovalResultDto | null;
  /** El Run de la API que la pidió. `null` si no nació de un Run. */
  run_id: string | null;
  /** `pending`: espera a una persona. `approved`: una persona la aprobó y se está ejecutando. `executed`: se ejecutó. `failed`: se aprobó pero falló al ejecutarse. `rejected`: no se hizo (la rechazaron, pidieron un cambio o la reemplazó otra más nueva; ver `rejection_reason`). */
  status: "pending" | "approved" | "rejected" | "executed" | "failed";
  /** Sobre qué, en una línea: los datos para decidir, separados por « · ». */
  summary: string;
};

export type ApprovalListPageDto = {
  data: ApprovalDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type ApprovalMetDto = {
  /** `id` del Met que la pidió. `null` cuando la pidió el Met principal del workspace. */
  id: number | null;
  name: string | null;
};

export type ApprovalPersonDto = {
  name: string | null;
  /** `users.id` de quien decidió: el mismo id que trae `GET /workspaces/{workspaceId}/team`. */
  user_id: number;
};

export type ApprovalPreviewDto = {
  /** Lo que gastaría en pauta («20.000 al día»). `null` si la acción no gasta pauta. */
  budget: string | null;
  /** Las imágenes que se publicarían, para verlas antes de decidir. Vacío si la acción no publica imágenes. */
  images: string[];
  /** El texto que se publicaría o enviaría (caption, mensaje), acortado. `null` si la acción no lleva texto. */
  text: string | null;
};

export type ApprovalResultDto = {
  /** Si falló: por qué, como código estable (`execution_failed`: la herramienta respondió con un error; `interrupted`: se cortó antes de terminar; `draft_changed`: el borrador del flujo cambió entre el pedido y la aprobación, así que no se publicó; `flow_changed`: lo mismo al correr un flujo o probar un nodo). `null` si salió bien. El error del proveedor no sale por la API: se ve en Met. Con `draft_changed` y `flow_changed`, `text` trae el motivo y qué hacer. */
  error_code: "execution_failed" | "interrupted" | "draft_changed" | "flow_changed" | null;
  /** Las piezas que produjo (la imagen o el video generados, el PDF emitido). */
  files: ApprovalResultFileDto[];
  /** `true` si la acción se ejecutó; `false` si falló al ejecutarse. */
  ok: boolean;
  /** Lo que salió, en una línea legible (nunca el JSON de la herramienta). */
  text: string;
};

export type ApprovalResultFileDto = {
  kind: "image" | "video" | "audio" | "pdf" | "file";
  mime_type: string;
  name: string;
  url: string;
};

export type AudioResultDto = {
  met_id: number;
  mime_type: string;
  object: "audio";
  /** El nivel de calidad de la voz del Met, que es también el que decide la tarifa de Energía. */
  quality: "high" | "standard";
  /** La nota de voz. Es pública: puedes mandarla por WhatsApp como audio. */
  url: string;
};

export type AutomationDeletedResponseDto = {
  message: string;
};

export type AutomationResponseDto = {
  /** Config extra de la acción. Forma libre; `ai_field` usa `{ field }`. */
  action_config: {
    [clave: string]: unknown;
  };
  /** Qué ejecuta: un flujo, un campo de IA o un proceso administrado. */
  action_kind: "flow" | "ai_field" | "system_job";
  /** Contrato explícito de qué puede editar esta fila. */
  capabilities: ManagedAutomationCapabilitiesDto;
  category?: string | null;
  /** Colección sobre la que aplica, si el tipo de disparador la usa. */
  collection_id: number | null;
  /** Condiciones del disparador, sin la metadata de UI. Su forma depende del `trigger_type`: el catálogo declara cuáles acepta cada uno (`conditions_schema`). */
  conditions: {
    [clave: string]: unknown;
  };
  created_at: string;
  description: string | null;
  enabled: boolean;
  /** Flujo que ejecuta. No `null` solo cuando `action_kind` es `flow`. */
  flow_id: string | null;
  /** Nombre del flujo destino, ya resuelto. `null` si la acción no es `flow`. */
  flow_name: string | null;
  /** Emoji. Cae al del tipo de disparador en el catálogo. */
  icon: string | null;
  id: string;
  /** `true` para procesos cuyo handler pertenece al backend. */
  is_system_managed: boolean;
  last_run?: SystemAutomationRunDto | null;
  /** Si deja la marca «🔁 Automatización … ejecutada» en el chat del contacto. `false` para las que corren en cada mensaje (un registro de consentimiento, una compuerta): ahí la marca es una línea de ruido por mensaje. */
  log_in_chat: boolean;
  /** Valores protegidos a los que vuelve “Restaurar configuración”. */
  managed_defaults: {
    [clave: string]: unknown;
  };
  /** Versión usada para impedir que dos ediciones se sobrescriban. */
  managed_revision: number;
  manual_run: boolean;
  /** Nombre visible. Cae al nombre de la tarea/flujo, y si no, a `(sin nombre)`. */
  name: string;
  /** Por qué quedó pausada. Con texto = la pausó el freno de bucles; `null` = la apagó una persona (o está encendida). */
  paused_reason: string | null;
  system_key?: string | null;
  target_label?: string | null;
  /** DEPRECADO (se retira el 2027-04-22): siempre `null`. Una automatización ya no dispara tareas. */
  task_id: string | null;
  /** DEPRECADO (se retira el 2027-04-22): siempre `null`. Una automatización ya no dispara tareas. */
  task_name: string | null;
  templates: string[];
  /** Tipo del catálogo (`GET /trigger-catalog`). */
  trigger_type: string;
  workspace_id: number;
};

export type AutomationUsageResponseDto = {
  /** Ejecuciones/día extra que aportan los complementos contratados. */
  extra_runs: number;
  /** `warning` desde el 80% del techo, `exceeded` desde el 100% y `runaway` desde el triple — que es donde el despachador deja de correr flujos. */
  level: "ok" | "warning" | "exceeded" | "runaway";
  /** Porcentaje consumido. `null` cuando no hay techo. */
  pct: number | null;
  /** Techo del plan más los complementos. `null` = el plan no define techo. */
  quota: number | null;
  /** Ejecuciones desde el comienzo del día en curso (UTC). No cuenta los envíos de difusiones: desde el 19-nov-2026 no consumen tareas del plan. */
  runs_today: number;
  workspace_id: number;
};

export type AutopilotPauseResultDto = {
  /** `null` cuando se reanudó ahora mismo (`minutes: 0`). */
  paused_until: string | null;
};

export type AutoRechargeConfigResponseDto = {
  /** Cuánto se recarga cada vez, en USD. `null` si no se configuró. */
  amount_usd: number | null;
  /** `true` cuando la PRÓXIMA recarga ya no cabe en el tope — que no es lo mismo que haber gastado el tope entero: con tope 200, gastado 180 y monto 50, la recarga ya está frenada. Mientras sea `true` no se cobra; se reanuda solo el primer día del mes siguiente. */
  capped: boolean;
  /** `true` si la recarga automática está encendida. */
  enabled: boolean;
  /** `true` si hay una tarjeta guardada para cobrar. */
  has_card: boolean;
  /** Motivo del último intento fallido, si lo hubo. */
  last_error: string | null;
  /** Gasto de la recarga automática en el mes en curso, en USD. El mes corta en la zona horaria del workspace, y el contador vuelve a cero solo (no hay que pedir nada el día 1). Cuenta cobros **automáticos**: una recarga manual es un acto deliberado y no consume el tope. */
  month_spent_usd: number;
  /** Techo de gasto de la recarga automática por mes, en USD. `null` = sin tope. */
  monthly_cap_usd: number | null;
  /** `active` mientras funcione; `failed` tras un cobro rechazado. */
  status: string | null;
  /** Saldo, en USD, por debajo del cual se dispara la recarga. */
  threshold_usd: number;
};

export type AvailableVariableDto = {
  /** Ayuda para elegirla: la descripción de la variable de workspace, o la etiqueta del campo de contacto. Ausente en los campos de sistema. */
  description?: string;
  /** De dónde sale el valor al resolver. */
  source: "workspace" | "contact";
  /** Tipo declarado. Los campos de sistema del contacto siempre son `text`. */
  type: string;
  /** Token sin el `$`: en la plantilla se escribe `$workspace.horario_atencion`. */
  variable: string;
};

export type BalanceTransactionResponseDto = {
  /** Monto del movimiento en USD: positivo acredita, negativo debita. */
  amount_usd: number;
  balance_after: number;
  balance_before: number;
  created_at: string;
  created_by: number | null;
  id: number;
  reason: string | null;
  reference_id: string | null;
  /** Qué originó el movimiento; junto con `reference_id` lleva al origen. */
  reference_table: string | null;
  /** `recharge` es una compra de Energía, `bonus` un regalo, `plan_credit` la Energía incluida en el plan, `consumption` un débito por uso y `refund` una devolución. */
  type: "recharge" | "bonus" | "consumption" | "refund" | "plan_credit";
  workspace_id: number;
};

export type BaseDescarteDto = {
  /** Fila de la hoja, contada desde 1 sin el encabezado. */
  fila: number;
  motivo: string;
  valor: string;
};

export type BaseExclusionDto = {
  motivo: string;
  telefono: string;
};

export type BaseSubidaDto = {
  /** Nombre de la columna que trae el teléfono. */
  columna_telefono: string;
  encabezado?: EncabezadoDeBaseDto;
  /** `phone_number_id` de la línea de WhatsApp que envía. */
  line_id: string;
  /** Hasta 100.000 filas (`MAX_FILAS_BASE`). */
  rows: Record<string, unknown>[];
  template_language: string;
  template_name: string;
  /** Valores de `{{1}}…{{n}}` del cuerpo, en orden. */
  variables?: VariableDeBaseDto[];
};

export type BrandKitAudienceDto = {
  description: string | null;
  name: string;
  needs: string[];
};

export type BrandKitDto = {
  audiences: BrandKitAudienceDto[];
  brand_name: string | null;
  /** `false` si el negocio todavía no armó su kit: el resto viene vacío. */
  configured: boolean;
  /** Los temas de contenido de la marca. */
  content_pillars: BrandKitPillarDto[];
  hashtags: string[];
  /** La imagen de referencia de la marca, si se subió una. */
  key_visual_url: string | null;
  languages: string[];
  logo_url: string | null;
  markets: string[];
  niche: string | null;
  object: "brand_kit";
  primary_language: string | null;
  /** Sube cada vez que el kit cambia. */
  revision: number | null;
  visual: BrandKitVisualDto;
  voice: BrandKitVoiceDto;
};

export type BrandKitPillarDto = {
  name: string;
  purpose: string | null;
  topics: string[];
};

export type BrandKitVisualDto = {
  image_style: string[];
  logo_placement: string | null;
  /** Colores de la marca. */
  palette: string[];
  typography: string[];
};

export type BrandKitVoiceDto = {
  /** Frases que la marca no usa. */
  banned_phrases: string[];
  point_of_view: "first" | "second" | "third" | "mixed" | null;
  signature_phrases: string[];
  tone: string[];
};

export type BroadcastDeletedResponseDto = {
  deleted: true;
};

export type BroadcastDetailDto = {
  /** Por qué se canceló, en palabras para quien la lanzó. Lo escribe Meteor cuando la cancela sola porque la cuenta de WhatsApp rechazaba los mensajes (`cancelled_by_system`); una cancelación manual lo deja en `null`. */
  cancel_reason?: string | null;
  /** `true` si la canceló Meteor y no una persona. */
  cancelled_by_system?: boolean;
  /** Qué manda la difusión: `flow` corre un flujo por contacto del segmento; `lista` manda una plantilla aprobada directo a cada teléfono de una base subida, sin crear contactos (el contacto nace solo si la persona contesta). */
  content_kind: "flow" | "template" | "lista";
  created_at: string;
  /** Usuario que la creó. `null` si la creó una automatización. */
  created_by: number | null;
  /** Destinatarios a los que WhatsApp **acusó entrega** (`delivered` o `read`) del mensaje que les mandó la difusión. A diferencia de `sent_count`, cuenta también a los que siguen con el flujo en curso (por ejemplo, esperando un `wait_hours`). Un destinatario con un mensaje rechazado por el proveedor no cuenta, aunque otro mensaje suyo haya llegado. En una plantilla manual o recurrente suma todas sus corridas. Se calcula al pedir el detalle. */
  delivered_count: number;
  /** Destinatarios cuyo flujo falló o no se pudo arrancar. */
  failed_count: number;
  /** Condiciones del segmento, tal como se guardaron. Se combinan con AND; vacío significa "todos los contactos". */
  filters: {
      [clave: string]: unknown;
    }[];
  /** Cuándo llegó a un estado terminal. `null` mientras siga viva. */
  finished_at: string | null;
  /** UUID del flujo publicado que se ejecuta por cada contacto del segmento. `null` en una difusión a una base subida (`content_kind: 'lista'`), que manda una plantilla directa y no corre flujo. */
  flow_id: string | null;
  /** Nombre del flujo que ejecuta. `null` si el flujo ya no existe. */
  flow_name: string | null;
  /** Solo en cuentas con la Ley 2300 encendida y cuando la hora programada cae fuera de la franja legal de contacto (Colombia: lunes a viernes de 7:00 a 19:00, sábados de 8:00 a 15:00, nunca domingos ni festivos): a qué hora sale de verdad y si se va a pausar. `null` si sale a su hora. */
  horario_legal?: BroadcastHorarioLegalDto | null;
  /** Cuándo se confirmó que salga igual en la franja legal. */
  horario_legal_confirmado_at?: string | null;
  /** Quién confirmó que salga igual (id de usuario). */
  horario_legal_confirmado_por?: number | null;
  /** UUID de la difusión. */
  id: string;
  /** Nombre con el que la ves en el listado. */
  name: string;
  /** Próximo disparo calculado de una difusión recurrente. */
  next_run_at: string | null;
  /** Desde cuándo está pausada porque la Ley 2300 la habría enviado otro día (un festivo, un domingo o de noche a la mañana siguiente). Mientras tenga valor no sale: espera que la envíes igual (`POST /broadcasts/{id}/horario-legal/confirmar` desde el panel) o la canceles. Sin decisión en 7 días, se cancela. `null` si no está pausada. */
  pausada_por_horario_legal_at?: string | null;
  /** Hasta cuándo espera porque su línea de WhatsApp llegó al tope diario de mensajes: lo que no alcanzó a salir sigue a partir de esta fecha. `null` si no está esperando. */
  pospuesta_hasta?: string | null;
  recurrence: "none" | "daily" | "weekly" | "monthly";
  /** Día del mes del disparo, 1–31 (se ajusta en meses cortos). Solo `monthly`. */
  recurrence_dom: number | null;
  /** Día de la semana del disparo, 0 = domingo. Solo con `recurrence: "weekly"`. */
  recurrence_dow: number | null;
  /** Hora local del disparo automático, `HH:MM` en 24 h. Solo si es recurrente. */
  recurrence_time: string | null;
  /** Solo en `lista`: cuántos de la base contestaron (y se volvieron contacto). */
  replied_count: number;
  /** La hora real a la que habría salido, calculada al pausarla. */
  salida_legal_at?: string | null;
  /** ISO 8601. Solo tiene valor con `send_mode: "scheduled"`. */
  scheduled_at: string | null;
  /** `now` la toma el próximo tick; `scheduled` espera `scheduled_at`; `manual` es una plantilla que dispara un nodo de flujo; `recurring` se dispara sola. */
  send_mode: "now" | "scheduled" | "manual" | "recurring";
  /** Destinatarios cuyo **flujo terminó** bien (`success`). No es «mensajes entregados»: un flujo con esperas (`wait_hours`) deja al destinatario en curso hasta que la corrida cierra, aunque el mensaje ya haya llegado, y un mensaje que Meta acepta y rechaza minutos después también cuenta aquí. Lo entregado está en `delivered_count` (listado y detalle) y en `GET /broadcasts/{id}/recipients`. */
  sent_count: number;
  /** Si esta fila es una **corrida** disparada desde una plantilla manual o recurrente, aquí va el id de esa plantilla. `null` en las difusiones normales. */
  source_broadcast_id: string | null;
  /** Cuándo empezó a despacharse. `null` mientras no arrancó. */
  started_at: string | null;
  /** `draft` es la plantilla manual en reposo; `scheduled` espera su turno; `running` está despachando; `completed` y `cancelled` son terminales. */
  status: "draft" | "scheduled" | "running" | "completed" | "cancelled";
  /** Solo en `lista`: la línea emisora (`line_id`, el `phone_number_id`), la plantilla, sus variables (columna de la base o texto fijo) y el encabezado. */
  template_config: {
    [clave: string]: unknown;
  } | null;
  /** Techo de envíos por minuto que respeta el despachador, de 1 a 400. Una difusión guardada antes del 19-nov-2026 con más sale igual a 400. */
  throttle_per_minute: number;
  /** Zona horaria IANA con la que se interpreta `recurrence_time`. */
  timezone: string | null;
  /** Contactos que quedaron materializados como destinatarios. */
  total_recipients: number;
  updated_at: string;
  workspace_id: number;
};

export type BroadcastHorarioLegalDto = {
  /** ¿La salida real cae otro día (hora Colombia) que la programada? */
  cambia_de_dia: boolean;
  /** El aviso en palabras, listo para mostrar. */
  mensaje: string;
  /** Por qué no sale a su hora. */
  motivo: "festivo" | "domingo" | "fuera_de_franja";
  /** Ya está pausada esperando tu decisión. */
  pausada: boolean;
  /** La hora programada (o la de creación, si es «ahora»). */
  programada_a: string;
  /** La hora real de salida: la siguiente apertura de la franja legal. */
  sale_a: string;
  /** Si está pausada y nadie decide, cuándo se cancela. */
  se_cancela_a: string | null;
  /** Todavía no, pero se va a pausar cuando llegue su hora porque saldría otro día. */
  se_pausara: boolean;
};

export type BroadcastListaPreviewDto = {
  /** Avisos cuando la base supera lo que queda hoy de alguno de los dos límites. */
  avisos: string[];
  /** Personas nuevas a las que la línea todavía puede escribirle hoy según su nivel en Meta (`null` = sin dato). */
  cupo_meta_restante_hoy: number | null;
  /** Filas sin teléfono, con teléfono inválido o repetidas. */
  descartados: number;
  /** Las primeras 50 filas descartadas, con su motivo. */
  descartes: BaseDescarteDto[];
  descartes_por_motivo: {
    [clave: string]: number;
  };
  /** Teléfonos de la base que ya son contactos bloqueados, dados de baja o excluidos por Meta. */
  excluidos: number;
  /** Las primeras 50 exclusiones, con su motivo. */
  exclusiones: BaseExclusionDto[];
  /** Cómo le llegaría el mensaje a las tres primeras filas. */
  muestra: string[];
  /** El cuerpo de la plantilla, cuántas variables lleva y el formato del encabezado. */
  plantilla: Record<string, unknown>;
  /** Siempre `null`: desde el 19-nov-2026 una difusión no consume tareas del plan. Se conserva para no romper a quien ya lo lee. */
  tareas_restantes_hoy: number | null;
  /** Teléfonos que sí recibirían la plantilla. */
  validos: number;
};

export type BroadcastListItemDto = {
  /** Por qué se canceló, en palabras para quien la lanzó. Lo escribe Meteor cuando la cancela sola porque la cuenta de WhatsApp rechazaba los mensajes (`cancelled_by_system`); una cancelación manual lo deja en `null`. */
  cancel_reason?: string | null;
  /** `true` si la canceló Meteor y no una persona. */
  cancelled_by_system?: boolean;
  /** Qué manda la difusión: `flow` corre un flujo por contacto del segmento; `lista` manda una plantilla aprobada directo a cada teléfono de una base subida, sin crear contactos (el contacto nace solo si la persona contesta). */
  content_kind: "flow" | "template" | "lista";
  created_at: string;
  /** Usuario que la creó. `null` si la creó una automatización. */
  created_by: number | null;
  /** Destinatarios a los que WhatsApp **acusó entrega** (entregado, leído o reproducido): a cuántos les llegó, que `sent_count` no dice. `null` cuando WhatsApp todavía no confirmó nada de esta difusión (recién salida, sin mensajes, o anterior a que Meteor guardara los acuses): no es 0. En una plantilla manual o recurrente suma sus corridas. El detalle (`GET /broadcasts/{id}`) lo calcula aparte y en difusiones antiguas puede diferir. */
  delivered_count?: number | null;
  /** Destinatarios cuyo flujo falló o no se pudo arrancar. */
  failed_count: number;
  /** Condiciones del segmento, tal como se guardaron. Se combinan con AND; vacío significa "todos los contactos". */
  filters: {
      [clave: string]: unknown;
    }[];
  /** Cuándo llegó a un estado terminal. `null` mientras siga viva. */
  finished_at: string | null;
  /** UUID del flujo publicado que se ejecuta por cada contacto del segmento. `null` en una difusión a una base subida (`content_kind: 'lista'`), que manda una plantilla directa y no corre flujo. */
  flow_id: string | null;
  /** Nombre del flujo que ejecuta. `null` si el flujo ya no existe. */
  flow_name: string | null;
  /** Solo en cuentas con la Ley 2300 encendida y cuando la hora programada cae fuera de la franja legal de contacto (Colombia: lunes a viernes de 7:00 a 19:00, sábados de 8:00 a 15:00, nunca domingos ni festivos): a qué hora sale de verdad y si se va a pausar. `null` si sale a su hora. */
  horario_legal?: BroadcastHorarioLegalDto | null;
  /** Cuándo se confirmó que salga igual en la franja legal. */
  horario_legal_confirmado_at?: string | null;
  /** Quién confirmó que salga igual (id de usuario). */
  horario_legal_confirmado_por?: number | null;
  /** UUID de la difusión. */
  id: string;
  /** Cuándo se disparó por última vez. Solo en manuales/recurrentes. */
  last_run_at?: string | null;
  /** Nombre con el que la ves en el listado. */
  name: string;
  /** Próximo disparo calculado de una difusión recurrente. */
  next_run_at: string | null;
  /** Desde cuándo está pausada porque la Ley 2300 la habría enviado otro día (un festivo, un domingo o de noche a la mañana siguiente). Mientras tenga valor no sale: espera que la envíes igual (`POST /broadcasts/{id}/horario-legal/confirmar` desde el panel) o la canceles. Sin decisión en 7 días, se cancela. `null` si no está pausada. */
  pausada_por_horario_legal_at?: string | null;
  /** Hasta cuándo espera porque su línea de WhatsApp llegó al tope diario de mensajes: lo que no alcanzó a salir sigue a partir de esta fecha. `null` si no está esperando. */
  pospuesta_hasta?: string | null;
  recurrence: "none" | "daily" | "weekly" | "monthly";
  /** Día del mes del disparo, 1–31 (se ajusta en meses cortos). Solo `monthly`. */
  recurrence_dom: number | null;
  /** Día de la semana del disparo, 0 = domingo. Solo con `recurrence: "weekly"`. */
  recurrence_dow: number | null;
  /** Hora local del disparo automático, `HH:MM` en 24 h. Solo si es recurrente. */
  recurrence_time: string | null;
  /** Solo en `lista`: cuántos de la base contestaron (y se volvieron contacto). */
  replied_count: number;
  /** Corridas disparadas desde esta plantilla. Solo en manuales/recurrentes. */
  runs?: BroadcastListItemDto[];
  /** Cuántas corridas tuvo la plantilla. Solo en manuales/recurrentes. */
  runs_count?: number;
  /** La hora real a la que habría salido, calculada al pausarla. */
  salida_legal_at?: string | null;
  /** ISO 8601. Solo tiene valor con `send_mode: "scheduled"`. */
  scheduled_at: string | null;
  /** `now` la toma el próximo tick; `scheduled` espera `scheduled_at`; `manual` es una plantilla que dispara un nodo de flujo; `recurring` se dispara sola. */
  send_mode: "now" | "scheduled" | "manual" | "recurring";
  /** Destinatarios cuyo **flujo terminó** bien (`success`). No es «mensajes entregados»: un flujo con esperas (`wait_hours`) deja al destinatario en curso hasta que la corrida cierra, aunque el mensaje ya haya llegado, y un mensaje que Meta acepta y rechaza minutos después también cuenta aquí. Lo entregado está en `delivered_count` (listado y detalle) y en `GET /broadcasts/{id}/recipients`. */
  sent_count: number;
  /** Si esta fila es una **corrida** disparada desde una plantilla manual o recurrente, aquí va el id de esa plantilla. `null` en las difusiones normales. */
  source_broadcast_id: string | null;
  /** Cuándo empezó a despacharse. `null` mientras no arrancó. */
  started_at: string | null;
  /** `draft` es la plantilla manual en reposo; `scheduled` espera su turno; `running` está despachando; `completed` y `cancelled` son terminales. */
  status: "draft" | "scheduled" | "running" | "completed" | "cancelled";
  /** Solo en `lista`: la línea emisora (`line_id`, el `phone_number_id`), la plantilla, sus variables (columna de la base o texto fijo) y el encabezado. */
  template_config: {
    [clave: string]: unknown;
  } | null;
  /** Techo de envíos por minuto que respeta el despachador, de 1 a 400. Una difusión guardada antes del 19-nov-2026 con más sale igual a 400. */
  throttle_per_minute: number;
  /** Zona horaria IANA con la que se interpreta `recurrence_time`. */
  timezone: string | null;
  /** Contactos que quedaron materializados como destinatarios. */
  total_recipients: number;
  /** Destinatarios a los que no les llegó: el flujo falló o Meta rechazó el mensaje. `null` en los mismos casos que `delivered_count`; ahí solo está `failed_count`. */
  undelivered_count?: number | null;
  updated_at: string;
  workspace_id: number;
};

export type BroadcastListPageDto = {
  data: BroadcastListItemDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type BroadcastPreviewCountResponseDto = {
  /** Cuántos contactos cumplen hoy las condiciones que mandaste. Ya descuenta a los dados de baja (`$subscribed: false`), a los bloqueados y a los que Meta excluyó por un rechazo previo. Incluye a los de `silenced_count`. */
  count: number;
  /** De `count`, cuántos tienen hoy el piloto automático en pausa, apagado o el chat en «Hablar con humano». Siguen siendo destinatarios —su flujo corre—, pero los pasos que les envían mensajes se omiten en silencio (resultado `{ sent: false, silenced: true, reason }`), así que no les llega nada. Es el estado de ahora: una pausa que vence antes del envío deja de silenciar. */
  silenced_count: number;
};

export type BroadcastRecipientDto = {
  /** Difusión (o corrida de la plantilla) a la que pertenece el destinatario. */
  broadcast_id: string;
  /** El contacto. En una difusión a una base subida (`content_kind: 'lista'`) es `null` hasta que la persona contesta: ahí nace su contacto y va su id. */
  contact_id: number | null;
  /** Acuse del proveedor para el mensaje que le mandó la difusión: `sent`, `delivered`, `read`, `played` o `failed`. Se informa aunque el flujo siga en curso (`recipient_status: "dispatched"`, p. ej. esperando un `wait_hours`). `null` si todavía no hay mensaje rastreable. */
  delivery_status: string | null;
  /** Cuándo se arrancó su flujo. */
  dispatched_at: string | null;
  /** Motivo del fallo, tal como lo dio el flujo o el proveedor. */
  error: string | null;
  /** Cuándo terminó su flujo. `null` mientras siga en curso. */
  finished_at: string | null;
  /** Id del mensaje en el chat del contacto, si lo hubo. */
  message_id: number | null;
  /** Resultado del destinatario. Mismos valores que el reporte, sin `excluded`. */
  outcome: "read" | "delivered" | "sent_unconfirmed" | "failed" | "no_message" | "pending" | "in_progress" | "not_sent";
  /** Estado del flujo del destinatario en el despachador (no el del mensaje). */
  recipient_status: "pending" | "dispatched" | "success" | "failed";
  /** Cuándo se guardó el mensaje que se le mandó. */
  sent_at: string | null;
};

export type BroadcastRecipientPageDto = {
  data: BroadcastRecipientDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type BroadcastResponseDto = {
  /** Por qué se canceló, en palabras para quien la lanzó. Lo escribe Meteor cuando la cancela sola porque la cuenta de WhatsApp rechazaba los mensajes (`cancelled_by_system`); una cancelación manual lo deja en `null`. */
  cancel_reason?: string | null;
  /** `true` si la canceló Meteor y no una persona. */
  cancelled_by_system?: boolean;
  /** Qué manda la difusión: `flow` corre un flujo por contacto del segmento; `lista` manda una plantilla aprobada directo a cada teléfono de una base subida, sin crear contactos (el contacto nace solo si la persona contesta). */
  content_kind: "flow" | "template" | "lista";
  created_at: string;
  /** Usuario que la creó. `null` si la creó una automatización. */
  created_by: number | null;
  /** Destinatarios cuyo flujo falló o no se pudo arrancar. */
  failed_count: number;
  /** Condiciones del segmento, tal como se guardaron. Se combinan con AND; vacío significa "todos los contactos". */
  filters: {
      [clave: string]: unknown;
    }[];
  /** Cuándo llegó a un estado terminal. `null` mientras siga viva. */
  finished_at: string | null;
  /** UUID del flujo publicado que se ejecuta por cada contacto del segmento. `null` en una difusión a una base subida (`content_kind: 'lista'`), que manda una plantilla directa y no corre flujo. */
  flow_id: string | null;
  /** Solo en cuentas con la Ley 2300 encendida y cuando la hora programada cae fuera de la franja legal de contacto (Colombia: lunes a viernes de 7:00 a 19:00, sábados de 8:00 a 15:00, nunca domingos ni festivos): a qué hora sale de verdad y si se va a pausar. `null` si sale a su hora. */
  horario_legal?: BroadcastHorarioLegalDto | null;
  /** Cuándo se confirmó que salga igual en la franja legal. */
  horario_legal_confirmado_at?: string | null;
  /** Quién confirmó que salga igual (id de usuario). */
  horario_legal_confirmado_por?: number | null;
  /** UUID de la difusión. */
  id: string;
  /** Nombre con el que la ves en el listado. */
  name: string;
  /** Próximo disparo calculado de una difusión recurrente. */
  next_run_at: string | null;
  /** Desde cuándo está pausada porque la Ley 2300 la habría enviado otro día (un festivo, un domingo o de noche a la mañana siguiente). Mientras tenga valor no sale: espera que la envíes igual (`POST /broadcasts/{id}/horario-legal/confirmar` desde el panel) o la canceles. Sin decisión en 7 días, se cancela. `null` si no está pausada. */
  pausada_por_horario_legal_at?: string | null;
  /** Hasta cuándo espera porque su línea de WhatsApp llegó al tope diario de mensajes: lo que no alcanzó a salir sigue a partir de esta fecha. `null` si no está esperando. */
  pospuesta_hasta?: string | null;
  recurrence: "none" | "daily" | "weekly" | "monthly";
  /** Día del mes del disparo, 1–31 (se ajusta en meses cortos). Solo `monthly`. */
  recurrence_dom: number | null;
  /** Día de la semana del disparo, 0 = domingo. Solo con `recurrence: "weekly"`. */
  recurrence_dow: number | null;
  /** Hora local del disparo automático, `HH:MM` en 24 h. Solo si es recurrente. */
  recurrence_time: string | null;
  /** Solo en `lista`: cuántos de la base contestaron (y se volvieron contacto). */
  replied_count: number;
  /** La hora real a la que habría salido, calculada al pausarla. */
  salida_legal_at?: string | null;
  /** ISO 8601. Solo tiene valor con `send_mode: "scheduled"`. */
  scheduled_at: string | null;
  /** `now` la toma el próximo tick; `scheduled` espera `scheduled_at`; `manual` es una plantilla que dispara un nodo de flujo; `recurring` se dispara sola. */
  send_mode: "now" | "scheduled" | "manual" | "recurring";
  /** Destinatarios cuyo **flujo terminó** bien (`success`). No es «mensajes entregados»: un flujo con esperas (`wait_hours`) deja al destinatario en curso hasta que la corrida cierra, aunque el mensaje ya haya llegado, y un mensaje que Meta acepta y rechaza minutos después también cuenta aquí. Lo entregado está en `delivered_count` (listado y detalle) y en `GET /broadcasts/{id}/recipients`. */
  sent_count: number;
  /** Si esta fila es una **corrida** disparada desde una plantilla manual o recurrente, aquí va el id de esa plantilla. `null` en las difusiones normales. */
  source_broadcast_id: string | null;
  /** Cuándo empezó a despacharse. `null` mientras no arrancó. */
  started_at: string | null;
  /** `draft` es la plantilla manual en reposo; `scheduled` espera su turno; `running` está despachando; `completed` y `cancelled` son terminales. */
  status: "draft" | "scheduled" | "running" | "completed" | "cancelled";
  /** Solo en `lista`: la línea emisora (`line_id`, el `phone_number_id`), la plantilla, sus variables (columna de la base o texto fijo) y el encabezado. */
  template_config: {
    [clave: string]: unknown;
  } | null;
  /** Techo de envíos por minuto que respeta el despachador, de 1 a 400. Una difusión guardada antes del 19-nov-2026 con más sale igual a 400. */
  throttle_per_minute: number;
  /** Zona horaria IANA con la que se interpreta `recurrence_time`. */
  timezone: string | null;
  /** Contactos que quedaron materializados como destinatarios. */
  total_recipients: number;
  updated_at: string;
  workspace_id: number;
};

export type BudgetResetResultDto = {
  ok: boolean;
  /** El instante que queda escrito en `contact.data.$budget_reset_at`. Se devuelve —en vez de un `{ ok: true }` pelado— porque es el corte contra el que se va a contar de aquí en adelante: quien integra necesita poder mostrarle al operador desde cuándo se está midiendo, sin volver a pedir el contacto entero. */
  reset_at: string;
};

export type BulkDeleteContactsDto = {
  contact_ids: number[];
};

export type BulkDeleteResultDto = {
  deleted: number;
  requested: number;
};

export type BulkTagDto = {
  contact_ids: number[];
  tag: string;
};

export type BulkTagResultDto = {
  requested: number;
  /** La etiqueta, ya normalizada (sin espacios al borde). */
  tag: string;
  updated: number;
};

export type BusinessHoursDto = {
  /** `false` = fuera de horario el Met sigue atendiendo como siempre, sin abrir con «estamos cerrados». Si no viene, `true`. */
  announce_closed?: boolean;
  /** Franjas por día de la semana (`"0"` = domingo … `"6"` = sábado), cada una `["HH:MM", "HH:MM"]` en hora local. Un día sin franjas está cerrado. Una franja que cierra a una hora menor o igual a la de apertura termina al día siguiente (`["18:00", "02:00"]`). Solo salen franjas legibles (`H:MM` o `HH:MM`, horas 0–23 y minutos 0–59): una franja que Met no puede leer, Met la ignora, y aquí tampoco sale. */
  days?: {
    [clave: string]: string[][];
  };
  /** `false` = el negocio no usa horario: el Met atiende siempre como abierto. Si no viene, el horario está activo. */
  enabled?: boolean;
  /** Los festivos de Colombia usan el horario del domingo (`"0"`). Si no viene, `false`. */
  holidays_as_weekend?: boolean;
  /** Lo que se le responde al cliente si el Met lo pasa a una persona con el negocio cerrado. Vacío = nada. */
  out_of_hours_handoff_message?: string;
};

export type CambiarPlanApiDto = {
  /** Slug del plan nuevo. Tech Partner: un plan comercial (`tech_partner` no vale). CoDevelopment Partner: uno de tus `codev_*`. El ciclo de cobro se queda el que la cuenta ya tiene. */
  plan_slug: string;
};

export type CancelAgendaBookingDto = {
  /** Motivo. Queda en las notas de la cita. */
  reason?: string;
};

export type ChannelAccountStatusDto = {
  /** Lo que ve el cliente: el número, el @usuario, el nombre de la Página o la dirección de correo. */
  display: string | null;
  health: "ok" | "attention" | "disconnected" | "inactive";
  /** `false` si la apagaron en el panel: lo que entra por ella no se atiende. */
  is_active: boolean;
  kind: "whatsapp_phone" | "instagram_account" | "messenger_page" | "email_inbox";
  /** Última vez que Meteor sincronizó la cuenta con el proveedor. */
  last_synced_at: string | null;
  /** Solo en WhatsApp: la línea (el `phone_number_id` de Meta), el mismo `line_id` de `channel.line.connected`. Con él se lee y edita el perfil de negocio en `/workspaces/{workspaceId}/whatsapp/lines/{lineId}/business-profile`. */
  line_id?: string | null;
  /** Nombre verificado o nombre visible de la cuenta. */
  name: string | null;
  /** Por qué no está `ok`: `line_not_operational` (el número no terminó de verificarse o registrarse), `quality_low` (Meta calificó la calidad en rojo), `authorization_expiring` (el permiso vence en menos de 7 días), `authorization_expired` (venció: hay que reconectar desde el panel), `account_inactive`. */
  reason: "line_not_operational" | "quality_low" | "authorization_expiring" | "authorization_expired" | "account_inactive" | "no_accounts" | null;
};

export type ChannelConfigAccountDto = {
  alias: string | null;
  connected_at: string | null;
  /** Id en el proveedor (WABA id, o el id de la cuenta de Meta). */
  external_id: string;
  /** Flujo que heredan las líneas de esta cuenta sin flujo propio. */
  flow_id: string | null;
  id: string;
  is_primary: boolean;
  kind: "whatsapp_waba" | "meta_connection";
  last_synced_at: string | null;
  name: string | null;
};

export type ChannelConfigDto = {
  accounts: ChannelConfigAccountDto[];
  /** `true` = hay más de 200 cuentas y la lista viene cortada. */
  accounts_has_more: boolean;
  /** `false` = el workspace nunca configuró el canal. Este endpoint NO la crea: informa que falta. */
  configured: boolean;
  created_at: string | null;
  /** Flujo que atiende el canal cuando la línea y su cuenta no tienen uno propio. */
  flow: ChannelConfigFlowDto | null;
  /** `true` = alguien eligió «Sin flujo» a propósito; la reparación automática del panel respeta esa decisión y no vuelve a vincular el Flujo principal. */
  flow_explicitly_unset: boolean;
  /** Todos los flujos que se mencionan arriba, con nombre y estado. */
  flows: ChannelConfigFlowDto[];
  id: number;
  /** `true` = el canal está conectado y operando en este workspace. */
  is_active: boolean;
  /** Líneas del canal. En correo solo salen las casillas de la Bandeja: las personales que alguien conectó para Agenda no se listan. */
  lines: ChannelConfigLineDto[];
  /** `true` = hay más de 200 líneas y la lista viene cortada. */
  lines_has_more: boolean;
  /** Todos los Mets que se mencionan arriba (canal, líneas y nodos de los flujos). */
  mets: ChannelConfigMetDto[];
  name: string;
  /** Met directo del canal (modelo anterior a los flujos). Lo normal hoy es `null`. */
  primary_met: ChannelConfigMetDto | null;
  routing: ChannelConfigRoutingDto;
  secondary_mets: ChannelConfigMetDto[];
  type: "meteor_crm" | "whatsapp" | "email" | "messenger" | "instagram" | "web";
  updated_at: string | null;
};

export type ChannelConfigFlowDto = {
  id: string;
  /** Mets que asignan los nodos de handoff de la versión PUBLICADA del flujo. */
  met_ids: number[];
  /** `null` cuando el flujo no existe en este workspace (referencia rota). */
  name: string | null;
  published_at: string | null;
  /** `draft` | `published` | `archived`, o `not_found` si la referencia apunta a un flujo que ya no existe en el workspace. Solo `published` atiende mensajes automáticamente. */
  status: string;
};

export type ChannelConfigLineDto = {
  /** `external_id` de la cuenta a la que pertenece (ver `accounts`). */
  account_external_id: string | null;
  alias: string | null;
  /** Solo Instagram y correo: cuándo vence la autorización (no el token). */
  authorization_expires_at: string | null;
  connected_at: string | null;
  /** Lo que ve el cliente final: número visible, nombre de la Page, usuario o correo. */
  display: string | null;
  /** El flujo que efectivamente arranca un mensaje que entra por esta línea. `null` si la línea está inactiva: lo que entra por ella se descarta. */
  effective_flow_id: string | null;
  /** De dónde sale `effective_flow_id`: la línea, su cuenta o el canal. `inactive` = la línea está apagada y no atiende. `solo_chat` = la línea recibe (los mensajes llegan a la bandeja) pero no responde ningún flujo ni Met. */
  effective_flow_source: "line" | "account" | "channel" | "inactive" | "solo_chat";
  /** Id en el proveedor: `phone_number_id`, `page_id`, `ig_user_id` o la dirección. */
  external_id: string;
  /** Flujo propio de la línea. `null` = hereda. */
  flow_id: string | null;
  id: string;
  /** `false` = la línea está pausada y no recibe con su vínculo propio. */
  is_active: boolean;
  kind: "whatsapp_phone" | "messenger_page" | "instagram_account" | "email_inbox";
  last_synced_at: string | null;
  /** Solo WhatsApp: nivel de mensajería de Meta. */
  messaging_limit_tier: string | null;
  /** Solo WhatsApp: estado del nombre visible en Meta. */
  name_status: string | null;
  primary_met_id: number | null;
  /** Solo WhatsApp: calidad según Meta (`GREEN`, `YELLOW`, `RED`). */
  quality_rating: string | null;
  secondary_met_ids: number[];
  /** Solo WhatsApp. */
  status: ChannelConfigLineStatusDto | null;
};

export type ChannelConfigLineStatusDto = {
  /** `registered`, `coexistence`, `code_not_verified`, `code_expired` o `not_registered`. */
  code: string;
  /** `true` = la línea puede enviar y recibir. */
  operational: boolean;
  stage: string;
  via: string | null;
};

export type ChannelConfigMetDto = {
  found: boolean;
  id: number;
  /** `null` cuando el Met no existe en este workspace (referencia rota). */
  name: string | null;
};

export type ChannelConfigRouteDto = {
  flow_id: string | null;
  payload: {
    [clave: string]: unknown;
  };
};

export type ChannelConfigRoutingDto = {
  allow_when_energy_depleted: boolean;
  campaign: ChannelConfigRouteDto | null;
  default_flow_id: string | null;
  enabled: boolean;
  fallback: ChannelConfigRouteDto | null;
  /** `disabled` (lo normal), `every_message` o `rules`. */
  mode: "disabled" | "every_message" | "rules";
  rules: ChannelConfigRoutingRuleDto[];
};

export type ChannelConfigRoutingRuleDto = {
  before_waits: boolean;
  contains_any: string[];
  exact_any: string[];
  flow_id: string | null;
  interactive_ids: string[];
  /** Datos que la regla le pasa al flujo al arrancarlo. */
  payload: {
    [clave: string]: unknown;
  };
  quoted_contains_any: string[];
  required_tag: string | null;
  resume_menu_first: boolean;
};

export type ChannelStatusDto = {
  accounts: ChannelAccountStatusDto[];
  /** `true` si el canal tiene más de 50 cuentas y la lista se cortó. */
  accounts_has_more: boolean;
  /** El `id` del canal, o `null` si el workspace nunca lo conectó. */
  channel_id: number | null;
  /** Si el canal está conectado en este workspace. */
  connected: boolean;
  /** La peor salud entre sus cuentas activas. `not_connected` si no está conectado; `attention` con `reason: no_accounts` si está conectado y no tiene ninguna cuenta activa. */
  health: "ok" | "attention" | "disconnected" | "not_connected";
  reason: "line_not_operational" | "quality_low" | "authorization_expiring" | "authorization_expired" | "account_inactive" | "no_accounts" | null;
  type: "whatsapp" | "instagram" | "messenger" | "email";
};

export type ChannelStatusListResponseDto = {
  /** Siempre los cuatro tipos, en este orden: whatsapp, instagram, messenger, email. */
  data: ChannelStatusDto[];
  object: "channel_status_list";
};

export type ChannelTemplateAccountDto = {
  /** Cuántas plantillas devolvió esta cuenta. Ausente si falló. */
  count?: number;
  /** Por qué esta cuenta no respondió. La lista es parcial a propósito: una cuenta caída no oculta las plantillas de las demás, así que hay que mirar aquí aunque la respuesta sea `200`. */
  error?: string;
  waba_id: string;
};

export type ChannelTemplatesResponseDto = {
  /** Una entrada por cuenta de WhatsApp conectada. Ausente en Meteor CRM. */
  accounts?: ChannelTemplateAccountDto[];
  data: WhatsappTemplateSummaryDto[];
  /** Solo aparece si mandaste `page`: `true` si hay otra página después de esta. Sin `page` la lista viene completa y el campo no aparece. Solo en canales WhatsApp. */
  has_more?: boolean;
};

export type ChatConversationListPageDto = {
  data: ChatConversationResponseDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type ChatConversationResponseDto = {
  /** Contexto de la conversación. Por API key solo trae claves públicas: hoy `proposito` (el «para qué es» de un grupo, como lo escribió quien lo creó). Puede venir vacío. */
  context?: {
    [clave: string]: unknown;
  };
  created_at?: string | null;
  id: number;
  is_archived?: boolean;
  /** `true` en la conversación principal, la que el panel abre por defecto. Hay una sola por persona y se crea sola la primera vez que se pide. */
  is_main?: boolean;
  title: string | null;
  updated_at?: string | null;
  /** Dueño de la conversación. Cada persona tiene las suyas; no se comparten. */
  user_id: number;
  workspace_id: number;
  [clave: string]: unknown;
};

export type ChatMessageResponseDto = {
  content: string;
  conversation_id: number;
  created_at?: string | null;
  id: number;
  /** Metadata del mensaje. Por API key solo trae claves públicas: `attachments` (`url`, `mime_type`, `name`, `size`, `kind`), `autor` (`id`, `nombre`, `sistema`: quién escribió el mensaje, o `sistema: true` si lo publicó Meteor) y `responder` (`met_id`, `nombre`: qué Met contestó). Cada una aparece solo si el mensaje la tiene. Las URL de `attachments` se re-firman en cada lectura y son temporales: no las guardes. */
  metadata: {
    [clave: string]: unknown;
  } | null;
  role: "user" | "assistant";
  /** `null` en los mensajes del hilo principal; con valor, el mensaje vive en un hilo. */
  thread_id: number | null;
  tokens_used?: number | null;
  [clave: string]: unknown;
};

export type ChatMessagesPageDto = {
  /** La misma página que `messages`, en orden cronológico. */
  data: ChatMessageResponseDto[];
  /** `true` si hay mensajes más viejos que los de esta página. */
  has_more: boolean;
  messages: ChatMessageResponseDto[];
  /** Cursor opaco para `starting_after`: trae los mensajes anteriores. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
  threads: ChatThreadResponseDto[];
};

export type ChatMessagesResponseDto = {
  messages: ChatMessageResponseDto[];
  threads: ChatThreadResponseDto[];
};

export type ChatSettingsDto = {
  /** Minutos que el Met deja de responder en una conversación cuando una persona del equipo escribe en ella. `0` = no se pausa: el Met sigue respondiendo. */
  chat_autopilot_pause_minutes: number;
  /** Partir la respuesta del Met en varias burbujas, una por párrafo. Es el nivel de la cuenta: un Met (`message_split`) o el nodo Met de un flujo lo pueden fijar por encima. */
  chat_send_messages_separately: boolean;
  /** Segundos entre burbujas cuando la respuesta sale partida. */
  chat_split_delay_seconds: number;
  object: string;
};

export type ChatThreadMessagesResponseDto = {
  messages: ChatMessageResponseDto[];
  thread: ChatThreadSummaryDto;
};

export type ChatThreadResponseDto = {
  context_data?: {
    [clave: string]: unknown;
  };
  /** Id numérico de la entidad del contexto (ítem, colección). `null` si no aplica. */
  context_id: number | null;
  /** Id de texto del contexto, para entidades cuyo id no es numérico (tareas). */
  context_id_text: string | null;
  /** Sobre qué se abrió el hilo. */
  context_type: "item" | "collection" | "task" | "general";
  conversation_id: number;
  created_at?: string | null;
  id: number;
  is_closed?: boolean;
  title: string | null;
  updated_at?: string | null;
  [clave: string]: unknown;
};

export type ChatThreadSummaryDto = {
  context_id: number | null;
  context_id_text: string | null;
  context_type: "item" | "collection" | "task" | "general";
  conversation_id: number;
  id: number;
  title: string | null;
};

export type CheckDeliveryCoverageDto = {
  /** La dirección del pedido, si ya la tienes. */
  address?: string;
  /** La ciudad o municipio. Sin ella se usa la ciudad por defecto del negocio. */
  city?: string;
  /** El barrio o sector, como lo escribió el cliente. */
  neighborhood: string;
  /** Cómo se entrega. Por defecto `delivery`. `pickup`, `dine_in` y `external_delivery` no necesitan cobertura: responden `not_required`. */
  order_mode?: "delivery" | "scheduled_delivery" | "pickup" | "dine_in" | "external_delivery";
};

export type ChooseRoutinePathDto = {
  /** La forma, cuando el camino tiene `formats` (por ejemplo `imagen` o `video`). */
  format?: string;
  /** El `id` de uno de los `paths` de ese paso. */
  path: string;
  /** El `id` del paso que toca (`current_step` de la corrida). */
  step: string;
  /** Lo que escribe la persona cuando el camino lo pide (`asks_text`): la idea, el presupuesto, el mensaje o la hora. */
  text?: string;
};

export type ClientConsumptionRowDto = {
  /** Identificador del elemento agrupado. Qué representa depende del `by` que pediste: el contacto, el miembro del equipo, la conversación, el Met o, con `by=line`, el id interno de la línea. Solo es `null` con `by=line`, cuando la línea ya no está conectada a tu cuenta: ahí usa `whatsapp_line.id`. */
  dim_key: number | null;
  /** Energía consumida por ese elemento, en USD. */
  energia_usd: number;
  executions: number;
  time_saved_minutes: number;
  /** Solo con `by=line`: la línea de WhatsApp agrupada, con su número enmascarado. Su `id` es el que pasas en `line_id` de `GET /billing/executions`. Con `by=line`, `dim_key` es el id interno de la línea en Met (`null` si la línea ya no está conectada a tu cuenta): usa `whatsapp_line.id`. */
  whatsapp_line?: ClientWhatsappLineDto;
};

export type ClientExecutionDto = {
  /** Los `id` de los movimientos posteriores de `GET /billing/transactions` que corrigen esta ejecución (una reversa, una corrección o un reembolso). Casi siempre vacío. Desde la versión 3.159.0. */
  adjustment_transaction_ids: number[];
  /** Por dónde llegó el trabajo: `whatsapp`, `instagram`, `messenger`, `widget` (el chat de tu sitio), `panel` (dentro de Met), `api`, `sandbox`… `null` si no se registró. En ejecuciones viejas puede decir `whatsapp` para cualquier canal: antes de oct-2026 Met no distinguía el tipo de canal. */
  channel: string | null;
  /** Energía debitada por esta ejecución, en USD. */
  cost_final_usd: number;
  /** `final` si `cost_final_usd` ya no va a cambiar. El importe de una ejecución queda fijo al registrarse: si algo se corrige después, la corrección entra como un movimiento aparte en `GET /billing/transactions` (ver `adjustment_transaction_ids`) y esta fila sigue igual. `provisional` queda reservado para un importe que todavía no se liquidó. «Final» es definitivo en la perspectiva `purchase`; en `presented` el monto sigue el precio vigente del proveedor, así que puede cambiar si el proveedor cambia su precio. Desde la versión 3.159.0. */
  cost_status: "provisional" | "final";
  created_at: string;
  /** El `id` del movimiento de `GET /billing/transactions` que debitó esta ejecución (`type: consumption`, `reference_id` = `execution_id`). `null` si no se debitó nada: una ejecución de costo 0, una de prueba o una que no se cobró. Desde la versión 3.159.0. */
  debit_transaction_id: number | null;
  executed_at: string;
  /** Identificador de la ejecución. Es la llave para cruzarla con su traza. */
  execution_id: string;
  /** Qué originó la ejecución. */
  execution_type: string;
  /** Qué entrada de saldo pagó el débito de esta ejecución: la recarga, la asignación del partner, la Energía del plan o un bono. Un débito que cruza dos entradas trae dos. Se consume primero lo pagado y después lo regalado (bonos, ajustes y el saldo inicial `opening`), de la entrada más vieja a la más nueva. Vacío si `funding_status` es `not_tracked`, `unfunded` o `not_applicable`. Desde la versión 3.159.0. */
  funding_reference: ClientFundingReferenceDto[];
  /** `funded`: todo el débito tiene entrada. `partial` / `unfunded`: el saldo estaba en negativo y una parte (o todo) quedó sin entrada; la cubre la recarga siguiente y entonces cambia. Si no se pudo registrar qué lo pagó, queda `unfunded` y no lo cubre una recarga. `not_tracked`: tu cuenta todavía no lleva este registro. `not_applicable`: la ejecución no debitó nada. Desde la versión 3.159.0. */
  funding_status: "funded" | "partial" | "unfunded" | "not_tracked" | "not_applicable";
  /** Met que la ejecutó. */
  met_id: number | null;
  met_name: string | null;
  /** Nombre de marca del modelo. */
  model_display: string | null;
  /** A qué precio está `cost_final_usd`. `purchase`: lo que tu cuenta paga por la ejecución, el mismo débito de tu saldo. `presented`: tu cuenta la administra un proveedor y el monto está al precio de ese proveedor; se calcula con su precio vigente al consultar, no con el del día de la ejecución. Desde la versión 3.159.0. */
  perspective: "purchase" | "presented";
  /** El Run de la API (`POST /workspaces/{id}/runs`) que causó esta ejecución. `null` si no vino de un Run, y en las ejecuciones anteriores a la versión 3.51.0 del contrato: esas no se reconstruyen hacia atrás. */
  run_id: string | null;
  /** Desde cuándo el importe es final. `null` mientras es `provisional`. Desde la versión 3.159.0. */
  settled_at: string | null;
  status: string;
  /** Minutos de trabajo humano que la ejecución ahorró, según su tipo. */
  time_saved_minutes: number | null;
  /** La línea de WhatsApp por la que entró la conversación, con el número enmascarado. Llevan línea, desde la versión 3.51.0: las respuestas del Met en WhatsApp, sus seguimientos y eventos sintéticos, los flujos que nacieron de un mensaje por WhatsApp y la transcripción de las notas de voz. Puede ser `null` aunque el gasto sea de WhatsApp: no llevan línea la reinvocación manual del Met sobre una conversación, los resúmenes que corren fuera de una respuesta, los procesos de fondo y todo lo anterior a la versión 3.51.0. `null` también si la ejecución no vino de WhatsApp. */
  whatsapp_line: ClientWhatsappLineDto | null;
};

export type ClientExecutionsPageDto = {
  /** Solo en la exportación con cursor: el instante (UTC) hasta el que llega. Trae las ejecuciones registradas ANTES de `as_of` que cumplen el filtro, y es el mismo en todas las páginas. Va dos minutos detrás de la hora del primer pedido: ese margen supone que ninguna ejecución tarda más de dos minutos en quedar escrita. Para la exportación siguiente, pásalo como `from`: no se repite ni se pierde ninguna. */
  as_of?: string;
  /** Solo en la exportación con cursor (`paginate=true` o `starting_after`): `true` si quedan ejecuciones; pide la siguiente página con `next_cursor`. */
  has_more?: boolean;
  limit: number;
  /** Solo en la exportación con cursor: lo que pasas tal cual en `starting_after` para la página siguiente, con los mismos filtros (otros filtros responden 400). `null` en la última. Es opaco. */
  next_cursor?: string | null;
  offset: number;
  /** A qué precio están los montos de la página (`rows` y `totals`): `purchase` o `presented`, como el `perspective` de cada ejecución. Desde la versión 3.159.0. */
  perspective?: "purchase" | "presented";
  rows: ClientExecutionDto[];
  /** Cuántas ejecuciones cumplen el filtro, más allá de esta página. */
  total: number;
  /** `null` si el cálculo de totales falló; las filas igual son válidas. */
  totals: ClientExecutionTotalsDto | null;
};

export type ClientExecutionTotalsDto = {
  /** Energía total debitada, en USD. */
  cost_final_usd: number;
  time_saved_minutes: number;
};

export type ClientFundingReferenceDto = {
  /** Cuánto de esta ejecución pagó esa entrada, en USD (con la misma `perspective` de la ejecución). */
  amount_usd: number;
  /** El movimiento de `GET /billing/transactions` que trajo ese saldo. `null` en `opening`: saldo que la cuenta ya tenía sin un movimiento propio. */
  funding_transaction_id: number | null;
  /** La factura (`in_…`) del cobro, cuando se conoce; si no, `null`. También `null` en `partner_assignment`. */
  invoice_ref: string | null;
  /** `recharge`, `partner_assignment`, `plan_credit`, `bonus`, `refund`, `adjustment` u `opening`. */
  kind: string;
  /** El cobro como quedó registrado (`cs_…`, `pi_…` o `in_…`). `null` si no hubo cobro (un bono), en la Energía que pagó tu partner (`partner_assignment`) o si tu cuenta la administra un proveedor: ahí los documentos son suyos. */
  payment_ref: string | null;
};

export type ClientWhatsappLineDto = {
  /** El `phone_number_id` de Meta: el mismo valor de `sender_line_id` y de las líneas de `GET /channels/{channelId}/whatsapp/lines`. Es el que pasas en `line_id` para filtrar. */
  id: string;
  /** El número con los dígitos del medio tapados, para reconocerlo sin exponerlo. `null` si la línea ya no está conectada a tu cuenta. */
  number_masked: string | null;
};

export type ClosingReasonDto = {
  archived: boolean;
  id: string;
  name: string;
};

export type ClosingReasonInputDto = {
  /** Archivado: no se ofrece al finalizar, pero sus cierres siguen en el reporte. */
  archived?: boolean;
  /** Id de un motivo que ya existe (para renombrarlo, moverlo o archivarlo). Sin id, el motivo es nuevo y el id lo pone Met. */
  id?: string;
  /** Nombre que ve el equipo al finalizar. */
  name: string;
};

export type ClosingReasonsResponseDto = {
  /** Si la bandeja de esta cuenta ya pide el motivo y el panel del equipo lo muestra. La lista se puede configurar antes. */
  enabled: boolean;
  mode: "no" | "opcional" | "obligatorio";
  reasons: ClosingReasonDto[];
  /** Lista sugerida para arrancar. */
  suggested: string[];
};

export type CollectionFieldResponseDto = {
  collection_id: number;
  created_at?: string | null;
  id: number;
  /** Nombre visible, con mayúsculas, tildes y espacios. `null` = se muestra `name`. */
  label?: string | null;
  /** Slug de la columna. Es la **clave** con la que el valor vive dentro de `item.data`, y por eso no se puede renombrar: cambiarla desconectaría los ítems existentes. */
  name: string;
  required?: boolean;
  /** Tipo de la columna. El catálogo lo fija un CHECK en la base. */
  type: string;
  /** Config del tipo. Para `select` trae `options` (el conjunto CERRADO de valores admitidos al escribir); para columnas computadas, la fórmula o el lookup. */
  validation_rules?: {
    [clave: string]: unknown;
  } | null;
  [clave: string]: unknown;
};

export type CollectionMessageResponseDto = {
  /** Texto fijo en inglés — es un acuse, no copy de producto. */
  message: string;
};

export type CollectionMoveResponseDto = {
  /** La carpeta destino. `null` = quedó en la raíz del workspace. */
  folder_id: string | null;
  id: number;
};

export type CollectionPinResponseDto = {
  id: number;
  pinned_to_menu: boolean;
  workspace_id: number;
};

export type CollectionResponseDto = {
  code?: Record<string, unknown> | null;
  created_at?: Record<string, unknown> | null;
  id: number;
  name: string;
  slug?: Record<string, unknown> | null;
  [clave: string]: unknown;
};

export type CollectionSearchResultDto = {
  code: string | null;
  folder_id: string | null;
  id: number;
  name: string;
  slug: string | null;
  visibility: string;
};

export type CollectionViewResponseDto = {
  collection_id: number;
  /** Orden de las columnas, por `name`. Vacío = el orden del esquema. */
  column_order: string[];
  /** Ancho en px por columna, indexado por `name`. */
  column_widths: {
    [clave: string]: number;
  };
  compact: boolean;
  created_at: string;
  created_by: number | null;
  /** Estado de trabajo de la hoja de cálculo de la vista; `null` = sin estado guardado. */
  estado_hoja: {
    [clave: string]: unknown;
  } | null;
  /** Filtros aplicados. Cada elemento es una condición; la forma la fija el cliente. */
  filters: {
      [clave: string]: unknown;
    }[];
  /** `name` de las columnas ocultas en esta vista. */
  hidden_columns: string[];
  id: number;
  /** Columna que agrupa las tarjetas en modo kanban. */
  kanban_field: string | null;
  kanban_subtitle_field: string | null;
  kanban_title_field: string | null;
  /** Columna numérica que se suma en el encabezado de cada columna del kanban. */
  kanban_total_field: string | null;
  /** Cómo se pinta la vista: tabla, kanban, calendario… */
  mode: string;
  name: string;
  /** Posición de la pestaña. Lo persiste el arrastre de pestañas. */
  position: number;
  sort: CollectionViewSortDto | null;
  updated_at: string;
  /** Para quién es: `equipo` (todos los que ven la colección) o `personal` (solo `created_by`). */
  visibilidad: "equipo" | "personal";
};

export type CollectionViewSortDto = {
  direction: "asc" | "desc";
  /** `name` de la columna por la que se ordena. */
  field: string;
};

export type ConectorDelAltaDto = {
  /** La clave o el token del servicio para esta cuenta. Se guarda cifrada y nunca se devuelve. */
  secret: string;
  /** La plantilla del conector (`GET …/custom-connectors/templates`). Solo las que Meteor te habilitó como partner. */
  template: string;
};

export type ConnectedFlowDto = {
  id: string;
  name: string;
};

export type ConnectFlowDto = {
  /** ID (uuid) del flow a ejecutar cuando llegue un evento a este webhook. */
  flow_id: string;
};

export type ConnectSessionCreatedDto = {
  /** Ábrelo en una ventana emergente o como enlace. Sirve UNA vez. No lo guardes ni lo registres en logs. */
  connect_url: string;
  connection_type: "coexistence" | "dedicated";
  /** Tope absoluto: 24 horas desde que se crea. Desde que el comercio abre el enlace le quedan 15 minutos, sin pasar de este tope. */
  expires_at: string;
  object: string;
  /** Viaja de vuelta en `redirect_url` como `session_id`. */
  session_id: string;
};

export type ContactBudgetDto = {
  /** El monto contra el que se compara. Cuando no hay uno utilizable viaja el valor por defecto (US$1,50), que es lo que la pantalla precarga al encender. */
  cap_usd: number;
  /** `true` solo si el workspace lo encendió **y** el monto es utilizable. Es el mismo criterio que usa la compuerta, no el valor crudo de la jsonb: un tope encendido con un monto corrupto no detiene nada, y decir aquí que está encendido sería mostrarle al operador una protección que no existe. */
  enabled: boolean;
  /** Último reinicio (botón del operador o cierre del chat). `null` si nunca. */
  reset_at: string | null;
  /** Lo gastado en la conversación EN CURSO, no en la vida del contacto. */
  spent_usd: number;
  /** `true` cuando el Met **ya no está respondiendo** en esta conversación. Es la misma decisión que toma la compuerta antes de cada turno, no una comparación aparte: si esto dijera algo distinto de lo que hace el Met, la pantalla estaría mintiendo justo cuando el operador la mira para entender por qué el cliente no recibe nada. */
  stopped: boolean;
  /** Cuántas respuestas del Met entraron en esa suma. Las de costo cero no. */
  turns: number;
};

export type ContactCountsChannelDto = {
  id: number;
  name: string;
  type: string | null;
};

export type ContactCountsDto = {
  archived: number;
  /** Conteo por canal. La clave es el **nombre** del canal, no su id. */
  byChannel: {
    [clave: string]: number;
  };
  /** Conteo por grupo de atención. La clave es el id del grupo como string. */
  byGroup: {
    [clave: string]: number;
  };
  /** Conteo por LÍNEA de entrada. La clave es el `$line_id`: el `phone_number_id` de WhatsApp, el `page_id` de Facebook o el `ig_user_id` de Instagram. Es lo que separa en la bandeja dos cuentas conectadas al mismo canal. */
  byLine: {
    [clave: string]: number;
  };
  /** Conteo por asesor. La clave es el id del usuario como string. */
  byUser: {
    [clave: string]: number;
  };
  channels: ContactCountsChannelDto[];
  finished: number;
  /** Solo cuando el workspace tiene encendido «Cada asesor ve solo las líneas que son suyas» y consulta un Agente de chat: las líneas cuyo dueño es otro asesor. No salen en `lines` ni en la bandeja, y lo que llegue por ellas no es de quien consulta. */
  hidden_line_ids?: string[];
  /** Conversaciones donde el contacto pidió hablar con una persona. */
  human_requested: number;
  /** Las líneas del workspace con su canal y su cuenta. El sidebar arma con esto las sub-bandejas; solo las muestra cuando un canal tiene más de una. */
  lines: ContactCountsLineDto[];
  /** Asignadas al usuario que consulta. Con una API key es 0 (no hay asesor). */
  mine: number;
  open: number;
  pending: number;
  /** Números de los chips rápidos (`quick`). Opcional: un backend contra la función de conteos anterior a 20280201000000 los devuelve en cero. */
  quick?: ContactCountsQuickDto;
  /** Universo de la carpeta elegida (asesor, grupo o canal), ignorando estado, búsqueda y filtro avanzado. Es el denominador honesto de "viendo N de M": `total` cambia con cada filtro, así que no sirve para decir de cuánto se está viendo una parte. */
  scopeTotal: number;
  /** Solo en la bandeja por línea (`por_linea=1` en una cuenta con atención por línea) cuando sus contadores están apagados: los números van en cero y no son reales. */
  suspended?: boolean;
  /** Bandeja "Todos": cumple los filtros activos **menos** el de asignación. Sin filtros, el total del workspace. */
  total: number;
  unassigned: number;
};

export type ContactCountsLineDto = {
  account_id: string | null;
  account_name: string | null;
  channel_id: number | null;
  line_id: string;
  name: string | null;
};

export type ContactCountsQuickDto = {
  /** Sin chip: lo que trae «Todos». */
  all: number;
  /** Con el piloto automático encendido. */
  autopilot: number;
  /** En estado `human_requested`. */
  human: number;
  /** No cerrados: estado distinto de `finished` y `archived` (sin estado cuenta como abierto). */
  open: number;
  /** Con mensajes sin leer. */
  unread: number;
};

export type ContactDeletedDto = {
  id: number;
  message: string;
};

export type ContactDuplicatesPageDto = {
  data: DuplicateCandidateDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type ContactDuplicatesResponseDto = {
  data: DuplicateCandidateDto[];
};

export type ContactEnrichResultDto = {
  /** Claves de los campos que se completaron (`empresa`, `cargo`, `$city`, `$country`). */
  filled: string[];
  /** Por qué terminó así: `ok`, `apagada` (el workspace no lo habilitó), `sin_saldo`, `cuenta_pausada` (su Tech Partner pausó la cuenta), `cuenta_en_baja` (su Tech Partner pidió la baja), `sin_pista` (sin nombre ni empresa que buscar), `busqueda_fallida` (el buscador no respondió) o `sin_resultados`. `apagada`, `sin_saldo`, `cuenta_pausada`, `cuenta_en_baja` y `sin_pista` no buscan ni cobran. */
  motivo?: "ok" | "apagada" | "sin_saldo" | "cuenta_pausada" | "cuenta_en_baja" | "sin_pista" | "busqueda_fallida" | "sin_resultados";
  /** Resumen de la empresa del contacto, con las mismas fuentes. `null` si no se pudo confirmar de qué empresa se trata. También queda en la ficha (`$investigacion_empresa`) y en una nota del contacto. */
  resumen?: string | null;
  /** URLs de donde salió cada dato. También quedan en una nota del contacto. */
  sources: string[];
};

export type ContactExtractResultDto = {
  /** Claves de los campos que se completaron. Nunca pisa un dato que ya existía. */
  filled: string[];
  /** Qué tan cerca de comprar está (0-100). A diferencia de los campos, se **recalcula en cada llamada**: es un juicio, no un dato. `null` si no se calculó. El motivo queda en `data.lead_score_motivo` del contacto. */
  lead_score?: number | null;
};

export type ContactFieldDefinitionDto = {
  created_at: string;
  description: string | null;
  /** Clave del campo: se usa en las plantillas como `$contact.<field_key>`. */
  field_key: string;
  id: number;
  /** Nombre visible del campo en la interfaz. */
  label: string;
  /** Con `parent_field_key`: opción del padre a la que pertenece cada opción (`{ opción: opción del padre }`). Una opción sin entrada se ofrece siempre. */
  option_parents: {
    [clave: string]: string;
  };
  /** Config extra del tipo: para `select`, los valores permitidos; para `currency`, el código ISO de la moneda (un solo elemento). Vacío para los demás tipos. */
  options: string[];
  /** Lista dependiente: `field_key` del campo de lista del que depende este, o `null` si es independiente. */
  parent_field_key: string | null;
  /** Siempre a la vista: la ficha del contacto muestra el campo aunque esté vacío. `false` = se esconde con los demás vacíos. */
  siempre_visible: boolean;
  type: "text" | "number" | "boolean" | "date" | "datetime" | "json" | "select" | "currency";
  workspace_id: number;
};

export type ContactImportErrorDto = {
  reason: string;
  /** Posición de la fila dentro del array `contacts` que mandaste (base 0). */
  row: number;
};

export type ContactImportResultDto = {
  created: number;
  errors: ContactImportErrorDto[];
  skipped: number;
  /** Existían y se les rellenaron los campos vacíos (merge fill-only). */
  updated: number;
};

export type ContactInboxCatalogDto = {
  channels: ContactCountsChannelDto[];
  lines: ContactCountsLineDto[];
};

export type ContactListResponseDto = {
  data: ContactRecordDto[];
  has_more: boolean;
  /** Catálogo mínimo de navegación, independiente de los contadores; puede acompañar la bandeja por línea. */
  inbox_catalog?: ContactInboxCatalogDto;
  /** Solo si se pidió `order` con uno de los órdenes de la lista: el orden que de verdad se aplicó. En la bandeja por línea (`por_linea=1` en una cuenta con atención por línea) `last_inbound_desc` no está disponible y se aplica `last_message_desc`. */
  order_applied?: "last_message_desc" | "last_message_asc" | "last_inbound_desc";
  total: number;
  /** Solo en la bandeja por línea: el total exacto todavía no está listo y `total` es apenas un mínimo. Repite la petición para obtenerlo. */
  total_pendiente?: boolean;
};

export type ContactMessageAttachmentDto = {
  kind?: string;
  mime_type?: string;
  name?: string;
  size?: number;
  url: string;
};

export type ContactMessageDto = {
  /** Met que produjo el mensaje, cuando `role` es `agent`. */
  agent_id?: number | null;
  /** Adjuntos del mensaje (`{ url, mime_type, name, size, kind }`). Un audio transcrito trae además `transcript` con el texto; `content` sigue siendo `"[Audio]"`. Una imagen que el Met leyó trae `reading` con el texto que se leyó de ella (con el nivel de imagen en Brillante o Genio). */
  attachments?: {
      [clave: string]: unknown;
    }[];
  channel_id: number;
  /** Id estable generado por el navegador para reconciliar reintentos. */
  client_message_id?: string | null;
  contact_id: number;
  /** Texto del mensaje. En mensajes de solo adjunto puede venir vacío. */
  content: string;
  /** Cuándo se guardó el mensaje: ISO 8601 en UTC, siempre con `Z`. */
  created_at?: string | null;
  id: number;
  /** Qué clase de mensaje es: `text`, `image`, `audio`, `video`, `document`, `location`, `order` (pedido del catálogo de WhatsApp, con el detalle en `metadata.order`), `template`, `note` (nota interna, nunca se envió al contacto), `system_event` o `tool_use`. */
  message_type: string;
  /** Metadatos del mensaje. En `template` lleva `template.{name,language,params}`; en `tool_use` el JSON de la invocación; en los de WhatsApp el estado de entrega que reporta Meta; en `order` el pedido en `order`. */
  metadata?: {
    /** Pedido del catálogo de WhatsApp, solo en `message_type: order`. Es el objeto de Meta tal como llegó, así que cualquier campo puede faltar y puede traer otros. Meta no manda un total. */
    order?: {
      catalog_id?: string;
      product_items?: Array<{
          currency?: string;
          /** Precio unitario, tal como lo envió Meta. */
          item_price?: number | string;
          /** Código del producto en el catálogo. Meta no manda el nombre. */
          product_retailer_id?: string;
          quantity?: number;
          [clave: string]: unknown;
        }>;
      /** Suma de cantidad × precio, calculada por Meteor; no es un total de Meta ni un cobro. Solo viene si todos los productos traen cantidad, precio y la misma moneda. */
      products_sum?: {
        amount?: number;
        currency?: string;
      };
      /** Lo que escribió el cliente con el pedido. */
      text?: string;
      [clave: string]: unknown;
    };
    [clave: string]: unknown;
  };
  /** `contact`: lo escribió el contacto. `met`: respuesta de un Met. `panel`: una persona desde la app de Meteor (bandeja, ficha, notas). `api`: una integración con API key o SDK. `mcp`: un asistente de IA conectado por MCP. `flow`: un flujo. `automation`: una automatización programada o disparada por una regla. `broadcast`: una difusión (envío masivo). `phone`: escrito desde el celular con WhatsApp Business (coexistencia). `system`: un evento de la conversación (asignación, cambio de estado, etiqueta). `unknown`: mensaje anterior al 25-sep-2026 cuyo origen no quedó registrado. Los mensajes enviados antes del 25-sep-2026 por una integración con API key aparecen como `panel`: en ese momento el origen no se registraba. */
  origin: "contact" | "met" | "panel" | "api" | "mcp" | "flow" | "automation" | "broadcast" | "phone" | "system" | "unknown";
  /** Quién habló: el contacto (`user`), tu equipo (`operator`) o el Met (`agent`). */
  role: "user" | "operator" | "agent";
  /** Nombre visible de `sent_by_user_id`, ya resuelto. `null` cuando no lo mandó una persona. **Solo viene en `GET /contacts/{id}/messages`**; el mensaje que devuelve un envío no lo trae. */
  sent_by_name?: string | null;
  /** Persona de tu equipo que lo envió, cuando `role` es `operator`. */
  sent_by_user_id?: number | null;
  /** De dónde entró o salió el mensaje. `null` para los que no lo declaran. */
  source?: string | null;
  [clave: string]: unknown;
};

export type ContactMessageSearchListPageDto = {
  data: ContactMessageSearchResultDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type ContactMessageSearchResultDto = {
  content: string | null;
  created_at: string | null;
  id: number;
  role: "user" | "operator" | "agent";
};

export type ContactNoteDto = {
  content: string;
  created_at: string | null;
  id: number;
  metadata?: {
    [clave: string]: unknown;
  };
  /** Siempre `operator`: las notas las escribe una persona. */
  role: string;
  sent_by_user_id: number | null;
};

export type ContactNoteListPageDto = {
  data: ContactNoteDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type ContactRecordDto = {
  /** Enlace que abre la conversación de este contacto en Met. Guárdalo en tu CRM para ir directo al chat: no cambia aunque el workspace cambie de nombre (no lleva el slug). Abrirlo pide sesión en Met y permiso sobre el contacto; no es un enlace público. */
  app_url: string | null;
  /** Canal por el que se conversa con este contacto (resuelto desde `data.$channel_id`). */
  channel_id: number | null;
  channel_name: string | null;
  channel_type: string | null;
  /** Código corto del registro. No es la identidad del contacto en el canal. */
  code?: string | null;
  /** Colección `_contacts` del workspace a la que pertenece. */
  collection_id: number;
  /** Línea cuyo estado de atención fue proyectado en data. */
  conversation_line_id?: string;
  created_at?: string | null;
  /** Los campos del contacto. Sistema con `$` (`$name`, `$phone`, `$email`, `$status`, `$tags`, `$channel_id`, `$user_ns`, `$assigned_user_id`, `$autopilot_enabled`, `$last_message_at`); personalizados con su `field_key` pelado. Descubre los personalizados del workspace con `GET /variables/contact-fields`. */
  data: {
    [clave: string]: unknown;
  };
  id: number;
  /** El workspace mantiene la atención (estado, asesor y piloto) por línea de WhatsApp. */
  line_attention_enabled?: boolean;
  updated_at?: string | null;
  [clave: string]: unknown;
};

export type ContactsDeletedAllDto = {
  /** Cuántos se borraron. Ausente si el workspace no tenía contactos. */
  contacts_deleted?: number;
  message: string;
};

export type ContactTagDeletedResponseDto = {
  ok: boolean;
};

export type ContactTagResponseDto = {
  id: number;
  /** Único por workspace, sin distinguir mayúsculas: `Lead` y `lead` chocan. */
  name: string;
};

export type ContactTimelineResponseDto = {
  data: TimelineEntryDto[];
  has_more: boolean;
};

export type ContactToolCallDto = {
  /** Qué Met la invocó. */
  agent_id: number | null;
  created_at: string | null;
  duration_ms: number | null;
  error: string | null;
  id: number;
  /** Argumentos con los que se invocó. Recortado a 50 KB al persistir. */
  input: {
    [clave: string]: unknown;
  } | null;
  method: string | null;
  /** Salida de la tool. Recortada a 50 KB al persistir. */
  output: {
    [clave: string]: unknown;
  } | null;
  status: string | null;
  /** Nombre de la integración o de la tool invocada. */
  tool: string | null;
};

export type ContentBlockRemovedResponseDto = {
  ok: true;
};

export type ContentBlockResponseDto = {
  created_at: string;
  /** Contenido del bloque. **La forma depende de `type`** — `text` trae `html`, `image` trae `storage_path`, `task` trae `task_id`, y las referencias traen el id de lo que apuntan. Al **leer**, cada bloque que referencia otra entidad trae además `data.__hydrated` con su estado actual (nombre, estado, contadores) para pintarlo sin un fetch extra. Si la entidad fue borrada, llega `__hydrated: { deleted: true }`. Ese bloque es **solo de lectura**: no se manda de vuelta al escribir. */
  data: {
    [clave: string]: unknown;
  };
  /** UUID v4. Lo genera el backend al crear, salvo que el cliente mande el suyo. */
  id: string;
  type: "text" | "heading" | "image" | "task" | "file" | "collection_ref" | "item_ref" | "contact_ref" | "web_fields_ref";
  updated_at: string;
};

export type ConversionResultDto = {
  /** Qué hizo la compuerta: - `accepted` — se emitió a Meta. - `pending_corroboration` — falta evidencia; queda esperando y se reevalúa. - `discarded` — no se emitió. `reason` dice por qué. - `duplicate` — ya se había emitido una igual (dedup por `event_id`). */
  decision: "accepted" | "pending_corroboration" | "discarded" | "duplicate";
  /** Entrega hacia Meta, cuando se emitió. */
  deliveryId?: string;
  /** `event_id` con el que viajó a Meta. Es la llave de deduplicación. */
  eventId?: string;
  /** Fila del libro de conversiones, para auditar después. */
  eventRowId?: string;
  /** Por qué se descartó o quedó pendiente. Ausente cuando se aceptó. */
  reason?: string;
};

export type CreateAgendaBlockDto = {
  ends_at: string;
  /** De qué recurso. Omitido o `null` = bloquea a todo el negocio. */
  resource_id?: number | null;
  /** Inicio del bloqueo, ISO 8601 con fecha, hora y zona (p. ej. `2026-12-10T12:00:00-05:00`). Sin zona responde 400. */
  starts_at: string;
  title?: string;
};

export type CreateAgendaBookingDto = {
  /** Contacto del CRM para el que es la cita. Si su ficha tiene correo, le llega la invitación. */
  contact_id: number;
  event_type_id: number;
  /** Obligatoria en la práctica si el servicio es `both`; sin ella queda presencial. */
  modality?: "in_person" | "virtual";
  notes?: string;
  /** El `resource_id` del hueco elegido. Sin él, el primer recurso libre a esa hora. */
  resource_id?: number;
  /** El `starts_at` de un hueco de `GET …/agenda/slots`, sin reconstruirlo. */
  starts_at: string;
};

export type CreateAgendaEventTypeDto = {
  /** Minutos libres que se dejan después de cada cita. */
  buffer_after_min?: number;
  /** Minutos libres que se dejan antes de cada cita. */
  buffer_before_min?: number;
  description?: string;
  /** Duración de cada cita en minutos (5 a 720). Por defecto 30. */
  duration_min?: number;
  modality?: "in_person" | "virtual" | "both";
  name: string;
  price?: number;
  /** Recursos que atienden este servicio. Vacío u omitido = cualquier recurso activo. */
  resource_ids?: number[];
};

export type CreateAgendaOverrideDto = {
  /** Fecha local del workspace (`YYYY-MM-DD`). */
  date: string;
  /** Hora local del workspace en formato HH:MM (24 h), por ejemplo 09:00. */
  end_time?: string;
  /** `true` (por defecto) = cerrado todo el día. `false` = ese día atiende solo entre `start_time` y `end_time`. */
  is_closed?: boolean;
  /** De qué recurso. Omitido o `null` = aplica a todo el negocio. */
  resource_id?: number | null;
  /** Hora local del workspace en formato HH:MM (24 h), por ejemplo 09:00. */
  start_time?: string;
};

export type CreateAgendaResourceDto = {
  address?: string;
  /** `staff` = una persona (por defecto), `location` = una sede, `asset` = una sala o equipo. */
  kind?: "staff" | "location" | "asset";
  name: string;
  /** Zona horaria IANA propia del recurso. Sin ella usa la del workspace. */
  timezone?: string;
};

export type CreateAgentDto = {
  /** Llave externa para reconocer este Met desde tu código (p. ej. `tienda.entregas`). Única en el workspace: si otro Met ya la tiene, responde 409. Filtra la lista con `GET /workspaces/{workspaceId}/agents?external_key=…`. */
  external_key?: string;
  /** Instrucciones/prompt del agente. → data.system_prompt */
  instructions?: string;
  /** Partir la respuesta de este Met en varias burbujas: `{ mode, max_parts, delay_seconds }`. `mode: heredar` (por defecto) deja decidir a la cuenta; el nodo Met de un flujo puede fijarlo por encima. Reemplaza el objeto entero. → `data.message_split`. */
  message_split?: MessageSplitDto;
  /** Misión/descripción corta. → data.mision */
  mission?: string;
  /** Cuánta cabeza le pones al Met: `agil`, `brillante` o `genio`. → `data.modelo`. Omitido = el default de la plataforma. El enum publicado son los tres tiers y nada más. El validador todavía acepta ids de modelo (`ACCEPTED_MODEL_INPUTS`) para no romper integraciones viejas, pero **ya no se preservan**: se normalizan al modelo vigente del tier. Publicar menos de lo que se acepta es lo que hace que sacar los ids del contrato no sea un breaking change. */
  model?: "agil" | "brillante" | "genio";
  name: string;
  /** Cargo/rol del agente (ej. "Vendedor"). → data.cargo */
  title?: string;
  /** «Escribiendo…» mientras este Met prepara la respuesta: `heredar` (por defecto, usa el ajuste del workspace, que solo aplica a WhatsApp), `si` o `no`. En Messenger e Instagram solo sale con `si`. El nodo Met de un flujo puede fijarlo por encima. → `data.whatsapp_typing`. */
  whatsapp_typing?: "heredar" | "si" | "no";
};

export type CreateAgentGroupDto = {
  name: string;
};

export type CreateAiFieldRunDto = {
  /** Solo estos ítems de la colección (hasta 100). Un id que no es de la colección se ignora. */
  item_ids?: number[];
  /** Cuántas filas llenar en esta llamada: 1–100 (por defecto 100). */
  limit?: number;
  /** Solo las celdas vacías (por defecto `true`). Con `false` vuelve a generar también las que ya tienen valor, y cada una se cobra otra vez. Con `true` tampoco se toman las celdas que una corrida anterior ya llenó y la IA dejó vacías (ya se cobraron); para repetirlas, pásalas en `item_ids`. */
  only_empty?: boolean;
  /** Cursor: el `next_starting_after` de la corrida anterior. Se toman solo ítems con id mayor, así que recorrer la colección por tramos nunca vuelve a cobrar una fila. No se combina con `item_ids`. */
  starting_after?: number;
};

export type CreateBlockDto = {
  /** Si se pasa, el bloque se inserta inmediatamente despues del bloque con este id. Si no, se agrega al final. */
  after_block_id?: string;
  /** Cuerpo del bloque. Forma depende de type (ver BlockValidatorService). */
  data: {
    [clave: string]: unknown;
  };
  /** ID del bloque generado por el cliente para optimistic updates. Cuando el frontend hace edicion tipo Notion, necesita conocer el id antes de que el servidor responda (focus, sync). Si se omite, el backend genera uno. */
  id?: string;
  type: "text" | "heading" | "image" | "task" | "file" | "collection_ref" | "item_ref" | "contact_ref" | "web_fields_ref";
};

export type CreateBroadcastDto = {
  /** Condiciones del segmento (AND). Vacío = todos los contactos. */
  filters?: SegmentConditionDto[];
  /** UUID del flujo publicado a ejecutar por cada contacto. Obligatorio salvo que mandes `template`: van uno o el otro, nunca los dos. */
  flow_id?: string;
  name: string;
  recurrence?: "none" | "daily" | "weekly" | "monthly";
  /** Día del mes 1..31 (se clampa a meses cortos). Solo monthly. */
  recurrence_dom?: number;
  /** Día de la semana 0..6 (dom..sáb). Solo weekly. */
  recurrence_dow?: number;
  /** Hora local del disparo, formato 'HH:MM' (24h). */
  recurrence_time?: string;
  /** ISO 8601. Solo aplica a send_mode='scheduled'. */
  scheduled_at?: string | null;
  /** Cuándo/cómo se envía: now — la toma el próximo tick (default). scheduled — espera scheduled_at. manual — plantilla disparable desde un nodo `broadcast.run` (nace en draft). recurring — plantilla que se dispara sola cada día/semana/mes a una hora. */
  send_mode?: "now" | "scheduled" | "manual" | "recurring";
  /** En vez de `flow_id`: una plantilla aprobada que sale directo al segmento. Meteor crea y publica por ti el flujo de dos pasos que la envía. */
  template?: PlantillaDeDifusionDto;
  /** Envíos por minuto: de 1 a 400 (`RITMO_MAXIMO_POR_MINUTO`). Por defecto 60. */
  throttle_per_minute?: number;
  /** Zona horaria del negocio (IANA). Default lógico: America/Bogota. */
  timezone?: string;
};

export type CreateBroadcastListaDto = {
  /** Nombre de la columna que trae el teléfono. */
  columna_telefono: string;
  encabezado?: EncabezadoDeBaseDto;
  /** `phone_number_id` de la línea de WhatsApp que envía. */
  line_id: string;
  name: string;
  /** Hasta 100.000 filas (`MAX_FILAS_BASE`). */
  rows: Record<string, unknown>[];
  /** ISO 8601. Solo con send_mode='scheduled'. */
  scheduled_at?: string;
  /** Ahora o programada. Una base no se repite: no hay manual ni recurrente. */
  send_mode?: "now" | "scheduled";
  template_language: string;
  template_name: string;
  /** Envíos por minuto: de 1 a 400 (`RITMO_MAXIMO_POR_MINUTO`). Por defecto 60. */
  throttle_per_minute?: number;
  /** Valores de `{{1}}…{{n}}` del cuerpo, en orden. */
  variables?: VariableDeBaseDto[];
};

export type CreateCollectionDto = {
  /** Objeto de configuración que recibe el artifact al renderizar items */
  artifact_config?: {
    [clave: string]: unknown;
  };
  /** Slug del artifact que renderiza los items en vista de grilla */
  artifact_slug?: string;
  description?: string;
  /** Si false, la colección no se expone al LLM (contexto ni tools mcp_meteor_*) en ningún ejecutor. Default true. */
  expose_to_agent?: boolean;
  fields?: FieldDto[];
  /** Carpeta donde se crea la colección; null/omitido = raíz */
  folder_id?: string;
  gradient_background?: string;
  /** URL de la imagen de la mascota Met de esta colección */
  met_photo?: string;
  name: string;
  slug?: string;
  visibility?: "private" | "visible" | "listed";
};

export type CreateConnectSessionDto = {
  /** `coexistence`: el comercio sigue usando la app WhatsApp Business en su celular y la conecta escaneando un QR. `dedicated`: un número que se usa solo por la API (no puede estar activo en la app). */
  connection_type?: "coexistence" | "dedicated";
  /** Variante por enlace: URL https a la que vuelve el comercio al terminar, con `?status=…&line_id=…&session_id=…`. Si mandas también `return_origin`, tienen que ser del mismo dominio. Al menos uno de los dos es obligatorio. */
  redirect_url?: string;
  /** Origen https de tu página que abre la ventana de conexión. El resultado llega a ese origen por `postMessage` (`{ type: "meteor.whatsapp.connect", status, line_id, phone_number }`). Solo el origen, sin ruta. */
  return_origin?: string;
};

export type CreateContactDto = {
  channel_id?: number;
  email?: string;
  first_name?: string;
  gender?: string;
  image?: string;
  last_name?: string;
  name?: string;
  phone?: string;
};

export type CreateContactResponseDto = {
  /** Enlace que abre la conversación de este contacto en Met. Guárdalo en tu CRM para ir directo al chat: no cambia aunque el workspace cambie de nombre (no lleva el slug). Abrirlo pide sesión en Met y permiso sobre el contacto; no es un enlace público. */
  app_url: string | null;
  /** Canal por el que se conversa con este contacto (resuelto desde `data.$channel_id`). */
  channel_id: number | null;
  channel_name: string | null;
  channel_type: string | null;
  /** Código corto del registro. No es la identidad del contacto en el canal. */
  code?: string | null;
  /** Colección `_contacts` del workspace a la que pertenece. */
  collection_id: number;
  /** Línea cuyo estado de atención fue proyectado en data. */
  conversation_line_id?: string;
  /** `true` si se creó un contacto nuevo; `false` si ya existía con esta identidad. */
  created: boolean;
  created_at?: string | null;
  /** Los campos del contacto. Sistema con `$` (`$name`, `$phone`, `$email`, `$status`, `$tags`, `$channel_id`, `$user_ns`, `$assigned_user_id`, `$autopilot_enabled`, `$last_message_at`); personalizados con su `field_key` pelado. Descubre los personalizados del workspace con `GET /variables/contact-fields`. */
  data: {
    [clave: string]: unknown;
  };
  id: number;
  /** El workspace mantiene la atención (estado, asesor y piloto) por línea de WhatsApp. */
  line_attention_enabled?: boolean;
  /** Solo cuando `created` es `false`: por qué campo se reconoció al contacto existente. Hoy siempre `user_ns` (la identidad del canal; en WhatsApp directo son los dígitos del teléfono). */
  matched_by?: "user_ns";
  updated_at?: string | null;
};

export type CreateContactTagDto = {
  name: string;
};

export type CreateConversionDto = {
  /** Unidad de unicidad del hito (order_id, appointment_id…). Default: el contacto. */
  bucket?: string;
  /** items.id del contacto (`_contacts`). */
  contact_id: number;
  currency?: string;
  /** Nombre del evento (debe estar en la taxonomía del workspace). Para WhatsApp business_messaging, Meta exige nombres como Purchase / LeadSubmitted / InitiateCheckout (no los del Pixel web). */
  event_name: string;
  /** Justificación del hito (para eventos que exigen corroboración). */
  evidence?: string;
  value?: number;
};

export type CreateCustomConnectorDto = {
  /** Cómo se autentica: `none`, `api_key` (la clave va en un header), `bearer` u `oauth`. Obligatorio sin `template`. Un conector `oauth` se crea por API pero se autoriza en Met (Conexiones), porque el consentimiento necesita un navegador. */
  auth_mode?: "none" | "api_key" | "bearer" | "oauth";
  /** `oauth`: client_id de tu app, solo si el servidor no permite registro automático. */
  client_id?: string;
  /** `oauth`: client_secret de esa app, si lo tiene. Solo escritura. */
  client_secret?: string;
  /** `api_key`: el header donde va la clave. Por defecto `X-API-Key`. */
  header?: string;
  /** Nombre visible. De él sale el prefijo `c_<slug>` de las acciones, fijo desde que se crea. Con `template`, por defecto el de la plantilla. */
  name?: string;
  /** `oauth`: permisos a pedir, separados por espacio. Si no, los que anuncie el servidor. */
  scopes?: string;
  /** `api_key` o `bearer`: la clave o el token. Solo escritura: nunca se devuelve. */
  secret?: string;
  /** Plantilla con subdominio (p. ej. Freshdesk): solo el subdominio. */
  subdomain?: string;
  /** Id de un conector listo (`GET …/custom-connectors/templates`). Si viene, la URL, el modo y el header los pone Meteor: solo mandas la credencial (y el `subdomain` o la `url` si la plantilla los pide). */
  template?: "tiendanube" | "aveonline" | "dropi" | "zapier" | "stripe" | "klaviyo" | "notion" | "airtable" | "monday" | "pipedrive" | "make" | "n8n" | "paypal" | "canva" | "heygen" | "higgsfield" | "freshdesk" | "intercom" | "docusign" | "slack" | "microsoft-365" | "jumpseller" | "calendly" | "wix" | "square" | "brevo" | "jotform" | "amazon-seller" | "mailchimp" | "shippo" | "clickup" | "asana" | "highlevel" | "close" | "attio" | "apollo" | "pandadoc" | "signnow" | "typeform" | "surveymonkey" | "tally" | "gorgias" | "crisp" | "hootsuite-nest" | "ticket-tailor" | "zoom" | "tldv" | "fathom" | "fireflies" | "otter" | "read-ai" | "mailerlite" | "resend" | "infobip" | "onesignal" | "bitly" | "metricool" | "buffer" | "hootsuite" | "semrush" | "ahrefs" | "ubersuggest" | "similarweb" | "supermetrics" | "databox" | "amplitude" | "mixpanel" | "power-bi" | "metabase" | "perplexity" | "exa" | "tavily" | "deepl" | "hotmart" | "kajabi" | "sumup" | "fintoc" | "freshbooks" | "easyship" | "flexport" | "trello" | "atlassian" | "todoist" | "miro" | "box" | "dropbox" | "gamma" | "opusclip" | "invideo" | "magnific" | "runway" | "vidiq" | "factorial" | "workable" | "deel" | "manatal" | "bamboohr" | "folk" | "hunter" | "lemlist" | "instantly" | "brandfetch" | "phantombuster" | "circle" | "help-scout" | "streak" | "clientify" | "snov" | "meetgeek" | "krisp" | "vimeo" | "reply" | "windsor" | "coupler" | "porter-metrics" | "reportei" | "dataslayer" | "whatagraph" | "dashthis" | "two-minute-reports" | "madgicx" | "dataforseo" | "se-ranking" | "serpstat" | "mangools" | "surfer" | "socialpilot" | "publer" | "postiz" | "contentstudio" | "iconosquare" | "unbounce" | "getresponse" | "sender" | "duda" | "cloudinary" | "lovable" | "softr" | "recraft" | "leonardo" | "submagic" | "descript" | "krea" | "epidemic-sound" | "ideogram" | "kittl" | "lucid" | "kapwing" | "replit" | "adobe-express" | "linear" | "yousign" | "github" | "gitlab" | "sentry" | "netlify" | "cloudflare" | "render" | "railway" | "digitalocean" | "supabase" | "neon" | "postman" | "better-stack" | "context7" | "apify" | "basecamp" | "coda" | "teamwork" | "craft" | "guru" | "contentful" | "sanity" | "storyblok" | "wistia" | "synthesia" | "bannerbear" | "gitbook" | "paddle" | "expensify" | "triple-whale" | "everhour" | "aweber" | "leadpages" | "peec-ai" | "otterly" | "profound" | "frase" | "planable" | "avoma" | "missive" | "superhuman" | "savvycal" | "heroku" | "hugging-face" | "bright-data" | "hibob" | "rocketreach" | "chili-piper" | "fastmail" | "pennylane" | "pleo" | "fullstory" | "contentsquare" | "pendo" | "statsig" | "launchdarkly" | "optimizely" | "braze" | "prismic" | "base44" | "pictory" | "frame-io" | "mintlify" | "productboard" | "shortcut" | "nocodb" | "cloudflare-browser" | "planetscale" | "prisma" | "clickhouse" | "grafana" | "you-com" | "pipedream" | "circleci" | "multivende" | "clay" | "envialosimple" | "tilopay" | "geotab" | "helium-10" | "constant-contact" | "omnisend" | "gigstack" | "linktree" | "kit" | "beehiiv" | "granola" | "plaud" | "posthog" | "vwo" | "reclaim" | "restream" | "pitch" | "tiktok-ads" | "picsart" | "brand24" | "unsplash" | "upwork" | "bubble" | "holded" | "buzzy" | "facturapi" | "99minutos" | "envia" | "enviadores" | "aleluya" | "zapsign" | "signaturit" | "kiteprop" | "sesame" | "contadeo" | "belvo-panorama" | "activecampaign" | "acumbamail" | "hostinger" | "agorapulse" | "local-falcon" | "wordpress-com" | "teamtailor" | "gusto" | "attentive" | "seamless" | "xero" | "easypost" | "aftership" | "aftership-tiktok-shop" | "samsara" | "mercury" | "ramp" | "bill" | "found" | "shipbob" | "terminal49" | "squarespace" | "clickfunnels" | "salesflare" | "nutshell" | "leadfeeder" | "bonsai" | "harvest" | "breezy-hr" | "trainual" | "katana" | "signeasy" | "lumin" | "docuseal" | "customer-io" | "polar-analytics" | "framer" | "iubenda" | "flipsnack" | "evernote" | "vibe" | "badger-maps" | "productive" | "cloze" | "rsvpify" | "linkly" | "plus-ai" | "tella" | "brex";
  /** URL del servidor MCP remoto, en HTTPS y sin usuario ni clave adentro. Obligatoria sin `template`. */
  url?: string;
};

export type CreateFieldDefinitionDto = {
  description?: string;
  field_key: string;
  label: string;
  /** Con `parent_field_key`: a qué opción del padre pertenece cada opción de este campo (`{ opción: opción del padre }`). Una opción sin entrada se ofrece siempre, sea cual sea el valor del padre. */
  option_parents?: {
    [clave: string]: string;
  };
  /** `select`: opciones válidas del campo (texto plano — cada opción es a la vez el valor guardado y la etiqueta visible). `currency`: un único elemento con el código ISO de la moneda (`['COP']`). Reusa la misma columna JSONB; para el resto de los tipos se ignora. */
  options?: string[];
  /** Lista dependiente: `field_key` de otro campo de lista del que depende este. Solo para `select`. `null` u omitido = lista independiente. */
  parent_field_key?: string | null;
  /** Siempre a la vista: la ficha del contacto muestra el campo aunque esté vacío, con su control listo para llenarlo. Omitido = `false`. */
  siempre_visible?: boolean;
  type: "text" | "number" | "boolean" | "date" | "datetime" | "json" | "select" | "currency";
};

export type CreateFieldDto = {
  /** Nombre visible (con mayusculas, tildes, espacios). El `name` queda inmutable como key del JSON `item.data`; `label` es lo que se muestra. Si no viene, se asume que el `name` sirve como label. */
  label?: string;
  name: string;
  required?: boolean;
  type: "text" | "number" | "currency" | "email" | "date" | "datetime" | "boolean" | "url" | "select" | "prompt" | "usuario" | "contact" | "sitio" | "image" | "file";
  validation_rules?: {
    [clave: string]: unknown;
  };
};

export type CreateFlowDto = {
  description?: string;
  name: string;
  slug?: string;
};

export type CreateFolderDto = {
  description?: string;
  name: string;
  parent_folder_id?: string;
  visibility?: "private" | "visible" | "listed";
};

export type CreateInboxSessionDto = {
  /** Color de marca en `#RRGGBB`. La bandeja arma su paleta a partir de él. */
  brand_color?: string;
  /** Secciones que no se muestran: el buscador, los controles de la IA, los adjuntos, «Iniciar chat» (`new_chat`), «Filtros» con el orden de la lista (`sort`) o las herramientas que ejecutó el Met en el hilo (`tools`). */
  hide?: Array<"search" | "ai_controls" | "attachments" | "new_chat" | "sort" | "tools">;
  language?: "es" | "en";
  /** Muestra solo los chats de esa línea de WhatsApp (el `line_id` de la conexión). Sin él, todos los de la cuenta. */
  line_id?: string;
  /** Quién de tu equipo abre la bandeja. Queda en la traza; no crea un usuario en Meteor. */
  operator?: InboxOperatorDto;
  /** Origen https EXACTO de la página que pone la bandeja en un iframe: solo ese origen puede enmarcarla, y los eventos `postMessage` van solo a él. Sin ruta, sin parámetros y sin comodines. */
  parent_origin: string;
  /** Variables de estilo: colores de burbujas y botones, radios, fondo de la lista, separación y relleno. Lista cerrada, sin CSS libre. Un solo juego para claro y oscuro: lo que no mandes sigue el tema. */
  style?: InboxStyleDto;
  theme?: "light" | "dark" | "system";
  /** Zona horaria IANA en la que la bandeja muestra las horas y corta los días. Sin ella, la del navegador de quien la abre. */
  time_zone?: string;
};

export type CreateItemCommentDto = {
  /** Archivos + referencias a items adjuntos. Cada elemento { type, ... }. */
  attachments?: unknown[];
  /** Texto del comentario. Puede ser vacío si hay attachments. */
  body?: string;
  /** Ancla de celda: nombre del campo (col.key). Si se omite, el comentario es a nivel item. */
  field?: string;
};

export type CreateItemDto = {
  collection_id?: number;
  data: {
    [clave: string]: unknown;
  };
  emoji?: string;
  /** DEPRECATED: usa data[primer_field_del_schema] en su lugar. */
  name?: string;
  slug?: string;
  visibility?: "private" | "visible" | "listed";
};

export type CreateNoteDto = {
  content: string;
};

export type CreateQuickReplyDto = {
  /** Archivos que se adjuntan al insertar el atajo. Máximo 5. */
  attachments?: QuickReplyAttachmentInputDto[];
  /** Mensaje a insertar. Admite `{{contact.X}}` y `{{workspace.X}}`, que se guardan tal cual y se reemplazan en el momento de insertarlo en el chat. Puede ir vacío solo si el atajo lleva `attachments`. */
  message: string;
  /** Nombre corto del atajo, **sin la "/"**. Único en el workspace sin distinguir mayúsculas. */
  shortcut: string;
};

export type CreateReminderDto = {
  /** Canal con el que se guarda el recordatorio. No decide por dónde sale: al enviar, el canal se resuelve desde el contacto. */
  channel_id?: number;
  /** A quién se le va a escribir: el id del contacto del CRM. */
  contact_id: number;
  language?: string;
  /** El texto que va a leer el contacto; en el camino por defecto se inyecta como {{1}} en la plantilla. */
  message?: string;
  namespace?: string;
  /** Nota para el equipo. Es el único campo que NO se le envía al contacto. */
  note?: string;
  /** ISO 8601. Con offset/Z = instante absoluto; sin offset se interpreta en la tz del workspace. */
  scheduled_for: string;
  template_name?: string;
  variables?: {
    [clave: string]: string;
  };
};

export type CreateRunDto = {
  /** Adjuntos de entrada (imágenes/archivos) para que el Met los "vea" — p.ej. una foto para clasificar o cotizar. Cada uno: `{ url, mime_type?, name?, kind? }`. */
  attachments?: {
      /** Contenido en base64 (acepta el prefijo `data:<mime>;base64,`), en lugar de `url`. */
      base64?: string;
      /** Tipo del adjunto (`image`, `pdf`, `audio`, `video` o `file`). `image` y `pdf` los ve el Met tal cual; los demás llegan como texto extraído, transcripción o fotogramas. `document` está deprecado: con un PDF (`application/pdf` o URL `.pdf`) se recibe como `pdf`; con otro archivo, como antes. Usa `pdf` o `file`. */
      kind?: string;
      mime_type?: string;
      name?: string;
      /** URL HTTPS del archivo. Va `url` o `base64`. */
      url?: string;
    }[];
  /** Conversación existente para dar memoria al run. Sin ella → efímera. */
  conversation_id?: number;
  input: string;
  /** Met a ejecutar directo: nombre (case-insensitive) o id de un Met del workspace. Bind directo, sin orquestador. Con `conversation_id` fija el default de la conversación (ver docstring de la clase). Si no matchea ningún Met → 400. */
  met?: string;
  /** Respuesta SSE con los eventos del run en vivo. */
  stream?: boolean;
  /** Ejecución aislada sin contexto dinámico del workspace. Requiere un Met válido; nunca usa el orquestador. `none`: sin herramientas. `cotizador`: solo las herramientas de lectura y cálculo del cotizador (contexto, variables, impacto y cotizar); no guarda ni lee nada fuera de ellas. */
  tool_policy?: "none" | "cotizador";
};

export type CreateStaticDeployFilesDto = {
  /** `true` (default): el deploy queda en línea apenas termina de subir. */
  activate?: boolean;
  files: StaticFileInputDto[];
};

export type CreateStaticDeployPatchDto = {
  /** `true` (default): la versión queda en línea apenas termina. */
  activate?: boolean;
  /** La versión de la que se parte. Sin él, la que está en línea. */
  base_deploy_id?: string;
  /** Rutas que se quitan de la versión nueva. */
  delete?: string[];
  /** Archivos que se agregan o reemplazan, con su ruta completa dentro del sitio. */
  files?: StaticFileInputDto[];
};

export type CreateStaticDeployZipDto = {
  /** `false` sube la versión sin ponerla en línea. */
  activate?: "true" | "false";
  /** El sitio comprimido en un .zip (máx. 50 MB). */
  file: string;
};

export type CreateStaticSiteDto = {
  /** Nombre visible del sitio. Se guarda en `settings.name`. */
  name: string;
  /** Subdominio: el sitio vive en `https://<slug>.metsite.co`. Minúsculas, números y guiones sueltos (sin dos seguidos ni en los extremos), de 3 a 40 caracteres. Único entre todos los sitios: si está tomado responde 409. */
  slug: string;
};

export type CreateStepDto = {
  /** Inserta el paso justo debajo de este otro (id de un step de la MISMA tarea): los que venían después corren una posición. Sin él —o si ese step no existe— el paso va al final. Es lo que usa el checklist cuando das Enter parado en una subtarea del medio. */
  after_step_id?: string;
  /** Persona asignada al paso: quien tiene que hacerlo. Un paso no se asigna a un Met — el checklist es de personas. */
  assigned_to_user_id?: number | null;
  description?: string;
  name: string;
  /** Bloques con el resultado del step (donde Met o el humano deja el output tangible). Validados por BlockValidatorService. Sustituye el array completo. */
  result_content?: unknown[];
  /** Estado del paso: `pending` o `completed`. Aceptado solo en update — al crear queda en pending. Es como la persona asignada marca su paso hecho. */
  status?: string;
};

export type CreateStudioRecipeDto = {
  /** Cómo firma la receta. Sin él, el nombre del partner (o el tuyo). */
  author_name?: string;
  /** La receta de Meteor sobre la que se arma: pone el aspecto del video (la composición) y cómo se graba. Consulta las bases con `GET /studio/recipes`. */
  base: "gancho" | "lista" | "objecion" | "oferta" | "antes_despues" | "personaje" | "reemplazar_persona" | "reel" | "promo" | "explicador" | "montaje";
  /** Un video de referencia (https). */
  example_url?: string;
  /** Lo que pide además de los de la base (hasta 12). Uno con el mismo `id` que uno de la base lo reemplaza. */
  ingredients?: StudioRecipeIngredientDto[];
  /** Tus instrucciones para Clip: el tono, el orden, lo que nunca hace. Mandan sobre las generales. Hasta 8.000 caracteres. */
  instructions?: string;
  /** Minúsculas, números y guion bajo (2 a 60). Es el id con que Clip la pide y no cambia después. Sin ella sale del nombre (`testimonio_en_3_actos`). No puede ser el id de una receta de Meteor. */
  key?: string;
  /** El nombre que ve la persona y con el que se la pide a Clip. */
  name: string;
  /** Cuándo usarla, en una línea. */
  purpose: string;
  /** `draft`: solo la ve tu espacio mientras la terminas. Por defecto `ready`. */
  status?: "ready" | "draft";
  /** Los pasos, en orden (hasta 15). Sin ellos, los de la base. */
  steps?: StudioRecipeStepDto[];
  /** `community`: la ven tu espacio y los espacios de tu comunidad (los atribuidos a tu partner). `all`: la ve toda cuenta de Meteor, en su Studio y para su Clip; la publica un partner activo. Las dos las publica solo la cuenta propia del partner (403 `community_not_allowed` en cualquier otra). `private`: solo tu espacio. Sin ella, `community` si tu espacio es la cuenta de un partner y `private` si no. */
  visibility?: "private" | "community" | "all";
};

export type CreateStudioStyleDto = {
  /** Cómo firma el estilo. Sin él, el nombre del partner (o el tuyo). */
  author_name?: string;
  /** Un video de ejemplo con el estilo (https). */
  example_url?: string;
  /** Fuentes, logos, texturas y referencias (hasta 20). */
  files?: StudioStyleFileDto[];
  /** La guía que sigue Clip, hasta 20.000 caracteres (markdown): paleta con sus colores, tipografías y pesos, cómo se mueve (ritmo, transiciones, easing), composición y encuadre, textos en pantalla, sonido, y lo que NUNCA se hace. Manda sobre los gustos de Clip; la marca del cliente pone el logo, el nombre y lo que se dice. */
  guide?: string;
  /** Minúsculas, números y guion bajo (2 a 60). Es el id con que Clip lo pide y no cambia después. Sin ella sale del nombre (`neon_tropical`). No puede ser el id de un estilo de Meteor (`holograma`, `neon_brillante`…). */
  key?: string;
  /** El nombre que ve la persona y con el que se lo pide a Clip. */
  name: string;
  /** Cuándo usarlo, en una línea. */
  purpose: string;
  /** `draft`: solo lo ve tu espacio mientras lo terminas. Por defecto `ready`. */
  status?: "ready" | "draft";
  /** `all`: lo ve toda cuenta de Meteor (la publica un partner activo). `community`: tu espacio y tu comunidad. Las dos solo desde la cuenta propia del partner (403 `community_not_allowed`). `private`: solo tu espacio. Sin ella, `community` si tu espacio es la cuenta de un partner y `private` si no. */
  visibility?: "private" | "community" | "all";
};

export type CreateStudioVoiceDto = {
  /** Las líneas del guion, en orden (hasta 30): cada una sale en su propio mp3. Para más, parte el guion en dos llamadas. */
  lines: StudioVoiceLineInputDto[];
  /** La voz de un estilo, que no es de un Met (`jose`: la de Señal X). Si la mandas, manda sobre `voice_of`. */
  voice?: "jose";
  /** El nombre de un Met de tu equipo con voz para video (de alta calidad). Sin `voice` ni `voice_of`, suena la voz de Clip; si Clip no tiene una para video, la de la plataforma (`voice` en la respuesta dice cuál sonó). */
  voice_of?: string;
};

export type CreateSupportMessagePublicDto = {
  body: string;
};

export type CreateSupportTicketPublicDto = {
  /** Qué pasa, desde cuándo y qué ya intentaste. */
  description: string;
  /** El motivo en tus palabras, si ninguno del catálogo sirve. */
  reason?: string;
  /** Un motivo de `GET /support/reasons`. Manda este o `reason`. */
  reason_id?: number;
  /** De qué se trata, en una línea. */
  subject: string;
  /** Por defecto `support`. */
  type?: "support" | "improvement";
};

export type CreateTaskCommentDto = {
  /** Archivos + referencias a items adjuntos. Cada elemento { type, ... }. */
  attachments?: unknown[];
  /** Texto del comentario. Puede ser vacío si hay attachments. */
  body?: string;
  /** Si el comentario se origina dentro de una ejecución específica. */
  task_execution_id?: string;
};

export type CreateTaskDto = {
  /** Contacto del CRM al que da seguimiento esta tarea (FK a items de la colección _contacts). NULL para tareas que no son de seguimiento. */
  contact_id?: number;
  /** Fecha límite opcional de la tarea (ISO 8601, TIMESTAMPTZ). Enviar null para dejarla sin fecha. */
  deadline?: string | null;
  description?: string;
  name: string;
  /** Met responsable (FK a items donde collection=_mets). Es el ente Met al que se le asigna la tarea como dueño. */
  responsible_met_id?: number;
  /** Usuario humano responsable de la tarea. Mutuamente excluyente con responsible_met_id — la tarea tiene UN dueno principal, humano o Met. */
  responsible_user_id?: number;
  /** Item desde el que se creó esta tarea (vía bloque de tipo task en items.content). NULL para tareas creadas desde el sistema de tareas directamente. */
  source_item_id?: number;
};

export type CreateTaskViewDto = {
  /** Orden custom de column keys. Vacío = orden default. */
  column_order?: string[];
  /** Ancho en px por column key */
  column_widths?: {
    [clave: string]: number;
  };
  filters?: Record<string, unknown>[];
  /** Campo por el que se agrupa la lista (assignee/status/deadline). null = sin agrupar. */
  group_by?: string | null;
  hidden_columns?: string[];
  mode?: "list" | "grid" | "kanban" | "excel" | "calendar";
  name: string;
  sort?: {
    direction: "desc" | "asc";
    field: string;
  };
};

export type CreateTemplateDto = {
  /** Categoría de Meta: `UTILITY`, `MARKETING` o `AUTHENTICATION`. Elegir mal la categoría es de las causas más comunes de rechazo, y **un rechazo le baja la calificación de calidad a la cuenta de WhatsApp del cliente**, no a quien la creó. */
  category: string;
  /** Los bloques de la plantilla, con la forma que define Meta (`HEADER`, `BODY`, `FOOTER`, `BUTTONS`). La forma más segura de armarlos es copiar los `components` de una plantilla que ya existe, que devuelve `GET /channels/{channelId}/templates`. **Encabezado con imagen, video o documento**: Meta exige una muestra subida a sus servidores. No hay que subirla aparte — basta con mandar la URL pública del archivo en `sample_url` dentro del componente `HEADER`, y el backend la descarga y la convierte en el `header_handle` que Meta pide. */
  components: {
      [clave: string]: unknown;
    }[];
  /** Código de idioma de Meta (`es`, `es_CO`, `en_US`). */
  language: string;
  /** Nombre de la plantilla. Es el identificador con el que después se envía (`POST /channels/{channelId}/whatsapp/send-template`), así que **no se puede cambiar**: para renombrarla hay que crear otra y pasar de nuevo por revisión. Meta lo quiere en minúsculas, sin espacios y con `_` como separador. */
  name: string;
  /** En qué **cuenta de WhatsApp (WABA)** crearla. Omitido = la cuenta primaria del workspace. Una plantilla NO pertenece a un número: pertenece a la cuenta. Creada aquí, queda disponible para **todos los números de esa cuenta** — y para ninguno de las otras. Un workspace puede tener varias cuentas conectadas, así que si el número desde el que piensas enviar cuelga de otra WABA, la plantilla no va a existir para él por más que el canal sea el mismo. Los `waba_id` conectados, con su alias, salen en `GET /channels/{channelId}/templates` (campos `waba_id` y `waba_alias`). */
  waba_id?: string;
};

export type CreateTemplateResponseDto = {
  /** Id de la plantilla en Meta. Es el mismo `id` que devuelve `GET /channels/{channelId}/templates`. */
  id?: string;
  /** `ok`. Un fallo no llega aquí: sale como error del contrato. */
  status: string;
  /** Estado de revisión con el que Meta la recibió — casi siempre `PENDING`. **Crear no es poder enviar.** Hasta que Meta la apruebe, `POST /channels/{channelId}/whatsapp/send-template` la rechaza. La revisión tarda, y el resultado no llega por esta respuesta: se consulta con `GET /channels/{channelId}/templates?status=all`. */
  template_status?: string;
};

export type CreateTriggerAutomationDto = {
  /** Config adicional de la acción (forma libre). */
  action_config?: Record<string, unknown>;
  /** Qué ejecuta el disparador. */
  action_kind?: "flow" | "ai_field";
  /** Colección sobre la que aplica el disparador (si corresponde). */
  collection_id?: number;
  /** Condiciones del disparador (forma libre según trigger_type). */
  conditions?: Record<string, unknown>;
  /** Descripción del disparador. */
  description?: string;
  /** Habilitado. */
  enabled?: boolean;
  /** ID del flujo destino. Requerido si action_kind='flow'. */
  flow_id?: string;
  /** Emoji/ícono para la UI. */
  icon?: string;
  /** Nombre visible del disparador. */
  name: string;
  /** DEPRECADO (se retira el 2027-04-22): una automatización ya no dispara tareas. Se acepta y se ignora; conecta un flujo con `flow_id`. */
  task_id?: string;
  /** Tipo de disparador del catálogo (GET /trigger-catalog). */
  trigger_type: string;
};

export type CreateVariableDto = {
  description?: string;
  is_encrypted?: boolean;
  name: string;
  type: "text" | "number" | "boolean" | "date" | "datetime" | "json" | "prompt";
  /** Variable value (stored as JSONB) */
  value?: Record<string, unknown>;
};

export type CreateVideoRenderDto = {
  /** Sin él, el `default_format` de la plantilla. */
  format?: "9:16" | "1:1" | "16:9";
  /** Las escenas (o, en `montaje`, los clips) y la marca, como las describe el `props_schema` de la plantilla. `marca.logoUrl` y la `url` de cada clip tienen que ser archivos de tu Mediateca. Un campo que el esquema no conoce es un error, no se ignora. */
  props: {
    [clave: string]: unknown;
  };
  /** El `id` de la plantilla, como sale en `GET /video-templates`. */
  template: string;
};

export type CreateViewDto = {
  /** Orden custom de field names. Vacío = orden default del schema. */
  column_order?: string[];
  /** Ancho en px por field name */
  column_widths?: {
    [clave: string]: number;
  };
  compact?: boolean;
  /** Estado de trabajo de la hoja de cálculo de la vista (orden por varias columnas, valores ocultos, condiciones, agrupación, totales, densidad). La forma la fija la tabla; el servidor descarta lo desconocido. `null` = la hoja arranca limpia. */
  estado_hoja?: {
    [clave: string]: unknown;
  } | null;
  filters?: Record<string, unknown>[];
  hidden_columns?: string[];
  kanban_field?: string | null;
  kanban_subtitle_field?: string | null;
  kanban_title_field?: string | null;
  /** Field name cuyo valor numérico se suma por columna del tablero (currency/number). */
  kanban_total_field?: string | null;
  mode?: "list" | "grid" | "kanban" | "excel" | "calendar";
  name: string;
  sort?: {
    direction: "desc" | "asc";
    field: string;
  };
  /** Para quién es la vista: `equipo` (la ven todos los que ven la colección; por defecto) o `personal` (solo quien la creó). */
  visibilidad?: "equipo" | "personal";
};

export type CreateWebConversionDto = {
  /** IP del navegador del USUARIO FINAL (no la del servidor que reporta). El caller server-side la reenvía; mejora el match de Meta. Best-effort. */
  client_ip_address?: string;
  /** User-Agent del navegador del usuario final. El caller lo reenvía. Best-effort. */
  client_user_agent?: string;
  currency?: string;
  /** Email en claro — se hashea SHA-256 antes de salir. */
  email?: string;
  /** El MISMO `eventID` que disparó el Pixel client-side. Clave del dedup. */
  event_id: string;
  /** Nombre del evento web (debe estar en la taxonomía del workspace). */
  event_name: string;
  /** URL donde ocurrió el evento (`event_source_url`). */
  event_source_url?: string;
  /** Id externo del cliente (order_id, user_id…) — se hashea SHA-256. */
  external_id?: string;
  /** Cookie `_fbc` del navegador (click de anuncio). No se hashea. */
  fbc?: string;
  /** Cookie `_fbp` del navegador (Pixel). No se hashea. */
  fbp?: string;
  /** Identificador de clic para tráfico de app sujeto a privacidad. */
  gbraid?: string;
  /** Identificador del clic de Google Ads. Se envía sin hash a Data Manager. */
  gclid?: string;
  /** Teléfono en claro — se normaliza a dígitos y se hashea SHA-256. */
  phone?: string;
  value?: number;
  /** Identificador de clic para tráfico web sujeto a privacidad. */
  wbraid?: string;
};

export type CreateWebhookDto = {
  /** 'generic' → emite el evento y ahí lo toman las automatizaciones. Acá había también `'task'`, que ejecutaba una tarea directo y sembraba un `task_triggers` de tipo `webhook.received`. Se fue con el ejecutor: una tarea es un checklist que hacen personas. Los endpoints ya creados con ese binding siguen recibiendo y registrando el evento, solo que no disparan nada — para actuar sobre él, se conecta un flujo al evento. */
  binding_type: "generic";
  /** true → deduplica reintentos por external_id (idempotencia). false (default) → cada entrega se registra y despacha. Ver migración webhook_dedupe_toggle. */
  dedupe_events?: boolean;
  description?: string;
  name: string;
  /** Header del que se lee la firma. Default 'x-signature'. */
  signature_header?: string;
  /** 'hmac_sha256' → genera secret automáticamente y se devuelve UNA VEZ. 'none' → sin firma (badge inseguro en UI). */
  verifier_type: "hmac_sha256" | "none";
};

export type CreateWebhookSubscriptionDto = {
  /** Etiqueta libre para distinguirlo en el listado. */
  description?: string;
  /** Qué eventos quieres recibir. `*` no es un tipo de evento: es el comodín «todos los del catálogo, incluidos los que se agreguen después». `GET /webhook-endpoints/event-types` devuelve el catálogo vivo con la descripción y el scope de cada uno. `task.completed` está deprecado: no se emite desde el 2026-08-31 y sale del catálogo el 2027-04-07. */
  enabled_events: Array<"*" | "run.completed" | "run.failed" | "run.cancelled" | "channel.run.completed" | "channel.run.failed" | "contact.created" | "contact.updated" | "contact.message.received" | "conversation.handoff" | "conversation.returned_to_met" | "task.completed" | "billing.threshold" | "app.authorized" | "app.revoked" | "snapshot.published" | "snapshot.install.completed" | "snapshot.install.failed" | "conversion.sent" | "conversion.discarded" | "automation.run.failed" | "contact.message.sent" | "contact.message.failed" | "call.missed" | "contact.deleted" | "lead.received" | "broadcast.completed" | "channel.template.approved" | "channel.template.rejected" | "channel.template.status_updated" | "billing.energy.low" | "billing.energy.depleted" | "billing.energy.recharged" | "billing.subscription.deactivated" | "approval.requested" | "approval.decided" | "booking.created" | "booking.updated" | "booking.cancelled" | "task.created" | "task.updated" | "channel.line.connected" | "channel.line.failed" | "channel.disconnected" | "channel.health_updated" | "account.access_revoked" | "account.access_restored" | "video.render.completed" | "video.render.failed">;
  /** A dónde Meteor entrega los eventos. Debe traer protocolo (`https://…`). */
  url: string;
};

export type CreateWebLeadDto = {
  /** Correo, validado si viene. */
  email?: string;
  /** Valor del campo `lead_source` del contacto. Sirve para separar por origen los leads de varios formularios. */
  lead_source?: string;
  /** Nombre de quien deja el lead. */
  name: string;
  /** Teléfono. Es la llave de deduplicación: si ya existe un contacto con este teléfono se completa en vez de crear otro. */
  phone: string;
  /** Resumen que queda en el contacto. Si lo omites se escribe el del formulario de demostración de Meteor, que probablemente no es lo que quieres para un lead tuyo. */
  summary?: string;
  /** Etiquetas a poner en el contacto. Si lo omites se usan las del sitio de Meteor (`s.a.p`, `website-demo`); manda las tuyas si el lead no viene de ahí. Máximo 10, de 1 a 64 caracteres cada una. */
  tags?: string[];
};

export type CreateWebLeadResultDto = {
  /** ID del contacto creado o reutilizado. */
  contact_id: number;
  /** Indica si se creó un contacto nuevo. */
  created: boolean;
};

export type CreditNoteResponseDto = {
  /** Total de la nota, en la moneda de la factura y en unidad mayor. */
  amount: number;
  created: string | null;
  /** Número visible de la nota crédito. */
  number: string | null;
  /** PDF de la nota crédito. Es un enlace temporal que emite Stripe. */
  pdf_url: string | null;
};

export type CurrentSubscriptionResponseDto = {
  plan: PlanWithFeaturesDto | null;
  subscription: WorkspaceSubscriptionDto | null;
};

export type CustomConnectorActionDto = {
  description: string;
  enabled: boolean;
  /** El nombre con que la ve un Met: `mcp_c_<slug>_<name>`. */
  key: string;
  /** Nombre de la tool en el servidor del tercero. */
  name: string;
  /** Quedó apagada porque no cabía cuando se listó, no porque alguien la apagara. */
  no_room: boolean;
  /** Bytes que ocupa encendida, del espacio del conector (`space`). */
  size: number;
};

export type CustomConnectorCreatedResponseDto = {
  actions: CustomConnectorActionDto[];
  active: boolean;
  auth_mode: "none" | "api_key" | "bearer" | "oauth";
  credential: CustomConnectorCredentialDto;
  /** Lo que el servidor anunció y no se pudo importar, con el motivo. */
  discarded: CustomConnectorDiscardedActionDto[];
  /** Id del conector. Es también su `key` en `/integrations/{key}/tools`. */
  id: string;
  last_tested_at: string | null;
  name: string;
  oauth: CustomConnectorOAuthDto | null;
  object: "custom_connector";
  /** `oauth`: falta autorizarlo en Met (Conexiones) para que sus acciones respondan. */
  requires_authorization: boolean;
  /** La habilidad que trae la plantilla, ya vinculada al conector. Solo si la plantilla la trae. */
  skill_id?: number;
  space: CustomConnectorSpaceDto;
  /** El mismo vocabulario que la pantalla de Conexiones. */
  status: "connected" | "needs_reauth" | "error" | "disconnected";
  /** La plantilla de la que salió, o `null` si se creó con una URL. */
  template: string | null;
  /** `c_<slug>`: el prefijo de sus acciones, fijo desde que se creó. */
  tool_prefix: string;
  /** Dónde está el servidor, sin la query (puede llevar una clave). De un conector de plantilla, solo el origen. */
  url: string;
};

export type CustomConnectorCredentialDto = {
  /** Hay una credencial guardada. El valor no sale nunca. */
  configured: boolean;
  /** `oauth`: cuándo vence el acceso, si el servidor lo dijo. */
  expires_at: string | null;
  /** `api_key`: el header donde va. `null` en los demás. */
  header: string | null;
  /** `oauth`: ya se autorizó en Met. */
  oauth_connected: boolean;
  updated_at: string | null;
};

export type CustomConnectorDeletedResponseDto = {
  deleted: boolean;
  id: string;
  object: "custom_connector";
};

export type CustomConnectorDiscardedActionDto = {
  name: string;
  reason: string;
};

export type CustomConnectorOAuthDto = {
  authorization_server: string;
  /** `dynamic` = el servidor registró la app solo; `manual` = con tu `client_id`; `document` = por documento de cliente. */
  registration: "dynamic" | "manual" | "document";
  scopes: string | null;
};

export type CustomConnectorResponseDto = {
  actions: CustomConnectorActionDto[];
  active: boolean;
  auth_mode: "none" | "api_key" | "bearer" | "oauth";
  credential: CustomConnectorCredentialDto;
  /** Lo que el servidor anunció y no se pudo importar, con el motivo. */
  discarded: CustomConnectorDiscardedActionDto[];
  /** Id del conector. Es también su `key` en `/integrations/{key}/tools`. */
  id: string;
  last_tested_at: string | null;
  name: string;
  oauth: CustomConnectorOAuthDto | null;
  object: "custom_connector";
  space: CustomConnectorSpaceDto;
  /** El mismo vocabulario que la pantalla de Conexiones. */
  status: "connected" | "needs_reauth" | "error" | "disconnected";
  /** La plantilla de la que salió, o `null` si se creó con una URL. */
  template: string | null;
  /** `c_<slug>`: el prefijo de sus acciones, fijo desde que se creó. */
  tool_prefix: string;
  /** Dónde está el servidor, sin la query (puede llevar una clave). De un conector de plantilla, solo el origen. */
  url: string;
};

export type CustomConnectorSpaceDto = {
  /** El techo del conector. Lo que no cabe se importa apagado (`no_room`). */
  total: number;
  /** Lo que ocupan las acciones encendidas. */
  used: number;
};

export type CustomConnectorTemplateConnectorDto = {
  id: string;
  name: string;
  status: "connected" | "needs_reauth" | "error" | "disconnected";
};

export type CustomConnectorTemplateDto = {
  /** Qué dato extra pide al crear: `subdomain`, `url` (tu propia instancia) o `none`. */
  asks_for: "none" | "subdomain" | "url";
  auth_mode: "oauth" | "api_key" | "bearer";
  category: "E-commerce" | "Pagos" | "Ventas y CRM" | "Marketing" | "Atención" | "Agenda" | "Automatización" | "Productividad" | "Diseño y video" | "Documentos y formularios" | "Envíos" | "Finanzas" | "Reuniones" | "Recursos humanos" | "Datos y análisis" | "Desarrollo";
  /** El conector que el workspace ya creó desde esta plantilla, o `null`. */
  connector: CustomConnectorTemplateConnectorDto | null;
  /** Dónde se saca la credencial, en una frase. */
  credential_help: string;
  description: string;
  docs: string;
  id: string;
  name: string;
  /** `oauth` sin registro automático: tienes que crear tu app y mandar su `client_id`. */
  needs_client_id: boolean;
  /** Solo si pide `client_id`: la URL de retorno que registras en tu app. */
  redirect_url: string | null;
  /** Solo con `asks_for: subdomain`: dónde va el subdominio. */
  url_template: string | null;
};

export type DeleteTemplateDto = {
  /** Nombre exacto de la plantilla. Se borra por nombre y sin idioma, así que se va la plantilla entera, no una de sus versiones de idioma. */
  name: string;
  /** De qué **cuenta de WhatsApp (WABA)** borrarla. Omitido = la cuenta primaria del workspace. Igual que al crear: el borrado alcanza a todos los números de esa cuenta, y a ninguno de las otras. */
  waba_id?: string;
};

export type DeleteTemplateResponseDto = {
  /** `ok`. El borrado va a Meta **por nombre y sin idioma**, así que alcanza a la plantilla entera y no a una de sus versiones de idioma. Es definitivo: recrearla la manda otra vez a revisión, con lo que eso implica. */
  status: string;
};

export type DeliveryCoverageCheckDto = {
  /** Qué ofrecer si no hay cobertura: hoy solo `pickup`, si el negocio lo tiene. */
  alternatives: string[];
  /** Las zonas con que coincide, si `status` es `ambiguous`. */
  candidates: string[];
  city: string | null;
  /** La tarifa del domicilio de esa zona, en la moneda del negocio. */
  delivery_fee: number | null;
  /** Hasta cuándo vale la respuesta. Si cambian las zonas o pasa esta hora, vuelve a consultar. */
  expires_at: string | null;
  /** El pedido mínimo de esa zona. */
  minimum_order: number | null;
  /** El nombre de la zona tal como la tiene el negocio, si hubo cobertura. */
  neighborhood: string | null;
  object: "delivery_coverage_check";
  order_mode: "delivery" | "scheduled_delivery" | "pickup" | "dine_in" | "external_delivery";
  /** Las notas que el negocio dejó en la zona (horarios, excepciones). */
  restrictions: string[];
  /** `covered`: el negocio entrega ahí y vienen la tarifa y el pedido mínimo. `not_covered`: el barrio no está entre las zonas; no prometas domicilio. `ambiguous`: coincide con varias zonas (vienen en `candidates`); pide que lo aclaren. `not_configured`: el negocio no tiene activa la validación de cobertura. `not_required`: la modalidad no necesita cobertura. */
  status: "covered" | "not_covered" | "ambiguous" | "not_configured" | "not_required";
  validated_at: string | null;
};

export type DisconnectWhatsappDto = {
  /** La cuenta de WhatsApp (WABA) que quieres desconectar. Solo hace falta si el comercio tiene **más de una** cuenta conectada; con una sola, se desconecta esa. Con varias y sin `waba_id`, la petición se rechaza con 400 `waba_id_required` y no se toca nada. */
  waba_id?: string;
};

export type DuplicateCandidateDto = {
  blocked_reason: string | null;
  /** `false` = fusionarlos rompería la identidad del inbound (ver `blocked_reason`). */
  can_merge: boolean;
  created_at: string;
  email: string | null;
  id: number;
  /** Por qué se parecen. `identidad` es el match más fuerte: los dos son la misma conversación (mismo `user_ns`, canal y línea), o sea un gemelo exacto. */
  matched_by: Array<"phone" | "email" | "identidad">;
  name: string | null;
  phone: string | null;
};

export type DuplicateFlowDto = {
  name?: string;
};

export type DuplicateSiteFromTemplateDto = {
  /** El nombre de la copia; su slug sale de ahí («Brief - Always Rising» → `brief-always-rising`). */
  name: string;
};

export type EditImageDto = {
  image_base64: string;
  model?: string;
  prompt: string;
};

export type EditTemplateDto = {
  /** Categoría nueva (`UTILITY`, `MARKETING` o `AUTHENTICATION`). Meta no deja cambiar la categoría de cualquier plantilla —según su documentación, no la de una ya aprobada—; si no lo permite, la respuesta trae su rechazo. */
  category?: string;
  /** Los bloques nuevos, completos (`HEADER`, `BODY`, `FOOTER`, `BUTTONS`): Meta reemplaza los componentes de la plantilla por estos, no los mezcla. Lo más seguro es partir de los `components` que devuelve `GET /channels/{channelId}/templates?status=all` y cambiar solo lo necesario. Un encabezado con imagen, video o documento va igual que al crear: la URL pública del archivo en `sample_url`. */
  components?: {
      [clave: string]: unknown;
    }[];
  /** En qué **cuenta de WhatsApp (WABA)** buscar la plantilla. Omitido = se busca en todas las cuentas conectadas del workspace: el id de una plantilla es único, así que no hace falta decir de cuál es. */
  waba_id?: string;
};

export type EditTemplateResponseDto = {
  category?: string | null;
  /** Id de la plantilla en Meta (el mismo de la ruta). */
  id: string;
  language?: string | null;
  name?: string | null;
  /** `ok`: Meta aceptó la edición. Un rechazo no llega aquí: sale como error. */
  status: string;
  /** Estado de revisión que Meta reporta justo después de editar —lo normal es que vuelva a `PENDING`—. `null` si Meta aceptó la edición pero no se pudo leer el estado en ese momento: se consulta con `GET /channels/{channelId}/templates?status=all`. Mientras no vuelva a `APPROVED`, `send-template` puede rechazarla. */
  template_status?: string | null;
  /** Cuenta de WhatsApp (WABA) a la que pertenece la plantilla. */
  waba_id: string;
};

export type EffectiveRunCapabilitiesDto = {
  /** `null` si la petición no llegó con una llave de API. */
  api_key: RunCapabilitiesKeyDto | null;
  /** Cuándo se calculó. La respuesta no se cachea. */
  computed_at: string;
  /** Niveles de razonamiento disponibles para los Mets de la cuenta. */
  levels: RunCapabilitiesLevelDto[];
  limits: RunCapabilitiesLimitsDto;
  object: "effective_run_capabilities";
  /** Solo con una llave `met_test_`; `null` con una llave `live`. */
  test_mode: RunCapabilitiesTestModeDto | null;
  /** Cada política de `tool_policy`, con si esta cuenta puede usarla ahora. */
  tool_policies: RunCapabilitiesToolPolicyDto[];
  /** Campos que no se pudieron leer en esta petición (p. ej. `limits.daily_requests`). Su valor viene `null`, y ese `null` NO significa «sin tope». Vacío cuando todo se leyó. */
  unavailable: string[];
  /** La cuenta sobre la que se calculó: la de la llave, o la atribuida si la llave es de partner. */
  workspace_id: number;
};

export type EncabezadoDeBaseDto = {
  formato: "IMAGE" | "VIDEO" | "DOCUMENT";
  /** Enlace https del archivo, público: Meta lo descarga al enviar. Una dirección fija, sin referencias (`@{…}`, `$contact.…`, `$workspace.…`). */
  link: string;
};

export type EnergyChargeDto = {
  /** Siempre `false`: la Energía entra a la cuenta cuando Stripe confirma el pago, no en esta respuesta. */
  acreditado: false;
  amount_usd: number;
  /** Lo que se cobró a tu tarjeta, en USD. */
  cobrado_a_tarjeta_usd: number;
  /** La factura a tu nombre, cuando la recarga se cubrió con tu saldo. `null` si se cobró solo a la tarjeta. */
  invoice_id: string | null;
  object: "energy_charge";
  /** Lo que cubrió tu saldo de partner, en USD. */
  pagado_con_saldo_usd: number;
  /** El cobro a tu tarjeta, cuando se hizo sin factura. `null` si la recarga salió de una factura. */
  payment_intent_id: string | null;
  /** Estado del cobro en Stripe. `paid` o `succeeded` = ya se cobró; `processing` = la tarjeta todavía lo está confirmando. */
  status: string;
  workspace_id: number;
};

export type EnlaceDeEntradaDto = {
  /** Cuándo vence si no se usa (5 minutos después de pedirlo). */
  expires_at: string;
  /** Enlace de un solo uso. Ábrelo enseguida en el navegador de la persona; no lo guardes ni lo mandes por chat. */
  url: string;
};

export type EventEnvelopeDto = {
  /** Momento del evento, en segundos unix. */
  created: number;
  /** El recurso al que se refiere el evento. Su forma depende del `type`. */
  data: {
    [clave: string]: unknown;
  };
  id: string;
  /** `false` si lo produjo una key de prueba (`met_test_`). */
  livemode: boolean;
  /** Siempre `event`. Distingue el tipo de objeto en respuestas mezcladas. */
  object: "event";
  /** Tipo del catálogo de eventos (ej. `contact.created`, `run.completed`). */
  type: string;
};

export type EventListResponseDto = {
  data: EventEnvelopeDto[];
  /** `true` si quedan eventos más viejos que esta página. */
  has_more: boolean;
  object: "list";
};

export type EventResponseDto = {
  /** Qué se hizo: `create`, `update`, `delete`… */
  action: string;
  /** Estado posterior completo. `null` en los borrados. */
  after_data: {
    [clave: string]: unknown;
  } | null;
  /** Estado anterior completo. `null` en las creaciones. */
  before_data: {
    [clave: string]: unknown;
  } | null;
  /** Colección de la entidad, cuando aplica. */
  collection_id: number | null;
  created_at: string;
  /** Solo lo que cambió, indexado por campo: `{ "<campo>": { from, to } }`. Las claves que empiezan con `__` son internas y la UI las omite. */
  diff: {
    [clave: string]: unknown;
  } | null;
  /** ID de esa entidad. */
  entity_id: number;
  /** Qué tipo de entidad se tocó (`item`, `contact`, `flow`…). */
  entity_type: string;
  id: number;
  /** Contexto extra del origen del evento. Forma libre. */
  metadata: {
    [clave: string]: unknown;
  } | null;
  /** Quién lo hizo. `null` cuando lo hizo un Met, un canal o una key de API. */
  user_id: number | null;
  workspace_id: number;
};

export type ExtractionCatalogFieldDto = {
  /** La pista que se le da al modelo. Describe el dato, no el campo. */
  hint: string;
  /** Clave del campo tal como vive en el contacto. Los de sistema llevan `$` adelante (`$city`); los personalizados van sin prefijo. */
  key: string;
  /** Nombre visible del campo. Los de sistema vienen en `null` a propósito: su nombre lo traduce el panel, así que un integrador que necesite mostrarlo pone el suyo. */
  label: string | null;
  /** `system` = campo de ficha que trae la plataforma; `custom` = campo propio del workspace. */
  source: "system" | "custom";
};

export type ExtractionCatalogResponseDto = {
  /** Las claves elegidas hoy — el subconjunto de `fields` que la extracción va a mirar. Si el workspace nunca eligió, es el default de la plataforma. */
  active: string[];
  /** `false` = el análisis está apagado en este workspace, así que `POST /contacts/{id}/extract` devuelve `filled: []` sin llamar al modelo ni cobrar Energía. */
  enabled: boolean;
  /** Todos los campos elegibles: los de sistema más los personalizados de tipo texto. */
  fields: ExtractionCatalogFieldDto[];
  /** Tope de campos por extracción. */
  max: number;
};

export type FieldDefinitionDeletedResponseDto = {
  message: string;
};

export type FieldDto = {
  name: string;
  required?: boolean;
  type: string;
  validation_rules?: {
    [clave: string]: unknown;
  };
};

export type FieldMappingDto = {
  dest_key: string;
  dest_kind: "contact" | "workspace_var";
  fallback?: string | null;
  json_path: string;
  on_existing?: "fill" | "overwrite";
};

export type FijarComplementoDto = {
  /** Cuántas unidades quieres tener. Subir aplica ya; bajar, al cerrar el período pagado; 0 lo da de baja. */
  quantity: number;
};

export type FileAttachmentDto = {
  mime_type: string;
  original_name: string;
  size: number;
  storage_path: string;
  type: "file";
  url: string;
};

export type FileExtractionDto = {
  /** Cuántos caracteres tiene el texto completo. */
  char_count: number;
  file_name: string | null;
  /** `true` si el texto sigue después de este tramo: pide el siguiente con `offset` = `next_offset`. */
  has_more: boolean;
  mime_type: string | null;
  /** El `offset` del tramo siguiente. `null` si `has_more` es `false`. */
  next_offset: number | null;
  object: "file_extraction";
  /** Desde qué carácter empieza `text` (el `offset` que pediste). */
  offset: number;
  /** `done`: el texto está listo. `pending` o `processing`: todavía se está extrayendo, vuelve a consultar en unos segundos. `failed`: no se pudo extraer. `unsupported`: el tipo de archivo no tiene texto que sacar (por ejemplo, un video). */
  status: "pending" | "processing" | "done" | "failed" | "unsupported";
  /** El tramo de texto pedido (markdown en documentos; texto plano en audios). Vacío si `status` no es `done`. */
  text: string;
};

export type FlowArchivedResponseDto = {
  message: string;
  /** Slug con que quedó el flujo archivado. Archivar libera el slug para que otro flujo pueda usarlo: lo renombra a `<slug>--archivado-<id corto>`. `null` si el flujo no tenía slug. */
  slug: string | null;
};

export type FlowAutomationSummaryDto = {
  enabled: boolean;
  id: string;
  /** Nombre visible. `(automatización sin nombre)` si nunca se le puso uno. */
  name: string;
  /** Tipo del catálogo de disparadores (`GET /trigger-catalog`). */
  trigger_type: string;
};

export type FlowDefinitionDto = {
  edges: FlowEdgeDto[];
  nodes: FlowNodeDto[];
};

export type FlowDependencyDto = {
  /** `skill`, `mcp`, `collection`, `met`, `function`, `channel`, `flow`, `agent_group`. */
  kind: string;
  /** Nombre humano en el origen: se muestra al importar y sirve para el match automático. */
  name: string;
  /** ID en el workspace origen. Informativo: **no** se usa al importar. */
  origin_id: string | number;
  /** Ref estable sin el prefijo `@snapshot:` (ej. `skill:asesor-ventas`). */
  ref: string;
  /** Código de sistema de la colección (`_contacts`, `_mets`…), si aplica. */
  system_code?: string | null;
};

export type FlowDetailResponseDto = {
  automations: FlowAutomationSummaryDto[];
  created_at: string;
  /** Usuario que lo creó. `null` si lo creó el sistema o una key de API. */
  created_by: number | null;
  description: string | null;
  /** Versión editable del lienzo: lo que se ve y se guarda en el editor. */
  draft_definition: FlowDefinitionDto;
  /** UUID del flujo. */
  id: string;
  /** Flujo de sistema (el Flujo principal): no se puede archivar ni borrar. */
  is_system?: boolean;
  name: string;
  /** Cuándo se publicó por última vez. `null` si nunca se publicó. */
  published_at: string | null;
  /** Snapshot inmutable que ejecutan los disparadores automáticos. `null` hasta el primer `POST /flows/{id}/publish`. */
  published_definition: FlowDefinitionDto | null;
  /** Identificador legible, único por workspace. `null` si no se le puso uno. */
  slug: string | null;
  status: "draft" | "published" | "archived";
  updated_at: string;
  workspace_id: number;
};

export type FlowEdgeDto = {
  id: string;
  /** `id` del nodo origen. */
  source: string;
  /** Handle de salida del origen — relevante en condición (sí/no) y en bifurcaciones. */
  sourceHandle?: string | null;
  /** `id` del nodo destino. */
  target: string;
  targetHandle?: string | null;
};

export type FlowImportCandidateDto = {
  id: string | number;
  name: string;
};

export type FlowImportPreviewDependencyDto = {
  /** Entidades locales del mismo `kind`, para elegir a mano. */
  candidates: FlowImportCandidateDto[];
  /** `skill`, `mcp`, `collection`, `met`, `function`, `channel`, `flow`, `agent_group`. */
  kind: string;
  /** ID local si se resolvió automáticamente por nombre o código. */
  local_id: string | number | null;
  /** Nombre humano en el origen: se muestra al importar y sirve para el match automático. */
  name: string;
  /** ID en el workspace origen. Informativo: **no** se usa al importar. */
  origin_id: string | number;
  /** Ref estable sin el prefijo `@snapshot:` (ej. `skill:asesor-ventas`). */
  ref: string;
  /** `unresolved` = hay que elegir a mano (o omitir) antes de importar. */
  status: "resolved" | "unresolved";
  /** Código de sistema de la colección (`_contacts`, `_mets`…), si aplica. */
  system_code?: string | null;
};

export type FlowImportPreviewResponseDto = {
  dependencies: FlowImportPreviewDependencyDto[];
  edge_count: number;
  /** ID del flujo local con el mismo slug. Pásalo como `target_flow_id` al importar para **actualizarlo** en vez de crear un duplicado (idempotente). */
  existing_flow_id: string | null;
  flow_name: string;
  node_count: number;
  slug: string | null;
  /** Ya existe un flujo con ese `slug` en el destino. */
  slug_collision: boolean;
  warnings: FlowLintWarningDto[];
};

export type FlowImportResultResponseDto = {
  flow: FlowResponseDto;
  /** `updated` cuando se mandó `target_flow_id`; `created` en caso contrario. */
  mode: "created" | "updated";
  warnings: FlowLintWarningDto[];
};

export type FlowLastNodeOutputsResponseDto = {
  outputs: {
    [clave: string]: unknown;
  };
};

export type FlowLintWarningDto = {
  code: "unresolved_ref" | "dropped_reference" | "possible_secret" | "skipped_entity" | "missing_variable";
  message: string;
  /** Ubicación aproximada: ref de la entidad + ruta del campo. */
  where?: string;
};

export type FlowMcpDto = {
  description: string;
  /** Clave del handler nativo. `null` si es un MCP HTTP del workspace. */
  handler_key: string | null;
  /** ID del ítem de la colección de MCPs. `null` en los nativos sin ítem. */
  mcp_id: string | null;
  name: string;
  /** `true` si todavía le faltan credenciales: aparece, pero no se puede ejecutar. */
  requires_credentials: boolean;
  tools: FlowMcpToolDto[];
};

export type FlowMcpsResponseDto = {
  mcps: FlowMcpDto[];
};

export type FlowMcpToolDto = {
  description: string;
  /** JSON Schema de los argumentos, tal como lo publica el MCP. */
  input_schema: {
    [clave: string]: unknown;
  };
  name: string;
};

export type FlowNodeDto = {
  /** Config del nodo. Su forma depende del `type`: los campos válidos de cada uno están declarados en `GET /node-registry` (`fields[]`). */
  data: {
    [clave: string]: unknown;
  };
  /** UUID generado por el cliente al arrastrar el nodo a la paleta. */
  id: string;
  position: FlowNodePositionDto;
  /** Tipo declarado en el node-registry (`GET /node-registry`). */
  type: string;
};

export type FlowNodePositionDto = {
  x: number;
  y: number;
};

export type FlowPortableDocDto = {
  /** Hash del JSON canónico de `{ flow, dependencies }` — para detectar cambios. */
  content_hash: string;
  dependencies: FlowDependencyDto[];
  exported_at: string;
  flow: FlowPortableFlowDto;
  kind: "meteor.flow";
  schema_version: number;
  source: FlowPortableSourceDto;
  warnings?: FlowLintWarningDto[];
};

export type FlowPortableFlowDto = {
  /** El lienzo, con los ids de entidades reescritos como marcadores `@snapshot:<ref>` — por eso `nodes`/`edges` van sin tipar aquí. */
  definition: {
    [clave: string]: unknown;
  };
  description: string | null;
  name: string;
  ref: string;
  slug: string | null;
};

export type FlowPortableSourceDto = {
  flow_ref: string;
  workspace_id: number;
};

export type FlowResponseDto = {
  created_at: string;
  /** Usuario que lo creó. `null` si lo creó el sistema o una key de API. */
  created_by: number | null;
  description: string | null;
  /** Versión editable del lienzo: lo que se ve y se guarda en el editor. */
  draft_definition: FlowDefinitionDto;
  /** UUID del flujo. */
  id: string;
  /** Flujo de sistema (el Flujo principal): no se puede archivar ni borrar. */
  is_system?: boolean;
  name: string;
  /** Cuándo se publicó por última vez. `null` si nunca se publicó. */
  published_at: string | null;
  /** Snapshot inmutable que ejecutan los disparadores automáticos. `null` hasta el primer `POST /flows/{id}/publish`. */
  published_definition: FlowDefinitionDto | null;
  /** Identificador legible, único por workspace. `null` si no se le puso uno. */
  slug: string | null;
  status: "draft" | "published" | "archived";
  updated_at: string;
  workspace_id: number;
};

export type FlowRunDetailResponseDto = {
  nodes: FlowRunNodeResponseDto[];
  run: FlowRunResponseDto;
};

export type FlowRunNodeResponseDto = {
  duration_ms: number | null;
  error: string | null;
  finished_at: string | null;
  id: string;
  /** Lo que entró al nodo, ya con las referencias `@{…}` resueltas. Forma libre. */
  input_snapshot: {
    [clave: string]: unknown;
  } | null;
  /** IDs de los archivos de Mediateca que el nodo generó o adjuntó. */
  media_ref_ids: number[] | null;
  /** `id` del nodo en el lienzo — así se cruza con `definition.nodes[]`. */
  node_id: string;
  node_type: string;
  /** Lo que produjo el nodo. Su forma depende del `node_type`. **Nodos que esperan respuesta** (`whatsapp.send_buttons`, `whatsapp.send_list`, `channel.ask_options`, `flow.question`, `whatsapp.send_cta_url` y las plantillas con botones de respuesta rápida): al reanudarse agregan `resolution` (por qué se cerró la espera), `replied` (`false` solo si venció), `selection` (`{ id, title }` de lo elegido, o `null`), `_flow_taken_handle` (la salida que tomó) y, si guardan en el contacto, `saved_to` y `saved_value`. Valores de `resolution`: `button` (tocó un botón), `list` (eligió una fila), `question` (respondió la pregunta), `reply` (volvió a escribir), `no_match` (llegó un mensaje que no es una opción válida, p. ej. texto libre) y `timeout` (venció la espera). **`no_match` y `timeout` salen por la misma rama `fallback` («Sin respuesta»)**: para separarlos, ramifica con una condición sobre `@{node:<id>.resolution}`. */
  output_artifact: {
    [clave: string]: unknown;
  } | null;
  run_id: string;
  started_at: string | null;
  /** `waiting` = el nodo mandó su mensaje interactivo y espera la respuesta. */
  status: "pending" | "running" | "success" | "failed" | "skipped" | "waiting";
};

export type FlowRunResponseDto = {
  created_by: number | null;
  /** Si la corrida cuenta como tarea del plan (al día y por minuto). `false` en el envío de una difusión y en el flujo al que ese salta: desde el 19-nov-2026 las difusiones no consumen tareas. */
  cuenta_como_tarea?: boolean;
  /** Referencia a la definición ejecutada, en el catálogo `flow_definitions`. */
  definition_id?: number | null;
  /** Copia inline de la definición ejecutada. Solo en corridas viejas; las nuevas referencian el catálogo deduplicado vía `definition_id`. */
  definition_used: FlowDefinitionDto | null;
  duration_ms: number | null;
  /** Mensaje del fallo cuando `status` es `failed`; `null` en cualquier otro caso. */
  error: string | null;
  /** Cuándo llegó a un estado terminal. `null` si sigue corriendo o esperando. */
  finished_at: string | null;
  flow_id: string;
  id: string;
  /** Texto que el nodo `function.result` devuelve al Met. `null` si el flujo no tiene uno. */
  result_text: string | null;
  /** Qué originó la corrida. */
  source: "manual" | "automation" | "parent_flow" | "broadcast" | "function" | "channel";
  /** ID de lo que la originó (la automatización, el flujo padre, el canal…). */
  source_id: string | null;
  started_at: string;
  /** `waiting` = suspendida por un nodo interactivo que espera respuesta del contacto. */
  status: "running" | "success" | "failed" | "cancelled" | "waiting";
  trigger_payload: TriggerPayloadDto | null;
  workspace_id: number;
};

export type FlowRunStartedResponseDto = {
  run_id: string;
};

export type FlowTestNodeResponseDto = {
  /** Lo que produjo el nodo. Forma libre: depende del tipo. `null` si no produjo nada. */
  output_artifact: {
    [clave: string]: unknown;
  } | null;
};

export type FlowUnarchivedResponseDto = {
  created_at: string;
  /** Usuario que lo creó. `null` si lo creó el sistema o una key de API. */
  created_by: number | null;
  description: string | null;
  /** Versión editable del lienzo: lo que se ve y se guarda en el editor. */
  draft_definition: FlowDefinitionDto;
  /** UUID del flujo. */
  id: string;
  /** Flujo de sistema (el Flujo principal): no se puede archivar ni borrar. */
  is_system?: boolean;
  /** Qué pasó, para mostrárselo a una persona. */
  message: string;
  name: string;
  /** El slug que tenía el flujo antes de archivarse. `null` si no tenía. */
  original_slug: string | null;
  /** Cuándo se publicó por última vez. `null` si nunca se publicó. */
  published_at: string | null;
  /** Snapshot inmutable que ejecutan los disparadores automáticos. `null` hasta el primer `POST /flows/{id}/publish`. */
  published_definition: FlowDefinitionDto | null;
  /** Identificador legible, único por workspace. `null` si no se le puso uno. */
  slug: string | null;
  /** `true` si el slug original ya lo usa otro flujo y por eso este se quedó con el renombrado (el que trae `slug`). Cámbialo con `PATCH` si lo necesitas. */
  slug_conflict: boolean;
  status: "draft" | "published" | "archived";
  updated_at: string;
  workspace_id: number;
};

export type FlowVersionListResponseDto = {
  data: FlowVersionSummaryDto[];
};

export type FlowVersionResponseDto = {
  actor_kind: "user" | "api_key" | "met" | "system";
  /** Quién publicó, legible. */
  actor_label: string | null;
  created_at: string;
  /** La definición que quedó publicada. */
  definition: FlowDefinitionDto;
  /** Huella (sha256) de la definición publicada: dos publicaciones con la misma huella publicaron lo mismo. */
  definition_hash: string;
  id: number;
  node_count: number;
  note: string | null;
  object: "flow_version";
  /** El `published_at` que dejó esa publicación. */
  published_at: string | null;
  /** Por dónde llegó la publicación. */
  source: "panel" | "api" | "mcp" | "training" | "restore" | "bootstrap" | "system";
  /** Número de publicación dentro del flujo: 1 es la más vieja. */
  version: number;
};

export type FlowVersionSummaryDto = {
  actor_kind: "user" | "api_key" | "met" | "system";
  /** Quién publicó, legible. */
  actor_label: string | null;
  created_at: string;
  /** Huella (sha256) de la definición publicada: dos publicaciones con la misma huella publicaron lo mismo. */
  definition_hash: string;
  id: number;
  node_count: number;
  note: string | null;
  object: "flow_version";
  /** El `published_at` que dejó esa publicación. */
  published_at: string | null;
  /** Por dónde llegó la publicación. */
  source: "panel" | "api" | "mcp" | "training" | "restore" | "bootstrap" | "system";
  /** Número de publicación dentro del flujo: 1 es la más vieja. */
  version: number;
};

export type FolderCollectionSummaryDto = {
  /** Identificador estable de la colección. A diferencia del slug, no cambia. */
  code: string | null;
  /** Solo en el detalle de una carpeta. */
  created_at?: string | null;
  created_by: number | null;
  /** Solo en el detalle de una carpeta. */
  description?: string | null;
  /** Solo en el árbol de jerarquía. */
  emoji?: string | null;
  folder_id: string | null;
  id: number;
  name: string;
  pinned_to_menu: boolean;
  position: number;
  slug: string | null;
  visibility: string;
};

export type FolderDetailResponseDto = {
  collections: FolderCollectionSummaryDto[];
  folder: FolderResponseDto;
  /** Carpetas hijas directas. No baja más niveles: para el árbol completo, `/hierarchy`. */
  subfolders: FolderResponseDto[];
};

export type FolderHierarchyNodeDto = {
  /** Las colecciones que viven directamente en esta carpeta. */
  collections: FolderCollectionSummaryDto[];
  id: string;
  name: string;
  parent_folder_id: string | null;
  /** Sus carpetas hijas, ya anidadas. Vacío en las hojas. */
  subfolders: FolderHierarchyNodeDto[];
  /** Siempre `folder`. Distingue el nodo de una colección en respuestas mezcladas. */
  type: "folder";
  [clave: string]: unknown;
};

export type FolderHierarchyResponseDto = {
  /** Colecciones sin carpeta. */
  collections: FolderCollectionSummaryDto[];
  folders: FolderHierarchyNodeDto[];
};

export type FolderMessageResponseDto = {
  /** Texto fijo en inglés — es un acuse, no copy de producto. */
  message: string;
};

export type FolderResponseDto = {
  created_at?: string | null;
  created_by?: number | null;
  description?: string | null;
  /** UUID. A diferencia del id de una colección, no es numérico. */
  id: string;
  name: string;
  /** Carpeta madre. `null` = la carpeta cuelga de la raíz del workspace. */
  parent_folder_id: string | null;
  /** Orden dentro de su nivel. Lo persiste el arrastre en el menú. */
  position?: number;
  visibility?: string;
  workspace_id: number;
  [clave: string]: unknown;
};

export type FolderSearchResultDto = {
  id: string;
  name: string;
  parent_folder_id: string | null;
  visibility: string;
};

export type FollowupDto = {
  /** `true` si solo sale en el horario de atención del negocio. */
  business_hours_only: boolean;
  /** El canal por el que sale. */
  channel_id: number | null;
  contact_id: number;
  created_at: string;
  /** Minutos después del último mensaje en que se programó. */
  delay_minutes: number | null;
  /** Cuándo se ejecutó. */
  executed_at: string | null;
  /** El flujo que corre, si `kind` es `flow`. */
  flow_id: string | null;
  id: string;
  /** `instruction`: el Met retoma la conversación (dentro de las 24 h). `flow`: corre un flujo, normalmente con una plantilla. */
  kind: "instruction" | "flow" | null;
  /** La línea por la que sale, si se fijó una. */
  line_id: string | null;
  object: "followup";
  /** Cuándo sale (o salía). */
  scheduled_for: string;
  /** Quién lo programó: `met_rule` (los seguimientos del Met), `flow_schedule` (un nodo de un flujo), `no_reply` («si no contesta»), `unread_retry` (reintento de un mensaje que no se leyó), `resume_after_pause` y `resume_after_recharge` (retomar después de una pausa o de recargar Energía). */
  source: "met_rule" | "flow_schedule" | "no_reply" | "unread_retry" | "resume_after_pause" | "resume_after_recharge" | "other";
  /** `pending`: todavía no sale. `sent`: ya salió. `cancelled`: no salió porque el contacto respondió, la conversación se cerró o se reprogramó. `failed`: se intentó y no se pudo. */
  status: "pending" | "sent" | "cancelled" | "failed";
};

export type FollowupListResponseDto = {
  data: FollowupDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type FunctionDeleteResponseDto = {
  ok: boolean;
  /** Cuántos vínculos Met → Función se borraron junto con la función. */
  unlinked_mets_count: number;
};

export type FunctionDependencyDto = {
  kind: "workspace_variable" | "flow";
  /** Nombre humano con el que se resuelve en el workspace destino. */
  name: string;
  /** ID en el workspace de ORIGEN. Informativo; el destino resuelve por nombre. */
  origin_id: Record<string, unknown> | null;
  /** Para qué la usa la Función. Lo lee la persona que importa para saber qué tiene que crear antes. */
  purpose: string;
  ref: string;
};

export type FunctionHttpConfigDto = {
  /** Nombre de la variable del workspace que guarda el Bearer token. El token en sí no se devuelve nunca. */
  auth_workspace_variable?: string;
  /** Headers estáticos **no sensibles**. `Content-Type` lo pone Meteor solo si hay cuerpo JSON. */
  headers?: {
    [clave: string]: string;
  };
  /** Si es `true`, Meteor agrega al body firmado la identidad del contacto con quien habla el Met: `_contact_id` (id del contacto en Meteor) y `_contact_user_ns` (su identificador verificado en el canal; en WhatsApp, el teléfono). Los escribe el servidor después de los argumentos del Met, así que el modelo no los puede cambiar; si el turno no tiene contacto van en `null`. Solo aplica a métodos con cuerpo (no a `GET`). Default `false`: el body queda igual que siempre. */
  include_contact_identity?: boolean;
  /** Resultado de la ÚLTIMA prueba de humo. Lo escribe Meteor; si lo mandas en un POST/PUT se ignora. Se refresca cuando cambias algo de la config HTTP. */
  last_probe?: FunctionProbeResultDto | null;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Qué tan lejos puede llegar la **prueba de humo** que Meteor corre al registrar o cambiar el endpoint. - `safe` (default): `HEAD` y, si hace falta, `OPTIONS`. Sin cuerpo, así que tu handler no recibe ningún argumento sobre el que actuar. Es lo único seguro contra un endpoint del que Meteor no sabe nada. - `invoke`: manda tu método configurado con el cuerpo `{"__met_probe":true}` y el header `X-Met-Probe: 1`. **Elígelo solo si tu endpoint es idempotente o reconoce esa marca**: si no, la prueba ejecuta tu lógica de verdad. - `off`: no se prueba nada. */
  probe?: "safe" | "invoke" | "off";
  /** Recibo firmado del pedido. Si lo configuras, Meteor agrega al body firmado `_met_execution_id` (un identificador nuevo por llamada) y acepta que tu endpoint pruebe que registró el pedido respondiendo el header `X-Met-Receipt-Signature: v1=<hex(hmac_sha256(secreto, "<_met_execution_id>.<id>.<total>"))>`, con el mismo secreto de `X-Met-Signature`. Solo con un recibo válido el Met puede decirle al cliente que su pedido quedó registrado. En una Función `take_orders` el nonce sigue siendo `_idempotency_key`. No aplica a `GET`. */
  receipt?: FunctionReceiptConfigDto | null;
  /** Nombre de la variable del workspace con el secreto que firma `X-Met-Signature`. El secreto en sí no se devuelve nunca. Omitirla **no** deja la llamada sin firmar: Meteor firma igual, con el secreto administrado del workspace (variable `MET_TOOL_SIGN_SECRET`, que crea sola la primera vez). Este campo solo sirve para elegir otro secreto. */
  sign_secret_variable?: string;
  /** Timeout de la llamada, en milisegundos. Default 30 000, tope 60 000. */
  timeout_ms?: number;
  /** Endpoint del cliente que se invoca cuando el Met usa la tool. */
  url: string;
};

export type FunctionImportPreviewDependencyDto = {
  kind: "workspace_variable" | "flow";
  /** ID local si se resolvió por nombre. */
  local_id: string | number | null;
  /** Nombre humano con el que se resuelve en el workspace destino. */
  name: string;
  /** ID en el workspace de ORIGEN. Informativo; el destino resuelve por nombre. */
  origin_id: Record<string, unknown> | null;
  /** Para qué la usa la Función. Lo lee la persona que importa para saber qué tiene que crear antes. */
  purpose: string;
  ref: string;
  /** `unresolved` = no existe en el destino; hay que crearla antes de que sirva. */
  status: "resolved" | "unresolved";
};

export type FunctionImportPreviewResponseDto = {
  dependencies: FunctionImportPreviewDependencyDto[];
  /** ID de la Función local con el mismo nombre. Pásalo como `target_function_id` al importar para **actualizarla** en vez de crear un duplicado (idempotente). */
  existing_function_id: number | null;
  function_name: string;
  /** Ya existe una Función con ese nombre en el destino. */
  name_collision: boolean;
  parameter_count: number;
  /** Nombre de tool con el que el Met la va a ver. */
  tool_name: string;
  /** Cosas que hay que mirar antes de importar. */
  warnings: string[];
};

export type FunctionImportRequestDto = {
  doc: FunctionPortableDocDto;
  /** ID del flujo local que atiende la Función, cuando el manifiesto trae `flow_ref`. Sin esto la Función se importa sin handler y desactivada. */
  flow_binding?: string;
  /** Actualiza esta Función en vez de crear una nueva. Es lo que hace el import idempotente en un pipeline que corre en cada despliegue. */
  target_function_id?: number;
};

export type FunctionImportResultResponseDto = {
  /** `created` o `updated` — `updated` solo con `target_function_id`. */
  action: "created" | "updated";
  activo: boolean;
  function_id: number;
  /** Versión del contrato con la que quedó la Función tras el import. */
  version: number;
  warnings: string[];
};

export type FunctionLinkResponseDto = {
  /** `true` si el vínculo ya existía y no se creó nada nuevo. */
  already: boolean;
  /** ID de la fila de vínculo (`item_links`). */
  id: number;
};

export type FunctionListResponseDto = {
  functions: FunctionResponseDto[];
};

export type FunctionParameterDto = {
  /** Qué es el parámetro. El Met lo lee para saber qué recolectar. */
  description: string;
  /** Valores permitidos (enum del JSON schema). `null` = valor libre. */
  enum_values: string[] | null;
  /** Flag "Memoria" heredado de uChat. Se persiste; reservado para uso futuro. */
  memory: boolean;
  /** Nombre EN INGLÉS — entra al JSON schema de la tool como propiedad. */
  name: string;
  /** `true` = el Met no puede invocar la tool sin este valor. */
  required: boolean;
  /** `field_key` del contacto (o `workspace.<nombre>`) donde persistir el valor que el Met recolectó. `null` = no se guarda en ningún lado. */
  save_to: string | null;
  /** Tipo del parámetro en el JSON schema de la tool. */
  type: "string" | "number" | "boolean";
};

export type FunctionPortableBodyDto = {
  /** Si la Función debería quedar activa. Al importar creando una Función NUEVA se fuerza a `false` — nada que llega en un documento empieza a atender clientes sin que una persona lo mire, mismo criterio que el flujo importado que aterriza como draft. */
  activo: boolean;
  descripcion: string;
  /** `null` cuando el handler es HTTP. Cuando es un flujo, aquí va el **marcador** de la dependencia (`@snapshot:flow:<ref>`), no el UUID de origen: el UUID no existe en el workspace destino. */
  flow_ref: string | null;
  function_prompt: string;
  /** Config del handler HTTP, **sin `last_probe`**: el veredicto de la sonda es un hecho del workspace de origen, no parte del contrato. Al importar se sondea contra el destino. */
  http: FunctionHttpConfigDto | null;
  nombre: string;
  parameters: FunctionParameterDto[];
  ref: string;
  required_tools: string[];
  /** Versión del contrato invocable en el origen. Ver `FunctionResponseDto.version`. */
  version: number;
};

export type FunctionPortableDocDto = {
  /** Hash del JSON canónico de `{ function, dependencies }` — para detectar cambios. */
  content_hash: string;
  dependencies: FunctionDependencyDto[];
  exported_at: string;
  function: FunctionPortableBodyDto;
  kind: "meteor.function";
  schema_version: number;
  source: FunctionPortableSourceDto;
};

export type FunctionPortableSourceDto = {
  function_ref: string;
  workspace_id: number;
};

export type FunctionProbeResultDto = {
  checked_at: string;
  /** Código de máquina del hallazgo, en inglés. `null` cuando todo salió bien. */
  code: string | null;
  duration_ms: number;
  /** Status HTTP de la respuesta. `null` si no hubo respuesta. */
  http_status: number | null;
  /** Qué pasó, en español, para el developer. */
  message: string;
  /** Método HTTP que se usó. `null` si no se llegó a mandar nada. */
  method: string | null;
  /** Modo con el que se probó. Ver `FunctionHttpConfigDto.probe`. */
  mode: "safe" | "invoke" | "off";
  status: "ok" | "warning" | "unreachable" | "blocked" | "skipped";
};

export type FunctionReceiptConfigDto = {
  /** Ruta con puntos al id del pedido en el JSON de respuesta. */
  order_id_path: string;
  /** Ruta con puntos al total del pedido en la respuesta (entero en pesos, sin separadores: `39900`). */
  total_path: string;
};

export type FunctionResponseDto = {
  /** `false` = la función existe pero no se le ofrece al modelo. */
  activo: boolean;
  /** Para qué sirve la función. Es la descripción de la tool. */
  descripcion: string;
  /** UUID del flujo que atiende la tool. `null` si el handler no es un flujo. */
  flow_id: string | null;
  /** ID de la función. Es el que se usa en las rutas `functions/{functionId}`. */
  function_id: number;
  /** "Indicador de función": guía de cuándo y cómo usarla. */
  function_prompt: string;
  /** Config del handler HTTP directo. `null` si el handler no es HTTP. */
  http: FunctionHttpConfigDto | null;
  /** Nombre EN INGLÉS — se sanitiza al nombre de la tool que ve el modelo. */
  nombre: string;
  parameters: FunctionParameterDto[];
  /** Tools que deben haber terminado exitosamente antes de ejecutar esta función durante el turno actual. Evita que una acción transaccional se ejecute con datos todavía no validados (ej. `take_orders` sin `check_menu`). */
  required_tools: string[];
  /** Versión del **contrato invocable** de la función. Entero que arranca en 1 y sube de a uno cada vez que cambia algo que el Met ve o que la llamada usa: nombre, descripción, indicador, parámetros, prerrequisitos, handler (flujo o config HTTP). NO sube por prender/apagar la función ni por guardar sin cambios — así el número significa siempre "el contrato cambió", que es justo lo que se necesita para diagnosticar ("desde que cambiaste el esquema, el Met la llama mal"). Cada invocación queda registrada con la versión que se usó. Es el mismo criterio del `version` de los snapshots: contador entero, no semver — el número lo lleva Meteor, no se puede saltar ni falsear. */
  version: number;
};

export type FunctionUnlinkResponseDto = {
  ok: boolean;
};

export type GenerateAudioDto = {
  /** El Met cuya voz se usa. Es la voz que se le eligió en su pestaña «Voz». */
  met_id: number;
  /** El texto exacto a locutar (hasta 2000 caracteres), como se diría en voz alta: sin markdown ni emojis. */
  text: string;
};

export type GenerateImageDto = {
  aspect_ratio?: string;
  model?: string;
  prompt: string;
};

export type GenerateVideoDto = {
  duration_seconds?: number;
  image_base64?: string;
  model?: string;
  prompt: string;
};

export type GroupDto = {
  created_at: string | null;
  /** El id del grupo. Es una conversación: el mismo id sirve en las rutas de conversaciones. */
  id: number;
  members: GroupMembersDto;
  object: "group";
  /** Para qué es el grupo: lo que escribió quien lo creó o, si es el grupo de una rutina, lo que hace esa rutina. `null` si nadie lo dijo. */
  purpose: string | null;
  /** La rutina que corre en este grupo: el `id` de `GET /workspaces/{workspaceId}/routines`. `null` si el grupo no es de una rutina, o si esa rutina no está disponible en el negocio. */
  routine: string | null;
  title: string;
  /** Cambia con cada mensaje nuevo. */
  updated_at: string | null;
};

export type GroupListPageDto = {
  data: GroupDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type GroupMembersDto = {
  /** Los Mets del grupo: primero el principal (si está), después los demás en el orden en que entraron. */
  mets: GroupMetDto[];
  /** Las personas del grupo, en el orden en que entraron. */
  people: GroupPersonDto[];
};

export type GroupMessageAuthorDto = {
  /** Una persona: su `id` de `GET /workspaces/{workspaceId}/team`. Un Met: el `id` de `members.mets` del grupo. `null` en un aviso del sistema. */
  id: number | null;
  /** `true` si lo escribió el Met principal del negocio. */
  main: boolean;
  name: string | null;
};

export type GroupMessageDto = {
  /** Quién lo escribió; `null` en mensajes viejos sin firma. */
  author: GroupMessageAuthorDto | null;
  created_at: string;
  /** El grupo al que pertenece. */
  group_id: number;
  id: number;
  object: "group_message";
  /** Desde dónde llegó. Solo en los de personas. */
  origin: GroupMessageOriginDto | null;
  /** Si alguien abrió un hilo sobre este mensaje, su id: pásalo en `thread_id` para leer las respuestas o para responder ahí. `null` si no tiene hilo. */
  reply_thread_id: number | null;
  /** `person`: alguien del negocio. `met`: un Met del grupo. `system`: un aviso automático. */
  role: "person" | "met" | "system";
  text: string;
  /** El hilo en el que va el mensaje; `null` si va en la línea principal del grupo. */
  thread_id: number | null;
};

export type GroupMessageListPageDto = {
  data: GroupMessageDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type GroupMessageOriginDto = {
  /** Con `connector`, «Claude» o «ChatGPT», reconocidos por a dónde vuelve la autorización de la app (no por el nombre con que se registró). `null` si fue otra app conectada o una key sin app. */
  client: string | null;
  /** `app`: se escribió en Met. `connector`: desde un cliente externo (Claude, ChatGPT…) por la API o el conector MCP. `whatsapp`: la persona respondió por WhatsApp a una entrega del grupo. */
  type: "app" | "connector" | "whatsapp";
};

export type GroupMetDto = {
  /** El `id` del Met: el mismo de `GET /workspaces/{workspaceId}/agents`. */
  id: number;
  /** `true` para el Met principal del negocio: coordina a los demás, se llama con @Met y no se saca del grupo. Un grupo solo de personas no lo trae. */
  main: boolean;
  name: string | null;
};

export type GroupPersonDto = {
  /** `users.id`: el mismo id que trae `GET /workspaces/{workspaceId}/team`. */
  id: number;
  /** Cuándo entró al grupo. */
  joined_at: string | null;
  name: string | null;
  /** `owner` creó el grupo; `approver` aprueba lo que los Mets del grupo dejan esperando; `member` el resto. */
  role: "owner" | "member" | "approver";
};

export type HandoffRuleDto = {
  /** Código que el Met cita al traspasar (p. ej. `TH-1`). Único dentro del Met. */
  code: string;
  description?: string;
  /** Qué prueba exige Meteor para aceptar el traspaso: `message` (el último mensaje del cliente contiene una de las `keywords`), `attachment` (mandó un archivo) o `judgment` (lo decide el Met). */
  evidence: "attachment" | "message" | "judgment";
  keywords?: string[];
};

export type HandoffRuleResponseDto = {
  code: string;
  description: string | null;
  evidence: "attachment" | "message" | "judgment";
  keywords: string[];
};

export type IdentityApiKeyDto = {
  /** `test` para las keys `met_test_`, `live` para las `met_live_`. */
  env: "live" | "test";
  /** ID de la key — el mismo que muestra el panel y el que se registra en los logs de request. No es una credencial: no autentica nada por sí solo. */
  id: string;
  /** Cupo de requests del mes en curso, con el mismo criterio. `null` = sin tope. */
  monthly_quota: number | null;
  object: "api_key";
  /** Quién es el dueño de la key. `workspace` es una key de un cliente, `partner` una key de Tech Partner y `staff` una credencial interna del CLI de Meteor (no se emite desde el panel de un cliente). */
  owner_type: "workspace" | "partner" | "staff";
  /** Techo de requests por minuto que se te aplica: el más estricto entre el de la key y el del plan del workspace. `null` = sin tope. Es el número con el que te vas a encontrar en un `429`, así que poder leerlo antes evita descubrirlo a golpes. */
  rate_limit_rpm: number | null;
  /** Los scopes que porta la key, ordenados alfabéticamente para que la respuesta sea estable entre llamadas. Ojo con `owner_type: 'staff'`: ahí los valores **no** son scopes de la API pública sino claves del catálogo de permisos del panel, y los permisos efectivos son la intersección con los de la persona dueña de la key. */
  scopes: string[];
};

export type IdentityPartnerDto = {
  id: string;
  object: "partner";
};

export type IdentityResponseDto = {
  api_key: IdentityApiKeyDto;
  /** `false` si la key es de modo de prueba (`met_test_`). Refleja `env` — es el mismo dato en la forma que ya usa el resto del contrato (§6 de las convenciones), para no obligar a nadie a comparar strings. */
  livemode: boolean;
  object: "identity";
  /** El partner dueño de la key, o `null` si la key no es de partner. */
  partner: IdentityPartnerDto | null;
  /** El workspace sobre el que opera este request. Para una key de workspace es siempre el suyo; para una key de partner es el workspace atribuido que estás operando. `null` cuando la key no está operando ninguno. */
  workspace: IdentityWorkspaceDto | null;
};

export type IdentityWorkspaceDto = {
  id: number;
  object: "workspace";
  /** Slug del workspace, el mismo de la URL del panel. `null` si no se resolvió. */
  slug: string | null;
};

export type ImageProviderDto = {
  id: string;
  label: string;
  /** Si acepta imágenes de referencia además del prompt. */
  supports_reference_images: boolean;
};

export type ImageResultDto = {
  /** Tipo MIME del archivo generado. */
  format: string;
  /** Nivel con que se generó: `agil`, `brillante` o `genio`. `null` si no se pudo determinar. Desde el contrato 3.55.0 es el nivel y no el identificador técnico del modelo: qué tecnología genera cada nivel la elige y la actualiza Meteor, sin que cambie tu integración. */
  model: "agil" | "brillante" | "genio" | null;
  /** Peso del archivo en bytes. Ausente si el proveedor no lo informa. */
  size_bytes?: number;
  /** URL del archivo generado, ya alojado por Meteor (no la URL temporal del proveedor). Es el **original**, a resolución completa: úsalo para el visor a pantalla completa y para la descarga. Para mostrarlo en chico —una miniatura, una fila de lista, un avatar— pide la versión ya dimensionada agregando `?width=…&height=…` a la ruta de render de Storage, en vez de descargar megabytes para pintar un cuadradito. Si el almacenamiento no está disponible, viene como `data:` URI en línea. */
  url: string;
};

export type ImportCompanyEvent = {
  account_status?: string | null;
  /** Hora UTC original. Ausencia/null no se completa con el reloj de Meteor. */
  account_status_date?: string | null;
  client_status?: string | null;
  /** Hora local de Colombia, sin convertir ni sustituir por fecha_recibida. */
  client_status_date?: string | null;
  company_id: string;
  event_type: "company.create" | "company.update";
};

export type ImportContactRow = {
  company_event?: ImportCompanyEvent;
  /** Referencia devuelta por Meteor: se verifica junto al teléfono, no se adopta como user_ns. */
  contact_reference?: string;
  /** Campos personalizados del workspace, con su `field_key` PELADO como clave (`{ etapa: 'Nuevo', monto: '6300000' }`) — la convención de `items.data`: sistema con `$`, personalizados sin nada. Existe porque el archivo del cliente casi nunca trae las columnas con nuestros nombres: el frontend mapea sus encabezados a campos y manda aquí lo que no es de sistema. Solo se aceptan claves que YA existen como field-definition del workspace; el resto se descarta (importBatch valida). */
  custom?: {
    [clave: string]: string;
  };
  email?: string;
  external_identity?: ImportExternalIdentity;
  first_name?: string;
  gender?: string;
  image?: string;
  last_message_at?: string;
  last_name?: string;
  /** Línea de WhatsApp (phone_number_id de Meta) de origen o emisión. Cuando viene se valida, pero no divide la identidad: un teléfono conserva una sola ficha global dentro del workspace. */
  line_id?: string;
  locale?: string;
  name?: string;
  phone?: string;
  /** Cierra la sesión: eventos posteriores de registro ya no pueden tocarla. */
  registration_complete?: boolean;
  /** Identificador estable de una misma alta (por ejemplo, el id del registro en tu sistema). */
  registration_id?: string;
  /** Posición monotónica de la etapa dentro de esa alta. */
  registration_stage?: number;
  status?: string;
  summary?: string;
  tags?: string;
  user_ns?: string;
};

export type ImportContactsDto = {
  /** Etiquetas que se aplican a TODAS las filas del lote, además de las que traiga la columna `tags` de cada fila. Es la acción masiva del import: el archivo del cliente casi nunca trae una columna de etiquetas, y sin esto la única forma de etiquetar lo importado era abrir contacto por contacto. */
  apply_tags?: string[];
  contacts: ImportContactRow[];
  /** Política para los contactos que ya existen. Default `fill`. */
  on_existing?: "fill" | "overwrite" | "skip" | "registration";
  /** Namespace de la fuente cuando `on_existing=registration`. */
  registration_source?: string;
};

export type ImportExternalIdentity = {
  entity: string;
  external_id: string;
  /** Campo que acredita el ID externo en custom. Para company se valida en la observación entrante, no se copia ni contrasta con un ID escalar del contacto. */
  field_key?: string;
  source: string;
};

export type ImportItemsDto = {
  /** Confirmación adicional para reemplazos que archivan 30 % o más de los registros vigentes. */
  allowHighArchive?: boolean;
  /** Vista previa: valida y calcula el impacto SIN escribir nada, en cualquier modo. La respuesta trae `dry_run=true` y cuántos items se crearían (`created`), se actualizarían (`updated`) o quedarían igual (`skipped`), más las filas con error. En `replace_active` devuelve además el `previewToken` que exige la confirmación. */
  dryRun?: boolean;
  /** Nombre original del archivo para la bitácora. */
  fileName?: string;
  /** Field clave para upsert (match por data->>keyField). Si se omite → modo insert-only: inserta todas las filas sin deduplicar. */
  keyField?: string;
  /** Campos que, combinados y en este orden, identifican cada registro. Permite claves compuestas (por ejemplo cliente + producto). Si se omite, se usa keyField. */
  keyFields?: string[];
  /** replace_active convierte el archivo completo en la fuente de registros vigentes. Rechaza colecciones globales, internas o protegidas. */
  mode?: "upsert" | "replace_active";
  /** Token devuelto por la vista previa. Es obligatorio al confirmar y evita reemplazar si la colección cambió entretanto. */
  previewToken?: string;
  /** Revisión auditable del archivo. Obligatoria en replace_active. */
  revision?: string;
  /** Filas a importar (máx 5000), keyed por field name. */
  rows: Record<string, unknown>[];
};

export type ImportQuickRepliesDto = {
  /** Con `true` solo devuelve qué pasaría con cada fila, sin escribir nada. */
  dry_run?: boolean;
  /** Entre 1 y 200 filas. */
  rows: ImportQuickReplyRowDto[];
};

export type ImportQuickReplyRowDto = {
  /** Texto del atajo, con sus saltos de línea y sus `{{contact.X}}` tal cual. Hasta 1000 caracteres (más es error de esa fila). Vacío en un atajo que ya existe deja su texto como estaba; en uno nuevo es error. */
  message: string;
  /** Número de fila del archivo (el encabezado es la 1). Vuelve tal cual en el resultado. */
  row?: number;
  /** Nombre del atajo. La `/` del principio es opcional. Si ya existe uno igual sin distinguir mayúsculas, se actualiza; si no, se crea. Más de 50 caracteres vuelve como error de esa fila, sin frenar el lote. */
  shortcut: string;
};

export type ImportRejectionDto = {
  entity?: string;
  /** Identificador estable del evento en la fuente, igual en ambas rutas/reintentos. */
  event_id: string;
  external_id?: string;
  name?: string;
  phone?: string;
  reason: "invalid_original_event" | "missing_or_conflicting_identity" | "external_id_conflict" | "ambiguous_batch_identity" | "invalid_phone" | "invalid_registration";
  references?: string[];
  source: string;
};

export type ImportRejectionReceiptDto = {
  case_id?: string;
  event_id: string;
  row: number;
  /** stored/existing acredita persistencia en campana, nunca lectura ni importación. */
  status: "stored" | "existing" | "unconfirmed";
};

export type ImportRejectionsResultDto = {
  results: ImportRejectionReceiptDto[];
};

export type ImportStudioVideoDto = {
  /** El video en la Mediateca de tu espacio: el `id` que devolvió `POST /workspaces/{workspaceId}/assets`. Tiene que ser un video (mp4, mov, webm o m4v) de tu espacio. */
  asset_id: string;
  /** Cuánto dura el video, en segundos. Sale como `result.duration_s`. */
  duration_s?: number;
  /** El formato del video: Studio lo muestra en ese marco. Sin él, vertical (`9:16`). */
  format?: "9:16" | "1:1" | "16:9";
  /** Notas del video (hasta 2.000 caracteres). Quedan guardadas con el proyecto. */
  notes?: string;
  /** La receta de Studio con que se hizo (de Meteor o de autor). Sale como `recipe` del proyecto. No se valida contra el catálogo. */
  recipe_key?: string;
  /** El estilo de animación con que se hizo, si usó uno. */
  style_key?: string;
  /** El nombre del proyecto en «Mis videos» (hasta 120 caracteres). */
  title: string;
};

export type InboundWebhookCreatedDto = {
  /** A qué apunta el binding. `{ "task_id": 17 }` para `task`, `{ "mcp_key": "mercadopago", "workspace_mcp_id": 42 }` para `mcp`, `null` para `generic`. */
  binding_target: {
    [clave: string]: unknown;
  } | null;
  /** Qué hace Meteor al recibir un evento: `task` ejecuta una tarea, `generic` solo lo registra y emite el evento, `mcp` pertenece a una integración (esos no se crean ni se borran por esta API). */
  binding_type: "mcp" | "task" | "generic";
  /** Configuración de sincronizar contactos. `null` si está apagada. Viene en el detalle y al actualizar. */
  contact_sync?: {
    [clave: string]: unknown;
  } | null;
  created_at: string;
  /** Usuario que creó el endpoint. */
  created_by: number | null;
  /** `true` = el mismo `external_id` entra una sola vez, para que un reintento del proveedor no dispare la tarea dos veces. */
  dedupe_events?: boolean;
  description: string | null;
  /** `false` = el endpoint responde pero no procesa nada. */
  enabled: boolean;
  /** Mapeo de payload → campos. Solo en el detalle y al guardar el mapeo. */
  field_mappings?: WebhookFieldMappingDto[] | null;
  id: number;
  /** `true` = el mapeo resuelve (o crea) el contacto cuando el payload trae teléfono, correo o `user_ns`. */
  link_contact?: boolean;
  name: string;
  /** Cuándo Meteor pausó el endpoint sola por superar su techo diario. `null` si no está pausado. */
  paused_at?: string | null;
  /** Por qué se pausó. `null` si no está pausado. */
  paused_reason?: string | null;
  /** Secreto HMAC con el que firmar los envíos. `null` cuando `verifier_type` es `none`. */
  secret: string | null;
  /** Cabecera de la que se lee la firma HMAC, siempre en minúsculas. */
  signature_header: string;
  /** Parte opaca de la URL pública de recepción. No lleva el `workspace_id`, para que nadie pueda enumerar endpoints ajenos. */
  slug: string;
  updated_at: string;
  /** Cómo se verifica que el evento venga de quien dice. */
  verifier_type: "mcp_native" | "hmac_sha256" | "none";
  workspace_id: number;
};

export type InboundWebhookDetailDto = {
  /** A qué apunta el binding. `{ "task_id": 17 }` para `task`, `{ "mcp_key": "mercadopago", "workspace_mcp_id": 42 }` para `mcp`, `null` para `generic`. */
  binding_target: {
    [clave: string]: unknown;
  } | null;
  /** Qué hace Meteor al recibir un evento: `task` ejecuta una tarea, `generic` solo lo registra y emite el evento, `mcp` pertenece a una integración (esos no se crean ni se borran por esta API). */
  binding_type: "mcp" | "task" | "generic";
  /** El flujo que se ejecuta al recibir un evento. `null` si no hay ninguno. */
  connected_flow: ConnectedFlowDto | null;
  /** Configuración de sincronizar contactos. `null` si está apagada. Viene en el detalle y al actualizar. */
  contact_sync?: {
    [clave: string]: unknown;
  } | null;
  created_at: string;
  /** `true` = el mismo `external_id` entra una sola vez, para que un reintento del proveedor no dispare la tarea dos veces. */
  dedupe_events?: boolean;
  description: string | null;
  /** `false` = el endpoint responde pero no procesa nada. */
  enabled: boolean;
  /** Mapeo de payload → campos. Solo en el detalle y al guardar el mapeo. */
  field_mappings?: WebhookFieldMappingDto[] | null;
  id: number;
  /** `true` = el mapeo resuelve (o crea) el contacto cuando el payload trae teléfono, correo o `user_ns`. */
  link_contact?: boolean;
  name: string;
  /** Cuándo Meteor pausó el endpoint sola por superar su techo diario. `null` si no está pausado. */
  paused_at?: string | null;
  /** Por qué se pausó. `null` si no está pausado. */
  paused_reason?: string | null;
  /** Cabecera de la que se lee la firma HMAC, siempre en minúsculas. */
  signature_header: string;
  /** Parte opaca de la URL pública de recepción. No lleva el `workspace_id`, para que nadie pueda enumerar endpoints ajenos. */
  slug: string;
  updated_at: string;
  /** Cómo se verifica que el evento venga de quien dice. */
  verifier_type: "mcp_native" | "hmac_sha256" | "none";
};

export type InboundWebhookDto = {
  /** A qué apunta el binding. `{ "task_id": 17 }` para `task`, `{ "mcp_key": "mercadopago", "workspace_mcp_id": 42 }` para `mcp`, `null` para `generic`. */
  binding_target: {
    [clave: string]: unknown;
  } | null;
  /** Qué hace Meteor al recibir un evento: `task` ejecuta una tarea, `generic` solo lo registra y emite el evento, `mcp` pertenece a una integración (esos no se crean ni se borran por esta API). */
  binding_type: "mcp" | "task" | "generic";
  /** Configuración de sincronizar contactos. `null` si está apagada. Viene en el detalle y al actualizar. */
  contact_sync?: {
    [clave: string]: unknown;
  } | null;
  created_at: string;
  /** `true` = el mismo `external_id` entra una sola vez, para que un reintento del proveedor no dispare la tarea dos veces. */
  dedupe_events?: boolean;
  description: string | null;
  /** `false` = el endpoint responde pero no procesa nada. */
  enabled: boolean;
  /** Mapeo de payload → campos. Solo en el detalle y al guardar el mapeo. */
  field_mappings?: WebhookFieldMappingDto[] | null;
  id: number;
  /** `true` = el mapeo resuelve (o crea) el contacto cuando el payload trae teléfono, correo o `user_ns`. */
  link_contact?: boolean;
  name: string;
  /** Cuándo Meteor pausó el endpoint sola por superar su techo diario. `null` si no está pausado. */
  paused_at?: string | null;
  /** Por qué se pausó. `null` si no está pausado. */
  paused_reason?: string | null;
  /** Cabecera de la que se lee la firma HMAC, siempre en minúsculas. */
  signature_header: string;
  /** Parte opaca de la URL pública de recepción. No lleva el `workspace_id`, para que nadie pueda enumerar endpoints ajenos. */
  slug: string;
  updated_at: string;
  /** Cómo se verifica que el evento venga de quien dice. */
  verifier_type: "mcp_native" | "hmac_sha256" | "none";
};

export type InboundWebhookListItemDto = {
  /** A qué apunta el binding. `{ "task_id": 17 }` para `task`, `{ "mcp_key": "mercadopago", "workspace_mcp_id": 42 }` para `mcp`, `null` para `generic`. */
  binding_target: {
    [clave: string]: unknown;
  } | null;
  /** Qué hace Meteor al recibir un evento: `task` ejecuta una tarea, `generic` solo lo registra y emite el evento, `mcp` pertenece a una integración (esos no se crean ni se borran por esta API). */
  binding_type: "mcp" | "task" | "generic";
  /** El flujo que se ejecuta al recibir un evento. `null` si no hay ninguno. */
  connected_flow: ConnectedFlowDto | null;
  /** Configuración de sincronizar contactos. `null` si está apagada. Viene en el detalle y al actualizar. */
  contact_sync?: {
    [clave: string]: unknown;
  } | null;
  created_at: string;
  /** `true` = el mismo `external_id` entra una sola vez, para que un reintento del proveedor no dispare la tarea dos veces. */
  dedupe_events?: boolean;
  description: string | null;
  /** `false` = el endpoint responde pero no procesa nada. */
  enabled: boolean;
  /** Mapeo de payload → campos. Solo en el detalle y al guardar el mapeo. */
  field_mappings?: WebhookFieldMappingDto[] | null;
  id: number;
  /** `true` = el mapeo resuelve (o crea) el contacto cuando el payload trae teléfono, correo o `user_ns`. */
  link_contact?: boolean;
  name: string;
  /** Cuándo Meteor pausó el endpoint sola por superar su techo diario. `null` si no está pausado. */
  paused_at?: string | null;
  /** Por qué se pausó. `null` si no está pausado. */
  paused_reason?: string | null;
  /** Cuántos eventos entraron en las últimas 24 horas. */
  recent_events_24h: number;
  /** Cabecera de la que se lee la firma HMAC, siempre en minúsculas. */
  signature_header: string;
  /** Parte opaca de la URL pública de recepción. No lleva el `workspace_id`, para que nadie pueda enumerar endpoints ajenos. */
  slug: string;
  updated_at: string;
  /** Cómo se verifica que el evento venga de quien dice. */
  verifier_type: "mcp_native" | "hmac_sha256" | "none";
};

export type InboxOperatorDto = {
  /** El id de la persona en tu plataforma. Queda en la traza de la sesión. */
  external_id: string;
  name: string;
};

export type InboxSessionCreatedDto = {
  /** Hasta cuándo se puede abrir: 10 minutos. Abierta, vale mientras se use (30 minutos sin uso la cierran) y nunca más de 8 horas. */
  expires_at: string;
  /** Ponlo en el `src` de un iframe en `parent_origin`. Sirve UNA vez. No lo guardes ni lo registres en logs. */
  inbox_url: string;
  object: string;
  /** Con este id la revocas. */
  session_id: string;
};

export type InboxSessionRevokedDto = {
  object: string;
  revoked: boolean;
  session_id: string;
};

export type InboxStyleDto = {
  /** Fondo de los mensajes que entran (el cliente). */
  bubble_incoming_bg?: string;
  /** Texto de los mensajes que entran. Sin él, el de mejor contraste con su fondo. */
  bubble_incoming_text?: string;
  /** Fondo de los mensajes que salen (tu equipo). El del Met es un tinte de este color. */
  bubble_outgoing_bg?: string;
  /** Texto de los mensajes que salen. Sin él, el de mejor contraste con su fondo. */
  bubble_outgoing_text?: string;
  /** Relleno vertical de las burbujas, en píxeles; a los lados, 1,5 veces ese valor. */
  bubble_padding?: number;
  /** Radio de las burbujas, en píxeles. */
  bubble_radius?: number;
  /** Color de los botones principales, también el de las acciones del panel del cliente. */
  button_color?: string;
  /** Radio de los botones, en píxeles. */
  button_radius?: number;
  /** Texto de los botones principales. Sin él, el de mejor contraste con `button_color`. */
  button_text_color?: string;
  /** Fondo de la lista de chats. */
  list_background?: string;
  /** Separación entre mensajes, en píxeles. */
  message_gap?: number;
};

export type InstallSnapshotDto = {
  /** Valores del wizard de variables: { nombre_negocio: 'Mi Tienda', ... } */
  variables?: {
    [clave: string]: unknown;
  };
};

export type IntegrationActivatedResponseDto = {
  connected: boolean;
  /** Estado de la conexión tras activar. `null` si todavía no se probó. */
  connection_status: string | null;
  id: string;
  object: "integration";
};

export type IntegrationDeactivatedResponseDto = {
  connected: boolean;
  id: string;
  object: "integration";
};

export type IntegrationRegisteredResponseDto = {
  /** Queda activa de una vez: no hace falta llamar a `activate`. */
  connected: boolean;
  /** El endpoint MCP que registraste. Las credenciales no se devuelven. */
  endpoint: string;
  /** Úsalo como `key` en `tools`, `execute` y `deactivate`. */
  id: string;
  name: string;
  object: "integration";
  /** Cuántas tools descubrió Meteor al conectarse por primera vez. */
  tools_count: number;
};

export type IntegrationResponseDto = {
  /** `true` si el workspace la tiene activa. */
  connected: boolean;
  /** Resultado de la última prueba de conexión (`connected`, `error`, …). `null` si nunca se probó. */
  connection_status: string | null;
  description: string | null;
  /** ID de la integración. Es el `key` de las rutas `integrations/{key}/…`. */
  id: string;
  /** Cuándo se probó la conexión por última vez. `null` si nunca. */
  last_tested_at: string | null;
  name: string;
  /** Siempre `integration`. Distingue el tipo de objeto en respuestas mezcladas. */
  object: "integration";
};

export type IntegrationToolExecutionResponseDto = {
  /** Cuánto tardó la ejecución, en milisegundos. */
  execution_time_ms: number;
  object: "tool_execution";
  /** Lo que devolvió la tool. La forma la define el servidor MCP de la integración, así que es libre. `null` si la tool no devolvió nada. */
  output: {
    [clave: string]: unknown;
  } | null;
  /** Siempre `success`: un fallo de la integración no llega aquí, sale como error `integration_upstream_error` (502). */
  status: "success";
};

export type IntegrationToolResponseDto = {
  description: string | null;
  /** JSON Schema de los argumentos que acepta la tool. Lo define el servidor MCP de la integración, así que su forma es libre. */
  input_schema: {
    [clave: string]: unknown;
  };
  /** Nombre de la tool: es el `{tool}` de la ruta de ejecución. */
  name: string;
};

export type InteractiveButtonDto = {
  id: string;
  title: string;
};

export type InteractiveListRowDto = {
  description?: string;
  id: string;
  title: string;
};

export type InteractiveListSectionDto = {
  rows: InteractiveListRowDto[];
  title?: string;
};

export type InvoiceListPageDto = {
  data: InvoiceResponseDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type InvoiceResponseDto = {
  /** Importe adeudado, en la moneda de `currency` y ya en unidad mayor (no en centavos). Las monedas sin decimales no se dividen. */
  amount_due: number;
  /** Importe efectivamente pagado, en la moneda de `currency`. */
  amount_paid: number;
  /** Lo devuelto de esta factura, en la moneda de `currency` y en unidad mayor: lo de sus notas crédito —en dinero o acreditadas al saldo del cliente— y, si no tiene ninguna, lo reembolsado sobre el pago. `0` = no se devolvió nada. Falta en cuentas gestionadas y cuando no se pudo saber (no se pudo consultar a tiempo, o el pago es más viejo que lo consultado): ausente no quiere decir `0`. */
  amount_refunded?: number;
  created: string | null;
  /** Notas crédito de la factura (sin las anuladas), incluidas las acreditadas al saldo del cliente. Falta en cuentas gestionadas y cuando no se pudieron consultar; ausente no quiere decir que no haya notas. */
  credit_notes?: CreditNoteResponseDto[];
  /** Moneda de la factura, en minúsculas. Puede no ser USD. */
  currency: string;
  description: string | null;
  /** Página de la factura alojada por Stripe, también temporal. */
  hosted_invoice_url: string | null;
  id: string | null;
  /** PDF de la factura. Es un enlace temporal que emite Stripe. */
  invoice_pdf: string | null;
  /** Número visible de la factura. */
  number: string | null;
  period_end: string | null;
  period_start: string | null;
  status: string | null;
};

export type ItemActivityListPageDto = {
  data: EventResponseDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type ItemCodeResponseDto = {
  /** El código ya normalizado: mayúsculas, `A-Z0-9_`, y sufijo `_MET` si es un Met. */
  code: string;
  id: number;
};

export type ItemCommentAuthorDto = {
  /** Solo para autores humanos. */
  avatar_url?: string | null;
  /** Solo para autores Met. */
  emoji?: string | null;
  /** Ausente cuando `type` es `system`. */
  id?: number;
  name: string;
  /** Solo para autores Met. */
  photo_url?: string | null;
  type: "human" | "met" | "system";
};

export type ItemCommentFileAttachmentDto = {
  mime_type: string;
  original_name: string;
  size: number;
  storage_path: string;
  type: "file";
  url: string;
};

export type ItemCommentListPageDto = {
  data: ItemCommentResponseDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type ItemCommentMessageResponseDto = {
  /** Texto fijo en inglés — es un acuse, no copy de producto. */
  message: string;
};

export type ItemCommentResponseDto = {
  /** Archivos y referencias a ítems adjuntos, discriminados por `type` (`file` | `item`). Las URL de archivo **se vuelven a firmar en cada lectura**: son temporales, no las guardes — guarda `storage_path`. */
  attachments: {
      [clave: string]: unknown;
    }[];
  author: ItemCommentAuthorDto;
  /** Puede ser `null` si el comentario es solo adjuntos. */
  body: string | null;
  created_at: string;
  /** Ancla de celda: el `name` de la columna comentada. `null` = el comentario es del ítem entero. Los dos hilos no se mezclan: sin `?field=` solo vuelven los de nivel ítem. */
  field: string | null;
  id: number;
  item_id: number;
  updated_at: string | null;
};

export type ItemCommentRowResponseDto = {
  /** Tal como se guardó. A diferencia del listado, aquí **no** se re-firman las URL. */
  attachments: {
      [clave: string]: unknown;
    }[];
  author_met_id: number | null;
  author_type: "human" | "met" | "system";
  /** Sin resolver: el listado es el que devuelve el objeto `author` completo. */
  author_user_id: number | null;
  body: string | null;
  created_at?: string | null;
  field: string | null;
  id: number;
  item_id: number;
  workspace_id: number;
  [clave: string]: unknown;
};

export type ItemContentResponseDto = {
  /** Los bloques ya hidratados, en el orden en que se muestran. Máximo 500. */
  blocks: ContentBlockResponseDto[];
  item_id: number;
};

export type ItemContentUploadResponseDto = {
  mime_type: string;
  /** Tamaño del archivo subido, en bytes. */
  size: number;
  /** Ruta del objeto en Storage. No es una URL: el frontend pide la firma al pintar. */
  storage_path: string;
};

export type ItemFileDeletedResponseDto = {
  message: string;
};

export type ItemFileListPageDto = {
  data: ItemFileResponseDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type ItemFileResponseDto = {
  /** Link al mismo archivo en la Mediateca del workspace. `null` en los adjuntos anteriores a la Mediateca. */
  asset_id: string | null;
  created_at: string | null;
  /** Usuario que lo subió. */
  created_by: number | null;
  /** Nombre saneado con el que se guardó en Storage (`{timestamp}-{nombre}`). No es el nombre que ve el usuario: ese es `original_name`. */
  filename: string;
  id: number;
  /** Item al que está adjunto. */
  item_id: number;
  mime_type: string | null;
  /** Nombre legible, tal como se subió. Es el que se muestra y el que se descarga. */
  original_name: string;
  /** Tamaño en bytes. */
  size: number | null;
  /** **La fuente de verdad del archivo.** La ruta dentro del bucket privado; es lo único estable. Guarda esto, no la URL: una URL firmada vence, y una URL pública vieja puede haber dejado de resolver cuando el objeto se privatizó. */
  storage_path: string;
};

export type ItemFileUploadResponseDto = {
  /** Link al mismo archivo en la Mediateca del workspace. `null` en los adjuntos anteriores a la Mediateca. */
  asset_id: string | null;
  created_at: string | null;
  /** Usuario que lo subió. */
  created_by: number | null;
  /** URL de descarga **firmada y temporal** (vence a los 7 días). No es una URL pública y no sirve para guardar: el archivo vive en un bucket privado y esta firma caduca. Para un enlace estable, usa `GET /item-files/{fileId}/download`, que valida la sesión en cada llamada, o vuelve a pedir el archivo para recibir una firma nueva. `null` si la firma falló; el archivo igual quedó guardado. */
  download_url: string | null;
  /** Nombre saneado con el que se guardó en Storage (`{timestamp}-{nombre}`). No es el nombre que ve el usuario: ese es `original_name`. */
  filename: string;
  id: number;
  /** Item al que está adjunto. */
  item_id: number;
  mime_type: string | null;
  /** Nombre legible, tal como se subió. Es el que se muestra y el que se descarga. */
  original_name: string;
  /** Tamaño en bytes. */
  size: number | null;
  /** **La fuente de verdad del archivo.** La ruta dentro del bucket privado; es lo único estable. Guarda esto, no la URL: una URL firmada vence, y una URL pública vieja puede haber dejado de resolver cuando el objeto se privatizó. */
  storage_path: string;
};

export type ItemImageUploadResponseDto = {
  /** Ruta del objeto en Storage. Es la fuente de verdad; la URL se re-emite. */
  path: string;
  /** URL para mostrar la imagen. Pide una miniatura si la vas a pintar chica. */
  url: string;
};

export type ItemImportErrorDto = {
  reason: string;
  /** Índice de la fila en el arreglo que mandaste, empezando en 0. */
  row: number;
};

export type ItemImportResultDto = {
  active_after?: number;
  active_before?: number;
  /** Proporción de registros vigentes que serán archivados. */
  archive_ratio?: number;
  archived?: number;
  consolidated_duplicates?: number;
  /** Filas que se insertaron como ítems nuevos. */
  created: number;
  /** Indica que la operación solo simuló el resultado. */
  dry_run?: boolean;
  errors: ItemImportErrorDto[];
  /** Campo usado como identidad durante el reemplazo. */
  key_field?: string;
  /** Campos que componen la identidad estable del registro, en orden. */
  key_fields?: string[];
  mode?: "upsert" | "replace_active";
  /** Token de concurrencia devuelto por la vista previa y exigido al confirmar. */
  preview_token?: string;
  reactivated?: number;
  revision?: string;
  /** Filas que matchearon pero no traían ningún cambio. Siempre 0 sin `keyField`. */
  skipped: number;
  /** Filas que matchearon por `keyField` y cambiaron algún valor. Siempre 0 sin `keyField`. */
  updated: number;
};

export type ItemLinkListPageDto = {
  data: ItemLinkResponseDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type ItemLinkResponseDto = {
  created_at?: string | null;
  id: number;
  /** Qué relación expresa el enlace. El catálogo lo fija quien lo crea. */
  link_type: string;
  /** El ítem de origen, embebido. Su forma es la de un ítem (campos del usuario). */
  source?: {
    [clave: string]: unknown;
  } | null;
  source_item_id: number;
  /** El ítem de destino, embebido. */
  target?: {
    [clave: string]: unknown;
  } | null;
  target_item_id: number;
  [clave: string]: unknown;
};

export type ItemMessageResponseDto = {
  /** Texto fijo en inglés — es un acuse, no copy de producto. */
  message: string;
};

export type ItemOkResponseDto = {
  ok: true;
};

export type ItemPaginationDto = {
  limit: number;
  /** Página devuelta, empezando en 1. */
  page: number;
  /** Cuántas páginas hay con este `limit`. */
  pages: number;
  /** Total de ítems que matchean, no de la página. */
  total: number;
};

export type ItemResponseDto = {
  collection_id?: Record<string, unknown> | null;
  computed?: {
    [clave: string]: number;
  };
  created_at?: Record<string, unknown> | null;
  data?: {
    [clave: string]: unknown;
  };
  id: number;
  status?: Record<string, unknown> | null;
  [clave: string]: unknown;
};

export type ItemSearchResultDto = {
  collection_code: string | null;
  /** Siempre `null` hoy: `collections` no tiene columna `emoji`. */
  collection_emoji: string | null;
  collection_id: number | null;
  collection_name: string | null;
  emoji: string | null;
  id: number;
  /** Título mostrable, derivado de `data` con una cascada (`title`/`titulo`/`nombre`/`name`/`$name`). El buscador no conoce el esquema de cada colección, así que esto es heurística, no un campo de la tabla. */
  name: string | null;
};

export type ItemStatusResponseDto = {
  collection_id: number | null;
  id: number;
  /** `vacation` = el orquestador lo saltea. */
  status: "active" | "vacation";
};

export type ItemThumbnailResponseDto = {
  url: string;
};

export type ItemVisibilityResponseDto = {
  collection_id: number | null;
  id: number;
  visibility: "private" | "listed" | "public";
};

export type LeadFormDetailResponseDto = {
  /** Cuándo se creó el formulario en Meta. */
  created_at: string | null;
  /** El flujo que arranca con cada lead nuevo, si tiene uno. */
  flow_id: string | null;
  /** Id del formulario en Meta (`form_id` del evento `lead.received`). */
  id: string;
  /** Última vez que Meteor lo sincronizó con Meta. */
  last_synced_at: string | null;
  /** Leads de este formulario guardados en Meteor. */
  leads_in_met: number;
  locale: string | null;
  name: string | null;
  object: "lead_form";
  page: LeadFormPageDto;
  questions: LeadFormQuestionDto[];
  /** Estado en Meta: `ACTIVE` o `ARCHIVED`. */
  status: string | null;
};

export type LeadFormListResponseDto = {
  data: LeadFormResponseDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type LeadFormPageDto = {
  /** `false` si la Página se desconectó: sus leads nuevos ya no llegan a Meteor (los guardados se conservan). */
  connected: boolean;
  /** Id de la Página de Facebook. */
  id: string;
  name: string | null;
};

export type LeadFormQuestionDto = {
  /** La clave con la que llega la respuesta (`answers[].key` del evento `lead.received`). */
  key: string;
  label: string | null;
  /** Tipo de la pregunta según Meta (`FULL_NAME`, `EMAIL`, `PHONE`, `CUSTOM`…). */
  type: string | null;
};

export type LeadFormResponseDto = {
  /** Cuándo se creó el formulario en Meta. */
  created_at: string | null;
  /** El flujo que arranca con cada lead nuevo, si tiene uno. */
  flow_id: string | null;
  /** Id del formulario en Meta (`form_id` del evento `lead.received`). */
  id: string;
  /** Última vez que Meteor lo sincronizó con Meta. */
  last_synced_at: string | null;
  locale: string | null;
  name: string | null;
  object: "lead_form";
  page: LeadFormPageDto;
  questions: LeadFormQuestionDto[];
  /** Estado en Meta: `ACTIVE` o `ARCHIVED`. */
  status: string | null;
};

export type LineasTrasCambioDePlanDto = {
  /** Las que se dan de baja al cerrar el período ya pagado: el plan las cubre. */
  dadas_de_baja: number;
  /** Números que trae el plan nuevo. `null` = ilimitados. */
  incluidas_en_plan: number | null;
  /** Líneas de WhatsApp que pagabas en la cuenta antes del cambio. */
  pagadas_antes: number;
  /** Las que sigues pagando tú. */
  sigue_pagando: number;
};

export type LinkAgentSkillResponseDto = {
  /** `true` si el vínculo ya existía: la operación es idempotente. */
  already: boolean;
  /** ID del vínculo Met↔habilidad. */
  id: number;
  /** Handler del MCP cuyas credenciales faltan. `null` si no falta ninguna. */
  mcp_handler: string | null;
  requires_credentials: boolean;
  skill_id: number;
  status: "active" | "pending_credentials" | "inactive";
};

export type LinkedItemDto = {
  code: string | null;
  collection_id: number;
  collection_name: string;
  /** Los valores del ítem, con las claves del esquema de su colección. */
  data: {
    [clave: string]: unknown;
  };
  /** `field_key` del campo tipo `contact` que produjo el vínculo. */
  field: string;
  field_label: string;
  id: number;
  principal_image: string | null;
  /** Título del ítem: el primer campo de su esquema. */
  title: string;
};

export type ManagedAutomationCapabilitiesDto = {
  can_restore: boolean;
  editable_fields: Array<"schedule" | "flow">;
  locked_fields: string[];
};

export type ManagedAutomationHistoryDto = {
  after_config: {
    [clave: string]: unknown;
  };
  before_config: {
    [clave: string]: unknown;
  };
  changed_by_user_id?: string | null;
  created_at: string;
  id: string;
  operation: "update" | "restore";
  revision: number;
};

export type ManagedPlanChangeDto = {
  billing_cycle: "monthly" | "yearly";
  /** Tech Partner: qué pasó con las líneas de WhatsApp que pagabas. `null` si no se pudieron ajustar. */
  lineas_whatsapp?: LineasTrasCambioDePlanDto | null;
  object: "managed_plan_change";
  plan: string;
  plan_anterior: string | null;
  /** `always_invoice` al subir: la diferencia prorrateada ya se cobró (primero tu saldo, después tu tarjeta). `none` al bajar: el precio nuevo rige desde la próxima renovación, sin crédito por lo ya pagado. */
  prorrateo: "always_invoice" | "none";
  /** `true` si con el plan nuevo la cuenta quedó por encima de su cupo. No se borra nada: corre una gracia de 3 días. `null` si no se pudo leer. */
  sobrecupo: boolean | null;
  stripe_subscription_id: string;
  workspace_id: number;
};

export type MarketplaceSkillDto = {
  code: string;
  /** Colección `_skills` en la que vive. */
  collection_id: number;
  created_at: string;
  /** Configuración de la habilidad: nombre, descripción, prompt base y los MCP que trae. Es un JSON de forma libre — cada habilidad declara lo suyo. */
  data: {
    [clave: string]: unknown;
  };
  id: number;
  is_public: boolean;
  slug: string | null;
  /** Plantilla global de la que se copió esta habilidad. `null` si es original. */
  source_template_id: number | null;
  status: string;
  updated_at: string;
  /** `private` | `listed` | `public`. Las plantillas del catálogo son `public`. */
  visibility: string;
  workspace_config?: WorkspaceSkillConfigDto | null;
};

export type McpJsonRpcErrorDto = {
  /** Código de error JSON-RPC (`-32601` método desconocido, `-32603` interno, …). */
  code: number;
  /** Detalle opcional del error. Su forma la define quien lo emite. */
  data?: {
    [clave: string]: unknown;
  };
  message: string;
};

export type McpJsonRpcResponseDto = {
  /** Presente solo si el método falló. Nunca viene junto con `result`. */
  error?: McpJsonRpcErrorDto;
  /** El mismo `id` que mandaste en la petición. Es `null` cuando el servidor no pudo siquiera leerlo (petición malformada). */
  id: string | number | null;
  jsonrpc: "2.0";
  /** Resultado del método invocado, presente solo si no hubo error. Su forma la define la especificación de MCP según el método: `initialize` devuelve las capacidades del servidor, `tools/list` el catálogo de tools que alcanzan los scopes de tu key, `tools/call` el contenido que produjo la tool. */
  result?: {
    [clave: string]: unknown;
  };
};

export type MessageDeliveryDto = {
  /** Por qué falló la entrega. Solo viene con `ok: false`. */
  error?: string | null;
  /** `false` no revierte nada: el mensaje ya quedó guardado en la conversación. */
  ok: boolean;
  reason?: string | null;
  /** `true` cuando el canal no requiere entrega externa (ej. chat web). */
  skipped?: boolean;
};

export type MessageSplitDto = {
  /** Segundos entre burbujas (0–10). Omitido: los de la cuenta (`chat_split_delay_seconds`). */
  delay_seconds?: number;
  /** Máximo de burbujas (1–5). Lo que sobra va en la última. Omitido: hasta 15. */
  max_parts?: number;
  /** `heredar` (por defecto): decide la cuenta. `apagado`: una sola burbuja. `parrafos`: una burbuja por párrafo. */
  mode: "heredar" | "apagado" | "parrafos";
};

export type MoveFolderDto = {
  parent_folder_id?: string | null;
};

export type MovimientoDeSaldoDto = {
  /** Qué fue y de qué cuenta, cuando la factura lo dice (plan, miembro adicional, Energía, recarga de tu saldo con tu tarjeta…). */
  concepto: string;
  fecha: string;
  id: string;
  /** Positivo = entra a tu saldo; negativo = sale. */
  monto_usd: number;
};

export type NodeDataOutputsDto = {
  /** Rama de reserva ("Sin respuesta" / "Si no"). En los nodos que esperan respuesta la toman tanto el vencimiento como un mensaje que no coincide con ninguna opción; el `output_artifact.resolution` del nodo dice cuál fue (`timeout` o `no_match`). */
  fallback?: NodeHandleDto;
  field: string;
  id_key: string;
  label_key: string;
};

export type NodeDynamicOutputsDto = {
  /** Campo de `node.data` que lleva el contador. */
  field: string;
  /** Los handles quedan `<handle_prefix>-0` … `<handle_prefix>-(N-1)`. */
  handle_prefix: string;
  /** Clave del array dentro del `output_artifact` (ej. `images`). */
  items_key: string;
  label: string;
  max: number;
};

export type NodeFieldOptionDto = {
  label: string;
  value: string;
};

export type NodeFieldSpecDto = {
  /** Valor inicial sugerido al crear el nodo. */
  default_value?: Record<string, unknown>;
  description?: string;
  /** Texto de la opción vacía en los selects que la ofrecen. */
  empty_label?: string;
  label: string;
  /** Clave dentro de `node.data`. */
  name: string;
  /** Si el campo solo aplica cuando la carga inicial es de cierto tipo. */
  only_for_cargo?: Array<"contact" | "item" | "product" | "post" | "event" | "empty">;
  /** Solo cuando `type` es `select`. */
  options?: NodeFieldOptionDto[];
  required?: boolean;
  /** Cómo se edita: `text`, `longtext`, `number`, `select`, `reference`, `image_ref`, `met_ref`, `collection_ref`, `contact_ref`, `color`, `json`, `string_list`. */
  type: string;
};

export type NodeHandleDto = {
  id: string;
  label: string;
};

export type NodeInputHandleSpecDto = {
  /** Conectar aquí autoescribe `@{node:<origen>}` en este campo del destino. */
  binds_field?: string;
  id: string;
  kind: "control" | "image" | "text";
  label: string;
  /** Si acepta N conexiones entrantes (`binds_field` se mantiene como lista). */
  multi?: boolean;
};

export type NodeRegistryResponseDto = {
  image_providers: ImageProviderDto[];
  nodes: NodeTypeDefinitionDto[];
  video_providers: VideoProviderDto[];
};

export type NodeTypeDefinitionDto = {
  /** Tipos de carga inicial que consume. `empty` = funciona sin carga. */
  accepts_cargo: Array<"contact" | "item" | "product" | "post" | "event" | "empty">;
  category: "control" | "messaging" | "intelligence" | "data" | "contact" | "integration";
  data_outputs?: NodeDataOutputsDto;
  /** Nivel de modelo por defecto, si el nodo consume IA. */
  default_tier?: "agil" | "inteligente" | "genio";
  description: string;
  dynamic_outputs?: NodeDynamicOutputsDto;
  fields: NodeFieldSpecDto[];
  /** Emoji o slug de ícono. */
  icon: string;
  input_handle_specs?: NodeInputHandleSpecDto[];
  input_handles?: "single" | "multiple";
  label: string;
  /** Handles de salida fijos. Si se omite, el nodo tiene uno solo (`out`). */
  output_handles?: NodeHandleDto[];
  /** Si tiene la salida opcional `silenciado`: cuando una persona atiende el chat el envío no sale y, si esa salida está conectada, la corrida sigue por ella en vez de cortarse. */
  rama_silenciado?: boolean;
  /** Si acepta la política `on_error` configurable (parar / seguir / ramificar). */
  supports_error_handling?: boolean;
  /** Si su respuesta se puede mapear a campos de contacto o variables. */
  supports_response_mapping?: boolean;
  /** Si se puede correr solo, con un payload de muestra (`POST …/nodes/{nodeId}/test`). */
  supports_test_run?: boolean;
  /** Lo que va en `node.type`. */
  type: string;
  workspace_checks?: NodeWorkspaceCheckDto[];
};

export type NodeWorkspaceCheckDto = {
  kind: "channel" | "template" | "integration" | "plan";
  message: string;
  /** Qué en concreto (ej. `whatsapp` para un canal). */
  ref?: string;
  /** Sugerencia de cómo resolverlo. */
  resolution?: string;
};

export type OkResultDto = {
  ok: boolean;
};

export type PartnerBalanceDto = {
  /** Lo que se sumará a tu próxima factura, en USD (saldo negativo). */
  deuda_usd: number;
  /** Los últimos movimientos de tu saldo, del más nuevo al más viejo (hasta 50). */
  movimientos: MovimientoDeSaldoDto[];
  object: "partner_balance";
  /** Tu saldo disponible hoy, en USD. De aquí salen primero Energía, líneas y licencias. */
  saldo_usd: number;
  /** Tu tarjeta de respaldo: cubre lo que el saldo no alcance. */
  tarjeta: TarjetaDelPartnerDto;
};

export type PartnerPauseStateDto = {
  /** El Tech Partner que la puso. */
  partner_name: string;
  reason: string | null;
  set_at: string;
};

export type PatchFieldDto = {
  field?: string;
  value?: Record<string, unknown>;
};

export type PatchItemDto = {
  /** Claves a fusionar sobre data (merge). NO reemplaza el objeto data completo. */
  data?: {
    [clave: string]: unknown;
  };
  emoji?: string | null;
  /** Versión observada por el cliente. Si el registro cambió desde entonces, el backend rechaza la escritura con 409. */
  expectedUpdatedAt?: string;
  slug?: string;
  visibility?: "private" | "visible" | "listed";
};

export type PausarCuentaDto = {
  /** Por qué la pausas. Lo ve el dueño de la cuenta en su panel. */
  reason?: string;
};

export type PauseAutopilotDto = {
  /** Minutos de pausa del piloto automático. `0` = reactivar de inmediato (limpia la ventana). Máx 1 año (525600 min), espejo del set de duraciones del menú de pausa manual en el chat. */
  minutes: number;
};

export type PedirEnlaceDeEntradaDto = {
  /** Id del usuario de tu plataforma que tocó el botón. Solo se guarda con el enlace para saber quién lo pidió: no da permisos ni cambia a quién se abre la sesión, que siempre es el dueño de la cuenta. */
  partner_user_ref?: string;
  /** Ruta de Met a la que entra el dueño. Tiene que empezar con «/» y ser de Met; por defecto, el inicio. */
  redirect_path?: string;
};

export type PickRoutineVariantsDto = {
  /** El paso que dejó las variantes. */
  step: string;
  /** Los números de las variantes que pasan al paso siguiente. */
  variants: number[];
};

export type PipelineStageDto = {
  /** Suma del campo de monto de esos contactos. 0 si ninguno lo tiene. */
  amount: number;
  contacts: number;
  /** Valor del campo de etapa. Los contactos sin etapa se agrupan en `__no_value__`. */
  stage: string;
};

export type PipelineSummaryResponseDto = {
  amount_field: string;
  stage_field: string;
  stages: PipelineStageDto[];
};

export type PlanLimitAddonDto = {
  /** Cuánto suma cada unidad al límite del recurso. */
  grants: number;
  /** Lo que pide `POST /billing/checkout/addon` como `addon_id`. */
  id: number;
  name: string;
  /** Unidades activas que ya tiene el workspace. `0` = no lo tiene. */
  owned_quantity: number;
  /** Precio por unidad, en USD (mensual si el complemento es recurrente). */
  price_usd: number;
  slug: string;
};

export type PlanLimitResourceDto = {
  /** Complementos activos del catálogo que amplían este recurso. */
  addons: PlanLimitAddonDto[];
  /** Qué pasa al llegar al tope. `hard`: se bloquea la acción que lo superaría (en las peticiones de API, todas menos enviar WhatsApp con `channels:send`, que cuenta pero no se frena). `soft`: se avisa antes de llegar y al llegar se frena solo una parte (en las tareas del día, lo que arranca solo; lo que entra por los canales sigue). `queue`: lo que pasa del tope espera su turno del minuto siguiente, y a los 10 minutos de espera se rechaza. `none`: hoy no se aplica, solo se mide. */
  enforcement: "hard" | "soft" | "queue" | "none";
  /** Lo que suman los complementos comprados. */
  extra: number;
  /** Lo que trae el plan. `null` = el plan no tiene tope en este recurso. */
  included: number | null;
  key: "members" | "contacts" | "automation_tasks_daily" | "automation_tasks_per_minute" | "api_requests_daily" | "wa_numbers" | "meta_accounts" | "call_minutes_monthly" | "social_accounts";
  /** Nombre para mostrar, en español. */
  label: string;
  /** El tope que se aplica hoy. `null` cuando `unlimited`. Es el mismo número que usa el freno correspondiente, no una suma hecha para mostrar. */
  limit: number | null;
  /** Ventana en la que se cuenta el consumo. `day` y `month` se reinician a las 00:00 UTC; `null` = no se reinicia (miembros, contactos, cuentas). `minute`: el tope es por minuto y `used` es el minuto con más consumo de las últimas 24 horas (`resets_at` va en `null`). */
  period: "minute" | "day" | "month" | null;
  /** Próximo reinicio del consumo (ISO, UTC). `null` si `period` es `null` o `minute`. */
  resets_at: string | null;
  unlimited: boolean;
  used: number;
};

export type PlanLimitsPlanDto = {
  name: string;
  price_monthly_usd: number;
  slug: string;
};

export type PlanLimitsResponseDto = {
  object: "plan_limits";
  /** `null` si el workspace no tiene suscripción asignada. */
  plan: PlanLimitsPlanDto | null;
  resources: PlanLimitResourceDto[];
};

export type PlantillaDeDifusionDto = {
  /** Solo si la plantilla lleva imagen, video o documento en el encabezado. */
  encabezado?: EncabezadoDeBaseDto;
  /** Nombre del flujo que se crea. Por defecto «Difusión · <nombre> (plantilla)». */
  flow_name?: string;
  /** `phone_number_id` de la línea de WhatsApp que envía. */
  line_id: string;
  template_language: string;
  template_name: string;
  /** Valores de `{{1}}…{{n}}` del cuerpo, en orden. */
  variables?: VariableDeContactoDto[];
};

export type PlanWithFeaturesDto = {
  /** `true` si admite condiciones negociadas por fuera del precio de lista. */
  allow_custom: boolean;
  /** Modelos habilitados por el plan, con su nombre de marca. */
  allowed_models: string[];
  /** Peticiones de API incluidas por día (UTC), sumando todas las API keys del workspace: API, SDK, CLI y MCP. Los complementos «Peticiones de API» lo amplían. Al llegar al tope se responde `429` `daily_request_limit_exceeded` hasta el reinicio del día, salvo enviar WhatsApp (`channels:send`), que cuenta pero no se frena. `null` = sin tope. */
  api_daily_quota?: number | null;
  /** Ejecuciones de automatización incluidas por día (UTC). Ausente = sin techo. */
  automation_daily_quota?: number | null;
  /** Obsoleta: el límite pasó a ser diario. Se conserva vacía por compatibilidad. */
  automation_monthly_quota?: number | null;
  /** Declarada pero sin efecto: ningún camino la aplica hoy. */
  automation_rate_limit_rpm?: number | null;
  /** Techo de minutos/mes de llamada atendida por el Met. `null` = ilimitado. */
  call_minutes_monthly_quota?: number | null;
  /** Techo de llamadas salientes al día. `null` = ilimitado. */
  call_outbound_daily_quota?: number | null;
  /** Días que se conserva el audio de la llamada. Máximo 90. */
  call_recording_days?: number | null;
  /** `true` = llegar a `max_contacts` frena el alta de contactos pero no bloquea el workspace. Para planes gratis, donde el tope lo cruza el tráfico entrante y no una acción del cliente. */
  contacts_limit_soft?: boolean;
  created_at: string;
  description: string | null;
  /** Orden en el que se muestra en la página de precios, ascendente. */
  display_order: number;
  /** Claves de las funcionalidades incluidas en el plan. */
  feature_keys: string[];
  icon_url: string | null;
  id: number;
  /** Energía de regalo que se acredita al activar el plan, en USD. */
  initial_bonus_usd: number;
  /** Techo de contactos en el CRM. */
  max_contacts: number;
  /** Techo de miembros del equipo. */
  max_members: number;
  /** Techo de Mets configurables. */
  max_mets: number;
  name: string;
  price_monthly_usd: number;
  price_yearly_usd: number;
  /** `true` en el plan para desarrolladores, que no aparece en el pricing normal. */
  sdk_only?: boolean;
  /** Identificador estable del plan. Es el que conviene guardar, no el `id`. */
  slug: string;
  /** Cuentas de red social conectables en total —líneas de WhatsApp, páginas de Messenger y cuentas de Instagram, sumadas—. `null` = sin tope, que es lo que tienen los planes pagos. Un plan con 1 admite UNA cuenta entre las tres redes, no una por red. */
  social_accounts_max?: number | null;
  /** Solo los `active` aparecen en el listado público de planes. */
  status: "active" | "inactive" | "hidden";
  /** Precio de Stripe que usa el checkout mensual. */
  stripe_price_id_monthly: string | null;
  /** Precio de Stripe que usa el checkout anual. */
  stripe_price_id_yearly: string | null;
  /** Nivel de soporte incluido, que define el SLA. */
  support_tier: "community" | "basic" | "custom" | "priority" | null;
  updated_at: string;
};

export type PreviewCountDto = {
  filters?: SegmentConditionDto[];
};

export type PromptVersionListResponseDto = {
  data: PromptVersionSummaryDto[];
};

export type PromptVersionResponseDto = {
  actor_label: string | null;
  /** El prompt completo de esta versión. */
  content: string;
  created_at: string;
  id: number;
  note: string | null;
  source: "panel" | "api" | "mcp" | "training" | "restore" | "bootstrap" | "system";
  version: number;
};

export type PromptVersionSummaryDto = {
  actor_kind: "user" | "api_key" | "met" | "system";
  /** Quién hizo el cambio que reemplazó esta versión, legible. */
  actor_label: string | null;
  /** Largo del prompt de esta versión, en caracteres. */
  content_length: number;
  created_at: string;
  id: number;
  note: string | null;
  /** Los primeros 160 caracteres del prompt. */
  preview: string;
  /** Por dónde llegó el cambio. */
  source: "panel" | "api" | "mcp" | "training" | "restore" | "bootstrap" | "system";
  /** Número de versión dentro del Met: 1 es la más vieja. */
  version: number;
};

export type ProvisionWorkspaceDto = {
  /** Ciclo de cobro del plan inicial. Solo con `plan_slug`; por defecto `monthly`. */
  billing_cycle?: "monthly" | "yearly";
  /** Nombre del negocio; da nombre al workspace. */
  business_name: string;
  /** El case que la cuenta trae aplicado al nacer, a nombre del dueño. Solo los que Meteor te habilitó como partner; otro responde `403 case_not_allowed` sin crear la cuenta. Se aplica después de `connectors`. */
  case?: string;
  /** Conectores de plantilla que la cuenta trae conectados, con su credencial (`secret`). Solo los tuyos, habilitados por Meteor; otro responde `403 connector_not_allowed` sin crear la cuenta. La credencial nunca se devuelve. */
  connectors?: ConectorDelAltaDto[];
  /** ISO 3166-1 alpha-2. Define la zona horaria del workspace. */
  country?: string;
  /** El id del comercio en TU plataforma (1–128 caracteres: letras, números y `. _ : -`). Único entre tus cuentas: con él asignas, devuelves y consultas la Energía de la cuenta en la API de Partners (`/partner/energy/*`). Si otra cuenta tuya ya lo usa, responde `409 external_ref_taken`. */
  external_ref?: string;
  /** Correo del dueño de la cuenta. */
  owner_email: string;
  owner_name: string;
  /** WhatsApp del dueño del negocio, con indicativo de país. Opcional; si ya lo tiene otro usuario de Meteor, el alta responde 409 `PHONE_TAKEN`. */
  owner_phone?: string;
  /** Solo CoDevelopment Partners, y para ellos obligatorio: el plan exclusivo (`codev_*`) en el que nace la cuenta, cobrado a tu medio de pago. Un Tech Partner no lo envía: su cuenta nace en `tech_partner`. */
  plan_slug?: string;
};

export type QuickRepliesImportResponseDto = {
  created: number;
  /** `true` si no se escribió nada. */
  dry_run: boolean;
  /** Filas con error: no se importan y no frenan a las demás. */
  failed: number;
  rows: QuickReplyImportRowResultDto[];
  updated: number;
};

export type QuickReplyAttachmentDto = {
  mime_type?: string;
  name: string;
  size_bytes?: number;
  storage_path?: string;
  /** URL vigente del archivo. Puede vencer: vuelve a leer el atajo para renovarla. */
  url: string;
};

export type QuickReplyAttachmentInputDto = {
  /** Tipo MIME. */
  mime_type?: string;
  /** Nombre que verá el contacto. */
  name: string;
  /** Peso en bytes. */
  size_bytes?: number;
  /** Ruta en el almacenamiento de Met. Con ella, la URL se renueva en cada lectura. */
  storage_path?: string;
  /** URL del archivo. */
  url: string;
};

export type QuickReplyDeletedResponseDto = {
  message: string;
};

export type QuickReplyImportRowResultDto = {
  action: "create" | "update" | "error";
  /** El atajo de la fila, con su `/`. */
  label: string;
  /** Por qué la fila no se importa. Solo con `action: "error"`. */
  reason?: string;
  /** Número de fila: el que mandaste en `row` o, si no, su posición + 1. */
  row: number;
};

export type QuickReplyResponseDto = {
  /** Archivos que se adjuntan al insertarlo. Vacío si solo lleva texto. */
  attachments: QuickReplyAttachmentDto[];
  created_at: string;
  /** Identificador del atajo (UUID). Es el que va en la ruta de editar y borrar. */
  id: string;
  /** El texto que se inserta. Admite tokens `{{contact.X}}` y `{{workspace.X}}` que **no** se interpolan aquí: se guardan tal cual y los reemplaza quien inserta el atajo en el composer. */
  message: string;
  /** Nombre corto con el que el operador lo invoca en el chat, **sin la `/`**. Único dentro del workspace sin distinguir mayúsculas. */
  shortcut: string;
  updated_at: string;
  /** Workspace dueño del atajo. Sale de la key: no se puede pedir el de otro. */
  workspace_id: number;
};

export type RechargeCheckoutDto = {
  amount_usd: number;
  /** Enlace de pago de Stripe. La Energía entra cuando el pago se completa. */
  checkout_url: string;
  object: "recharge_checkout";
  session_id: string;
  workspace_id: number;
};

export type RechargeWorkspaceDto = {
  /** Monto en USD a acreditar en la cuenta. */
  amount_usd: number;
  /** Con `true` cobra a tu medio de pago guardado y no devuelve enlace. Requiere tener uno; si no, responde 409. Si tu acuerdo cobra la Energía de tu saldo de partner, no aplica: la Energía sale de tu saldo y la tarjeta solo se usa para recargarlo si lo pides con `recargar_faltante`. */
  off_session?: boolean;
  /** Solo si tu acuerdo cobra la Energía de tu saldo de partner: si el saldo no alcanza, con `true` tu tarjeta lo recarga primero (dentro de tu tope mensual de recargas) y después se asigna. Sin `true`, responde `402 insufficient_balance` con `faltante_usd` y `recarga_sugerida_usd`, y no cobra nada. */
  recargar_faltante?: boolean;
};

export type RegisterIntegrationDto = {
  auth_header?: string;
  credentials?: {
    [clave: string]: unknown;
  };
  endpoint: string;
  name: string;
};

export type ReminderCancelResponseDto = {
  cancelled: boolean;
};

export type ReminderListPageDto = {
  data: ReminderResponseDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type ReminderResponseDto = {
  /** La cita de la agenda que lo programó. `null` si lo creó una persona, un Met o un flujo. Si la cita se cancela o cambia de hora, este recordatorio no sale. */
  agenda_booking_id?: number | null;
  /** La hora de la cita para la que se programó. */
  agenda_starts_at?: string | null;
  /** Canal con el que se guardó el recordatorio. **No decide por dónde sale**: al enviar, el canal se resuelve desde el contacto. Es informativo. */
  channel_id: number | null;
  /** A quién se le va a escribir. Es el `id` del contacto del CRM. */
  contact_id: number;
  created_at: string;
  /** Quién lo agendó: una persona desde el panel, o un Met. */
  created_by: "agent" | "user";
  created_by_agent_id: number | null;
  created_by_user_id: number | null;
  /** Motivo del fallo cuando `status` es `failed`; `null` en cualquier otro caso. */
  error: string | null;
  id: number;
  language: string;
  /** El texto que va a leer el contacto. En el camino por defecto se inyecta como la variable `1` de la plantilla. */
  message: string | null;
  namespace: string | null;
  /** Nota para el equipo. Es el **único** campo que no viaja al contacto. */
  note: string | null;
  /** Cuándo se envía, en UTC. Un valor sin offset se interpretó en la zona del workspace. */
  scheduled_for: string;
  /** Cuándo salió de verdad. `null` mientras siga pendiente. */
  sent_at: string | null;
  /** El mensaje que se creó en la conversación del contacto al enviarlo. */
  sent_message_id: number | null;
  /** `pending` = agendado y todavía va a salir. `sent` = ya se le escribió al contacto. `cancelled` = se canceló antes de la hora. `failed` = la hora llegó y la entrega falló; el motivo está en `error`. */
  status: "pending" | "sent" | "cancelled" | "failed";
  /** Plantilla de WhatsApp aprobada con la que se envía. Queda congelada al crear. */
  template_name: string;
  updated_at: string;
  /** Variables de la plantilla, por posición (`{"1": "..."}`). */
  variables: {
    [clave: string]: string;
  };
  workspace_id: number;
};

export type RemoveWorkspaceSkillResponseDto = {
  ok: true;
  /** Cuántos Mets quedaron sin ella al borrarla. */
  unlinked_mets_count: number;
};

export type ReorderContentDto = {
  order: string[];
};

export type ReorderTaskViewItemDto = {
  id: number;
  position: number;
};

export type ReorderTaskViewsDto = {
  items: ReorderTaskViewItemDto[];
};

export type ReorderViewItemDto = {
  id: number;
  position: number;
};

export type ReorderViewsDto = {
  items: ReorderViewItemDto[];
};

export type ReplaceContentDto = {
  blocks: Record<string, unknown>[];
};

export type ReplayEventDto = {
  /** Reenviar a UN endpoint concreto en vez de a todos. Útil cuando solo uno estuvo caído, o cuando estás probando un endpoint nuevo contra un evento real que ya ocurrió. El endpoint tiene que estar activo y suscrito al tipo del evento; si no, la respuesta es un 400 que dice cuál de las dos cosas falta. */
  webhook_endpoint_id?: string;
};

export type ReportImportRejectionsDto = {
  rejections: ImportRejectionDto[];
};

export type RescheduleAgendaBookingDto = {
  /** Cambiar de recurso al reprogramar. Sin él, el mismo. */
  resource_id?: number;
  /** Nuevo inicio: el `starts_at` de un hueco de `GET …/agenda/slots`. */
  starts_at: string;
};

export type ResolvedCodeCollectionDto = {
  /** Código corto de la colección, único dentro del workspace. */
  code: string;
  id: number;
  /** `true` en las colecciones de plataforma, visibles desde cualquier workspace. */
  is_global?: boolean;
  name: string;
  /** El slug con el que se resolvió. */
  slug: string | null;
  /** Discriminador: qué tipo de recurso resolvió el código. */
  type: "collection";
  visibility?: string;
  workspace_id: number;
};

export type ResolvedCodeItemDto = {
  code: string;
  collection_id: number;
  id: number;
  slug: string | null;
  /** Discriminador: qué tipo de recurso resolvió el código. */
  type: "item";
};

export type ResolvedCollectionDto = {
  /** Código corto de la colección, único dentro del workspace. */
  code: string;
  id: number;
  /** `true` en las colecciones de plataforma, visibles desde cualquier workspace. */
  is_global?: boolean;
  name: string;
  /** El slug con el que se resolvió. */
  slug: string | null;
  visibility?: string;
  workspace_id: number;
};

export type ResolvedFolderDto = {
  created_at: string;
  created_by: number | null;
  description: string | null;
  id: string;
  name: string;
  /** Carpeta padre. `null` = es una carpeta raíz. */
  parent_folder_id: string | null;
  /** Orden entre hermanas, ascendente. */
  position: number;
  updated_at: string;
  visibility: "private" | "visible" | "listed";
  workspace_id: number;
};

export type ResolvedItemDto = {
  /** Código corto del item, único dentro de su colección. */
  code: string;
  /** Colección a la que pertenece. */
  collection_id: number;
  /** Los datos del item. Las claves son los campos que definió su colección, así que la forma cambia de una colección a otra. */
  data?: {
    [clave: string]: unknown;
  };
  id: number;
  slug: string | null;
  visibility?: string;
};

export type ResolvedPathDto = {
  collection: ResolvedCollectionDto;
  item: ResolvedItemDto;
};

export type ResolveVariablesDto = {
  /** ID del contacto para resolver las variables $contact.* */
  contact_id?: number;
  template: string;
};

export type ResolveVariablesResponseDto = {
  /** La plantilla resuelta. Un token que no existe se deja **tal cual** en el texto: no se borra ni se reemplaza por vacío. */
  resolved: string;
};

export type RestoreAgentConfigVersionDto = {
  /** `true` para volver también al prompt de esa versión. Si ese prompt no quedó en el historial responde 409 `agent_config_prompt_unavailable` y no cambia nada. */
  include_prompt?: boolean;
};

export type RestoreFlowVersionDto = {
  /** `true` para restaurar aunque el borrador tenga cambios sin publicar, que se pierden. Sin él, en ese caso responde 409 `draft_has_unpublished_changes` y no cambia nada. */
  force?: boolean;
};

export type RestoreManagedAutomationConfigDto = {
  /** Versión recibida al abrir el editor. */
  expected_revision: number;
};

export type RotateWebhookSecretDto = {
  /** Cuántas horas sigue siendo válido el secreto ANTERIOR. Durante esa ventana cada entrega viaja firmada con los dos —dos `v1` en `X-Met-Signature`— y tu verificación pasa con cualquiera de ellos. `0` = sin ventana: el secreto viejo deja de valer en el acto. Es lo que se quiere cuando el secreto se filtró, no cuando estás haciendo higiene. */
  overlap_hours?: number;
};

export type RoutineDto = {
  /** Qué logra, en una o dos frases. */
  achieves: string;
  /** Id estable de la rutina. Al 22-oct-2026: `redes`, `anuncios`, `seguimiento`. Hay más en las rutinas que todavía están en piloto. La lista crece y depende del negocio: solo salen las que están disponibles en este workspace. */
  id: string;
  name: string;
  object: "routine";
  /** Los pasos, en orden. */
  steps: RoutineStepDto[];
};

export type RoutineListDto = {
  data: RoutineDto[];
  /** Siempre `false`: la lista viene completa (son pocas). Está para que se lea como cualquier otra lista. */
  has_more: boolean;
  /** Siempre `null`. */
  next_cursor: string | null;
};

export type RoutinePathDto = {
  description: string;
  /** Quién hace el camino. Al 22-oct-2026: `met`, `person`, `automatic`. `met` lo hace un Met (`met_name` dice cuál); `person` lo hace la persona (escribe la idea o el mensaje); `automatic` lo hace Meteor sin IA (calcula a quién escribir, o envía lo que una persona ya aprobó). Puede crecer. */
  done_by: string;
  /** Id estable del camino. Al 22-oct-2026: `idea_propia`, `investigar`, `diseno`, `clip`, `publicar`, `promocionar`, `historia`, `competencia`, `mejor_anuncio`, `variantes_guion`, `variantes_pieza`, `a_meta`, `a_google`, `vuelven`, `hoy`, `met_escribe`, `tu_texto`, `ahora`, `programado`. Hay más en las rutinas que todavía están en piloto. La lista crece: trata un id que no conoces como un camino más, no como un error. */
  id: string;
  /** El nombre del Met que hace el camino, como se ve en Met. `null` si no lo hace un Met. */
  met_name: string | null;
  title: string;
};

export type RoutineRunChosenDto = {
  /** Si el paso falló: por qué. Se puede volver a elegir. */
  failure_reason: string | null;
  format: string | null;
  path_id: string;
  /** Lo que escribió la persona al elegirlo. */
  text: string | null;
  title: string;
};

export type RoutineRunClosureDto = {
  /** Cuántas cosas de esta corrida esperan aprobación. Se aprueban en Met, no por la API. */
  awaiting_approval: number;
  /** ¿La persona de la key o la sesión puede aprobarlas en Met? */
  can_decide: boolean;
  /** La Energía de todos los pasos, en palabras. */
  energy: string | null;
  /** Piezas que quedaron hechas. */
  pieces: number | null;
  variants_chosen: number | null;
  variants_written: number | null;
};

export type RoutineRunDto = {
  /** Se puede cancelar. */
  cancellable: boolean;
  cancelled: boolean;
  /** Lo que hizo el equipo, cuando la rutina ya terminó. */
  closure: RoutineRunClosureDto | null;
  /** El paso que se puede elegir ahora. `null` = terminada o esperando a un Met. */
  current_step: string | null;
  finished: boolean;
  /** Id de la corrida. Úsalo en `GET /workspaces/{workspaceId}/routines/runs/{runId}`. */
  id: number;
  /** Los Mets pueden generar imágenes y video en los pasos de esta corrida. Es `false` cuando la corrida se lee desde el conector MCP, que no genera medios: los caminos con `generates_media` quedan sin la pieza y `notice` nombra el paso. */
  media_available: boolean;
  /** Algo que hay que saber de esta respuesta, en palabras (por ejemplo, que un paso quedó sin imágenes). */
  notice: string | null;
  object: "routine_run";
  routine_id: string;
  routine_name: string;
  steps: RoutineRunStepDto[];
};

export type RoutineRunFormatDto = {
  /** Se puede elegir: no le falta nada indispensable. */
  available: boolean;
  /** Esta forma genera imágenes o video con IA. */
  generates_media: boolean;
  id: string;
  title: string;
};

export type RoutineRunPathDto = {
  /** El camino pide que la persona escriba algo (`text`). */
  asks_text: RoutineRunTextRequestDto | null;
  /** Se puede elegir ahora: no le falta nada indispensable. */
  available: boolean;
  description: string;
  /** Quién lo hace, como se ve en Met. `null` = la persona. */
  done_by_name: string | null;
  /** Las formas del camino; elige una con `format`. */
  formats: RoutineRunFormatDto[] | null;
  /** El camino genera imágenes o video con IA (consume Energía). Si `media_available` de la corrida es `false`, ese paso queda sin la pieza. */
  generates_media: boolean;
  id: string;
  /** Elegirlo deja algo programado que se repite (por ejemplo un envío cada día), siempre con aprobación en Met. */
  leaves_scheduled: boolean;
  /** Lo que le falta para poder elegirlo (o para tener más opciones), en palabras. Se resuelve en Met. */
  missing: string[];
  title: string;
};

export type RoutineRunStepDto = {
  /** Hecho, y se puede volver a elegir sin perder nada de lo que ya trabajó. */
  changeable: boolean;
  chosen: RoutineRunChosenDto | null;
  id: string;
  number: number;
  paths: RoutineRunPathDto[];
  question: string;
  /** Al 17-nov-2026: `pending`, `working`, `waiting_approval`, `done`, `failed`. Puede crecer. */
  status: string;
  title: string;
  /** Solo en un paso hecho que dejó variantes. */
  variants: RoutineRunVariantsDto | null;
};

export type RoutineRunTextRequestDto = {
  help: string;
  label: string;
  /** `true`: el camino sigue aunque no escribas nada. */
  optional: boolean;
};

export type RoutineRunVariantDto = {
  angle: string;
  body: string;
  call_to_action: string;
  hook: string;
  number: number;
};

export type RoutineRunVariantsDto = {
  chosen: number[];
  /** Todavía se pueden cambiar: el paso siguiente no se eligió. */
  editable: boolean;
  items: RoutineRunVariantDto[];
};

export type RoutineStepDto = {
  /** Id estable del paso. Al 22-oct-2026: `idea`, `pieza`, `salida`. Puede crecer. */
  id: string;
  /** Posición del paso, desde 1. */
  number: number;
  /** Los caminos para elegir en este paso, en el orden en que se muestran. */
  paths: RoutinePathDto[];
  /** Lo que el Met le pregunta a la persona al llegar a este paso. */
  question: string;
  title: string;
};

export type RunApprovalDto = {
  action: string;
  /** Id de la aprobación: pásalo a `GET /workspaces/{workspaceId}/approvals/{approvalId}`. */
  approval_id: string;
  /** Cuándo quedó esperando. */
  requested_at: string;
  status: "pending" | "approved" | "rejected" | "executed" | "failed";
};

export type RunCapabilitiesDailyRequestsDto = {
  /** Tope del día: plan más complementos. Igual a `X-Daily-Limit`. */
  limit: number;
  /** Peticiones que le quedan hoy al workspace, contando esta. Igual a `X-Daily-Remaining`. */
  remaining: number;
  /** Cuándo vuelve a cero el contador (00:00 UTC). */
  resets_at: string;
};

export type RunCapabilitiesDto = {
  /** Versión de la forma de esta respuesta; `2` agregó `effective`. Sube si un campo cambia o se quita. Los campos nuevos de `effective.limits` (un bloque abierto) entran sin subirla. */
  capabilities_version: 2;
  effective: EffectiveRunCapabilitiesDto;
  /** Los demás formatos requieren texto/transcripción antes de llamar a Runs. */
  native_attachment_kinds: Array<"pdf" | "image">;
  object: "run_capabilities";
  /** v1: input/adjuntos + instrucciones del Met; sin contexto dinámico ni herramientas. */
  policy_version: 1;
  /** Políticas que soporta la plataforma: `none` sin herramientas; `cotizador` solo con las del cotizador. Si esta cuenta puede usarlas lo dice `effective.tool_policies`. */
  tool_policies: Array<"none" | "cotizador">;
};

export type RunCapabilitiesEnergyBudgetDto = {
  /** Presupuesto del mes, en USD de Energía. `null` si en este momento no se pudo leer el precio con que se muestra la Energía en la cuenta (figura en `unavailable`). */
  energy_budget_usd: number | null;
  /** Energía que la llave lleva gastada en el mes, en USD (el mismo registro que cobra; puede ir hasta un minuto atrás). `null` si no se pudo leer ahora. */
  energy_spent_usd: number | null;
  /** `true` si al llegar al presupuesto la API corta con `429 budget_exceeded`. El corte aplica solo a llaves de cuenta con un presupuesto mayor que cero: en una llave de partner es siempre `false` y el presupuesto solo avisa. */
  hard_stop: boolean;
  /** Desde cuándo se cuenta: 00:00 del día 1 en hora de Colombia (UTC−5), en ISO con zona. */
  period_start: string;
};

export type RunCapabilitiesKeyDto = {
  /** `null` si la llave no tiene presupuesto de Energía. */
  energy_budget: RunCapabilitiesEnergyBudgetDto | null;
  /** `test` para las llaves `met_test_` (no debitan Energía), `live` para las demás. */
  env: "live" | "test";
  /** `false` en modo de prueba. Es `env` en la forma del resto del contrato. */
  livemode: boolean;
  owner_type: "workspace" | "partner" | "staff";
  /** Scopes efectivos de la llave, ordenados. */
  scopes: string[];
  /** Herramientas que la llave puede invocar por el servidor MCP y por `integrations`, ordenadas, con los reemplazos de las deprecadas que nombra (así la aplica el MCP). `null` = sin lista (todas las de sus scopes). No cambia las herramientas que usa un Met dentro de un run: eso lo decide `tool_policy`. */
  tool_allowlist: string[] | null;
};

export type RunCapabilitiesLevelDto = {
  /** El valor que va al elegir el nivel de un Met (`agents`). */
  id: "agil" | "brillante" | "genio";
  name: string;
};

export type RunCapabilitiesLimitsDto = {
  /** Tope diario de peticiones del workspace. `null` si el plan no tiene tope diario, si la llave no cuenta contra él o si no se pudo leer ahora (en ese caso figura en `unavailable`). */
  daily_requests: RunCapabilitiesDailyRequestsDto | null;
  /** Cupo mensual de peticiones de la llave: el menor entre el de la llave y el del plan. `null` = sin tope. */
  monthly_quota: number | null;
  /** Solo en una llave de partner que opera una cuenta: el cupo mensual se mide en dos bolsas y se frena con la primera que se llene (`429 quota_exceeded`). `null` en las demás llaves, donde rige `monthly_quota`. */
  monthly_quota_split: RunCapabilitiesMonthlyQuotaSplitDto | null;
  /** Peticiones por minuto de la llave **en cada operación**: el menor entre el de la llave y el del plan. Es el número de `X-RateLimit-Limit`. */
  requests_per_minute: number;
  [clave: string]: unknown;
};

export type RunCapabilitiesMonthlyQuotaSplitDto = {
  /** Tope del plan de esta cuenta, contra lo que la llave hizo en ella. `null` = sin tope. */
  account: number | null;
  /** Tope propio de la llave, contra todo lo que hizo en el mes en todas sus cuentas. `null` = sin tope. */
  key: number | null;
};

export type RunCapabilitiesTestModeDto = {
  /** Runs de prueba por día para todo el workspace. Pasado el tope: `429 test_run_daily_cap`. */
  daily_run_cap: number;
  /** Cuándo vuelve a cero el contador (00:00 UTC). */
  resets_at: string;
  /** Cuántos quedan hoy. `null` si no se pudo contar ahora. */
  runs_remaining: number | null;
  /** Runs de prueba que lleva hoy el workspace. `null` si no se pudo contar ahora. */
  runs_today: number | null;
};

export type RunCapabilitiesToolPolicyDto = {
  /** `null` si no se pudo verificar en esta petición (ver `reason`). */
  available: boolean | null;
  id: "none" | "cotizador";
  /** Por qué no está disponible: `catalog_empty` (el cotizador de esta cuenta todavía no tiene precios cargados; el run correría y respondería que no puede cotizar) o `check_failed` (no se pudo verificar ahora). `null` si está disponible. */
  reason: "catalog_empty" | "check_failed" | null;
};

export type RunEnergyByModelDto = {
  /** Energía consumida por este modelo, en USD. */
  cost_usd: number;
  /** Cuántas ejecuciones de este modelo entraron en el run. */
  count: number;
  /** Nombre de marca del modelo (`Ágil`, `Brillante`, `Genio`), no el id técnico. */
  model: string;
};

export type RunEnergyDto = {
  by_model: RunEnergyByModelDto[];
  /** Total debitado por el run, en USD. */
  cost_usd: number;
  /** Cuántas ejecuciones de modelo hubo en total. */
  executions: number;
};

export type RunEventDto = {
  /** Contenido del paso. La forma depende del `type`, y el texto libre va topeado para no volcar payloads enteros en la respuesta. */
  data: {
    [clave: string]: unknown;
  } | null;
  /** Qué pasó en este paso del run. */
  type: "run.completed" | "run.failed" | "run.cancelled" | "run.started" | "run.step" | "run.output";
};

export type RunListResponseDto = {
  data: RunResponseDto[];
  /** `true` si hay más resultados; pide la página siguiente con `starting_after`. */
  has_more: boolean;
};

export type RunResponseDto = {
  /** Las acciones que el run dejó esperando una aprobación, con su `approval_id` y su estado. Al crearlo, el estado es el de ese momento; en el detalle (`GET /runs/{id}`), el de ahora. Para el resto del detalle: `GET /workspaces/{workspaceId}/approvals/{approvalId}` (scope `approvals:read`). */
  approvals?: RunApprovalDto[];
  /** `true` si el run dejó al menos una acción esperando la aprobación de una persona («Aprobar antes de actuar»): el Met respondió, pero lo que pidió (publicar, cobrar, facturar…) no se ejecuta hasta que alguien lo apruebe en Met. Viene al crearlo y en el detalle; no en el listado. */
  awaiting_approval?: boolean;
  /** Cuándo llegó a un estado terminal. `null` si sigue en curso. */
  completed_at: string | null;
  /** Conversación en la que quedó el run, para darle continuidad al hilo. */
  conversation_id: number | null;
  /** Lo que te costó ESTE run, en USD: la suma de la Energía debitada por las ejecuciones que causó (las de `GET /billing/executions?run_id=…`). Solo en el detalle (`GET /runs/{id}`), no al crearlo ni en el listado. `null` mientras el run sigue en curso, y cuando no hay ejecuciones registradas con su id: un run anterior a la versión 3.51.0 (cuando Met empezó a registrarlo) o uno que falló antes de llegar al modelo. Un run de test (`livemode: false`) da 0. Puede crecer unos minutos después de `completed_at`: lo que el run dejó corriendo al responder (un resumen, una evaluación) se cobra un poco después y también es suyo. Se cierra a los 10 minutos. A diferencia de `energy`, que suma toda la conversación (si reusaste `conversation_id`, incluye otros runs), este es el costo del run solo. Un run cancelado también lo trae: lo que alcanzó a ejecutar antes de la cancelación se cobró y es suyo. */
  cost_final_usd?: number | null;
  /** `final` cuando `cost_final_usd` ya no va a cambiar: el run terminó y pasaron 12 minutos de `completed_at` (los 10 en que todavía se le atribuye lo que dejó corriendo, más 2 para que quede escrito). `provisional` antes, y también si no se pudo leer el costo. Un run terminado sin ejecuciones queda `final` con `cost_final_usd: null` (null no es cero). «Final» es definitivo en la perspectiva `purchase`; en `presented` el monto sigue el precio vigente del proveedor. Solo en el detalle. Desde la versión 3.159.0. */
  cost_status?: "provisional" | "final";
  created_at: string;
  /** Solo en el detalle de un run, no en el listado. */
  energy?: RunEnergyDto;
  /** Mensaje del fallo cuando `status` es `failed`; `null` en cualquier otro caso. */
  error: string | null;
  /** Los pasos del run. Vienen en el detalle (`GET /runs/{id}`) y al crearlo; **no** en el listado, que sería una respuesta enorme para nada. */
  events?: RunEventDto[];
  /** ID del run, con prefijo `run_`. */
  id: string;
  /** La instrucción que mandaste. */
  input: string;
  /** `false` si el run lo disparó una key de test (`met_test_`): no debita Energía. */
  livemode: boolean;
  /** Qué Met atendió el run. `null` si el orquestador no lo resolvió a uno concreto. */
  met: string | null;
  /** Datos del run que pone el servidor; no se envían al crearlo. Hoy trae `tool_policy` cuando el run fue aislado (`none` o `cotizador`), y `{}` en cualquier otro caso. */
  metadata: {
    [clave: string]: unknown;
  };
  /** Siempre `run`. Sirve para distinguir el tipo de objeto en respuestas mezcladas. */
  object: "run";
  /** La salida del Met. `null` mientras el run no terminó, si falló y si se canceló. */
  output: string | null;
  /** A qué precio están `cost_final_usd` y `energy`: `purchase`, lo que tu cuenta paga; `presented`, el precio del proveedor que administra tu cuenta. Solo en el detalle. Desde la versión 3.159.0. */
  perspective?: "purchase" | "presented";
  /** Desde cuándo `cost_final_usd` es final. `null` mientras es `provisional`. Desde la versión 3.159.0. */
  settled_at?: string | null;
  /** `cancelled` (desde 3.156.0): alguien lo canceló con `POST …/runs/{id}/cancel` antes de que terminara. Es terminal, como `completed` y `failed`. */
  status: "queued" | "running" | "completed" | "failed" | "cancelled";
};

export type RunSystemAutomationDto = {
  input?: {
    [clave: string]: unknown;
  };
};

export type SecretoDeConectorDelPartnerDto = {
  /** La clave o el token del servicio para esta cuenta. Se guarda cifrada y nunca se devuelve. */
  secret: string;
};

export type SegmentConditionDto = {
  /** Clave en items.data: '$status', '$city', '$tags', o un campo custom. Con `received_template` / `not_received_template`, el nombre de la plantilla (en cualquier idioma). */
  field: string;
  operator: "equals" | "not_equals" | "contains" | "starts_with" | "gt" | "lt" | "is_true" | "is_false" | "is_set" | "is_not_set" | "is_any_of" | "has_tag" | "between" | "received_template" | "not_received_template";
  /** Valor a comparar. Array para `is_any_of`; `[desde, hasta]` para `between` (un extremo vacío = rango abierto por ese lado). Opcional para is_set/etc. Con `received_template` / `not_received_template`, los días hacia atrás (entero de 1 a 365): «recibió (o no) la plantilla `field` en los últimos N días». Un envío que el proveedor rechazó no cuenta como recibido. */
  value?: Record<string, unknown>;
};

export type SendContactMessageDto = {
  /** Archivo de la mediateca de este workspace que se envía con el mensaje, como imagen, video, audio o documento según su tipo (imagen, video, audio o PDF; hasta 100 MB). Es el `id` de `GET /workspaces/{workspaceId}/assets`. Con él, `content` puede ir como texto vacío (`""`) y hace de texto del archivo. Solo archivos de la mediateca del workspace de quien llama: uno de otro workspace, o que no existe, responde `403 asset_not_in_workspace` y no se envía nada. Uno privado (de los archivos de un registro) responde `400 asset_not_public`. Con API key, por WhatsApp, Messenger o Instagram, si el contacto no escribió en las últimas 24 h responde `409 service_window_closed`, igual que con un mensaje de solo texto. Fuera de la ventana, por WhatsApp solo sale una plantilla; por Messenger o Instagram hay que esperar a que el contacto vuelva a escribir. */
  asset_id?: string;
  attachments?: ContactMessageAttachmentDto[];
  /** Identidad estable de la intención de envío. La genera el navegador antes del primer POST y la conserva en cualquier reintento; así una respuesta HTTP perdida no produce un segundo mensaje para el contacto. */
  client_message_id?: string;
  /** Puede venir vacío cuando el mensaje es solo adjuntos (ej. nota de voz sin texto) — el "ni texto ni adjuntos" lo rechaza el servicio, no el DTO. */
  content: string;
  /** Línea emisora, para el conmutador de la cabecera del chat. Sin esto el envío sale siempre por la línea del último entrante, que es lo correcto al responder. Pero con varias líneas conectadas un operador puede querer ESCRIBIR PRIMERO por otra —abrir la conversación desde el número de ventas cuando la persona venía hablando con soporte—, y esa intención no se puede deducir del historial: hay que declararla. Tiene que ser una línea del workspace; si no, el envío falla con detalle en vez de salir por un número equivocado (`strictLineId` del resolver). */
  line_id?: string;
};

export type SendGroupMessageDto = {
  /** Los Mets que mencionas, por id (de `members.mets` del grupo), hasta 5. Suma a los que nombres con @ en el texto. Un Met que no está en el grupo responde 400 `met_not_in_group`. */
  mention_met_ids?: number[];
  /** Lo que escribes, como tú. Para que un Met del grupo responda, menciónalo con @ y su nombre («@Met», «@Diseño») o pasa su id en `mention_met_ids`. Sin mención, el mensaje queda en el grupo y no responde ningún Met. */
  text: string;
  /** Para responder dentro de un hilo: el `reply_thread_id` de un mensaje del grupo. */
  thread_id?: number;
};

export type SendMessageResponseDto = {
  /** `true` cuando el servidor reconoció un reintento por `client_message_id` y devolvió la fila original sin volver a entregarla ni pausar el piloto. */
  deduplicated?: boolean;
  delivery: MessageDeliveryDto;
  message: ContactMessageDto;
  /** Hasta cuándo queda pausado el piloto automático por esta intervención humana. `null` si el workspace tiene la pausa en 0 o si no se pudo aplicar. */
  paused_until: string | null;
};

export type SendTemplateDto = {
  language: string;
  metadata?: {
    [clave: string]: unknown;
  };
  name: string;
  namespace: string;
  params?: {
    [clave: string]: string;
  };
  rendered_text?: string;
};

export type SendTemplateResponseDto = {
  delivery: TemplateDeliveryDto;
  message: ContactMessageDto;
};

export type SendWhatsappButtonsDto = {
  body_text: string;
  buttons: InteractiveButtonDto[];
  contact_id: number;
  footer_text?: string;
  header_text?: string;
  /** Línea emisora de la conversación (phone_number_id). Requerida cuando el espacio tiene atención independiente por línea. */
  sender_line_id?: string;
};

export type SendWhatsappContactDto = {
  /** ID del contacto destinatario del mensaje. */
  contact_id: number;
  /** Email del contacto compartido. */
  email?: string;
  /** Nombre completo del contacto compartido (vCard). */
  full_name: string;
  /** Organización del contacto compartido. */
  organization?: string;
  /** Teléfono del contacto compartido (E.164 recomendado). */
  phone: string;
  /** Línea emisora de la conversación (phone_number_id). Requerida cuando el espacio tiene atención independiente por línea. */
  sender_line_id?: string;
};

export type SendWhatsappListDto = {
  body_text: string;
  button_text: string;
  contact_id: number;
  footer_text?: string;
  header_text?: string;
  sections: InteractiveListSectionDto[];
  /** Línea emisora de la conversación (phone_number_id). Requerida cuando el espacio tiene atención independiente por línea. */
  sender_line_id?: string;
};

export type SendWhatsappLocationDto = {
  /** Dirección legible. */
  address?: string;
  /** ID del contacto destinatario. */
  contact_id: number;
  /** Latitud (-90 a 90). */
  latitude: number;
  /** Longitud (-180 a 180). */
  longitude: number;
  /** Nombre del lugar. */
  name?: string;
  /** Línea emisora de la conversación (phone_number_id). Requerida cuando el espacio tiene atención independiente por línea. */
  sender_line_id?: string;
};

export type SendWhatsappReactionDto = {
  /** ID del contacto (item de la colección _contacts) destinatario. */
  contact_id: number;
  /** Emoji, o '' para quitar la reacción previa. Hasta 16 chars (emojis combinados). */
  emoji: string;
  /** Línea emisora de la conversación (phone_number_id). Requerida cuando el espacio tiene atención independiente por línea. */
  sender_line_id?: string;
  /** wa_message_id del mensaje a reaccionar. */
  wa_message_id: string;
};

export type SendWhatsappReplyDto = {
  /** Texto de la respuesta. */
  body: string;
  /** ID del contacto destinatario. */
  contact_id: number;
  /** Línea emisora de la conversación (phone_number_id). Requerida cuando el espacio tiene atención independiente por línea. */
  sender_line_id?: string;
  /** wa_message_id del mensaje que se cita/responde. */
  wa_message_id: string;
};

export type SendWhatsappTemplateDto = {
  /** Components de la plantilla (header/body/buttons con sus parameters), tal como los define Meta. */
  components?: Record<string, unknown>[];
  /** ID del contacto destinatario. */
  contact_id: number;
  /** Código de idioma de la plantilla (ISO + variante). Meta es estricto: 'es', 'es_CO', 'en_US'. */
  language: string;
  /** Envío de OTP por API, disponible solo para workspaces habilitados por Meteor. Exige una plantilla APPROVED/AUTHENTICATION en la cuenta emisora. No reactiva el piloto ni modifica la atención humana; mantiene bloqueos y permisos. Omitido conserva el comportamiento normal. */
  purpose?: "authentication";
  /** Línea desde la que se envía: su `phone_number_id` de Meta, tal como lo devuelve `GET /channels/{channelId}/whatsapp/lines`. Omitido = la línea por la que el contacto escribió por última vez o, si nunca escribió, la del canal. Tiene que ser una línea activa del workspace: si no lo es, el envío falla en vez de salir por otro número. La plantilla tiene que existir en la cuenta (WABA) de esa línea. */
  sender_line_id?: string;
  /** Nombre exacto de la plantilla HSM aprobada en Meta. */
  template_name: string;
};

export type SentGroupMessageDto = {
  /** Los Mets que mencionaste y que ya empezaron a responder en el grupo (la respuesta llega como otro mensaje: léela con `GET …/messages`). Vacío si no mencionaste a ninguno: entonces no responde nadie y no se consume Energía. */
  mentioned_mets: GroupMetDto[];
  message: GroupMessageDto;
};

export type SetAgendaAvailabilityDto = {
  /** De qué recurso es el horario. Omitido o `null` = el horario general del negocio. */
  resource_id?: number | null;
  /** El horario semanal COMPLETO: reemplaza el anterior. Varias franjas por día se permiten (p. ej. mañana y tarde). Lista vacía = sin horario. */
  rules: AgendaAvailabilityRuleInputDto[];
};

export type SetAgentGroupAssignmentRulesDto = {
  /** La lista completa y ORDENADA: gana la primera regla que coincide. Vacía = sin reglas. */
  rules: AgentGroupAssignmentRuleDto[];
};

export type SetAgentGroupAutoAssignDto = {
  /** true = repartir los chats que entren al grupo entre sus miembros (round-robin). */
  enabled: boolean;
};

export type SetAgentGroupTopicsDto = {
  /** La lista completa de temas, cada uno con su propio turno (sin distinguir mayúsculas ni tildes, no se pueden repetir). Vacía = una sola fila. */
  topics: string[];
};

export type SetAutopilotDto = {
  enabled?: boolean;
};

export type SetClosingReasonsDto = {
  /** Cuándo se pide el motivo al finalizar un chat desde la bandeja: `no`, `opcional` u `obligatorio`. */
  mode: "no" | "opcional" | "obligatorio";
  /** La lista completa, en el orden en que se muestra. Un motivo que existía y no viene queda **archivado**, nunca se borra: sus cierres siguen en el reporte. */
  reasons: ClosingReasonInputDto[];
};

export type SetCodeDto = {
  code: string;
};

export type SetHandoffRulesDto = {
  rules: HandoffRuleDto[];
};

export type SetSkillMcpsResponseDto = {
  mcps: SkillMcpRefDto[];
  ok: true;
};

export type SetStatusDto = {
  status: "active" | "vacation";
};

export type SetupPaymentMethodDto = {
  /** A dónde vuelve si cancela. */
  cancel_url: string;
  /** A dónde vuelve el partner cuando termina de guardar la tarjeta. */
  success_url: string;
};

export type SetVisibilityDto = {
  visibility: "private" | "visible" | "public";
};

export type SetWorkspacePauseDto = {
  /** Solo para `agent`: los Mets a pausar. Vacío u omitido pausa a todos los Mets de la cuenta. En `outbound` no se acepta. */
  met_ids?: number[];
  /** El motivo. Lo ve el equipo en el aviso de pausa del panel. */
  reason?: string;
  /** Hasta cuándo dura. Sin `until`, la pausa no vence: alguien tiene que levantarla. */
  until?: string | null;
};

export type SiteDeployResponseDto = {
  /** Última vez que se puso en línea; `null` si nunca. */
  activated_at: string | null;
  created_at: string;
  /** Motivo de un deploy `failed`; `null` en los demás. */
  error: string | null;
  file_count: number;
  id: string;
  /** Si es la versión que está en línea ahora. */
  is_active: boolean;
  site_id: number;
  source: "zip" | "files";
  /** `ready` = se puede activar. `failed` = la subida no terminó (ver `error`). */
  status: "uploading" | "ready" | "failed";
  /** Suma de los archivos, descomprimidos, en bytes. */
  total_bytes: number;
  /** URL del sitio. Muestra ESTE deploy solo si `is_active`. */
  url: string;
};

export type SiteDuplicatedDto = {
  editor_url: string;
  object: "site";
  site_id: number;
  slug: string;
  /** El sitio que se copió. */
  source_site_id: number;
  /** La copia nace en borrador: no se publica. */
  status: "draft";
};

export type SiteListDto = {
  /** Los más recientes primero. */
  data: SiteSummaryDto[];
  /** `true` si hay más de los que caben en `limit`. */
  has_more: boolean;
  object: "list";
};

export type SitePageTextChangeDto = {
  /** El `node_id` del texto, tal como sale en `GET /sites/{site}/text`. */
  node_id: string;
  /** El texto nuevo, entero: reemplaza al de hoy. Vacío borra el texto. Con `format: markdown` admite el formato del editor, sin HTML: un `<` o `>`, o un enlace que no sea http, https o mailto, responde 400 `html_not_allowed`. En los demás va tal cual, y en los de una sola línea los saltos se vuelven espacios. Cada texto tiene su tope en `max_length`. */
  text: string;
};

export type SitePageTextDto = {
  /** Dónde se abre el sitio en el editor de Met (pide sesión en el negocio). */
  editor_url: string;
  /** Los textos de la página, en el orden en que se leen. */
  nodes: SitePageTextNodeDto[];
  object: "site_page_text";
  path: string;
  /** La dirección pública si el sitio está publicado; `null` mientras es borrador. */
  public_url: string | null;
  site_id: number;
  slug: string;
  /** `published`: la página está en internet, y su texto no se cambia por la API. */
  status: "draft" | "published";
  title: string;
  updated_at: string;
};

export type SitePageTextNodeDto = {
  /** La pregunta o el título más cercano por encima, en la misma diapositiva o sección: es lo que dice qué va en esa casilla. `null` si no hay ninguno. */
  context: string | null;
  /** `true` si está vacío: una casilla por llenar. */
  empty: boolean;
  /** `markdown`: el texto admite el formato del editor (**negrita**, listas). `plain`: texto tal cual. */
  format: "markdown" | "plain";
  /** Cuántos caracteres admite. */
  max_length: number;
  /** Identificador del texto dentro de la página: el que pide `PATCH /sites/{site}/text`. Es el id del bloque en el editor; si el bloque no tiene uno propio, su posición con `@` delante (`@12.3`). */
  node_id: string;
  /** El texto fantasma de la casilla, que se ve mientras está vacía. `null` si no tiene. */
  placeholder: string | null;
  /** `answer`: una casilla donde se escribe una respuesta (como en un brief). `text`: un texto de la página. */
  role: "answer" | "text";
  /** La diapositiva o sección (1, 2, 3…) donde está, en el orden de la página. */
  section: number;
  /** El texto de hoy. */
  text: string;
  type: "RichText" | "Heading" | "Button" | "AutosaveField";
};

export type SitePageTextUpdateDto = {
  /** Dónde se abre el sitio en el editor de Met (pide sesión en el negocio). */
  editor_url: string;
  /** Los textos que cambiaron, como quedaron. */
  nodes: SitePageTextNodeDto[];
  object: "site_page_text_update";
  path: string;
  /** La dirección pública si el sitio está publicado; `null` mientras es borrador. */
  public_url: string | null;
  site_id: number;
  slug: string;
  /** Sigue como estaba: esto no publica. */
  status: "draft" | "published";
  /** Cuántos textos cambiaron. */
  updated: number;
  updated_at: string;
};

export type SiteSummaryDto = {
  editor_url: string;
  public_url: string | null;
  site_id: number;
  slug: string;
  status: "draft" | "published";
  /** El título de su portada (`/`). */
  title: string;
  updated_at: string;
};

export type SkillMcpCredentialFieldDto = {
  description?: string;
  name: string;
  type: string;
};

export type SkillMcpDetailDto = {
  /** `true` si el workspace ya tiene credenciales válidas cargadas para este MCP. */
  connected: boolean;
  credentials_required: SkillMcpCredentialFieldDto[];
  foto_principal: string | null;
  /** `true` si el MCP recibe eventos por webhook además de exponer tools. */
  has_webhook: boolean;
  mcp_id: string;
  /** Handler del MCP nativo. `null` si es externo. */
  native_handler: string | null;
  nombre: string;
  requires_credentials: boolean;
  tools: SkillMcpToolDto[];
};

export type SkillMcpRefDto = {
  /** Allowlist de tools del MCP. `null` = todas habilitadas; lista vacía = ninguna, o sea el MCP queda efectivamente apagado para esta habilidad. */
  enabled_tools: string[] | null;
  /** ID del item MCP referenciado. */
  mcp_id: string;
};

export type SkillMcpsResponseDto = {
  mcps: SkillMcpDetailDto[];
};

export type SkillMcpToolDto = {
  description: string;
  /** `false` si la habilidad la dejó fuera de su allowlist. */
  enabled: boolean;
  name: string;
};

export type SkillOkResponseDto = {
  /** Siempre `true`. Si algo falla, la respuesta es un error, no `ok: false`. */
  ok: true;
};

export type SkillStatusResponseDto = {
  /** Handler del MCP que pide credenciales. `null` si ninguno las pide. */
  mcp_handler: string | null;
  requires_credentials: boolean;
  status: "active" | "pending_credentials" | "inactive";
};

export type SkillTestResultDto = {
  /** El `input` que se envió, devuelto para poder cotejar la salida. */
  input: {
    [clave: string]: unknown;
  };
  /** Resultado de la prueba, tal cual lo devolvió la habilidad. */
  result: string;
};

export type SlugUpdatedResponseDto = {
  id: number;
  slug: string | null;
};

export type SnapshotCatalogDetailDto = {
  /** Cuántas piezas de cada tipo trae la plantilla (Mets, flujos, colecciones…). Las claves dependen de lo que capturó la versión. */
  counts: {
    [clave: string]: unknown;
  };
  description: string | null;
  /** Solo los primeros tres pasos de la guía: el resto llega al instalar. */
  guide_preview: SnapshotCatalogGuideStepDto[];
  id: string;
  /** `null` cuando la plantilla no tiene un listing publicado. */
  listing: SnapshotCatalogListingDto | null;
  locale: string | null;
  name: string;
  published_at: string | null;
  requirements: SnapshotRequirementsDto;
  /** Identificador legible; es lo que se usa para pedir la ficha. */
  slug: string | null;
  /** Las variables que se completan al instalar. */
  variables: SnapshotCatalogVariableDto[];
  /** Sector al que apunta la plantilla. Sirve para filtrar la galería. */
  vertical: string | null;
};

export type SnapshotCatalogGuideStepDto = {
  title: string;
};

export type SnapshotCatalogItemDto = {
  /** Cuántas piezas de cada tipo trae la plantilla (Mets, flujos, colecciones…). Las claves dependen de lo que capturó la versión. */
  counts: {
    [clave: string]: unknown;
  };
  description: string | null;
  id: string;
  locale: string | null;
  name: string;
  published_at: string | null;
  requirements: SnapshotRequirementsDto;
  /** Identificador legible; es lo que se usa para pedir la ficha. */
  slug: string | null;
  /** Sector al que apunta la plantilla. Sirve para filtrar la galería. */
  vertical: string | null;
};

export type SnapshotCatalogListingDto = {
  /** `free` se reclama sin pagar; el resto pasa por el checkout. */
  billing_type: "free" | "one_time" | "subscription";
  /** Precio mensual, en USD. `null` si no aplica. */
  price_monthly_usd: number | null;
  /** Precio de compra única, en USD. `null` si no aplica. */
  price_usd: number | null;
};

export type SnapshotCatalogVariableDto = {
  key: string;
  label: string | null;
  required: boolean;
};

export type SnapshotEntitlementDto = {
  id: string;
  /** De dónde salió el permiso. `free` es el que otorga reclamar la plantilla. */
  source: string;
};

export type SnapshotInstallStartedDto = {
  /** ID de la instalación. Consulta su avance con el detalle de la instalación. */
  id: string;
  /** Siempre `pending`: la instalación arranca en segundo plano y esta respuesta vuelve enseguida, sin esperar a que termine. */
  status: "pending";
};

export type SnapshotRequirementsDto = {
  /** Canales que la plantilla espera conectados (por ejemplo `whatsapp`). */
  channels: string[];
  /** Integraciones nativas que la plantilla espera activas. */
  native_mcps: string[];
};

export type SnapshotSubmittedDto = {
  id: string;
  /** Queda en `in_review` hasta que el equipo editorial lo apruebe o lo rechace. */
  review_status: string;
  /** Pasa a `marketplace` al enviarse; vuelve a `private` si se retira. */
  visibility: string;
};

export type SolicitarBajaDto = {
  /** Obligatorio y en `true`: garantizas que tienes la autorización del usuario de la cuenta. Queda registrado, y Meteor puede pedirte la prueba. */
  authorization_confirmed: boolean;
  /** Tu referencia interna de esa autorización, para encontrarla si Meteor la pide. No pongas datos personales. */
  authorization_ref?: string;
};

export type StartedRoutineRunDto = {
  /** La conversación de Met donde quedó la corrida. */
  conversation_id: number;
  /** `true`: quedó en un grupo, a la vista de las personas del grupo. */
  in_group: boolean;
  run: RoutineRunDto;
};

export type StartRoutineRunDto = {
  /** El grupo donde corre la rutina (el `id` de `GET /workspaces/{workspaceId}/groups`). Sin él, corre en el grupo de la rutina si la persona tiene uno y, si no, en un chat nuevo con Met. */
  group_id?: number;
};

export type StaticDeployFileContentDto = {
  content: string;
  deploy_id: string;
  encoding: "utf8" | "base64";
  path: string;
  size: number;
  type: string;
};

export type StaticDeployFilesDto = {
  deploy_id: string;
  files: StaticDeployFileSummaryDto[];
  /** Si es la versión que está en línea ahora. */
  is_active: boolean;
};

export type StaticDeployFileSummaryDto = {
  path: string;
  size: number;
  type: string;
};

export type StaticFileInputDto = {
  /** Contenido del archivo, en el `encoding` indicado. */
  content: string;
  /** `utf8` para texto (HTML, CSS, JS) y `base64` para binarios (imágenes, fuentes). */
  encoding?: "utf8" | "base64";
  /** Ruta del archivo dentro del sitio, sin `/` inicial: `index.html`, `css/main.css`. */
  path: string;
};

export type StaticSiteListPageDto = {
  data: StaticSiteSummaryDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type StaticSiteResponseDto = {
  site_id: number;
  slug: string;
  /** Dónde va a vivir el sitio. Responde cuando haya un deploy activo. */
  url: string;
};

export type StaticSiteSummaryDto = {
  /** El deploy que está en línea; `null` si nunca se activó uno. */
  active_deploy_id: string | null;
  created_at: string;
  /** Nombre visible (`settings.name`). Vacío si nunca se le puso. */
  name: string;
  /** Primera vez que quedó en línea; `null` si nunca. */
  published_at: string | null;
  site_id: number;
  slug: string;
  /** `draft` = todavía no tiene un deploy activado; `published` = en línea; `suspended` = Meteor lo bajó (un deploy no lo vuelve a subir). */
  status: "draft" | "published" | "suspended";
  updated_at: string;
  url: string;
};

export type StudioProjectDto = {
  format: string | null;
  id: string;
  /** El Met que lo hace. */
  met_name: string | null;
  /** La receta (o la plantilla) con que se hizo. */
  recipe: string | null;
  /** Lo último exportado; `null` si todavía no se produce. */
  result: StudioProjectResultDto | null;
  status: "editing" | "rendering" | "ready" | "failed";
  title: string;
  type: "video" | "image";
  updated_at: string;
  /** La versión de hoy. */
  version: number;
};

export type StudioProjectResultDto = {
  /** El archivo en la Mediateca, cuando se pudo enlazar. */
  asset_id: string | null;
  duration_s: number | null;
  /** El video (o la imagen) exportado. */
  url: string;
};

export type StudioProjectVersionDto = {
  /** Quién hizo esta versión (un Met o una persona). */
  author: string | null;
  created_at: string;
  result: StudioProjectResultDto | null;
  version: number;
};

export type StudioPublishesDto = {
  /** `true` si además el partner está activo: publica para todas las cuentas de Meteor. */
  all: boolean;
  /** `true` si tu espacio es la cuenta propia de un partner: publica para su comunidad. */
  community: boolean;
};

export type StudioRecipeAuthorDto = {
  /** Cómo firma la receta. */
  name: string;
  /** El espacio que la creó. */
  workspace_id: number;
};

export type StudioRecipeCommunityDto = {
  /** Con qué nombre firman tus recetas de comunidad. */
  author_name: string;
  partner_id: string;
};

export type StudioRecipeDeletedDto = {
  deleted: boolean;
  key: string;
};

export type StudioRecipeDto = {
  author: StudioRecipeAuthorDto;
  base: "gancho" | "lista" | "objecion" | "oferta" | "antes_despues" | "personaje" | "reemplazar_persona" | "reel" | "promo" | "explicador" | "montaje";
  created_at: string;
  example_url: string | null;
  id: string;
  /** Los que pone el autor (los de la base van aparte, en la base). */
  ingredients: StudioRecipeIngredientResponseDto[];
  instructions: string;
  /** `true` si la creó tu espacio: puedes editarla y borrarla. */
  is_mine: boolean;
  /** El id con que se la pide a Clip. */
  key: string;
  name: string;
  purpose: string;
  status: "ready" | "draft";
  /** `null`: los de la receta base. */
  steps: StudioRecipeStepResponseDto[] | null;
  updated_at: string;
  visibility: "private" | "community" | "all";
  /** `true` si el equipo de Meteor la sacó del catálogo de todas las cuentas: la siguen viendo tu espacio y tu comunidad, y no se vuelve a publicar con `all`. */
  withdrawn: boolean;
};

export type StudioRecipeIngredientDto = {
  /** Id del ingrediente dentro de la receta (minúsculas, números y guion bajo). Sin él, el tipo. */
  id?: string;
  /** Si falta: cómo se resuelve ANTES de empezar. */
  if_missing?: string;
  /** Cómo se llama, en una frase. */
  name: string;
  /** Para qué lo usa la receta. */
  purpose: string;
  /** `true`: sin él no se empieza. Por defecto `false`. */
  required?: boolean;
  /** `true`: se guarda en el espacio para reusarlo (como los avatares de la marca). */
  reusable?: boolean;
  /** Qué clase de cosa es: dice cómo se consigue y quién lo resuelve. */
  type: "avatar" | "character_on_camera" | "video" | "person_video" | "videos" | "images" | "product" | "screenshots" | "voice" | "brand";
};

export type StudioRecipeIngredientResponseDto = {
  id: string;
  if_missing: string;
  name: string;
  purpose: string;
  required: boolean;
  reusable: boolean;
  type: "avatar" | "character_on_camera" | "video" | "person_video" | "videos" | "images" | "product" | "screenshots" | "voice" | "brand";
};

export type StudioRecipeListDto = {
  /** `false`: las recetas de autor todavía no están disponibles en esta cuenta (la lista viene vacía). */
  available: boolean;
  /** Las recetas de Meteor sobre las que se puede armar una (`base`). */
  bases: Array<"gancho" | "lista" | "objecion" | "oferta" | "antes_despues" | "personaje" | "reemplazar_persona" | "reel" | "promo" | "explicador" | "montaje">;
  /** Si tu espacio es la cuenta propia de un partner: publica para su comunidad. `null` si no (tus recetas son privadas). */
  community: StudioRecipeCommunityDto | null;
  /** Para qué alcance puede publicar tu espacio. */
  publishes: StudioPublishesDto;
  /** Las tuyas (también los borradores), las de tu comunidad y las que un partner publicó para todas las cuentas, sin repetirse. */
  recipes: StudioRecipeDto[];
};

export type StudioRecipeStepDto = {
  /** `true`: la persona dice sí antes de seguir (lo que cuesta o lo que se publica). */
  approval?: boolean;
  /** Qué se hace en este paso. */
  what: string;
  /** Quién lo hace. Por defecto `clip`. */
  who?: "clip" | "design" | "feed" | "person";
};

export type StudioRecipeStepResponseDto = {
  approval: boolean;
  what: string;
  who: "clip" | "design" | "feed" | "person";
};

export type StudioStyleDeletedDto = {
  deleted: boolean;
  key: string;
};

export type StudioStyleDto = {
  author: StudioRecipeAuthorDto;
  created_at: string;
  example_url: string | null;
  files: StudioStyleFileResponseDto[];
  guide: string;
  id: string;
  /** `true` si lo creó tu espacio: puedes editarlo y borrarlo. */
  is_mine: boolean;
  /** El id con que se lo pide a Clip. */
  key: string;
  name: string;
  purpose: string;
  status: "ready" | "draft";
  updated_at: string;
  visibility: "private" | "community" | "all";
  /** `true` si el equipo de Meteor lo sacó del catálogo de todas las cuentas. */
  withdrawn: boolean;
};

export type StudioStyleFileDto = {
  /** Qué es: una fuente, un logo, una imagen o textura, un video o audio de referencia, u otro. */
  kind: "font" | "logo" | "image" | "video" | "audio" | "other";
  /** Cómo se llama el archivo para Clip. */
  name: string;
  /** Para qué lo usa el estilo. */
  purpose?: string;
  /** La URL pública de un archivo de TU Mediateca: súbelo antes con `POST /workspaces/{workspaceId}/assets` y usa su `url`. Esas URLs no vencen y son lo único que alcanza el computador de Clip; otra URL da 400 `invalid_style`. */
  url: string;
};

export type StudioStyleFileResponseDto = {
  kind: "font" | "logo" | "image" | "video" | "audio" | "other";
  name: string;
  purpose: string | null;
  url: string;
};

export type StudioStyleListDto = {
  /** `false`: los estilos de autor todavía no están disponibles en esta cuenta (la lista viene vacía). */
  available: boolean;
  /** Para qué alcance puede publicar tu espacio. */
  publishes: StudioPublishesDto;
  /** Los tuyos (también los borradores), los de tu comunidad y los publicados para todas las cuentas. */
  styles: StudioStyleDto[];
};

export type StudioVoiceDto = {
  /** `false` si una línea falló a mitad: vienen las anteriores (ya grabadas y cobradas) y `error` dice desde cuál seguir. */
  complete: boolean;
  /** La suma de lo que duran las líneas grabadas, en segundos (sin pausas entre ellas). */
  duration_s: number;
  /** `null` si se grabaron todas. */
  error: StudioVoiceErrorDto | null;
  /** Las líneas grabadas, en orden. */
  lines: StudioVoiceLineDto[];
  /** La voz que sonó: la de un estilo, «la voz de <Met>» o la de la plataforma. */
  voice: string;
};

export type StudioVoiceErrorDto = {
  code: string;
  /** La primera línea que NO se grabó (desde 0): pide de nuevo desde ella. */
  line_index: number;
  message: string;
};

export type StudioVoiceLineDto = {
  /** El mp3 de esta línea, en el Storage de Meteor: público, se descarga sin llave. */
  audio_url: string;
  /** Lo que dura la voz de esta línea, en segundos. */
  duration_s: number;
  /** La posición de la línea en `lines` (desde 0). */
  index: number;
  /** El texto que se grabó (sin espacios de más). */
  text: string;
  /** Cada palabra con su tiempo en este mp3, desde 0. El tono no sale. */
  words: StudioVoiceWordDto[];
};

export type StudioVoiceLineInputDto = {
  /** Lo que dice la voz, hasta 500 letras. Sin corchetes ni asteriscos: el tono va en `tone` y lo que se resalta lo decides en pantalla. */
  text: string;
  /** El tono, en inglés: una o dos palabras (`excited`, `very confident`). Va delante de la línea y sus palabras no salen en los tiempos. */
  tone?: string;
};

export type StudioVoiceWordDto = {
  /** Cuándo termina, en segundos desde el inicio del mp3 de su línea. */
  end_s: number;
  /** Cuándo empieza, en segundos desde el inicio del mp3 de SU línea. */
  start_s: number;
  /** La palabra como la dijo la voz (con su puntuación). */
  word: string;
};

export type SupportAttachmentPublicDto = {
  mime_type: string | null;
  name: string;
  size: number | null;
  /** URL firmada y temporal: vuelve a pedir el ticket para tener una vigente. */
  url: string | null;
};

export type SupportMessageDto = {
  attachments: SupportAttachmentPublicDto[];
  author_name: string | null;
  body: string | null;
  created_at: string;
  /** `client` es alguien del negocio (o tu integración); `meteor`, el equipo de soporte. */
  from: "client" | "meteor" | "partner" | "system";
  id: number;
  object: "support_message";
};

export type SupportReasonDto = {
  id: number;
  label: string;
  object: "support_reason";
};

export type SupportReasonListDto = {
  data: SupportReasonDto[];
};

export type SupportTicketDetailDto = {
  attachments: SupportAttachmentPublicDto[];
  created_at: string;
  description: string;
  /** El código del ticket. Es el que usas en las demás rutas. */
  id: string;
  last_message_at: string | null;
  /** Quién escribió el último mensaje. */
  last_message_from: "client" | "meteor" | "partner" | "system" | null;
  /** El hilo, del más viejo al más nuevo (hasta 500 mensajes). */
  messages: SupportMessageDto[];
  object: "support_ticket";
  priority: "low" | "medium" | "high" | "critical" | null;
  /** El motivo escrito, si no se eligió uno del catálogo. */
  reason: string | null;
  /** El motivo del catálogo, si se eligió uno. */
  reason_id: number | null;
  /** `true` si el ticket se cerró solo por falta de respuesta hace menos de 7 días: responder lo reabre. */
  reopen_on_reply: boolean;
  /** Cómo se cerró, si se cerró: `roadmap` (quedó registrado como mejora), `no_reply` (se cerró por falta de respuesta), `other`. */
  resolution: "roadmap" | "no_reply" | "other" | null;
  /** Un ticket de soporte va de `new` a `in_progress` a `resolved`; `waiting_client` es que el equipo espera tu respuesta. Una mejora va por `backlog`, `in_development`, `waiting_client`, `done` y `archived`. */
  status: "new" | "in_progress" | "waiting_client" | "resolved" | "backlog" | "in_development" | "done" | "archived";
  subject: string;
  /** `support`: algo no funciona. `improvement`: una idea o mejora. */
  type: "support" | "improvement";
};

export type SupportTicketDto = {
  created_at: string;
  /** El código del ticket. Es el que usas en las demás rutas. */
  id: string;
  last_message_at: string | null;
  /** Quién escribió el último mensaje. */
  last_message_from: "client" | "meteor" | "partner" | "system" | null;
  object: "support_ticket";
  priority: "low" | "medium" | "high" | "critical" | null;
  /** El motivo escrito, si no se eligió uno del catálogo. */
  reason: string | null;
  /** El motivo del catálogo, si se eligió uno. */
  reason_id: number | null;
  /** Cómo se cerró, si se cerró: `roadmap` (quedó registrado como mejora), `no_reply` (se cerró por falta de respuesta), `other`. */
  resolution: "roadmap" | "no_reply" | "other" | null;
  /** Un ticket de soporte va de `new` a `in_progress` a `resolved`; `waiting_client` es que el equipo espera tu respuesta. Una mejora va por `backlog`, `in_development`, `waiting_client`, `done` y `archived`. */
  status: "new" | "in_progress" | "waiting_client" | "resolved" | "backlog" | "in_development" | "done" | "archived";
  subject: string;
  /** `support`: algo no funciona. `improvement`: una idea o mejora. */
  type: "support" | "improvement";
};

export type SupportTicketListDto = {
  data: SupportTicketDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type SystemAutomationRunDto = {
  error_message?: string | null;
  finished_at?: string | null;
  id: string;
  initiated_by_user_id?: string | null;
  result: {
    [clave: string]: unknown;
  };
  run_key: string;
  scheduled_for?: string | null;
  source: "scheduled" | "manual";
  started_at: string;
  status: "queued" | "processing" | "succeeded" | "failed";
};

export type TarjetaDelPartnerDto = {
  /** `false` si no tienes ninguna tarjeta guardada. */
  configurada: boolean;
  last4: string | null;
  /** `true` si la tarjeta guardada ya venció: no sirve de respaldo. */
  vencida: boolean;
};

export type TaskActivityListPageDto = {
  data: TaskActivityResponseDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type TaskActivityResponseDto = {
  created_at?: string | null;
  /** Qué pasó, en clave de máquina (`step:approved`, `execution:completed`, …). */
  event_type: string;
  execution_id?: string | null;
  id: number;
  /** Descripción legible del evento. */
  message?: string | null;
  payload?: {
    [clave: string]: unknown;
  };
  step_id?: string | null;
  task_id?: string | null;
  /** Quién lo provocó. `null` cuando lo escribió el ejecutor y no una persona. */
  user_id?: number | null;
  [clave: string]: unknown;
};

export type TaskCommentAuthorDto = {
  /** Solo autores humanos. */
  avatar_url?: string | null;
  /** Solo autores Met. */
  emoji?: string | null;
  /** Id del usuario o del Met. Ausente cuando el autor es el sistema. */
  id?: number;
  name: string;
  /** Solo autores Met. */
  photo_url?: string | null;
  type: "human" | "met" | "system";
};

export type TaskCommentCreatedResponseDto = {
  attachments: {
      [clave: string]: unknown;
    }[];
  author_met_id?: number | null;
  author_type: "human" | "met" | "system";
  author_user_id?: number | null;
  body: string | null;
  created_at?: string | null;
  id: number;
  task_execution_id?: string | null;
  task_id: string;
  updated_at?: string | null;
  [clave: string]: unknown;
};

export type TaskCommentListPageDto = {
  data: TaskCommentResponseDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type TaskCommentResponseDto = {
  attachments: {
      [clave: string]: unknown;
    }[];
  author: TaskCommentAuthorDto;
  body: string | null;
  created_at: string;
  id: number;
  /** La ejecución que lo generó, si el comentario lo escribió el ejecutor. */
  task_execution_id: string | null;
  task_id: string;
  updated_at: string;
};

export type TaskLinkedItemListPageDto = {
  data: TaskLinkedItemResponseDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type TaskLinkedItemResponseDto = {
  collection_code: string | null;
  /** Siempre `null`: `collections` no tiene columna de emoji. Se conserva por contrato. El `type: String` es necesario, no decorativo: sin él, el plugin de Swagger no puede inferir nada de una propiedad cuyo tipo es el literal `null` y aborta la generación entera con un falso "circular dependency". */
  collection_emoji: string | null;
  collection_id: number;
  collection_name: string;
  collection_slug: string | null;
  emoji: string | null;
  id: number;
  item_code: string | null;
  item_slug: string | null;
  /** Título del ítem, resuelto del primer campo de su colección. */
  name: string;
};

export type TaskListPageDto = {
  data: TaskResponseDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type TaskMessageResponseDto = {
  message: string;
};

export type TaskOriginDto = {
  /** La conversación con Mets donde nació. Solo la ve su dueño: para cualquier otra persona (o una key que represente a otra) llega `null`, igual que las conversaciones no se comparten. */
  conversation_id: number | null;
  /** El grupo donde nació (el `id` de `GET /workspaces/{workspaceId}/groups`). `null` si no nació en un grupo o si quien consulta no es parte de él. */
  group_id: number | null;
  /** Si nació de una rutina: su `id` (el de `GET /workspaces/{workspaceId}/routines`). `null` en los demás orígenes, o si esa rutina ya no está disponible en el negocio. */
  routine: string | null;
  /** De dónde nació. Al 22-oct-2026: `routine` (la corrida de una rutina, o su programación), `group` (la dejó un Met en un grupo), `conversation` (la dejó un Met en una conversación con Mets). La lista crece: trata un valor que no conoces como «otro origen». */
  type: string;
};

export type TaskResponseDto = {
  created_at?: Record<string, unknown> | null;
  description?: Record<string, unknown> | null;
  id: string;
  name: string;
  /** De dónde nació la tarea: una rutina, un grupo o una conversación con Mets. `null` cuando la tarea no lo guarda (la creó una persona, la API o una automatización). Si no se pudo averiguar, el campo no viene. */
  origin?: TaskOriginDto | null;
  status: string;
  [clave: string]: unknown;
};

export type TaskStepResponseDto = {
  /** Persona que tiene que hacer el paso. Un paso no se asigna a un Met. */
  assigned_to_user_id?: number | null;
  created_at?: string | null;
  description?: string | null;
  id: string;
  name: string;
  /** Resultado del paso como bloques de contenido. Viene hidratado (las referencias traen su `__hydrated`) cuando la respuesta sale de un endpoint que lo tocó. */
  result_content?: TaskStepResultBlockDto[];
  /** Un paso está hecho o no lo está. Las tareas creadas antes del retiro del ejecutor pueden conservar `running`, `failed` o `cancelled`; nadie los escribe ya. */
  status?: "pending" | "completed";
  /** Posición dentro del checklist, 1-based. El orden lo fija `POST /steps/reorder`. */
  step_order: number;
  task_id: string;
  updated_at?: string | null;
  [clave: string]: unknown;
};

export type TaskStepResultBlockDto = {
  created_at: string;
  data: {
    [clave: string]: unknown;
  };
  id: string;
  type: "text" | "heading" | "image" | "task" | "file" | "collection_ref" | "item_ref" | "contact_ref" | "page_ref" | "web_fields_ref";
  updated_at: string;
};

export type TaskViewResponseDto = {
  /** Orden propio de las columnas. Vacío = el orden por defecto. */
  column_order: string[];
  /** Ancho en px por clave de columna. */
  column_widths: {
    [clave: string]: number;
  };
  created_at: string;
  created_by: number | null;
  /** Filtros aplicados, en el mismo formato que los guarda el tablero. */
  filters: {
      [clave: string]: unknown;
    }[];
  /** Campo por el que agrupa la lista (`assignee`, `status`, `deadline`). `null` = sin agrupar. */
  group_by: string | null;
  /** Columnas ocultas, por su clave. */
  hidden_columns: string[];
  id: number;
  mode: "list" | "grid" | "kanban" | "excel" | "calendar";
  name: string;
  /** Posición de la pestaña, 0-based. La reordena `PATCH /task-views/reorder`. */
  position: number;
  sort: TaskViewSortDto | null;
  updated_at: string;
  workspace_id: number;
};

export type TaskViewSortDto = {
  direction: "asc" | "desc";
  field: string;
};

export type TemplateDeliveryDto = {
  error?: string | null;
  ok: boolean;
  /** Respuesta cruda del proveedor. Su forma es del proveedor, no de Meteor. */
  upstream?: {
    [clave: string]: unknown;
  };
};

export type TestSkillDto = {
  input?: {
    [clave: string]: unknown;
  };
  tool_name?: string;
};

export type TimelineEntryDto = {
  /** Nombre del actor ya resuelto. `null` cuando lo hizo el Met o el sistema. */
  actor_name?: string | null;
  actor_user_id: number | null;
  created_at: string;
  /** Detalle de la entrada. Su forma depende de `type`. */
  data: {
    [clave: string]: unknown;
  };
  id: string;
  title: string;
  type: "field_change" | "system_event" | "note" | "task" | "contact_created";
};

export type TriggerCatalogEntryDto = {
  category: "items" | "crm" | "chat" | "channels" | "tiempo" | "sistema" | "webhook";
  conditions_schema: TriggerConditionsSchemaDto;
  description: string;
  /** `false` = está en el catálogo pero el despachador todavía no reacciona a él. La UI lo muestra como "próximamente" y crearlo devuelve 400. */
  enabled: boolean;
  /** Variables que el evento entrega a la tarea o al flujo, en su contexto. */
  exposes: string[];
  icon: string;
  label: string;
  /** Lo que va en `trigger_type` al crear la automatización. */
  type: string;
};

export type TriggerConditionPropertyDto = {
  description?: string;
  /** Valores permitidos, si el parámetro es de opción cerrada. */
  enum?: string[];
  /** Pista para la UI: pintar un selector de colecciones. */
  ref_collection?: boolean;
  /** Pista para la UI: pintar un selector de campos del contacto. */
  ref_contact_field?: boolean;
  /** Pista para la UI: pintar un selector de campos de la colección elegida. */
  ref_field?: string;
  title: string;
  type: string;
};

export type TriggerConditionsSchemaDto = {
  properties: {
    [clave: string]: TriggerConditionPropertyDto;
  };
  /** Cuáles de esos parámetros son obligatorios. */
  required?: string[];
  type: "object";
};

export type TriggerPayloadDto = {
  /** Qué tipo de entidad disparó el flujo. `empty` = disparo sin carga. */
  kind: "contact" | "item" | "product" | "post" | "event" | "empty";
  /** Los datos de esa entidad. Forma libre: depende del `kind`. */
  payload: {
    [clave: string]: unknown;
  };
};

export type UpdateAgendaEventTypeDto = {
  buffer_after_min?: number;
  buffer_before_min?: number;
  /** `null` = sin descripción. */
  description?: string | null;
  duration_min?: number;
  /** `false` lo retira: deja de ofrecerse y de poder reservarse; sus citas se conservan. */
  is_active?: boolean;
  modality?: "in_person" | "virtual" | "both";
  name?: string;
  /** `null` = sin precio publicado. */
  price?: number | null;
  /** Si viene, REEMPLAZA la lista de recursos del servicio. Omitido = no se toca. */
  resource_ids?: number[];
};

export type UpdateAgendaResourceDto = {
  /** `null` = sin dirección. */
  address?: string | null;
  /** `false` lo retira sin borrarlo: deja de recibir citas nuevas y conserva las suyas. */
  is_active?: boolean;
  kind?: "staff" | "location" | "asset";
  name?: string;
  /** `null` = vuelve a usar la zona del workspace. */
  timezone?: string | null;
};

export type UpdateAgentDto = {
  /** Activo (true) o de vacaciones (false). → items.status */
  active?: boolean;
  /** Nombres de tools a DESACTIVAR para este Met (nombres finales, ej. `mcp_meteor_list_items`). Se ocultan del catálogo del LLM y se rechazan en runtime. Reemplaza la lista completa (envía todas las que quieras activas fuera). → `prompt_config.disabled_tools`. */
  disabled_tools?: string[];
  /** Llave externa del Met (ver `CreateAgentDto.external_key`). `null` la quita. */
  external_key?: string | null;
  instructions?: string;
  /** Partir la respuesta de este Met en varias burbujas: `{ mode, max_parts, delay_seconds }`. `mode: heredar` (por defecto) deja decidir a la cuenta; el nodo Met de un flujo puede fijarlo por encima. Reemplaza el objeto entero. → `data.message_split`. */
  message_split?: MessageSplitDto;
  mission?: string;
  /** Cuánta cabeza le pones al Met: `agil`, `brillante` o `genio`. → `data.modelo`. Mismo criterio que en `CreateAgentDto`: se publican los tres tiers, se aceptan además los ids viejos y se normalizan al modelo vigente del tier. */
  model?: "agil" | "brillante" | "genio";
  name?: string;
  title?: string;
  /** Reglas del Met sobre sus herramientas, aplicadas en código y no por el prompt (→ `prompt_config.reglas_de_herramientas`). Reemplaza el objeto entero; `{}` las quita. - `bloqueos`: antes de ejecutar `herramienta`, mira la última respuesta de `segun`; si `campo` calza con `si_coincide`, no corre y el Met recibe `motivo`. - `traspasos`: al cerrar el turno pasa la conversación a una persona con `motivo` y `resumen` si `herramienta` tuvo éxito (`cuando: "exito"`), quedó bloqueada (`"bloqueada"`), o si la respuesta del Met calza con `si_responde` (`"respuesta"`). - `obligatorias`: cada vez que el cliente escribe por un canal, el Met tiene que llamar una de `herramientas` (solo cuentan las que tiene activas), `desde` que un campo de la ficha calce y `hasta` que otro calce. No aplica a seguimientos, flujos, conversaciones del equipo ni al panel. Una regla mal formada responde 400 con la lista de lo que falta. */
  tool_rules?: {
    [clave: string]: unknown;
  };
  /** «Escribiendo…» de este Met: `heredar` (usa el ajuste del workspace, que solo aplica a WhatsApp), `si` o `no`. En Messenger e Instagram solo sale con `si`. El nodo Met de un flujo puede fijarlo por encima. → `data.whatsapp_typing`. */
  whatsapp_typing?: "heredar" | "si" | "no";
};

export type UpdateAgentGroupDto = {
  name: string;
};

export type UpdateApiWebWidgetDto = {
  /** Dónde se puede mostrar el widget: de 1 a 50. Reemplaza la lista completa. `*.midominio.com` cubre los subdominios. No se acepta una lista vacía (dejaría el widget abierto a cualquier sitio: 400 `allowed_domains_empty`) ni un comodín de sufijo público como `*.com.co` o `*.vercel.app` (400 `allowed_domain_too_broad`). Para que no aparezca en ningún sitio, desactívalo en el panel. */
  allowed_domains?: string[];
  appearance?: WebWidgetAppearanceDto;
  /** El Met que responde (un `id` de `GET /workspaces/{workspaceId}/agents`). `null` lo quita. */
  primary_met_id?: number | null;
  /** Mets de respaldo (hasta 10). Reemplaza la lista completa. */
  secondary_met_ids?: number[];
  welcome?: WebWidgetWelcomeDto;
};

export type UpdateBlockDto = {
  data: {
    [clave: string]: unknown;
  };
};

export type UpdateBrandKitDto = {
  /** El nombre con que el Met nombra la marca. No se puede vaciar si ya había. */
  brand_name?: string;
  hashtags?: string[];
  /** No se puede vaciar si ya había. */
  niche?: string;
  visual?: UpdateBrandKitVisualDto;
  voice?: UpdateBrandKitVoiceDto;
};

export type UpdateBrandKitVisualDto = {
  image_style?: string[];
  /** `null` o vacío lo quita. */
  logo_placement?: string | null;
  /** Reemplaza los colores de la marca. */
  palette?: string[];
  typography?: string[];
};

export type UpdateBrandKitVoiceDto = {
  /** Frases que la marca no usa. */
  banned_phrases?: string[];
  /** En qué persona habla la marca. `null` lo quita. */
  point_of_view?: "first" | "second" | "third" | "mixed" | null;
  signature_phrases?: string[];
  /** Reemplaza los tonos. No se puede vaciar si ya había. */
  tone?: string[];
};

export type UpdateBroadcastDto = {
  filters?: SegmentConditionDto[];
  flow_id?: string;
  name?: string;
  recurrence?: "none" | "daily" | "weekly" | "monthly";
  recurrence_dom?: number;
  recurrence_dow?: number;
  recurrence_time?: string;
  scheduled_at?: string | null;
  send_mode?: "now" | "scheduled" | "manual" | "recurring";
  /** Cambia lo que envía por una plantilla aprobada (ver `POST /broadcasts`). No va junto con `flow_id`. */
  template?: PlantillaDeDifusionDto;
  /** Envíos por minuto: de 1 a 400 (`RITMO_MAXIMO_POR_MINUTO`). Por defecto 60. */
  throttle_per_minute?: number;
  timezone?: string;
};

export type UpdateChatSettingsDto = {
  chat_autopilot_pause_minutes?: number;
  chat_send_messages_separately?: boolean;
  chat_split_delay_seconds?: number;
};

export type UpdateCollectionDto = {
  allow_any_user_create?: boolean;
  allow_public_items?: boolean;
  artifact_config?: {
    [clave: string]: unknown;
  };
  artifact_slug?: string;
  default_view_mode?: "list" | "grid" | "kanban" | "excel" | "calendar";
  description?: string;
  emoji?: string | null;
  /** Si false, la colección no se expone al LLM (contexto ni tools mcp_meteor_*) en ningún ejecutor. */
  expose_to_agent?: boolean;
  gradient_background?: string;
  met_photo?: string;
  name?: string;
  pinned_to_menu?: boolean;
  slug?: string;
  ui_state?: {
    [clave: string]: unknown;
  };
  visibility?: "private" | "visible" | "listed";
};

export type UpdateContactDto = {
  /** Motivo de cierre (id de `GET /closing-reasons`). Solo junto con `data.$status: finished`: queda en el evento de ese cierre y el panel del equipo lo cuenta por asesor. Sin él, el cierre cuenta como «Sin motivo». */
  closing_reason?: string;
  data: {
    [clave: string]: unknown;
  };
};

export type UpdateContactTagDto = {
  name: string;
};

export type UpdateCustomConnectorActionsDto = {
  /** La lista COMPLETA de las acciones apagadas, con el nombre que les da el servidor (`actions[].name`). Lo que no esté en la lista queda encendido. */
  disabled: string[];
};

export type UpdateCustomConnectorCredentialsDto = {
  /** Obligatorio en un conector creado con una URL. En uno de plantilla se omite: el modo y el header los pone la plantilla y solo cambia el `secret`. */
  auth_mode?: "none" | "api_key" | "bearer";
  header?: string;
  /** La clave o el token nuevo. Solo escritura: nunca se devuelve. */
  secret?: string;
};

export type UpdateFieldDefinitionDto = {
  description?: string;
  label?: string;
  /** `{ opción: opción del padre }`. Una opción sin entrada se ofrece siempre. */
  option_parents?: {
    [clave: string]: string;
  };
  options?: string[];
  /** Campo de lista del que depende este. `null` lo vuelve independiente. */
  parent_field_key?: string | null;
  /** Siempre a la vista en la ficha del contacto, aunque esté vacío. */
  siempre_visible?: boolean;
};

export type UpdateFieldDto = {
  label?: string | null;
  type?: "text" | "number" | "currency" | "email" | "date" | "datetime" | "boolean" | "url" | "select" | "prompt" | "usuario" | "contact" | "sitio" | "image" | "file";
  validation_rules?: {
    [clave: string]: unknown;
  } | null;
};

export type UpdateFlowDto = {
  description?: string;
  /** Canvas borrador: { nodes:[...], edges:[...] } */
  draft_definition?: Record<string, unknown>;
  name?: string;
  slug?: string;
};

export type UpdateItemDto = {
  data?: {
    [clave: string]: unknown;
  };
  emoji?: string | null;
  /** DEPRECATED: usa data[primer_field_del_schema] en su lugar. */
  name?: string | null;
  slug?: string;
  visibility?: "private" | "visible" | "listed";
};

export type UpdateManagedAutomationConfigDto = {
  /** Versión recibida al abrir el editor. */
  expected_revision: number;
  /** Flujo publicado que se ejecuta después del handler. null desconecta el flujo. */
  flow_id?: Record<string, unknown> | null;
  /** Cron seguro de cinco partes. Solo procesos recurrentes. */
  recurrence_pattern?: string;
};

export type UpdateManagedScheduleDto = {
  /** Cron de cinco partes para hora fija y días de semana (por ejemplo, 0 12 * * 1-6). */
  recurrence_pattern: string;
};

export type UpdateMappingsDto = {
  field_mappings: FieldMappingDto[];
  link_contact?: boolean;
};

export type UpdateQuickReplyDto = {
  /** Reemplaza todos los archivos del atajo. Máximo 5; `[]` los quita. */
  attachments?: QuickReplyAttachmentInputDto[];
  /** Nuevo texto del atajo. Puede quedar vacío solo si el atajo lleva adjuntos. */
  message?: string;
  /** Nuevo nombre del atajo, sin la "/". Chocar con otro existente responde 400. */
  shortcut?: string;
};

export type UpdateReminderDto = {
  /** El texto que va a leer el contacto. Cambiarlo cambia el mensaje que se envía. */
  message?: string;
  /** Nota para el equipo. Es el único campo que NO se le envía al contacto. */
  note?: string;
  /** ISO 8601 y futuro. Sin offset se interpreta en la tz del workspace. */
  scheduled_for?: string;
};

export type UpdateSitePageTextDto = {
  /** Los textos que cambian, de 1 a 200. Todo o nada: si uno falla, no se cambia ninguno. */
  changes: SitePageTextChangeDto[];
  /** El `updated_at` que te dio `GET /sites/{site}/text`, tal cual. Si la página cambió desde entonces responde 409 `page_changed` y no escribe nada. Opcional pero recomendado: sin él, se escribe sobre lo que haya al guardar. */
  expected_updated_at?: string;
  /** La página del sitio. Sin él, la portada (`/`). */
  path?: string;
};

export type UpdateSkillCredentialsDto = {
  credentials: {
    [clave: string]: unknown;
  };
};

export type UpdateSlugDto = {
  slug: string;
};

export type UpdateStudioRecipeDto = {
  author_name?: string;
  base?: "gancho" | "lista" | "objecion" | "oferta" | "antes_despues" | "personaje" | "reemplazar_persona" | "reel" | "promo" | "explicador" | "montaje";
  /** `null` la quita. */
  example_url?: string | null;
  /** Reemplaza la lista entera. */
  ingredients?: StudioRecipeIngredientDto[];
  instructions?: string;
  name?: string;
  purpose?: string;
  status?: "ready" | "draft";
  /** Reemplaza la lista entera; vacía vuelve a los pasos de la base. */
  steps?: StudioRecipeStepDto[];
  visibility?: "private" | "community" | "all";
};

export type UpdateStudioStyleDto = {
  author_name?: string;
  /** `null` lo quita. */
  example_url?: string | null;
  /** Reemplaza la lista entera. */
  files?: StudioStyleFileDto[];
  /** Reemplaza la guía entera. */
  guide?: string;
  name?: string;
  purpose?: string;
  status?: "ready" | "draft";
  visibility?: "private" | "community" | "all";
};

export type UpdateTaskDto = {
  /** Bloques con insumos de la tarea (brief, archivos, items, referencias). Validados por BlockValidatorService. Sustituye el array completo — no es append. */
  context_content?: unknown[];
  /** Fecha límite opcional de la tarea (ISO 8601, TIMESTAMPTZ). Enviar null para limpiarla. */
  deadline?: string | null;
  /** Bloques con el entregable agregado de la tarea. Validados por BlockValidatorService. Sustituye el array completo. */
  deliverables_content?: unknown[];
  description?: string;
  name?: string;
  responsible_met_id?: number | null;
  responsible_user_id?: number | null;
  status?: string;
};

export type UpdateTaskStatusDto = {
  status: "pending" | "running" | "paused" | "completed" | "failed" | "cancelled";
};

export type UpdateTaskViewDto = {
  column_order?: string[];
  /** Ancho en px por column key */
  column_widths?: {
    [clave: string]: number;
  };
  filters?: Record<string, unknown>[];
  group_by?: string | null;
  hidden_columns?: string[];
  mode?: "list" | "grid" | "kanban" | "excel" | "calendar";
  name?: string;
  position?: number;
  sort?: {
    direction: "desc" | "asc";
    field: string;
  };
};

export type UpdateTriggerAutomationDto = {
  /** Config adicional de la acción (forma libre). */
  action_config?: Record<string, unknown>;
  /** Qué ejecuta el disparador. */
  action_kind?: "flow" | "ai_field";
  /** Colección sobre la que aplica el disparador. */
  collection_id?: number;
  /** Condiciones del disparador (forma libre según trigger_type). */
  conditions?: Record<string, unknown>;
  /** Descripción del disparador. */
  description?: string;
  /** Habilitado. */
  enabled?: boolean;
  /** Cambia el flujo destino (si action_kind='flow'). */
  flow_id?: string;
  /** Emoji/ícono para la UI. */
  icon?: string;
  /** Deja la marca «Automatización … ejecutada» en el chat del contacto. false para las que corren en cada mensaje. */
  log_in_chat?: boolean;
  /** Nombre visible del disparador. */
  name?: string;
  /** DEPRECADO (se retira el 2027-04-22): una automatización ya no dispara tareas. Se acepta y se ignora; conecta un flujo con `flow_id`. */
  task_id?: string;
};

export type UpdateVariableDto = {
  description?: string;
  is_encrypted?: boolean;
  name?: string;
  type?: "text" | "number" | "boolean" | "date" | "datetime" | "json" | "prompt";
  /** Variable value (stored as JSONB) */
  value?: Record<string, unknown>;
};

export type UpdateViewDto = {
  /** Orden custom de field names. Vacío = orden default del schema. */
  column_order?: string[];
  /** Ancho en px por field name */
  column_widths?: {
    [clave: string]: number;
  };
  compact?: boolean;
  /** Estado de trabajo de la hoja de cálculo de la vista (orden por varias columnas, valores ocultos, condiciones, agrupación, totales, densidad). La forma la fija la tabla; el servidor descarta lo desconocido. `null` = la hoja arranca limpia. */
  estado_hoja?: {
    [clave: string]: unknown;
  } | null;
  filters?: Record<string, unknown>[];
  hidden_columns?: string[];
  kanban_field?: string | null;
  kanban_subtitle_field?: string | null;
  kanban_title_field?: string | null;
  /** Field name cuyo valor numérico se suma por columna del tablero (currency/number). */
  kanban_total_field?: string | null;
  mode?: "list" | "grid" | "kanban" | "excel" | "calendar";
  name?: string;
  position?: number;
  sort?: {
    direction: "desc" | "asc";
    field: string;
  };
  /** Para quién es la vista: `equipo` (la ven todos los que ven la colección; por defecto) o `personal` (solo quien la creó). */
  visibilidad?: "equipo" | "personal";
};

export type UpdateWebhookDto = {
  binding_target?: {
    [clave: string]: unknown;
  };
  /** Sincronizar contactos: el webhook busca o crea el contacto de cada evento, guarda los campos y responde su referencia. Reemplaza la configuración completa; `null` la quita. Pide un webhook que verifique a quien llama (`hmac_sha256` o `binding_target.clave_compartida`). */
  contact_sync?: {
    [clave: string]: unknown;
  } | null;
  dedupe_events?: boolean;
  description?: string;
  enabled?: boolean;
  name?: string;
};

export type UpdateWebhookSubscriptionDto = {
  /** Etiqueta libre para distinguirlo en el listado. `null` la borra. */
  description?: string | null;
  /** La lista COMPLETA de eventos que quieres recibir desde ahora (reemplaza la anterior). `*` es el comodín «todos, incluidos los que se agreguen después». `task.completed` está deprecado: no se emite desde el 2026-08-31 y sale del catálogo el 2027-04-07. */
  enabled_events?: Array<"*" | "run.completed" | "run.failed" | "run.cancelled" | "channel.run.completed" | "channel.run.failed" | "contact.created" | "contact.updated" | "contact.message.received" | "conversation.handoff" | "conversation.returned_to_met" | "task.completed" | "billing.threshold" | "app.authorized" | "app.revoked" | "snapshot.published" | "snapshot.install.completed" | "snapshot.install.failed" | "conversion.sent" | "conversion.discarded" | "automation.run.failed" | "contact.message.sent" | "contact.message.failed" | "call.missed" | "contact.deleted" | "lead.received" | "broadcast.completed" | "channel.template.approved" | "channel.template.rejected" | "channel.template.status_updated" | "billing.energy.low" | "billing.energy.depleted" | "billing.energy.recharged" | "billing.subscription.deactivated" | "approval.requested" | "approval.decided" | "booking.created" | "booking.updated" | "booking.cancelled" | "task.created" | "task.updated" | "channel.line.connected" | "channel.line.failed" | "channel.disconnected" | "channel.health_updated" | "account.access_revoked" | "account.access_restored" | "video.render.completed" | "video.render.failed">;
  /** Nueva URL de entrega. Debe traer protocolo (`https://…`). */
  url?: string;
};

export type UpdateWhatsappBusinessProfileDto = {
  /** El texto corto bajo el nombre (el «about» o info). De 1 a 139 caracteres. */
  about?: string;
  /** La dirección. Hasta 256 caracteres; `""` la borra. */
  address?: string;
  /** La descripción larga del negocio. Hasta 512 caracteres; `""` la borra. */
  description?: string;
  /** El correo de contacto. Hasta 128 caracteres; `""` lo borra. */
  email?: string;
  /** La foto de perfil como archivo, en base64 (con o sin el prefijo `data:image/…;base64,`). JPG o PNG, hasta 5 MB. No se guarda en Meteor. No la mandes junto con `profile_picture_url`. */
  profile_picture_data?: string;
  /** La foto de perfil por URL pública `https` (JPG o PNG, hasta 5 MB; Meta recomienda 640 × 640). Meteor la descarga y se la entrega a Meta: no se guarda en Meteor. No la mandes junto con `profile_picture_data`. */
  profile_picture_url?: string;
  /** El sector del negocio, de la lista de Meta. */
  vertical?: "OTHER" | "AUTO" | "BEAUTY" | "APPAREL" | "EDU" | "ENTERTAIN" | "EVENT_PLAN" | "FINANCE" | "GROCERY" | "GOVT" | "HOTEL" | "HEALTH" | "NONPROFIT" | "PROF_SERVICES" | "RETAIL" | "TRAVEL" | "RESTAURANT" | "ALCOHOL" | "ONLINE_GAMBLING" | "PHYSICAL_GAMBLING" | "OTC_DRUGS";
  /** Hasta 2 sitios web, cada uno con `http://` o `https://` y hasta 256 caracteres. Reemplaza la lista entera; `[]` la vacía. */
  websites?: string[];
};

export type UpdateWhatsappLineBindingDto = {
  /** Nombre interno de la línea (lo ven tu equipo y la API, no el cliente final). `null` lo borra. */
  alias?: string | null;
  /** Flujo que atiende lo que entra por esta línea. Tiene que ser un flujo de tu workspace, publicado y no archivado. `null` quita el flujo propio: la línea vuelve a heredar, primero el flujo de su cuenta de WhatsApp (WABA) si la cuenta tiene uno y, si no, el flujo principal del canal. Omitirlo no cambia nada. */
  flow_id?: string | null;
};

export type UpdateWorkspaceBusinessDto = {
  /** Prompt del negocio completo: **reemplaza** el actual, no se le suma. Lo leen todos los Mets del workspace en su próximo turno. Máximo 8000 caracteres sin contar la página `## Norte`, que tiene su propio tope de 1200 donde el Norte está encendido; sin él, el tope es 8000 para todo el texto. Pasarse responde 400 `business_prompt_too_long` o `norte_too_long`. */
  business_prompt?: string;
  /** Descripción corta del negocio. Manda `""` para vaciarla. */
  description?: string;
};

export type UpgradeWorkspaceDto = {
  /** Ciclo de cobro de la suscripción. */
  billing_cycle: "monthly" | "yearly";
  /** Slug del plan comercial. `tech_partner` no vale: es el plan de origen. */
  plan_slug: string;
};

export type VariableDeBaseDto = {
  columna?: string;
  fijo?: string;
};

export type VariableDeContactoDto = {
  /** Campo del contacto que va en la variable: `$name`, `$city` o uno propio. Un campo de sistema sin el `$` (`name`) se toma como el de sistema (`$name`). */
  campo?: string;
  /** El mismo texto para todos, tal cual: sin referencias (`@{…}`, `$contact.…`, `$workspace.…`). Para un dato del contacto usa `campo`. Va este o `campo`, no los dos. */
  fijo?: string;
};

export type VariableDeletedResponseDto = {
  message: string;
};

export type VideoProviderDto = {
  duration_default: number;
  /** Duración máxima en segundos. */
  duration_max: number;
  /** Duración mínima en segundos. */
  duration_min: number;
  id: string;
  label: string;
  supports_reference_images: boolean;
};

export type VideoRenderDto = {
  /** El archivo en tu Mediateca. */
  asset_id: string | null;
  created_at: string;
  /** Segundos del video. Es lo que se cobra, y solo si se entregó. */
  duration_seconds: number | null;
  error: VideoRenderErrorDto | null;
  finished_at: string | null;
  format: "9:16" | "1:1" | "16:9";
  id: string;
  /** `false` si lo pidió una key `met_test_`. */
  livemode: boolean;
  object: "video_render";
  /** Avance de 0 a 1 mientras se produce. */
  progress: number;
  /** `processing` mientras se produce; `completed` con `url`; `failed` con `error` (y sin cobro). */
  status: "processing" | "completed" | "failed";
  template: string;
  /** El MP4, cuando `status` es `completed`. Queda también en tu Mediateca. */
  url: string | null;
};

export type VideoRenderErrorDto = {
  code: string;
  message: string;
};

export type VideoResultDto = {
  /** Duración facturada, en segundos. */
  duration_seconds: number;
  /** Tipo MIME del video. */
  format: string;
  /** Nivel con que se generó: `agil`, `brillante` o `genio`. `null` si no se pudo determinar. Desde el contrato 3.55.0 es el nivel y no el identificador técnico del modelo. */
  model: "agil" | "brillante" | "genio" | null;
  /** URL del video generado. **Es temporal**: la sirve el proveedor y caduca a las pocas horas, a diferencia de la de imagen. Si lo necesitas después, descárgalo y guárdalo por tu cuenta. Nunca lo precargues en una grilla: no hay transformación que achique un video, así que cualquier `preload` distinto de `none` baja bytes del original y abre una conexión por tarjeta. En una grilla va el ícono del tipo; el archivo se carga al abrir el reproductor. */
  url: string;
};

export type VideoTemplateDto = {
  /** El formato que se usa si no mandas `format`. */
  default_format: "9:16" | "1:1" | "16:9";
  description: string | null;
  /** Unas `props` de ejemplo que esta plantilla acepta (marca neutra «Tu marca»). En `montaje`, las `url` de los clips son de forma: cámbialas por videos de tu Mediateca. */
  example_props: {
    [clave: string]: unknown;
  } | null;
  formats: string[];
  /** El nombre que va en `template` al pedir un render. */
  id: string;
  /** Cuánto puede durar como mucho una escena, en segundos. */
  max_scene_seconds: number | null;
  /** Cuánto puede durar como mucho el video entero (la suma de las escenas). */
  max_video_seconds: number | null;
  object: "video_template";
  /** JSON Schema (2020-12) de lo que va en `props`: las escenas y la marca. Sale del mismo esquema con que se valida el render. Lo que no cabe en un JSON Schema (los tipos de escena de cada plantilla, el techo por escena, que una Promo lleve una escena `cifra` y termine en un `cierre` con `cta`) se valida al pedirlo. */
  props_schema: {
    [clave: string]: unknown;
  };
  /** Los `tipo` de escena que usa esta plantilla. El esquema describe todos; esta plantilla solo acepta estos. */
  scene_types: string[] | null;
};

export type VideoTemplateListResponseDto = {
  data: VideoTemplateDto[];
  has_more: boolean;
  object: "list";
};

export type WebhookConnectedFlowResponseDto = {
  connected_flow: ConnectedFlowDto | null;
};

export type WebhookDeletedResponseDto = {
  ok: boolean;
};

export type WebhookDeliveryDto = {
  /** Cuántas veces se intentó, incluido el intento en curso. */
  attempts: number;
  created_at: string;
  /** Cuándo se entregó con éxito. `null` mientras no lo esté. */
  delivered_at: string | null;
  /** Motivo del fallo del último intento. `null` si no falló. */
  error: string | null;
  /** ID público del evento entregado (`evt_…`). El mismo que va en el cuerpo. */
  event_id: string;
  /** Tipo del evento. Las entregas de prueba usan `ping`. */
  event_type: string;
  id: string;
  /** `true` si esta entrega nació de un reenvío (`POST /events/{id}/replay`) y no de la emisión original del evento. El reenvío NUNCA reescribe la entrega vieja: crea una nueva con el mismo `event_id`, así que en el log vas a ver las dos y esta marca es la que las distingue. */
  is_replay: boolean;
  /** Código HTTP que respondió tu servidor. `null` si no alcanzó a responder. */
  response_status: number | null;
  /** `pending` = todavía quedan reintentos por delante. */
  status: "pending" | "succeeded" | "failed";
};

export type WebhookDeliveryListResponseDto = {
  data: WebhookDeliveryDto[];
  object: "list";
};

export type WebhookEndpointCreatedResponseDto = {
  created_at: string;
  description: string | null;
  /** Por qué está `disabled`, en texto. Lo escribe el apagado automático cuando un endpoint lleva días sin responder bien: dice cuántas entregas seguidas se agotaron y desde cuándo. `null` si está activo o si lo apagaste tú. */
  disabled_reason: string | null;
  /** Tipos de evento suscritos. `*` no es un tipo de evento: es el comodín «todos los del catálogo, incluidos los que se agreguen después», así que `["*"]` significa todos. La lista sale de `WEBHOOK_EVENTS` — el catálogo vivo, con descripción y scope, está en `GET /webhook-endpoints/event-types`. */
  enabled_events: Array<"*" | "run.completed" | "run.failed" | "run.cancelled" | "channel.run.completed" | "channel.run.failed" | "contact.created" | "contact.updated" | "contact.message.received" | "conversation.handoff" | "conversation.returned_to_met" | "task.completed" | "billing.threshold" | "app.authorized" | "app.revoked" | "snapshot.published" | "snapshot.install.completed" | "snapshot.install.failed" | "conversion.sent" | "conversion.discarded" | "automation.run.failed" | "contact.message.sent" | "contact.message.failed" | "call.missed" | "contact.deleted" | "lead.received" | "broadcast.completed" | "channel.template.approved" | "channel.template.rejected" | "channel.template.status_updated" | "billing.energy.low" | "billing.energy.depleted" | "billing.energy.recharged" | "billing.subscription.deactivated" | "approval.requested" | "approval.decided" | "booking.created" | "booking.updated" | "booking.cancelled" | "task.created" | "task.updated" | "channel.line.connected" | "channel.line.failed" | "channel.disconnected" | "channel.health_updated" | "account.access_revoked" | "account.access_restored" | "video.render.completed" | "video.render.failed">;
  /** ID del endpoint (UUID). */
  id: string;
  /** Cuándo se le entregó un evento por última vez. `null` si nunca. */
  last_delivery_at: string | null;
  /** Siempre `webhook_endpoint`. */
  object: "webhook_endpoint";
  /** Hasta cuándo el secreto ANTERIOR sigue firmando, después de rotar. Mientras esta fecha esté en el futuro, cada entrega viaja con dos firmas `v1` en `X-Met-Signature` —la del secreto nuevo y la del viejo— y tu verificación pasa con cualquiera de los dos. `null` si no hay rotación en curso. */
  previous_secret_expires_at: string | null;
  /** Secreto de firma HMAC. Solo aparece en esta respuesta. */
  secret: string;
  /** `disabled` = el endpoint existe pero no recibe entregas. */
  status: "active" | "disabled";
  /** A dónde Meteor entrega los eventos. */
  url: string;
};

export type WebhookEndpointDeletedResponseDto = {
  deleted: boolean;
  id: string;
  object: "webhook_endpoint";
};

export type WebhookEndpointResponseDto = {
  created_at: string;
  description: string | null;
  /** Por qué está `disabled`, en texto. Lo escribe el apagado automático cuando un endpoint lleva días sin responder bien: dice cuántas entregas seguidas se agotaron y desde cuándo. `null` si está activo o si lo apagaste tú. */
  disabled_reason: string | null;
  /** Tipos de evento suscritos. `*` no es un tipo de evento: es el comodín «todos los del catálogo, incluidos los que se agreguen después», así que `["*"]` significa todos. La lista sale de `WEBHOOK_EVENTS` — el catálogo vivo, con descripción y scope, está en `GET /webhook-endpoints/event-types`. */
  enabled_events: Array<"*" | "run.completed" | "run.failed" | "run.cancelled" | "channel.run.completed" | "channel.run.failed" | "contact.created" | "contact.updated" | "contact.message.received" | "conversation.handoff" | "conversation.returned_to_met" | "task.completed" | "billing.threshold" | "app.authorized" | "app.revoked" | "snapshot.published" | "snapshot.install.completed" | "snapshot.install.failed" | "conversion.sent" | "conversion.discarded" | "automation.run.failed" | "contact.message.sent" | "contact.message.failed" | "call.missed" | "contact.deleted" | "lead.received" | "broadcast.completed" | "channel.template.approved" | "channel.template.rejected" | "channel.template.status_updated" | "billing.energy.low" | "billing.energy.depleted" | "billing.energy.recharged" | "billing.subscription.deactivated" | "approval.requested" | "approval.decided" | "booking.created" | "booking.updated" | "booking.cancelled" | "task.created" | "task.updated" | "channel.line.connected" | "channel.line.failed" | "channel.disconnected" | "channel.health_updated" | "account.access_revoked" | "account.access_restored" | "video.render.completed" | "video.render.failed">;
  /** ID del endpoint (UUID). */
  id: string;
  /** Cuándo se le entregó un evento por última vez. `null` si nunca. */
  last_delivery_at: string | null;
  /** Siempre `webhook_endpoint`. */
  object: "webhook_endpoint";
  /** Hasta cuándo el secreto ANTERIOR sigue firmando, después de rotar. Mientras esta fecha esté en el futuro, cada entrega viaja con dos firmas `v1` en `X-Met-Signature` —la del secreto nuevo y la del viejo— y tu verificación pasa con cualquiera de los dos. `null` si no hay rotación en curso. */
  previous_secret_expires_at: string | null;
  /** `disabled` = el endpoint existe pero no recibe entregas. */
  status: "active" | "disabled";
  /** A dónde Meteor entrega los eventos. */
  url: string;
};

export type WebhookEventDto = {
  /** Tipo normalizado por el verificador o el handler (ej. `payment.approved`). `null` cuando el binding es `generic` o nadie lo clasificó. */
  event_kind: string | null;
  /** ID del evento en el sistema externo. Es la clave del deduplicado. */
  external_id: string | null;
  /** Cabeceras con las que llegó la petición, tal como las mandó el sistema externo. Ahí está, entre otras, la cabecera de firma. */
  headers: {
    [clave: string]: unknown;
  };
  id: number;
  /** Cuándo terminó de procesarse. `null` si no se procesó (firma inválida, o en curso). */
  processed_at: string | null;
  /** Error del procesamiento. `null` si salió bien. */
  processing_error: string | null;
  /** El cuerpo recibido, sin tocar. Su forma la define quien lo envía. */
  raw_body: {
    [clave: string]: unknown;
  };
  received_at: string;
  /** Por qué falló la verificación de firma. `null` si validó. */
  signature_error: string | null;
  /** `false` = la firma no validó. El evento se registra igual, para que puedas verlo. */
  signature_valid: boolean;
};

export type WebhookEventReplayResponseDto = {
  /** Las entregas creadas, todas con `is_replay: true`. */
  data: WebhookDeliveryDto[];
  /** El id del evento reenviado. El mismo que llevaba la entrega original. */
  event_id: string;
  object: "event.replay";
};

export type WebhookEventTypeDto = {
  description: string;
  /** Scope que debe portar la key para poder suscribirse a este evento. */
  scope: string;
  /** El string que va en `enabled_events`. Renombrarlo sería breaking. El `enum` son los tipos del catálogo — sin el comodín `*`, que es un valor válido de `enabled_events` pero no un evento y por eso nunca sale en esta lista. */
  type: "run.completed" | "run.failed" | "run.cancelled" | "channel.run.completed" | "channel.run.failed" | "contact.created" | "contact.updated" | "contact.message.received" | "conversation.handoff" | "conversation.returned_to_met" | "task.completed" | "billing.threshold" | "app.authorized" | "app.revoked" | "snapshot.published" | "snapshot.install.completed" | "snapshot.install.failed" | "conversion.sent" | "conversion.discarded" | "automation.run.failed" | "contact.message.sent" | "contact.message.failed" | "call.missed" | "contact.deleted" | "lead.received" | "broadcast.completed" | "channel.template.approved" | "channel.template.rejected" | "channel.template.status_updated" | "billing.energy.low" | "billing.energy.depleted" | "billing.energy.recharged" | "billing.subscription.deactivated" | "approval.requested" | "approval.decided" | "booking.created" | "booking.updated" | "booking.cancelled" | "task.created" | "task.updated" | "channel.line.connected" | "channel.line.failed" | "channel.disconnected" | "channel.health_updated" | "account.access_revoked" | "account.access_restored" | "video.render.completed" | "video.render.failed";
};

export type WebhookEventTypeListResponseDto = {
  data: WebhookEventTypeDto[];
  object: "list";
};

export type WebhookFieldMappingDto = {
  /** `field_key` del contacto o nombre de la variable, según `dest_kind`. */
  dest_key: string;
  /** Si el destino es un campo del contacto o una variable del workspace. */
  dest_kind: "contact" | "workspace_var";
  /** Valor a usar cuando `json_path` no viene en el payload. */
  fallback?: string | null;
  /** Ruta JSON dentro del cuerpo recibido. */
  json_path: string;
  /** `fill` conserva un valor existente; `overwrite` deja que este mapeo lo actualice. Omitido equivale a `fill`. */
  on_existing?: "fill" | "overwrite";
};

export type WebhookRotatedSecretDto = {
  secret: string;
};

export type WebhookSampleDto = {
  id: number;
  /** El cuerpo recibido, sin tocar. */
  raw_body: {
    [clave: string]: unknown;
  };
  received_at: string;
};

export type WebhookSecretRotatedResponseDto = {
  created_at: string;
  description: string | null;
  /** Por qué está `disabled`, en texto. Lo escribe el apagado automático cuando un endpoint lleva días sin responder bien: dice cuántas entregas seguidas se agotaron y desde cuándo. `null` si está activo o si lo apagaste tú. */
  disabled_reason: string | null;
  /** Tipos de evento suscritos. `*` no es un tipo de evento: es el comodín «todos los del catálogo, incluidos los que se agreguen después», así que `["*"]` significa todos. La lista sale de `WEBHOOK_EVENTS` — el catálogo vivo, con descripción y scope, está en `GET /webhook-endpoints/event-types`. */
  enabled_events: Array<"*" | "run.completed" | "run.failed" | "run.cancelled" | "channel.run.completed" | "channel.run.failed" | "contact.created" | "contact.updated" | "contact.message.received" | "conversation.handoff" | "conversation.returned_to_met" | "task.completed" | "billing.threshold" | "app.authorized" | "app.revoked" | "snapshot.published" | "snapshot.install.completed" | "snapshot.install.failed" | "conversion.sent" | "conversion.discarded" | "automation.run.failed" | "contact.message.sent" | "contact.message.failed" | "call.missed" | "contact.deleted" | "lead.received" | "broadcast.completed" | "channel.template.approved" | "channel.template.rejected" | "channel.template.status_updated" | "billing.energy.low" | "billing.energy.depleted" | "billing.energy.recharged" | "billing.subscription.deactivated" | "approval.requested" | "approval.decided" | "booking.created" | "booking.updated" | "booking.cancelled" | "task.created" | "task.updated" | "channel.line.connected" | "channel.line.failed" | "channel.disconnected" | "channel.health_updated" | "account.access_revoked" | "account.access_restored" | "video.render.completed" | "video.render.failed">;
  /** ID del endpoint (UUID). */
  id: string;
  /** Cuándo se le entregó un evento por última vez. `null` si nunca. */
  last_delivery_at: string | null;
  /** Siempre `webhook_endpoint`. */
  object: "webhook_endpoint";
  /** Fin de la ventana de solapamiento. Hasta ese instante las entregas viajan firmadas con los dos secretos y tu servidor verifica con cualquiera; a partir de ahí, solo con el nuevo. `null` si rotaste con `overlap_hours: 0`, o sea sin ventana: el secreto viejo dejó de valer en el acto. */
  previous_secret_expires_at: string | null;
  /** El secreto nuevo. Solo aparece en esta respuesta. */
  secret: string;
  /** `disabled` = el endpoint existe pero no recibe entregas. */
  status: "active" | "disabled";
  /** A dónde Meteor entrega los eventos. */
  url: string;
};

export type WebWidgetAppearanceDto = {
  /** Un emoji, o la URL `https` de una imagen (se muestra en un círculo). */
  avatar?: string;
  /** `true`: la burbuja usa el `avatar` en vez del globo de diálogo. */
  bubble_avatar?: boolean;
  /** `icon`: solo el círculo. `expanded`: el círculo con el texto de `bubble_text` al lado. */
  bubble_style?: "icon" | "expanded";
  /** Texto al lado de la burbuja (con `bubble_style: expanded`). */
  bubble_text?: string;
  /** Color principal, en hexadecimal `#RRGGBB`. */
  color?: string;
  /** Esquina de la pantalla. */
  position?: "right" | "left";
  /** `auto` sigue el modo del sistema del visitante. */
  theme?: "light" | "dark" | "auto";
};

export type WebWidgetAppearanceResponseDto = {
  avatar: string;
  bubble_avatar: boolean;
  bubble_style: "icon" | "expanded";
  bubble_text: string;
  color: string;
  position: "right" | "left";
  theme: "light" | "dark" | "auto";
};

export type WebWidgetResponseDto = {
  allowed_domains: string[];
  appearance: WebWidgetAppearanceResponseDto;
  /** El `id` del canal web (sirve para `GET /channels/{channelId}/config`). */
  channel_id: number;
  /** Si el widget está encendido. Se enciende y apaga desde el panel. */
  is_active: boolean;
  object: "web_widget";
  /** Si en este momento está dentro del horario de atención del widget. */
  online: boolean;
  /** El Met que responde. */
  primary_met_id: number | null;
  secondary_met_ids: number[];
  updated_at: string | null;
  welcome: WebWidgetWelcomeResponseDto;
};

export type WebWidgetWelcomeDto = {
  /** Mensaje de bienvenida. */
  tagline?: string;
  /** Título del chat. */
  title?: string;
};

export type WebWidgetWelcomeResponseDto = {
  tagline: string;
  title: string;
};

export type WhatsappAlertDto = {
  /** Qué significa y qué hacer. Puede citar el motivo que dio Meta (por ejemplo, por qué rechazó una plantilla). */
  body: string;
  /** Cuándo llegó el aviso. */
  created_at: string;
  /** El evento tal como lo nombra Meta (`FLAGGED`, `DOWNGRADE`, `REJECTED`, `ACCOUNT_VIOLATION`…). */
  event: string;
  id: number;
  /** De qué habla: la calidad o el límite de un número (`phone_number_quality_update`), el estado o la calidad de una plantilla (`message_template_status_update`, `message_template_quality_update`), la cuenta de WhatsApp (`account_update`) o su capacidad de envío (`business_capability_update`). */
  kind: "phone_number_quality_update" | "message_template_status_update" | "message_template_quality_update" | "account_update" | "business_capability_update";
  object: "whatsapp_alert";
  /** `alert`: hay que actuar. `notice`: informativo. `resolved`: algo que estaba mal se arregló. */
  severity: "alert" | "notice" | "resolved";
  title: string;
  /** La cuenta de WhatsApp (WABA) de la que habla el aviso, cuando el canal tiene varias. */
  waba_id: string | null;
};

export type WhatsappAlertListResponseDto = {
  data: WhatsappAlertDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type WhatsappBusinessProfileDto = {
  about: string | null;
  address: string | null;
  /** El canal de WhatsApp de la cuenta. */
  channel_id: number | null;
  description: string | null;
  /** El nombre visible, **solo lectura**: no se cambia por este endpoint porque lo revisa y aprueba Meta. Para cambiarlo, el comercio lo pide desde su administrador de WhatsApp en Meta. */
  display_name: string | null;
  email: string | null;
  /** La línea (el `phone_number_id` de Meta): el mismo `line_id` de `channel.line.connected` y de `GET /workspaces/{workspaceId}/channels/status`. */
  line_id: string;
  object: string;
  phone_number: string | null;
  /** La foto de perfil, servida por Meta. La URL cambia y vence: no la guardes como permanente. */
  profile_picture_url: string | null;
  /** El sector, de la lista de Meta. `UNDEFINED` o `null` si no tiene. */
  vertical: string | null;
  websites: string[];
  workspace_id: number;
};

export type WhatsappDisconnectionDto = {
  /** Si el canal de WhatsApp sigue conectado después de la llamada. Solo queda en `true` cuando el comercio tenía varias cuentas y desconectaste una. */
  channel_connected: boolean;
  /** El canal de WhatsApp de la cuenta. `null` si nunca tuvo WhatsApp conectado. */
  channel_id: number | null;
  /** `true` si esta llamada desconectó algo. `false` si WhatsApp ya estaba desconectado: repetir la llamada no falla ni vuelve a avisar. */
  disconnected: boolean;
  object: string;
  /** La cuenta de WhatsApp (WABA) que se desconectó. `null` si no había nada conectado. */
  waba_id: string | null;
  workspace_id: number;
};

export type WhatsappLineBindingResponseDto = {
  alias: string | null;
  /** El flujo que arranca un mensaje que entra por esta línea, con la misma regla que aplica el webhook: línea → cuenta → canal. `null` si la línea está apagada o si no hay flujo en ningún nivel. */
  effective_flow_id: string | null;
  /** De dónde sale `effective_flow_id`. `inactive` = la línea está apagada; `solo_chat` = recibe pero no responde ningún flujo ni Met. */
  effective_flow_source: "line" | "account" | "channel" | "inactive" | "solo_chat";
  /** Flujo PROPIO de la línea. `null` = hereda (ver `effective_flow_source`). */
  flow_id: string | null;
  /** Encendida en Meteor. Una línea apagada no atiende lo que entra por ella. */
  is_active: boolean;
  /** El `phone_number_id` de Meta: el mismo `sender_line_id` de `GET .../whatsapp/lines`. */
  sender_line_id: string;
};

export type WhatsappLineHealthDto = {
  /** Si la línea puede enviar: `AVAILABLE`, `LIMITED` (envía con restricciones) o `BLOCKED`. `null` si Meta no lo informó. */
  can_send_message: "AVAILABLE" | "LIMITED" | "BLOCKED" | null;
  /** Cuándo se consultó a Meta. */
  checked_at: string;
  code_verification_status: string | null;
  /** Lo que revisó Meta, pieza por pieza. Sirve para saber si el bloqueo es del número, de la cuenta o de la empresa. */
  entities: WhatsappLineHealthEntityDto[];
  /** La línea: su `phone_number_id` de Meta. */
  line_id: string;
  /** Cuántas conversaciones nuevas al día deja iniciar Meta. */
  messaging_limit_tier: string | null;
  /** Estado del nombre visible del número en Meta. */
  name_status: string | null;
  object: "whatsapp_line_health";
  /** Semáforo de calidad de Meta: `GREEN`, `YELLOW`, `RED` o `UNKNOWN`. */
  quality_rating: string | null;
};

export type WhatsappLineHealthEntityDto = {
  can_send_message: "AVAILABLE" | "LIMITED" | "BLOCKED" | null;
  /** `PHONE_NUMBER`, `WABA`, `BUSINESS` o `APP`, como lo nombra Meta. */
  entity_type: string;
  /** Los códigos de error de Meta que la limitan o bloquean. Vacío si no hay ninguno. */
  error_codes: number[];
};

export type WhatsappMessageStatusDto = {
  contact_id: number;
  /** Cuándo salió el mensaje (ISO 8601, UTC). */
  created_at: string;
  /** El error tal como lo dio WhatsApp, o `null`. */
  error: string | null;
  /** Código del error de WhatsApp cuando `status` es `failed` (ej. `131026`: el número no puede recibir). */
  error_code: number | null;
  /** Id del mensaje en el chat del contacto (el `id` de `GET /contacts/{id}/messages`). */
  message_id: number;
  /** `sending`/`retrying` (saliendo), `sent` (WhatsApp lo aceptó), `delivered`, `read`, `played` (nota de voz escuchada) o `failed`. `null` si todavía no llegó ningún acuse. */
  status: "sending" | "retrying" | "sent" | "delivered" | "read" | "played" | "failed" | null;
  /** El `wamid` que devolvió el envío. */
  wa_message_id: string;
};

export type WhatsappSenderLineDto = {
  /** Nombre con el que se identificó la línea en el panel de Meteor. */
  alias?: string | null;
  /** `true` = se puede enviar por ella. Es la conjunción de las dos cosas que pueden impedirlo: que esté encendida en Meteor (`is_active`) y que Meta la tenga operativa (`status`). */
  can_send: boolean;
  /** El número tal como lo muestra Meta. */
  display_phone_number?: string | null;
  /** Encendida en Meteor. Una línea apagada rechaza `sender_line_id`. */
  is_active: boolean;
  /** La línea por la que sale un envío sin `sender_line_id` a un contacto que nunca escribió. A quien ya escribió se le responde por la línea que usó. */
  is_default: boolean;
  /** Calidad que Meta le asigna al número (`GREEN`, `YELLOW`, `RED`). */
  quality_rating?: string | null;
  /** El `phone_number_id` de Meta. Es el valor que se pasa en `sender_line_id`. */
  sender_line_id: string;
  /** Estado de alta en Meta: `registered`, `coexistence` (la línea sigue en la app del celular; también envía), `code_not_verified`, `code_expired` o `not_registered`. */
  status: "registered" | "coexistence" | "code_not_verified" | "code_expired" | "not_registered";
  /** Nombre del negocio verificado por Meta para ese número. */
  verified_name?: string | null;
  /** Cuenta de WhatsApp (WABA) a la que pertenece. Las plantillas son por cuenta. */
  waba_id: string;
  waba_name?: string | null;
};

export type WhatsappSenderLinesResponseDto = {
  data: WhatsappSenderLineDto[];
};

export type WhatsappSendResponseDto = {
  /** Siempre `true`. Un envío que WhatsApp rechaza no devuelve este cuerpo: sale por el catálogo de errores con `400`. */
  success: true;
  /** ID del mensaje que asignó WhatsApp (`wamid.…`). Es la llave con la que llegan después los estados de entrega por webhook. Puede venir ausente si Meta aceptó el envío sin devolver el id. */
  wa_message_id?: string;
  /** Avisos sobre un envío que salió pero podría no llegar. Ausente si no hay ninguno. «Enviado» solo significa que WhatsApp lo aceptó: la entrega se confirma después con `GET /channels/{channelId}/whatsapp/messages/{waMessageId}`. */
  warnings?: WhatsappSendWarningDto[];
};

export type WhatsappSendWarningDto = {
  /** Código estable del aviso, en inglés. */
  code: string;
  /** Qué significa, en español, para mostrarlo tal cual. */
  message: string;
};

export type WhatsappTemplateDryRunPayloadDto = {
  /** Línea de WhatsApp por la que saldría el mensaje. Es un identificador de la cuenta de Meta; **no** es una credencial y el `access_token` nunca se devuelve. */
  phone_number_id: string;
  /** Identificador del destinatario cuando no tenemos su teléfono (business-scoped user ID de Meta). Es específico de nuestra cuenta: el mismo usuario tiene otro identificador en otro negocio. */
  recipient?: string;
  template: WhatsappTemplateDryRunTemplateDto;
  /** Número destino resuelto del contacto, en formato Meta (sin `+`). Ausente cuando el contacto adoptó un username de WhatsApp y Meta ya no expone su número: en ese caso viene `recipient` en su lugar. Siempre llega uno de los dos, nunca los dos a la vez. */
  to?: string;
};

export type WhatsappTemplateDryRunResponseDto = {
  /** Siempre `true`: distingue esta respuesta de la de un envío real. */
  dry_run: true;
  /** Los mismos avisos que traería el envío real. Ausente si no hay ninguno. */
  warnings?: WhatsappSendWarningDto[];
  would_send: WhatsappTemplateDryRunPayloadDto;
};

export type WhatsappTemplateDryRunTemplateDto = {
  /** Los `components` que mandaste, tal cual. Ausente si no mandaste ninguno. */
  components?: {
      [clave: string]: unknown;
    }[];
  /** Código de idioma de la plantilla (`es`, `es_CO`, `en_US`). */
  language: string;
  /** Nombre de la plantilla HSM aprobada. */
  name: string;
};

export type WhatsappTemplateSummaryDto = {
  category?: string;
  /** Los bloques de la plantilla (encabezado, cuerpo, botones), tal como los define Meta. Es donde se leen los parámetros que hay que rellenar al enviar. */
  components?: {
      [clave: string]: unknown;
    }[];
  /** Id de la plantilla en Meta. Ausente en la rama de Meteor CRM. */
  id?: string;
  /** Código de idioma, tal como lo pide `send-template` (`es`, `es_CO`, `en_US`). */
  language: string;
  /** El nombre que pide `send-template`. */
  name: string;
  /** La categoría que tenía la plantilla antes de que Meta se la cambiara. Si aparece, la categoría actual la puso Meta, y con ella cambia el costo de cada envío. */
  previous_category?: string;
  /** Calificación de calidad que Meta le da a esta plantilla según cómo la reciben los destinatarios: `GREEN` (alta), `YELLOW` (media), `RED` (baja; Meta puede pausarla) o `UNKNOWN` (aún sin datos, típico de una plantilla nueva). Ausente si Meta no la reporta y en canales Meteor CRM. No es la calidad del número: esa sale en la configuración del canal (`quality_rating`). */
  quality_score?: string;
  /** Por qué Meta rechazó la plantilla (por ejemplo `INVALID_FORMAT`, `TAG_CONTENT_MISMATCH`, `PROMOTIONAL`). Solo aparece en las rechazadas. */
  rejected_reason?: string;
  /** Estado en Meta. Solo `APPROVED` se puede enviar; por defecto la lista trae únicamente esas (`?status=all` incluye las que están en revisión). */
  status: string;
  /** Alias con el que se nombró esa cuenta en el panel. */
  waba_alias?: string | null;
  /** Cuenta de WhatsApp (WABA) de la que salió. Solo en canales WhatsApp. */
  waba_id?: string;
};

export type WorkspaceAccessLimitsDto = {
  contacts_max: number;
  contacts_used: number;
  members_max: number;
  members_used: number;
  mets_max: number;
  mets_used: number;
};

export type WorkspaceAccessResponseDto = {
  /** `true` = las escrituras están rechazándose. */
  blocked: boolean;
  current_period_end: string | null;
  /** `true` mientras la prueba ya venció y el workspace opera con el plan de aterrizaje (`fallback_plan_id`) pero el cron todavía no movió la fila. En esa ventana `plan_id`/`plan_slug`/`limits` ya son los del plan nuevo y `subscription_status` sigue diciendo `trial`: el plan efectivo manda. */
  landed_on_fallback?: boolean;
  limits: WorkspaceAccessLimitsDto;
  /** Explicación para mostrarle a una persona. */
  message: string | null;
  /** Ausente en workspaces cuyo estado de sobrecupo todavía no se calculó. */
  over_limit?: WorkspaceOverLimitDto;
  plan_id: number | null;
  plan_name: string | null;
  /** Precio mensual de lista del plan efectivo, en USD. Es el mismo plan al que corresponden `plan_id` y `plan_slug`. `null` sin suscripción, sin plan o si el precio no se pudo leer. */
  plan_price_monthly_usd: number | null;
  plan_slug: string | null;
  /** Qué lo bloquea. `null` cuando `blocked` es `false`. */
  reason: "trial_expired" | "plan_inactive" | "plan_deactivated" | "period_expired" | "contacts_limit" | "over_limit" | "suspended" | "provider_unpaid" | null;
  /** `warn` avisa sin bloquear; `block` ya está rechazando escrituras. */
  severity: "none" | "warn" | "block";
  subscription_status: string | null;
  trial_ends_at: string | null;
};

export type WorkspaceAddonWithDetailDto = {
  addon: AddonResponseDto;
  addon_id: number;
  canceled_at: string | null;
  created_at: string;
  expires_at: string | null;
  id: number;
  /** Cuándo se aplica `pending_quantity`. */
  pending_effective_at: string | null;
  /** Cantidad a la que baja al terminar el período ya pagado (`0` = se da de baja). Bajar y cancelar nunca aplican de inmediato. */
  pending_quantity: number | null;
  purchased_at: string;
  /** Cuántas unidades están activas hoy. */
  quantity: number;
  status: "active" | "canceled" | "expired";
  stripe_checkout_session_id: string | null;
  stripe_subscription_id: string | null;
  updated_at: string;
  workspace_id: number;
};

export type WorkspaceAssetCleanupResponseDto = {
  /** Cuántas huérfanas se borraron. `0` en la simulación. */
  deleted: number;
  /** Cuántas usadas se movieron a la carpeta dedicada. `0` en la simulación. */
  moved: number;
  /** Cuántas no las usa ninguna página. Son las candidatas a borrarse. */
  orphans: number;
  /** Cuántas provisionales se encontraron. */
  total: number;
  /** Cuántas siguen referenciadas por alguna página. Estas nunca se borran. */
  used: number;
};

export type WorkspaceAssetDeletedResponseDto = {
  deleted: boolean;
};

export type WorkspaceAssetFolderNodeDto = {
  children: WorkspaceAssetFolderNodeDto[];
  created_at: string;
  created_by: number | null;
  id: string;
  name: string;
  /** Carpeta padre. `null` = es una carpeta raíz. */
  parent_id: string | null;
  /** Orden entre hermanas, ascendente. */
  position: number;
  updated_at: string;
  workspace_id: number;
};

export type WorkspaceAssetFolderResponseDto = {
  created_at: string;
  created_by: number | null;
  id: string;
  name: string;
  /** Carpeta padre. `null` = es una carpeta raíz. */
  parent_id: string | null;
  /** Orden entre hermanas, ascendente. */
  position: number;
  updated_at: string;
  workspace_id: number;
};

export type WorkspaceAssetWithUrlDto = {
  created_at: string;
  /** Usuario que lo subió. `null` si lo generó una automatización. */
  created_by: number | null;
  /** Carpeta que lo contiene. `null` = está en la raíz de la Mediateca. */
  folder_id: string | null;
  /** UUID del asset. También es el nombre del archivo en Storage. */
  id: string;
  /** Datos extra del productor del asset. Forma libre. */
  metadata: {
    [clave: string]: unknown;
  };
  mime_type: string | null;
  /** Nombre visible, editable. No condiciona la ruta en Storage. */
  name: string;
  /** Peso del archivo en bytes. */
  size_bytes: number | null;
  /** De dónde salió: `upload` lo subió una persona, `item_upload` llegó como adjunto de un item, `generated` lo produjo un modelo y `flow_run` es la salida pesada de un nodo de flujo. */
  source: "upload" | "item_upload" | "generated" | "flow_run";
  /** **La fuente de verdad del archivo**: su ruta dentro del bucket. `url` se deriva de esto en cada respuesta, así que guarda el path, no la URL. */
  storage_path: string;
  updated_at: string;
  /** URL del **archivo original**, a tamaño completo. Los assets de la Mediateca se sirven desde un prefijo público, así que no caduca. Úsala tal cual solo para el visor a pantalla completa y para la descarga. Para pintarla en chico —una miniatura de grilla, un avatar, una fila de lista— pide la versión ya dimensionada por Storage (`/render/image/public/…?width=…&height=…`) con la medida real de la caja: un JPEG de 870 KB baja a ~15 KB a 400×400. Y si el asset es un video, no lo precargues en una grilla: no hay transformación que lo achique. */
  url: string;
  workspace_id: number;
};

export type WorkspaceBusinessDto = {
  /** Horario de atención (se edita en el panel). `null` si el negocio nunca lo configuró. */
  business_hours: BusinessHoursDto | null;
  /** El prompt del negocio: el texto que se inyecta en el system prompt de **cada** Met del workspace. Cadena vacía si no hay. */
  business_prompt: string;
  /** Largo actual de `business_prompt`, en caracteres. */
  business_prompt_chars: number;
  /** Tope de `business_prompt` sin contar la página `## Norte`, que tiene el suyo (1.200) donde el Norte está encendido. Un `PATCH` que pase cualquiera de los dos responde 400 y no guarda nada. */
  business_prompt_max: number;
  /** Descripción corta del negocio. `null` si nunca se escribió. */
  description: string | null;
  /** Logo del negocio. Se sube desde el panel; aquí es de solo lectura. */
  logo_url: string | null;
  /** Nombre del workspace. Se cambia desde el panel, no por esta ruta. */
  name: string;
  /** Zona horaria IANA del negocio, con la que se lee `business_hours`. `null` si nunca se configuró: en ese caso Met usa `America/Bogota`, y tu servicio debe hacer lo mismo para coincidir con él. */
  timezone: string | null;
};

export type WorkspaceChannelDto = {
  description: string;
  /** Identificador para las operaciones de canal (`/channels/{channelId}/…`). Es numérico cuando el workspace ya tiene fila de ese canal. Un canal que el workspace nunca tocó todavía no tiene fila, y ahí viaja el tipo (`whatsapp`) — que las rutas de canal también aceptan. */
  id: number | string;
  name: string;
  /** Tipo canónico del canal. Es lo estable: el `name` es texto para mostrar. */
  type: "meteor_crm" | "whatsapp" | "email" | "messenger" | "instagram";
  /** Id de la configuración del canal en este workspace. `null` = sin configurar. */
  ws_config_id: number | null;
  /** `true` = el canal está conectado y operando. */
  ws_is_active: boolean;
  /** El Met que atiende lo que entra por este canal. */
  ws_primary_agent_id: number | null;
  /** Mets de apoyo del canal. Vacío es lo normal. */
  ws_secondary_agent_ids: number[];
  /** Ruta del webhook de entrada de este canal. `null` si no se configuró. */
  ws_webhook_slug: string | null;
};

export type WorkspaceMemberDto = {
  email: string | null;
  /** `users.id`: el mismo id que traen `assigned_to_user_id`, `user_id` de eventos, etc. */
  id: number;
  /** `false` si la cuenta está desactivada: sigue apareciendo para poder resolver su id en el historial. */
  is_active: boolean;
  name: string | null;
  /** Rol base de la persona (`admin`, `editor`, `viewer`, `agent`…). */
  role: string | null;
};

export type WorkspaceMemberListPageDto = {
  data: WorkspaceMemberDto[];
  /** `true` si hay más filas después de esta página. */
  has_more: boolean;
  /** Cursor opaco para `starting_after`. `null` cuando `has_more` es `false`. */
  next_cursor: string | null;
};

export type WorkspaceOverLimitDto = {
  /** `downgrade` otorga días de gracia; `other` bloquea de inmediato. */
  cause: "downgrade" | "other" | null;
  contacts_near: boolean;
  contacts_over: boolean;
  /** Hasta cuándo hay margen antes de que se congelen las escrituras. */
  grace_until: string | null;
  /** `true` cuando el uso se acerca al techo, antes de pasarlo. */
  members_near: boolean;
  members_over: boolean;
  mets_over: boolean;
  /** `true` si alguna dimensión está por encima del límite. */
  over: boolean;
  /** Desde cuándo está en sobrecupo. */
  since: string | null;
};

export type WorkspacePauseDto = {
  /** La pausa del Met: no responde los mensajes que entran. `null`: está respondiendo. */
  agent: AgentPauseStateDto | null;
  object: "workspace_pause";
  /** La pausa de los envíos automáticos: no salen recordatorios, seguimientos, difusiones ni flujos programados. `null`: salen normalmente. */
  outbound: WorkspacePauseStateDto | null;
  /** La pausa que puso el Tech Partner de la cuenta: frena al Met y a los envíos. No se levanta desde aquí. */
  partner: PartnerPauseStateDto | null;
};

export type WorkspacePauseStateDto = {
  reason: string | null;
  /** Cuándo se puso. */
  set_at: string;
  /** `null`: no vence. */
  until: string | null;
};

export type WorkspaceSkillConfigDto = {
  /** Cuándo se activó. `null` si nunca se activó. */
  activated_at: string | null;
  /** Quién la activó. `null` si el usuario ya no existe o si nunca se activó. */
  activated_by: number | null;
  created_at: string;
  id: number;
  /** `true` si la habilidad está activada para el workspace. */
  is_active: boolean;
  /** ID de la habilidad a la que aplica esta configuración. */
  skill_id: string;
  updated_at: string;
  workspace_id: number;
};

export type WorkspaceSkillItemDto = {
  code: string;
  /** Colección `_skills` en la que vive. */
  collection_id: number;
  created_at: string;
  /** Configuración de la habilidad: nombre, descripción, prompt base y los MCP que trae. Es un JSON de forma libre — cada habilidad declara lo suyo. */
  data: {
    [clave: string]: unknown;
  };
  id: number;
  is_public: boolean;
  slug: string | null;
  /** Plantilla global de la que se copió esta habilidad. `null` si es original. */
  source_template_id: number | null;
  status: string;
  updated_at: string;
  /** `private` | `listed` | `public`. Las plantillas del catálogo son `public`. */
  visibility: string;
};

export type WorkspaceSkillsStatusResponseDto = {
  skills: WorkspaceSkillStatusDto[];
};

export type WorkspaceSkillStatusDto = {
  /** Cuántos Mets la tienen vinculada. `0` = copia huérfana. */
  linked_mets_count: number;
  mcp_handler: string | null;
  requires_credentials: boolean;
  skill_id: number;
  status: "active" | "pending_credentials" | "inactive";
};

export type WorkspaceSubscriptionDto = {
  billing_cycle: "monthly" | "yearly";
  /** Cuándo se pidió la cancelación. El servicio sigue hasta `current_period_end`. */
  canceled_at: string | null;
  created_at: string;
  /** Cuándo vence el período ya pagado. */
  current_period_end: string | null;
  current_period_start: string | null;
  /** Plan al que DEGRADA la suscripción cuando vence la prueba, en vez de quedar inactiva. `null` = comportamiento normal (se desactiva). Lo siembra el registro cuando el dueño comercial del referido tiene el beneficio que lo otorga. */
  fallback_plan_id?: number | null;
  id: number;
  /** Qué originó el último cambio de estado. */
  last_change_source: "admin" | "stripe" | "user" | "system" | null;
  last_changed_at: string | null;
  plan_id: number;
  /** Partner o miembro que refirió el workspace. */
  referred_by: number | null;
  /** `trial` y `active` operan con normalidad; `grace_period` es el margen tras un cobro fallido; `inactive` nunca llegó a pagar y `deactivated` pagó y se fue; `energy_depleted`, `suspended` y `contacts_limit` son bloqueos operativos. */
  status: "trial" | "active" | "grace_period" | "inactive" | "deactivated" | "energy_depleted" | "suspended" | "contacts_limit";
  /** Cliente de Stripe del workspace. Es un identificador, no un medio de pago. */
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  trial_ends_at: string | null;
  updated_at: string;
  workspace_id: number;
};

export type WorkspaceVariableDto = {
  created_at: string;
  /** Para qué sirve la variable. Lo ve quien la elige en el autocompletar. */
  description: string | null;
  /** Solo en las variables secretas: si tienen un valor guardado. Es lo único que se puede saber de él sin reemplazarlo. */
  has_value?: boolean;
  id: number;
  /** Marca de "esto es un secreto". Una variable secreta es de **solo escritura**: esta API la devuelve con `value: null` y `has_value`, no viaja en una plantilla exportada, no entra al prompt del Met y `POST /variables/resolve` deja su token sin resolver. Los flujos y las Funciones HTTP la siguen usando. */
  is_encrypted: boolean;
  /** Nombre sin el prefijo: se usa en las plantillas como `$workspace.<name>`. */
  name: string;
  /** Cómo se interpreta `value` al resolver la variable. */
  type: "text" | "number" | "boolean" | "date" | "datetime" | "json" | "prompt";
  updated_at: string;
  /** El valor, guardado como JSON. Su forma depende de `type`: un `text` es un string, un `json` puede ser cualquier objeto o arreglo. */
  value: string | number | boolean | {
      [clave: string]: unknown;
    } | unknown[] | null;
  /** Workspace dueño de la variable. */
  workspace_id: number;
};
