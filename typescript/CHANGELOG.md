# Changelog

Todas las novedades notables del SDK `@meteor.ia/sdk`. El formato sigue
[Keep a Changelog](https://keepachangelog.com/) y versionado semántico.

## Sin publicar

### Agregado

- **Cobro por ejecución para Tech Partners** (contrato 3.165.0): `met.partner.energy.executions()` lista cada
  ejecución cobrada en tus cuentas, al precio del usuario, con quién la pidió y de qué bolsa salió (tipo
  `PartnerExecutionCharge`). El evento `partner.account.execution_charged` trae la misma fila en tiempo real.
- **`met.studio`: estilos de autor, recetas para todas las cuentas y videos hechos fuera de Meteor** (contrato
  3.167.0). Estilos: `listStyles()`, `retrieveStyle(key)`, `createStyle(params)`, `updateStyle(key, params)` y
  `deleteStyle(key)` (scopes `agents:read` / `agents:write`); los archivos de un estilo van por la URL de tu
  Mediateca. Las recetas aceptan `visibility: 'all'` desde la cuenta propia de un partner activo, y recetas y
  estilos traen `withdrawn` y la lista `publishes`. `generateVoice(params)` graba la voz con el tiempo de cada
  palabra (scope `audio:generate`, **debita Energía**) e `importVideo(params)` deja un MP4 de tu Mediateca en
  «Mis videos» (scope `files:write`).
- **`met.broadcasts.list()` dice a cuántos les llegó**: cada difusión trae `delivered_count` (acuse de
  entregado o leído) y `undelivered_count` (flujo fallido o rechazo de Meta). Vienen en `null` mientras
  WhatsApp no confirmó nada; `null` no es 0. `sent_count` sigue contando flujos terminados.
- **Motivos de cierre** (contrato 3.163.0): `met.conversations.closingReasons()` y
  `met.conversations.setClosingReasons({ mode, reasons })` leen y configuran los motivos que el equipo elige al
  finalizar un chat. Un motivo que no viene queda archivado, nunca se borra. En Python: `closing_reasons()` y
  `set_closing_reasons(mode=, reasons=)`.
- **`met.webhooks.update()` acepta `contact_sync`** (contrato 3.162.0): el webhook busca o crea el contacto
  de cada evento, guarda los campos y responde su referencia. `null` lo quita. `Webhook` también lo tipa.
- **La cuenta del partner nace lista** (contrato 3.162.0): `met.workspaces.create()` acepta `case` y
  `connectors` (`[{ template, secret }]`), y la respuesta trae `setup` con cómo quedó cada uno.
  `met.workspaces.setPartnerConnectorSecret(workspaceId, template, { secret })` entrega o rota
  la credencial de tu conector en una cuenta que gestionas (scope nuevo `connectors:credentials:write`).
  En Python: `create(..., case=, connectors=)` y `set_partner_connector_secret()`. La credencial nunca se devuelve.
- **Configurar la agenda desde el SDK** (contrato 3.161.0). `met.agenda` suma `createResource()`,
  `updateResource()`, `createEventType()`, `updateEventType()`, `availability()`, `setAvailability()`,
  `overrides()`, `createOverride()`, `blocks()`, `createBlock()` y `deleteBlock()`. Con eso armas la agenda de
  punta a punta (quién atiende, qué servicios, en qué horario, feriados y bloqueos) sin entrar al panel. Leer
  pide `agenda:read`; escribir, `agenda:write`. Los servicios y recursos ahora traen `is_active`.
- **Historial de la configuración de un Met** (contrato 3.158.0): `met.agents.listConfigVersions()`,
  `retrieveConfigVersion()` y `restoreConfigVersion(agentId, versionId, { includePrompt })`. Restaurar deja el
  Met con exactamente esa configuración y una versión nueva; no borra nada. Además de `agents:write`, pide
  `skills:manage` si cambian habilidades o herramientas apagadas, y `functions:write` si cambian Funciones.
- **Historial de publicaciones de un flujo** (contrato 3.158.0): `met.flows.listVersions()`,
  `retrieveVersion()` y `restoreVersion(flowId, versionId, { force })`, que copia una publicación al borrador
  sin publicarla. Si el borrador tiene cambios sin publicar responde 409 `draft_has_unpublished_changes`;
  `force: true` los reemplaza.
- **`met.runs.cancel(id)`** (contrato 3.156.0): cancela un run en curso. El run pasa a `cancelled`, no
  empieza ninguna etapa nueva y, si lo abriste con `runs.stream()`, el stream recibe `run.cancelled` y
  termina. Lo que ya ejecutó se cobró y queda en su costo. Cancelar un run ya terminado no lanza: devuelve
  el run como quedó. `RunStatus` suma `'cancelled'`, `RunEventType` y `WebhookEventType` suman
  `'run.cancelled'`, y `RUN_TERMINAL_STATUSES` incluye `'cancelled'`, así que `runs.wait()` vuelve también
  con un run cancelado.
- **`runs.stream()` repetido con la misma `Idempotency-Key` ya no termina vacío.** Si ese run ya terminó,
  el API devuelve su resultado guardado y el stream emite un solo evento final (`run.completed`,
  `run.failed` o `run.cancelled`) con `replayed: true` y el run completo en `data`. Si todavía corre, el
  API responde 409 `idempotency_in_progress` con el `run_id`. `client.stream()` emite `{ event: 'json' }`
  cuando la respuesta es JSON y no SSE.
- **`partner.account.energy_low`** (contrato 3.152.0): el webhook de partner avisa cuando el saldo de
  Energía de una cuenta tuya cruza hacia abajo el umbral de aviso, y `partner.account.energy_depleted` sale
  ahora para todo partner con cuentas atribuidas, no solo con saldo global. `PartnerWebhookEventType` suma el
  evento nuevo.
- **`met.runs.capabilities()` trae `effective`** (contrato 3.150.0): lo que tu cuenta y tu llave pueden
  usar ahora, calculado en cada petición. Scopes, modo de prueba y su cupo diario de runs, `tool_allowlist`,
  presupuesto de Energía con lo gastado en el mes, si `none` y `cotizador` están disponibles en tu cuenta
  (`cotizador` necesita precios cargados), los niveles de los Mets y los límites por minuto, por día y por
  mes. También `capabilities_version`. Tipo nuevo: `RunEffectiveCapabilities`.
- **`RunAttachment.kind: 'document'` queda deprecado** (contrato 3.150.0). Con un PDF (`mime_type:
  'application/pdf'` o una URL `.pdf`) el servidor lo recibe como `pdf` y el Met lee el documento completo,
  lo que puede cambiar la Energía del run; con otro archivo, sigue como antes. Usa `pdf` o `file`.
- **`connectWhatsapp()` acepta `onCancelled`** (`@meteor.ia/sdk/browser`). Se llama cuando el comercio
  cierra la ventana de Meta sin terminar. No es un resultado: la ventana de conexión sigue abierta, la
  sesión no se gastó y la promesa sigue pendiente, así que el comercio puede reintentar ahí mismo. Sirve
  para cambiar tu «Esperando…» por un aviso de que canceló. El aviso llega con otro `type`
  (`meteor.whatsapp.connect.progress`, exportado como `WHATSAPP_CONNECT_PROGRESS_MESSAGE_TYPE`): las
  versiones anteriores del SDK lo ignoran y siguen esperando el resultado.
- **`met.broadcasts.create({ name, template })`** (contrato 3.145.0): una difusión a un segmento puede enviar
  una plantilla aprobada sin que armes el flujo. `template` lleva `line_id`, `template_name`,
  `template_language` y un valor por cada variable (`{ campo: '$name' }` o `{ fijo: 'texto' }`); Meteor crea
  y publica el flujo de dos pasos y lo deja en `flow_id`. Va `flow_id` o `template`, así que `flow_id` pasa a
  ser opcional en `CreateBroadcastParams`. También en `met.broadcasts.update()`. Tipos nuevos:
  `BroadcastTemplate` y `BroadcastTemplateVariable`.

### Corregido

- **Un `POST` sin llave no se reintenta salvo ante un `429`.** Antes, si vencía el timeout, se cortaba la
  red o volvía un 5xx, el cliente lo reintentaba hasta dos veces, y el servidor podía haber ejecutado cada
  intento (rotar un secreto, mandar una prueba, reenviar una entrega). Ahora un `POST` sin
  `Idempotency-Key` solo se reintenta ante un `429`, que garantiza que no se procesó. Las operaciones sin
  llave que dejan el mismo estado si se repiten (`skills.activate`, `skills.deactivate`,
  `skills.linkToAgent`, `functions.link`, `agents.linkSkill`, `contacts.markRead`,
  `contacts.pauseAutopilot`) conservan el reintento ante 5xx y red. Los demás `POST` llevan la llave
  automática de siempre, la misma en cada intento, y el servidor reconoce el reintento: devuelve la
  respuesta guardada o `409 idempotency_in_progress` mientras el primero sigue corriendo.
- **`met.runs.create()` espera hasta 15 min** (`RUN_CREATE_TIMEOUT_MS`), no los 60 s por defecto del
  cliente: un trabajo largo ya no se da por perdido mientras el Met sigue corriendo. Se respeta un
  timeout explícito: el orden es `create(params, { timeout })`, después el `timeout` que pasaste al
  construir el cliente (`new Met(key, { timeout })`) y, solo si no pasaste ninguno, los 15 min.

## 0.19.0 — 2026-11-25

> Era «0.18.1 pendiente»: sale como 0.19.0 porque trae funciones nuevas y `PartnerTicketStatus` deja de incluir `'closed'` (cambio de tipos). Quien fijó `^0.18.0` no la recibe sola.

### Cambiado

- **`PartnerTicketStatus` ya no incluye `'closed'`** (contrato 3.140.1). El servidor no lo
  aceptaba desde que `resolved` pasó a ser el estado final; si tu código comparaba contra
  `'closed'`, compáralo contra `'resolved'`.

### Agregado

- `met.channels.whatsapp.messageStatus(channelId, waMessageId)` (contrato 3.141.0, scope `channels:read`): si un
  mensaje llegó (`status`, y `error_code`/`error` si falló). `sendTemplate()` y los demás envíos responden `409
  contact_without_whatsapp` o `409 recipient_is_own_line` cuando el contacto no tiene a dónde recibir por WhatsApp,
  y `WhatsAppSendResult` tipa `warnings`.
- **Mets que reconoce tu código y sus reglas de traspaso** (contrato 3.125.0):
  - `external_key` en `met.agents.create()`/`update()`, único por workspace (409 si otro Met lo
    tiene), y `met.agents.list({ external_key })` para encontrar ese Met.
  - `tool_rules` en `update()`, con los `bloqueos` y `traspasos` que el Met aplica en código, por
    ejemplo pasar a una persona cuando su respuesta contiene una frase.
  - `met.agents.handoffRules(agentId)` y `met.agents.setHandoffRules(agentId, rules)`
    (`GET`/`PUT /workspaces/{ws}/agents/{id}/handoff-rules`): las reglas que el Met cita al
    traspasar.
  - `Agent` trae `external_key` y `tool_rules`.
  - `UpdateWebhookParams` y `Webhook` tipan `binding_target`, `dedupe_events` y
    `connected_flow`, que la API ya aceptaba y devolvía.

- `met.conversations.importQuickReplies()` (contrato 3.126.0, scope `conversations:write`): crea o actualiza
  atajos en lote, emparejados por `shortcut` sin mayúsculas. Nunca borra; con `dry_run: true` solo devuelve el plan.
- `met.partner.energy` (contrato 3.122.0, scope `partner:billing:manage`): el saldo global de un Tech Partner de Case o
  de Distribución. `balance()`, `recharge()`, `assign()` (por `workspace_id` o `external_ref`; `402` sin saldo y sin
  `recargar_faltante`, no cobra), `return()`, `movements()`, `accounts.list()` / `.get()` / `.update()` y `settings()`.
- `met.workspaces.create()` acepta `external_ref` (opcional) y lo devuelve.
- `met.partner.webhookEndpoints` (contrato 3.123.0, scope `partner:webhooks:manage`): los avisos del saldo global y de
  las cuentas de un Tech Partner por webhook (`partner.balance.low|recharged|recharge_failed`,
  `partner.account.energy_assigned|energy_returned|energy_depleted`). `eventTypes()`, `list()`, `create()` (devuelve el
  `secret` una sola vez), `update()`, `del()`, `deliveries()` y `constructEvent()` para verificar la firma HMAC.
- `met.business.retrieve()` trae el horario y la zona horaria del negocio (contrato 3.124.0,
  scope `business:read`): `timezone` (IANA, o `null`) y `business_hours` (`enabled`, `days` con las
  franjas `["HH:MM", "HH:MM"]` por día `"0"`–`"6"`, `holidays_as_weekend`, `announce_closed`,
  `out_of_hours_handoff_message`; o `null`). Se siguen editando desde el panel.

- **Orden de la lista de contactos y de la bandeja incrustable** (contrato 3.127.0):
  `GET /contacts` acepta `order` = `last_message_asc` o `last_inbound_desc` (y responde
  `order_applied`), y `met.workspaces.inboxSession()` acepta `hide: ['sort']` para
  ocultar «Filtros» en la bandeja.

### Cambiado

- `met.workspaces.create()`: `owner_phone` pasa a ser opcional (contrato 3.118.0). Si ya lo tiene otro usuario
  de Meteor, la llamada responde `409 PHONE_TAKEN`.

## 0.18.0 — 2026-11-19

Tipos generados al día con el contrato 3.116.0 (0.17.0 salió con el 3.59.0).

### Agregado

- **Correr rutinas** (contrato 3.115.0, scope `routines:run`): `met.routines.start(routineId, { group_id })`,
  `.retrieveRun(runId)`, `.choosePath(runId, { step, path, text, format })`, `.pickVariants(runId, { step, variants })`
  y `.cancelRun(runId)`. Elegir un camino que hace un Met consume Energía. Aprobar y publicar siguen en Met.
- **Plan y saldo del partner** (contrato 3.111.0): `met.workspaces.changePlan(id, { plan_slug })` (`PUT
  /workspaces/{id}/subscription`, scope `workspaces:provision`, se habilita por acuerdo) y
  `met.workspaces.partnerBalance()` (`GET /partner/balance`, scope `partner:billing:manage`, solo lectura).
  `recharge()` responde `EnergyCharge | RechargeCheckout`, acepta `off_session` y una `idempotencyKey`.
- **`met.studio`: recetas de autor y proyectos de Meteor Studio** (contrato 3.106.0). Recetas de video a tu
  nombre, armadas sobre una de Meteor (`base`), que Clip sigue cuando se le pide «un video con la receta X»:
  `listRecipes()`, `retrieveRecipe(key)`, `createRecipe(params)`, `updateRecipe(key, params)` y
  `deleteRecipe(key)` (scopes `agents:read` / `agents:write`). Desde la cuenta propia de un partner quedan para
  toda su comunidad. Y la biblioteca de proyectos que hace Clip: `listProjects()` y
  `listProjectVersions(projectId)` (scope `files:read`). Ninguna consume Energía.
- Dos eventos nuevos en `enabled_events` y en `WebhookEventType` (contrato 3.105.0, scope
  `tasks:read`): `task.created` y `task.updated`. Traen la tarea con los campos de
  `met.tasks.retrieve()` (sin pasos ni bloques); `task.updated` suma `previous_attributes`.
- **`met.sites.updateFiles(siteId, params)`**, **`listFiles(siteId, { deployId? })`** y
  **`getFile(siteId, path, { deployId? })`** (contrato 3.104.0, scopes `sites:write` / `sites:read`):
  publicar una versión de un sitio estático cambiando solo algunos archivos, sin volver a subir
  los demás; la versión base queda para volver atrás.
- **Historial del prompt de un Met** (contrato 3.103.0): `met.agents.listPromptVersions(agentId, { limit })`,
  `met.agents.retrievePromptVersion(agentId, versionId)` y `met.agents.restorePromptVersion(agentId, versionId)`.
  Cada cambio de `instructions` guarda la versión que se reemplaza; restaurar guarda a su vez la actual
  (`source: 'restore'`), así que no se pierde nada. Scopes `agents:read` / `agents:write`.
- **`met.contacts.extractionCatalog()`** (contrato 2.47.0, scope `contacts:read`): el
  catálogo de `GET /contacts/extraction-catalog` —qué campos puede llenar `extract()` en tu
  workspace, cuáles están activos y el tope por extracción—. El endpoint ya era público; era
  la única operación de contactos sin método en el SDK.
- **`connectWhatsapp()` en `@meteor.ia/sdk/browser`** (subpath nuevo, sin cambio de contrato):
  el lado del navegador de `met.workspaces.whatsappConnectSession()`. Abre el `connect_url` en
  una ventana emergente y resuelve con `{ line_id, phone_number, connection_type, session_id }`
  (`line_id` es `null` si Meta no devolvió el id) cuando la página de Meteor avisa por
  `postMessage` (`meteor.whatsapp.connect`); solo acepta el mensaje del origen de Meteor, de la
  ventana que abrió y con el `session_id` de la sesión. Acepta la sesión o una promesa/función
  que la devuelva (abre la ventana en blanco dentro del clic y navega cuando llega). Rechaza
  con `MetWhatsappConnectError` (`code`: `popup_blocked`, `popup_closed`, `session_expired`,
  `session_used`, `timeout`, `connection_failed`, `invalid_session`, `not_in_browser`);
  `timeoutMs` (15 min por defecto) y `meteorOrigin` son opcionales. Importar el SDK desde Node
  no cambia.
- **`met.contacts.followups(contactId, { status?, limit?, starting_after? })`** (contrato
  3.99.0, scope `conversations:read`): los seguimientos automáticos del contacto; sin `status`,
  los pendientes, y con `status: 'all'`, también el historial.
- **`met.contacts.cancelFollowup(contactId, followupId)`** (contrato 3.102.0, scope
  `conversations:write`): cancela un seguimiento pendiente (solo ese paso); si ya no estaba
  pendiente responde 409 `followup_not_pending`.
- **`met.contacts.reportImportRejections(body)`** (`POST /contacts/import-rejections`, contrato
  3.59.0, scope `contacts:write`): reporta entradas retenidas de una importación sin importar
  fichas ni enviar mensajes.
- **`met.assets.extractedText(url, { offset?, max_chars? })`** (contrato 3.99.0, scope
  `files:read`): el texto que Met ya sacó de un archivo o de un adjunto —markdown de un PDF o
  documento, o la transcripción de un audio—, por tramos con `has_more` y `next_offset`. No
  consume Energía.
- **`met.channels.whatsapp.alerts(channelId, { days?, limit?, starting_after? })`** y
  **`met.channels.whatsapp.lineHealth(channelId, lineId)`** (contrato 3.99.0, scope
  `channels:read`): los avisos de Meta sobre el canal, en español, y si una línea puede enviar
  (`can_send_message`), su calidad y su límite, preguntado a Meta en el momento.
- **`met.business.brandKit()`** (contrato 3.99.0, scope `business:read`) y
  **`met.business.updateBrandKit(params)`** (contrato 3.102.0, scope `business:write`): leer y
  editar el kit de marca que siguen Diseño, Feed y Clip; lo que no mandas se conserva y una
  lista reemplaza la guardada.
- **`met.business.checkDeliveryCoverage(params)`** (contrato 3.100.0, scope `delivery:read`):
  si el negocio entrega en un barrio, con `delivery_fee` y `minimum_order` de la zona.
- **`met.support`** (contrato 3.100.0, scopes `support:read` y `support:write`): `reasons()`,
  `list()`, `iterate()`, `retrieve(ticketId)`, `create(params)` y `reply(ticketId, { body })`
  para los tickets de soporte con el equipo de Meteor. Una key de test o de partner no abre ni
  responde.
- **`met.pause`** (contrato 3.100.0, scope `pause:manage`): `retrieve()`, `set(kind, { until?,
  met_ids? })` y `clear(kind)` pausan toda la cuenta —el Met (`agent`) o los envíos automáticos
  (`outbound`)—. Lo escrito a mano nunca se frena.
- **`met.audio.generate({ met_id, text })`** (contrato 3.100.0, scope `audio:generate`): una
  nota de voz con la voz de un Met; devuelve la URL del audio y **debita Energía**.
- **Difusión a una base subida** (contrato 3.97.0, scope `channels:send`):
  `met.broadcasts.previewLista(base)` dice cuántas filas salen y cuáles se descartan sin enviar
  nada, y `met.broadcasts.createLista(params)` crea la difusión sin crear contactos.
- **`met.videos`** (contrato 3.69.0, scope `images:generate`): `templates()`,
  `createRender(params)`, `retrieveRender(renderId)` y `waitForRender(renderId)`, con
  `VIDEO_RENDER_TERMINAL_STATUSES`, para los videos de plantilla con la marca del negocio.
  Consume Energía por segundo entregado.
- **`met.groups.messages(groupId, { thread_id? })`** (scope `groups:read`) y
  **`met.groups.sendMessage(groupId, body)`** (scope nuevo `groups:write`), contrato 3.67.0,
  con los tipos `GroupMessage` y `GroupMessageListParams`: leer un grupo y escribir en él como
  la persona de la key; un Met responde solo si lo mencionas.
- **`met.sites.getText(site, { path?, role? })`** (scope `pages:read`) y
  **`met.sites.updateText(site, params)`** (scope `pages:write`), contrato 3.73.0: el texto de
  una página de bloques, sin tocar el diseño ni publicar.
- **`met.sites.listBlocks({ q?, limit? })`** (scope `pages:read`) y **`met.sites.copy(site, {
  name })`** (scope `pages:write`), contrato 3.76.0: buscar sitios de bloques y copiarlos como
  borrador nuevo.
- **`met.workspaces.inboxSession(workspaceId, params)`** y
  **`met.workspaces.revokeInboxSession(workspaceId, sessionId)`** (contrato 3.62.0, scope
  `inbox:embed`, solo Tech Partners): la bandeja de WhatsApp del comercio dentro de tu
  producto, con `style` (3.79.0), `time_zone` (3.78.0) y `hide` (`search`, `ai_controls`,
  `attachments`, `new_chat`).
- **`met.workspaces.whatsappDisconnect(workspaceId, { waba_id? })`** (contrato 3.68.0, scope
  `channels:manage`, solo Tech Partners): desconecta el WhatsApp de un comercio; devuelve
  `WhatsappDisconnection`.
- **`met.workspaces.whatsappBusinessProfile(workspaceId, lineId)`** (scope `channels:read`) y
  **`met.workspaces.updateWhatsappBusinessProfile(workspaceId, lineId, params)`** (scope
  `channels:manage`), contrato 3.71.0 para keys de partner y 3.72.0 para la key del propio
  workspace: el perfil de negocio de una línea de WhatsApp. El nombre visible no se cambia por
  la API.
- **`met.workspaces.accountsHealth({ limit?, starting_after? })`** (scope
  `partner:clients:read`, solo Tech Partners) y **`met.workspaces.health(workspaceId)`** (scope
  `channels:read`), contrato 3.84.0: la salud de las cuentas y sus canales.
- **`met.workspaces.pauseAccount(workspaceId, { reason? })`** y
  **`resumeAccount(workspaceId)`** (scope `partner:clients:pause`) y
  **`accountPause(workspaceId)`** (scope `partner:clients:read`), contrato 3.86.0, solo Tech
  Partners: pausar los Mets de una cuenta que operas. No significa cero Energía.
- **`met.workspaces.requestClosure(workspaceId, { authorization_confirmed: true,
  authorization_ref? })`**, **`getClosure(workspaceId)`** y **`revertClosure(workspaceId)`**
  (contrato 3.91.0, scope nuevo `workspaces:close`, solo keys de partner), con el tipo
  `AccountClosure`: la baja de una cuenta, reversible durante 30 días.
- **`met.workspaces.addons(workspaceId)`** y **`met.workspaces.setAddon(workspaceId, slug,
  quantity)`** (contrato 3.96.0, scope `workspaces:provision`): los complementos de una cuenta
  que aprovisionaste, como las líneas de WhatsApp de un Tech Partner.
- **«Escribiendo…» por Met** (contrato 3.97.0): `agents.create()` y `agents.update()` aceptan
  `whatsapp_typing` (`'heredar' | 'si' | 'no'`, tipo `AgentWhatsappTyping`), y `Agent` lo
  devuelve.
- Cuatro eventos nuevos en `WebhookEventType`: `channel.line.connected` y `channel.line.failed`
  (contrato 3.61.0), y `channel.disconnected` y `channel.health_updated` (contrato 3.68.0).
- **Ejemplo `examples/meteor-adentro/`** (sin cambio de contrato): la app de referencia de la
  guía «Meteor adentro» para Tech Partners. Crea la cuenta del comercio, conecta su WhatsApp
  con `connectWhatsapp()`, verifica `channel.line.connected` / `channel.line.failed` con
  `constructEvent()` y monta la bandeja incrustada. Credenciales solo por variables de entorno.

### Cambiado

- Solo tipos, sin método nuevo: `conversations.quickReplies()` y sus escrituras traen
  `attachments` (contrato 3.92.0); `billing.access()` trae `plan_price_monthly_usd` (3.66.0);
  en `broadcasts.recipients()` e `iterateRecipients()`, `contact_id` es `null` en una difusión
  a base subida hasta que la persona contesta (3.97.0); `aiFields.retrieveRun()` puede terminar
  con `stop_reason: 'account_closing'` y `contacts.enrich()` con `motivo` `cuenta_pausada` o
  `cuenta_en_baja`; `customConnectors.create()` acepta las plantillas `buzzy` (3.87.0) y
  `aveonline` (3.96.0); las vistas de `collections` traen `visibilidad` (`equipo` | `personal`)
  y `estado_hoja` (3.112.0).

### Corregido

- `WhatsAppTemplateParams.purpose` ya no dice que el código de verificación (OTP) es solo de un
  cliente: está disponible para todas las cuentas, con una plantilla APPROVED de categoría
  AUTHENTICATION, y enlaza la guía.

## 0.17.0 — 2026-10-23


### Agregado

- **`met.sites`** (contrato 3.42.0, scopes `sites:write` y `sites:read`): publica un sitio
  ya construido —HTML, CSS, JS e imágenes— en `https://<slug>.metsite.co`.
  - `sites.createStatic({ name, slug })` (`POST /sites/static`): crea el sitio sin
    publicar; un `slug` tomado responde 409.
  - `sites.deployZip(siteId, source, { activate?, filename? })`
    (`POST /sites/{siteId}/deploys`): sube una versión desde un zip (máx. 50 MB).
  - `sites.deployFiles(siteId, { files, activate? })`
    (`POST /sites/{siteId}/deploys/files`): sube una versión desde archivos en `utf8` o
    `base64`; el cuerpo tiene un tope de 10 MB.
  - `sites.listDeploys(siteId, { limit? })` (`GET /sites/{siteId}/deploys`): las versiones,
    con `is_active` en la que está en línea.
  - `sites.activate(siteId, deployId)` (`POST /sites/{siteId}/deploys/{deployId}/activate`):
    pone en línea una versión ya subida, para publicar una que subiste con
    `activate: false` o para volver atrás.
  - `sites.list({ limit?, starting_after? })` y `sites.iterate()` (`GET /sites/static`,
    contrato 3.56.0): los sitios estáticos del workspace con su `slug`, su URL y la versión
    en línea, en la forma estándar `{ data, has_more, next_cursor }`. Es lo que usa
    `met sites deploy --site <slug>` para llegar al `site_id`.
- **`met.customConnectors`** (contrato 3.56.0, scopes `integrations:read` e
  `integrations:manage`): los conectores propios —el servidor MCP del negocio, por su URL—,
  los mismos de la pantalla de Conexiones. `list()`, `templates()`, `retrieve(id)`,
  `create({ url, auth_mode, secret, … } | { template, … })`, `test(id)`,
  `setDisabledActions(id, disabled)`, `updateCredentials(id, { auth_mode, secret })` y
  `delete(id)`. La credencial se escribe y nunca se devuelve; un conector `oauth` se crea
  por API y se autoriza en Met.
- **`met.agenda`** (contrato 3.45.0): `eventTypes()`, `resources()` y `slots()` para ver qué
  se puede agendar y los huecos libres; `met.agenda.bookings.list/iterate/retrieve` para
  leer las citas, y `create/reschedule/cancel` para agendarlas, moverlas y cancelarlas
  (scopes `agenda:read` / `agenda:write`; `agenda:write` no corre con una key de test).
  `bookings.create` manda `Idempotency-Key` sola si no la pasas: un reintento de red no
  duplica la cita.
- **`met.approvals`** (contrato 3.46.0, scope `approvals:read`): las acciones que un Met
  dejó esperando la aprobación de una persona —publicar, cobrar, facturar, gastar pauta—.
  `approvals.list({ status, run_id, conversation_id, since, until, limit, starting_after })`,
  `approvals.iterate(...)` y `approvals.retrieve(id)`. **Solo lectura**: aprobar o rechazar se
  hace en Met, nunca con una key.
- Los tipos del Run declaran `awaiting_approval` y `approvals` (`approval_id`, `action`,
  `status`, `requested_at`): un Run que quedó esperando ahora lo dice.
- Dos eventos nuevos en `enabled_events`: `approval.requested` y `approval.decided`.
- **`met.routines.list()` y `retrieve(id)`** (contrato 3.53.0, scope `routines:read`): las
  rutinas disponibles en el negocio, con sus pasos y los caminos de cada paso (`done_by`:
  `met`, `person` o `automatic`). Los ids son `string`: la lista crece. **Solo lectura.**
- **`met.groups.list()`, `iterate()` y `retrieve(id)`** (contrato 3.53.0, scope `groups:read`):
  los grupos de personas y Mets de la persona, con `members.people` y `members.mets` por
  separado. **Solo lectura.**
- `Task` declara `origin` (`type`, `routine`, `group_id`, `conversation_id`): de dónde nació
  la tarea; `null` si no lo guarda.
- **`met.webWidget.retrieve()` y `update()`** (contrato 3.47.0): la apariencia, la bienvenida,
  el Met que responde y los dominios del widget de chat web (scopes `channels:read` /
  `channels:write`). No trae el token del snippet.
- **`met.leadAds.listForms/iterateForms/retrieveForm`**: los formularios de Meta (Lead Ads)
  conectados, con sus preguntas (scope `contacts:read`). Los leads llegan por el evento
  saliente nuevo `lead.received`.
- **`met.aiFields.generate()`** llena una celda de un Campo IA; `createRun()` llena hasta 100
  filas en segundo plano y `retrieveRun()`/`waitForRun()` siguen la corrida (scope nuevo
  `items:generate`; consume Energía por celda y no corre con una key de test). Los dos
  POST mandan `Idempotency-Key` sola: un reintento de red no cobra dos veces.
- **`met.channels.status()`**: si WhatsApp, Instagram, Messenger y correo están conectados,
  con qué cuenta y su salud (scope `channels:read`).
- Tres eventos nuevos en `enabled_events` y en `WebhookEventType` (contrato 3.52.0, scope
  `agenda:read`): `booking.created`, `booking.updated` y `booking.cancelled`.
- `conversions.reportWeb()` declara `gclid`, `gbraid` y `wbraid`, los identificadores de clic
  de Google Ads que el contrato ya recibía.
- **Listas dependientes** en los campos personalizados de contacto (contrato 3.40.0):
  `variables.createFieldDefinition()` y `variables.updateFieldDefinition()` aceptan
  `parent_field_key` y `option_parents`, y `ContactFieldDefinition` los declara.
- Tipos generados al día con el contrato 3.55.0 (507 schemas), entre ellos `motivo` y
  `resumen` en la respuesta de enriquecer un contacto.
- **Cuánto costó cada llamada** (contrato 3.59.0): `billing.executions()` filtra por
  `met_id`, `line_id` (línea de WhatsApp) y `run_id` (`ExecutionsQuery`), y cada ejecución
  dice de qué Run, canal y línea vino. `billing.consumption({ by })` agrupa también por
  `line` (`ConsumptionBy`).

### Cambiado (contrato 3.55.0)

- `GeneratedImage.model` y `GeneratedVideo.model` (`met.images.generate/edit/video`) son
  ahora el **nivel** con que se generó: `'agil' | 'brillante' | 'genio' | null`. Antes
  eran el identificador técnico del modelo del proveedor.
- `met.agenda.bookings.reschedule()` documenta sus errores: 404 `booking_not_found` /
  `resource_not_found`, 409 `booking_not_confirmed` (antes 400) / `slot_unavailable`, y 400
  `slot_in_past` / `outside_business_hours`.

### Deprecado (contrato 3.55.0, se retira el 2027-04-22)

- `met.automations.list({ taskId })`, `Automation.task_id` y `CreateAutomationParams.task_id`:
  una automatización ya no dispara tareas. El servidor acepta y ignora `task_id`, y el
  filtro devuelve una lista vacía. `action_kind` se tipa como `'flow' | 'ai_field'`.

## 0.16.0 — 2026-10-16

Incluye la modalidad OTP de 0.15.0, que no llegó a publicarse, y añade atención
independiente por línea, con habilitación controlada por cuenta.

- `contacts.retrieve` y `contacts.update` admiten el contexto `line_id`.
- Los tipos de respuesta declaran `conversation_line_id` y `line_attention_enabled`.
- Los envíos de respuesta, reacción, ubicación, contacto, botones y lista admiten
  `sender_line_id`; el servidor valida la línea y no elige otra como respaldo.
- No modifica el piloto global ni las reglas OTP. La habilitación depende del
  servidor; actualizar el SDK no activa SAC ni envía mensajes.

Actualizar el repositorio no equivale a publicar en npm. Verificar el registro
antes de instalar esta versión; las aplicaciones con `^0.15.x` deben elegirla.

## 0.15.0 — no publicada; incluida en 0.16.0

Conserva las novedades de 0.14.1 documentadas abajo y añade la modalidad OTP.
Actualizar la versión en el repositorio no equivale a publicarla. Los proyectos
que fijan `^0.13.x` o `^0.14.x` deben elegir explícitamente `^0.15.0` cuando esté publicada.

- `channels.whatsapp.sendTemplate` admite `purpose: 'authentication'`.
  Excepción OTP validada en servidor y habilitada solo en las cuentas que la tienen activa.
  No habilita ignorar el piloto para plantillas comerciales ni contactos bloqueados.

## 0.14.1 — 2026-10-09

> La 0.14.0 no llegó a publicarse: esta versión la reemplaza e incluye todo lo de abajo.

### Agregado

- **`runs.wait(id, { timeoutMs?, intervalMs?, maxIntervalMs?, signal? })`**: espera
  a que un run llegue a `completed` o `failed` y lo devuelve. Consulta
  `GET /runs/{id}` con una pausa que arranca en 1 s y crece hasta 10 s.
- **`flows.waitRun(runId, { timeoutMs?, intervalMs?, maxIntervalMs?, signal?, workspaceId? })`**:
  lo mismo para una ejecución lanzada con `flows.run()`. Termina en `success`,
  `failed` o `cancelled` y devuelve el detalle de `findRun()`; `waiting` (un nodo
  interactivo esperando al contacto) no es terminal.
- Los dos esperan lo que pida `Retry-After` cuando reciben un 429 por minuto, y
  lanzan el 429 de cupo agotado (`isQuota`) sin esperar. Al pasar `timeoutMs`
  (default 5 min) lanzan **`MetWaitTimeoutError`** (`code: 'wait_timeout'`, con
  `runId` y `lastStatus`); la ejecución sigue en el servidor. `signal` cancela la
  espera.
- `findRun()` y `runs.retrieve()` aceptan `signal`.
- Constantes exportadas: `RUN_TERMINAL_STATUSES`, `FLOW_RUN_TERMINAL_STATUSES`,
  `DEFAULT_WAIT_TIMEOUT_MS`.
- `timeoutMs` es un tope duro: cada consulta de la espera usa como timeout lo que
  queda y no pasa por los reintentos del cliente; un 5xx o un error de red se
  vuelve a consultar en la siguiente vuelta, dentro del tope.
- `client.request()` acepta `timeout` y `maxRetries` por request; pisan los del
  cliente solo para esa llamada.

### Corregido

- Si abortas la `signal` de un request mientras está en curso, el SDK lanza el
  `reason` de tu señal de inmediato; antes lo trataba como error de red, lo
  reintentaba y terminaba lanzando un `AbortError`.
- Un request con `signal` ya no deja un listener colgado en tu señal: en una
  espera larga eso terminaba en `MaxListenersExceededWarning`.

Por qué: en octubre, 847 de los 1.519 rechazos 429 de la API vinieron de una sola
integración consultando `GET /flow-runs/{id}` en bucle hasta que la ejecución
terminara. Si no necesitas el resultado en el momento, el webhook `run.completed` /
`run.failed` (runs) o `automation.run.failed` (flujos) evita sondear.

## 0.13.2 — 2026-10-09

La 0.13.1 no llegó a publicarse: todo lo suyo sale en esta.

### Agregado

Lo de la tercera entrega del reporte de brechas (contrato 3.34.0). Los scopes
`channels:write` y `members:read` son nuevos: ninguna key los tiene hasta que se
los agregues.

- **`channels.whatsapp.updateLine(channelId, lineId, { alias?, flow_id? })`**
  (`PATCH /channels/{channelId}/whatsapp/lines/{lineId}`, scope `channels:write`):
  cambia el alias y el flujo de entrada de una línea. `flow_id: null` la deja
  heredando el de su cuenta o el del canal; la respuesta trae
  `effective_flow_id` y `effective_flow_source`.
- **`channels.updateTemplate(channelId, templateId, { components?, category?, waba_id? })`**
  (`PATCH /channels/{channelId}/templates/{templateId}`, scope `channels:manage`):
  edita una plantilla sin cambiarle el nombre. Vuelve a revisión de Meta
  (`template_status`); un cambio que Meta no permite responde
  `400 template_edit_rejected`.
- **`broadcasts.recipients(id, { limit?, starting_after? })`** y
  **`broadcasts.iterateRecipients(id)`** (`GET /workspaces/{workspaceId}/broadcasts/{id}/recipients`,
  scope `channels:read`): el resultado de cada destinatario (`outcome`, acuse de
  WhatsApp, error, id del mensaje), sin nombres ni teléfonos.
- **`met.team`** — `team.list({ limit?, starting_after? })` y `team.iterate()`
  (`GET /workspaces/{workspaceId}/team`, scope `members:read`): las personas del
  workspace con `id`, `name`, `email`, `role` e `is_active`, incluidas las
  desactivadas.
- **`events.list` acepta `contactId`, `since` y `until`** (ISO 8601 con zona;
  `since` inclusivo, `until` exclusivo).
- Tipos: `Broadcast.delivered_count`, `BroadcastPreviewCount.silenced_count` y
  los operadores de segmento `received_template` / `not_received_template`.

### Cambiado

- **`contacts.create` ya no devuelve en silencio a otra persona.** Devuelve
  `CreateContactResult`: el contacto más `created` (`false` si ya existía uno
  con esa identidad en el canal; se devuelve sin cambiarlo) y `matched_by`.
  Si esa identidad es de un contacto con otro teléfono responde 409
  `contact_identity_conflict`, y con varias coincidencias
  `contact_identity_ambiguous`. Con `name` y sin `first_name`, ahora se llena
  el primer nombre. El status sigue siendo 201 en los dos casos.
- **`flows.run` acepta `trigger_payload: { contact_id }`** para correr un
  flujo sobre un contacto; la forma `{ kind: 'contact', payload: {...} }` no
  cambia. Un contacto que no es de tu workspace responde 404
  `contact_not_found` sin crear la ejecución.

### Corregido

- **El tipo `Contact` no coincidía con la respuesta real.** Declaraba `name`,
  `phone`, `email`… en la raíz y siempre llegaban `undefined`: viven en
  `data` (`contacto.data.$phone`). Ahora `Contact.data` es `ContactData`, con los
  campos de sistema tipados (`$name`, `$first_name`, `$phone`, `$email`, `$tags`,
  `$subscribed`…) y los personalizados por su `field_key`.
- **`contacts.update(id, { first_name })` fallaba** con «first_name no es un campo
  válido… data debe ser un objeto»: la API solo acepta `{ data }`. Ahora
  `UpdateContactParams` acepta `data` y, por compatibilidad, `name`, `first_name`,
  `last_name`, `email` y `phone` en la raíz, que el SDK pasa a `data` con su `$`.
- El tipo de `channel_id` en `contacts.create` decía que el canal por defecto
  es Meteor CRM: es el primero de `GET /contacts/creatable-channels`
  (WhatsApp directo antes que Meteor CRM).

## 0.13.1 — 2026-10-08

La 0.13.0 no llegó a publicarse: todo lo suyo sale en esta.
La 0.12.1 no llegó a publicarse: todo lo suyo sale en esta.
La 0.12.0 no llegó a publicarse: todo lo suyo sale en esta.

### Agregado

- **Iteradores para las listas que crecen solas.** Estas listas se cortaban en
  silencio (100 tareas, 50 conversaciones, 200 notas, 50 facturas…) y ahora se recorren
  enteras. Cada iterador pide la forma nueva del endpoint con `paginate=true` y
  sigue `next_cursor` en `starting_after` hasta `has_more: false`:
  `tasks.iterate`, `tasks.iterateActivity`, `tasks.iterateLinkedItems`,
  `tasks.iterateWorkspaceActivity`, `tasks.comments.iterate`,
  `conversations.iterate`, `conversations.iterateMessages`,
  `broadcasts.iterate`, `contacts.iterateNotes`,
  `contacts.iterateSearchMessages`, `contacts.iterateDuplicates`,
  `items.comments.iterate`, `items.links.iterate`, `files.iterate`,
  `events.iterateItemActivity`, `reminders.iterate` y `billing.iterateInvoices`.
  Los métodos de siempre (`list()`, `notes()`, `activity()`…) no cambian de
  firma ni de retorno.

  ```ts
  for await (const tarea of met.tasks.iterate({ limit: 100 })) {
    console.log(tarea.id, tarea.status);
  }
  ```

- **`client.paginate()` usa `next_cursor` cuando la respuesta lo trae**, y si no,
  el `id` del último elemento, como hasta ahora (`/events`, `/runs`, `/contacts`).
  `client.paginateList(path, query)` es el atajo que agrega `paginate=true`.

- **`met.business`** (scopes `business:read` / `business:write`): los ajustes de
  «Mi negocio» del workspace. `retrieve()` devuelve nombre, descripción, logo y
  el prompt del negocio con su largo y su tope (`business_prompt_max`);
  `update({ description?, business_prompt? })` cambia uno o los dos y devuelve lo
  mismo que `retrieve()`. El prompt se **reemplaza** entero: léelo, edítalo y
  mándalo completo. Pasar del tope responde 400 y no guarda nada.

  ```ts
  const negocio = await met.business.retrieve();
  await met.business.update({
    business_prompt: `${negocio.business_prompt}\n\n## Domicilios\nSolo en Chapinero.`,
  });
  ```

- **`rechargeUrl` en el error de Energía.** Cuando el workspace se queda sin
  Energía, el `MetInvalidRequestError` con `code === 'energy_depleted'` trae en
  `rechargeUrl` la página del panel donde se recarga (Facturación). En los demás
  errores llega `undefined`.

  ```ts
  try {
    await met.runs.create({ input: 'hola' });
  } catch (e) {
    if (e instanceof MetInvalidRequestError && e.code === 'energy_depleted') {
      console.log('Recarga aquí:', e.rechargeUrl);
    }
  }
  ```

### Cambiado

- **`met.me.retrieve()` funciona con cualquier key**: `GET /me` pide ahora
  `identity:read`, un scope que toda key tiene sin marcarlo (antes `runs:read`).
- **Generar imágenes y video pide `images:generate`** en vez de
  `integrations:execute`. Las keys que ya tenían `integrations:execute` recibieron
  `images:generate`; una key nueva tiene que marcarlo.

### Deprecado

Dejan de responder el **2027-04-08** y quedan marcados con `@deprecated`:
`events.activity` (usa `events.changes`), `items.createOrphan` (usa `items.create`),
`items.patchField` (usa `items.patchMerge`), `contacts.deleteAll` (usa
`contacts.bulkDelete`), `skills.test` (usa `runs.create`), y sin reemplazo, porque
son el orden del menú del panel: `collections.pin`, `collections.reorderViews`,
`folders.reorder`, `folders.reorderCollectionsInFolder`,
`folders.reorderRootCollections` y `tasks.views.reorder`.

## 0.11.0 — 2026-10-07

### Agregado

- **`met.channels.getConfig(channelId)`** (scope `channels:read`): la
  configuración operativa de un canal, de solo lectura y sin credenciales —
  estado, flujo vinculado, enrutamiento, Mets asignados y cada línea (número de
  WhatsApp, Page, cuenta de Instagram o casilla de correo) con su alias, si está
  activa y qué flujo la atiende de verdad (`effective_flow_id`, con la
  precedencia línea → cuenta → canal). No crea ni repara nada, así que sirve
  para diagnosticar. Los flujos o Mets que ya no existen salen como
  `status: 'not_found'` o `found: false`.

  ```ts
  const cfg = await met.channels.getConfig(232);
  cfg.lines.map((l) => [l.display, l.effective_flow_id, l.effective_flow_source]);
  ```

## 0.10.0 — 2026-09-28

### Agregado

- Los reemplazos autoritativos de colecciones aceptan `keyFields` para usar una
  identidad compuesta estable, como cliente + producto, sin cambiar los códigos
  ni duplicar registros existentes.
- La vista previa devuelve `preview_token`; la confirmación exige reenviarlo para
  impedir que un archivo validado contra una colección anterior reemplace datos
  que cambiaron entretanto.
- Los reemplazos que archivan 30 % o más de los registros vigentes requieren la
  confirmación explícita `allowHighArchive`, además de conservar el modo seguro
  de vista previa antes de escribir.

## 0.9.1 — 2026-09-25

### Agregado

- **`met.webhooks.subscriptions.update(id, params)`**: cambia los eventos, la URL
  o la descripción de un endpoint **sin cambiar su secreto de firma**. Hasta ahora
  la única forma de sumar un evento era borrar el endpoint y crear otro, con un
  secreto nuevo que obligaba a redesplegar la verificación. `enabled_events`
  reemplaza la lista completa: para sumar uno, manda la actual más el nuevo.

  ```ts
  const [ep] = await met.webhooks.subscriptions.list();
  await met.webhooks.subscriptions.update(ep.id, {
    enabled_events: [...ep.enabled_events, 'contact.message.failed'],
  });
  ```

- El tipo `WebhookEventType` suma `contact.message.failed` (sale cuando un
  mensaje hacia un contacto no se entrega, con el código de error del proveedor).

## 0.9.0 — 2026-09-25

### Cambiado

- **Los 429 de cupo agotado ya no se reintentan.** Hasta ahora el cliente
  reintentaba cualquier 429 (dos veces, esperando hasta 60 s cada vez). Con
  `daily_request_limit_exceeded` (tope diario de peticiones del workspace, con
  `Retry-After` hasta las 00:00 UTC), `quota_exceeded`, `test_run_daily_cap` y
  `budget_exceeded` eso solo gastaba hasta dos minutos y terminaba en el mismo
  error. Ahora el `MetRateLimitError` llega de una, con `code`, `message` y
  `retryAfter`. El 429 `rate_limited` (por minuto) se sigue reintentando como antes.
- **Un 429 con `Retry-After` mayor a 60 s tampoco se reintenta.** Antes se
  esperaban 60 s y se volvía a pedir antes de tiempo; ahora te llega el error con
  el `retryAfter` completo y decides tú.

### Añadido

- `MetRateLimitError.isQuota`: `true` si el 429 es un cupo agotado.
- `QUOTA_ERROR_CODES` e `isQuotaErrorCode(code)`, con la lista de códigos de cupo.
- **`met.billing.limits()`** (`GET /billing/limits`, scope `billing:read`): todos
  los límites del plan en una llamada —miembros, contactos, tareas al día,
  peticiones de API al día, números de WhatsApp, cuentas de Meta, minutos de
  llamada— con `used`, `included`, `extra`, `limit`, `enforcement`, `resets_at` y
  los complementos que amplían cada uno. Tipado con `PlanLimitsResponseDto`.
- Tipos regenerados contra el contrato 3.10.0.

## 0.8.0

Tres semanas de superficie que estaba en el repo y no en npm. El desfase lo
destapó una auditoría de las cuatro superficies (2026-08-20): la guía de
aprovisionamiento del portal ya enseñaba `met.workspaces.create()` mientras npm
seguía sirviendo la 0.7.1, del 30 de julio. Nada de esto es nuevo código de
riesgo — es código que llevaba días probado y sin publicar.

### Añadido

- **Skills por lote**: `skills.batchForAgent()` aplica de forma idempotente el
  estado final de varias habilidades vinculadas a un Met.
- **Aprovisionamiento de cuentas para Tech Partners.** `workspaces.create()` crea
  una cuenta (con `Idempotency-Key` automática), `workspaces.recharge()` le carga
  energía, `workspaces.upgrade()` la sube de plan y `workspaces.handover()` se la
  traspasa al cliente final. La cuenta nace con saldo cero: el `201` trae
  `operational: false` hasta la primera carga.
- **Medio de pago del partner**: `workspaces.paymentMethod()` y
  `workspaces.setupPaymentMethod()`. Cuelgan de `workspaces` y no de `partner`
  porque las sirve el backend de Met, no el de Partners — hay test que fija el host.
- **Automatizaciones gestionadas**: `automations.runs()`, `runNow()`,
  `updateSchedule()`, `updateConfiguration()`, `restoreConfiguration()` e
  `configurationHistory()`.
- **`flows.cancelRun()`** — cancelar una ejecución en curso.
- **Conversiones** y los ajustes de OAuth que ya estaban en el fuente.

### Dos trampas del backend, documentadas en el método

Las dos son contrato, no fallas de tu llave:

- `automations.runs()` responde **400**, no lista vacía, si la automatización no
  es gestionada por el sistema.
- `automations.runNow()` sobre una de tipo `flow` devuelve un run **sintético**
  cuyo `id` nunca aparece en `runs()` — hay que buscarlo con `flows.findRun()`.

### Cambiado

- `ImportContactRow` acepta `line_id` para importar un teléfono en una línea de
  WhatsApp concreta y deduplicarlo por teléfono + línea.
- `conversions.web()` acepta `gclid`, `gbraid` y `wbraid` opcionales para atribuir conversiones web a Google Ads mediante Data Manager.
- `ActiveSkillResponseDto` y `ActiveMcpResponseDto` pasan de schemas abiertos a
  cerrados: sus endpoints dejaron de devolver el objeto `credentials`. Si tu
  cliente aceptaba propiedades extra en esos dos, ya no hay ninguna que aceptar.

## 0.7.1

Es la versión que npm sirve como `latest` desde el 2026-07-30, y nació de un
incidente: el CLI 0.5.0 llamaba a métodos que estaban en el fuente del SDK pero
que la 0.7.0 publicada no llevaba, así que `billing ejecuciones`, `flows pull`,
`flows push` y los tres `partner tickets` reventaban con `TypeError` para quien
instalara desde npm. Dentro del monorepo no se veía, porque ahí `@meteor.ia/sdk`
resuelve al symlink local. La 0.7.1 publica esa superficie. Todo aditivo salvo el
arreglo de paginación de `billing`, que se anota abajo.

### Añadido

- **`client.paginateOffset()`** — el segundo iterador, para los endpoints que
  paginan por **desplazamiento** (`limit`+`offset`, o `limit`+`page`). De las 12
  operaciones paginadas del contrato solo 2 son de cursor: sobre las otras diez,
  `paginate()` mandaba un `starting_after` que el endpoint ignora. Corta cuando una
  página vuelve más corta que `limit`, porque varios de estos endpoints devuelven un
  array pelado, sin `has_more`.
- **Iteradores que lo usan**: `met.billing.iterateExecutions()`,
  `met.billing.iterateTransactions()`, `met.assets.iterate()` (Mediateca completa,
  con los mismos filtros de `list()`) y `met.items.iterateSearch()` (pagina por
  `page`, no por `offset`).
- **Flujos como código** — `met.flows.exportFlow()`, `met.flows.importPreview()`
  (dry-run: valida y resuelve dependencias sin crear nada) y `met.flows.importFlow()`
  (aterriza como borrador; con `targetFlowId` actualiza en vez de crear, que es lo
  que hace idempotente el ciclo `pull`→`push` del CLI).
- **`met.variables.retrieve(id)`** — una variable del workspace por su id.
- **`met.snapshots.submit()`** — envía un snapshot propio a revisión editorial
  (scope `snapshots:publish`). Enviarlo no lo publica: lo aprueba el equipo.
- **Escritura en la superficie de partner**, antes solo de lectura:
  - `met.partner.leads` — `get`/`create`/`update`/`move`/`delete`. Las
    oportunidades que creas por API nacen aceptadas y a tu nombre, sin pasar por el
    pool. Convertirlas en cliente sigue siendo del portal, porque mueve atribución y
    comisiones.
  - `met.partner.projects` — `get`/`create`/`update`/`advancePhase`/`addMilestone`/
    `completeMilestone`, más `projects.tasks` (`list`/`create`/`update`).
  - `met.partner.support` — tickets: `reasons`/`list`/`get`/`create`/`reply`/
    `updateStatus`. Sin `workspace_id` el ticket es del partner, no de un cliente.
  - `met.partner.leads.comments` y `met.partner.projects.comments` — el hilo de la
    relación, con adjuntos: `list`/`create`/`upload` (multipart) y `signedUrl` para
    re-emitir el enlace de un adjunto sin releer el hilo. Es la misma conversación en
    los dos lados, así que sobrevive a la conversión de oportunidad en cliente.
  - `create` de oportunidades, proyectos y tickets manda `Idempotency-Key` sola: un
    reintento no duplica el registro.

### Cambiado

- **`met.billing.executions()` y `met.billing.transactions()` pasan de
  `starting_after` a `offset`.** Ese cursor no existe en esos endpoints: se ignoraba
  en silencio, cada request respondía 200 y quien paginaba con él recibía la primera
  página indefinidamente. Es un cambio de firma en un parámetro que nunca funcionó;
  si lo estabas pasando, cambia a `offset` — o mejor, usa los iteradores nuevos.

## 0.7.0

Cierre de la cobertura SDK ↔ API pública de meteorus: de ~57 % a la superficie
pública completa (todo aditivo, sin breaking changes).

### Añadido

- **Recursos nuevos**: `met.files` (adjuntos de items: subir bytes / adjuntar por
  URL / descargar), `met.folders` (carpetas de colecciones: jerarquía, mover,
  reordenar, buscar), `met.reminders` (recordatorios de plantilla WhatsApp
  agendados), `met.slugs` (resolver slugs/códigos + editar slugs), `met.assets`
  (+`assets.folders`) (mediateca del workspace), `met.agentGroups` (grupos de Mets
  + membresías) y `met.contactTags` (definiciones de etiquetas de contacto).
- **Sub-recursos**: `met.items.comments`/`content`/`links` y `met.tasks.comments`/
  `steps`/`triggers`/`views`.
- **`met.runs.steps(id)`** — proyección **read-only** del trace de un run, con
  `RunStep` tipado (`type`/`iteration`/`tool_name`/`actor`/`tools_offered`). Misma
  curación whitelist que emite el stream en vivo, pero para un run pasado.
- **`met.conversations.threadMessages(threadId)`**.
- **Cobertura método-a-método** en recursos existentes:
  - `collections`: campos (`addField`/`updateField`/`removeField`), vistas
    (`listViews`/`createView`/`updateView`/`removeView`/`reorderViews`) y `pin`.
  - `contacts`: `timeline`, `pipelineSummary`, `searchMessages`, `toolCalls`,
    `setAutopilot`, `pauseAutopilot`, `deleteAll`.
  - `items`: `findOrphans`, `patchMerge`, `setCode`, `setVisibility`, `import`,
    `uploadImage`, `uploadThumbnail`, `clearThumbnail`.
  - `tasks`: `workspaceActivity`.
  - `flows`: `findRun`, `listRuns`, `lastNodeOutputs`, `mcps`, `nodeRegistry`, `testNode`.
  - `agents`: `listSkills`, `mcps`, `setDisabledTools`.
  - `webhooks`: `connectFlow`, `disconnectFlow`, `updateMappings`.
  - `variables`: `available`, `resolve`. · `billing`: `addons`, `myAddons`. ·
    `integrations`: `activeMcps`. · `automations`: `catalog`.

### Cambiado

- **Cliente HTTP**: ahora soporta **subida multipart** (bodies `FormData`, para los
  uploads de archivos/imágenes) y **descarga binaria** (`requestBinary` →
  `BinaryResponse { data, contentType, filename }`), reusando el mismo loop de
  reintentos/timeout que `request`.

## 0.6.0

Ampliación grande de la superficie (todo aditivo): cobertura SDK ↔ API pública
39 % → ~57 %.

### Añadido

- **`met.channels.whatsapp`** — envío saliente por WhatsApp (scope `channels:send`):
  `sendReaction`, `sendReply`, `sendLocation`, `sendContactCard`,
  `sendTemplate` (con `dry_run`), `sendButtons`, `sendList`.
- **`met.conversations`** — lectura de conversaciones (`list`/`main`/`messages`).
- **`met.broadcasts`** — difusiones sobre un segmento de contactos
  (`list`/`retrieve`/`previewCount`/`create`/`update`/`cancel`/`remove`).
- **`met.automations`** — disparadores "cuando pase X, hacé Y"
  (`list`/`retrieve`/`create`/`update`/`setEnabled`/`remove`).
- **`met.skills`** — ciclo de vida de skills: descubrir (`all`/`active`/`system`/
  `marketplace`/`status`), `activate`/`deactivate`/`remove`, `setCredentials`,
  `test`, MCPs y vínculo Met↔Skill.
- **`OAuth`** — helper del flujo OAuth 2.0 (Authorization Code + PKCE):
  `authorizeUrl`/`exchangeCode`/`refresh`/`revoke`. El `access_token` **es** una
  key `met_` que pasás a `new Met(...)`.
- **`met.tasks`** HITL — `approveStep`/`rejectStep`/`completeHumanStep` +
  `activity`/`linkedItems`.
- **`met.runs.list`/`iterate`** — filtros `status` y `conversation_id`.
- **`met.agents`** — `model`/`tier` en `Agent`; `create`/`update` aceptan `model`
  (un tier `agil`/`brillante`/`genio` o el model id exacto).
- **`met.contacts`** — masivas + IA: `counts`, `tagsDistinct`, `import`,
  `bulkDelete`, `bulkAddTags`, `bulkRemoveTags`, `enrich`, `extract`,
  `duplicates`, `linkedItems`.
- **`met.webhooks.subscriptions`** — endpoints salientes (`create`/`delete`/
  `sendTest`/`deliveries`/`retryDelivery`/`eventTypes`).
- Export de `VERSION`.

### Cambiado

- **Streaming más robusto**: opción `streamIdleTimeout` que corta un stream que
  dejó de emitir (proxy que corta sin cerrar); `Retry-After` acepta también
  formato HTTP-date.
- **Keys de partner** en rutas planas: se envía `X-Workspace-Id` cuando el cliente
  fija `workspaceId`.
- **User-Agent** reporta la versión real del paquete (antes hardcodeaba `0.4.0`)
  y el runtime de Node.

## 0.5.1

Solo documentación (sin cambios de código ni de contrato).

### Cambiado

- **README al día con la superficie 0.5.x**: bind determinístico por `met`,
  visión por `attachments`, `met.images`, `met.variables.set`,
  `met.agents.tools()` y `Collection.expose_to_agent`. Antes el README seguía
  describiendo la superficie de 0.1.0.

## 0.5.0

Superficie DX nueva, todo aditivo (sin cambios de contrato en lo existente).

### Añadido

- **Variables CRUD** (`met.variables`): `create()`, `update(id, ...)`, `delete(id)`
  y el helper upsert `set(name, value, opts)` para gestionar los VALORES de las
  variables del workspace (antes solo había `list()` + definiciones de campo).
  Útil para guardar el token que una Función HTTP usa como `auth_workspace_variable`.
- **`met.images`**: recurso de primera clase para generación y edición de
  multimedia — `generate()`, `edit()` y `video()`. Debita energía al workspace y
  usa la key live `met_live_` (scope `integrations:execute`). Devuelve URLs
  alojadas (`GeneratedImage` / `GeneratedVideo`).
- **`met.agents.tools(agentId)`**: introspección de las herramientas disponibles
  para un Met (con `source` y `disabled`), para saber qué nombres pasar a
  `agents.update({ disabled_tools })`.
- **`Collection.expose_to_agent`**: campo opcional (default `true` en el backend)
  para controlar si el Met puede leer una colección como fuente de datos. Se pasa
  en `collections.create()` y `collections.update()`.

### Cambiado

- **Docstring de `met.functions`**: se corrige la guía — un handler `http` DIRECTO
  invoca la Función sin necesidad de un flujo. Ahora se presenta el handler HTTP
  como camino de primera clase (con ejemplo `http: { url, method, auth_workspace_variable }`)
  y `flow_id` como el otro camino. Antes decía incorrectamente que sin `flow_id`
  quedaba inerte.
- **Docstring de `met.items.search()`**: se aclara que es búsqueda **léxica** por
  texto, no semántica/vectorial.
- **`CreateRunParams.attachments[].kind`**: tipado como unión
  `'image' | 'document' | 'audio' | 'video' | 'file'` (antes `string` libre),
  manteniéndolo opcional.
