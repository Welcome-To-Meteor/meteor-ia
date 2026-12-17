# Changelog — meteor-ia

El formato sigue [Keep a Changelog](https://keepachangelog.com/) y versionado semántico.

## Sin publicar

- Cobro por ejecución (contrato 3.165.0): `partner.energy.executions(desde=, hasta=, workspace_id=, external_ref=,
  limit=, cursor=)`, lo cobrado por cada ejecución en tus cuentas. Pide `partner:billing:manage`.
- Estilos de autor y videos hechos fuera de Meteor (contrato 3.167.0): `studio.list_styles()`,
  `retrieve_style(key)`, `create_style(**params)`, `update_style(key, **params)` y `delete_style(key)` (scopes
  `agents:read` / `agents:write`); `studio.generate_voice(lines, **params)` (scope `audio:generate`, debita
  Energía) y `studio.import_video(asset_id, title, **params)` (scope `files:write`). Las recetas aceptan
  `visibility="all"` desde la cuenta propia de un partner activo.
- Motivos de cierre (contrato 3.163.0): `conversations.closing_reasons()` y
  `conversations.set_closing_reasons(mode=, reasons=)`. Leer pide `conversations:read`; escribir, `conversations:write`.
- Configurar la agenda (contrato 3.161.0): `agenda.create_resource()`, `update_resource()`,
  `create_event_type()`, `update_event_type()`, `availability()`, `set_availability()`, `overrides()`,
  `create_override()`, `blocks()`, `create_block()` y `delete_block()`. Leer pide `agenda:read`; escribir,
  `agenda:write`.
- `agents.list_config_versions(agent_id, limit=)`, `agents.retrieve_config_version(agent_id, version_id)` y
  `agents.restore_config_version(agent_id, version_id, include_prompt=)`: el historial de la configuración de un
  Met (contrato 3.158.0, scopes `agents:read` / `agents:write`; restaurar habilidades o herramientas pide además
  `skills:manage`, y Funciones `functions:write`). `flows.list_versions(flow_id, limit=)`,
  `flows.retrieve_version(flow_id, version_id)` y `flows.restore_version(flow_id, version_id, force=)`: cada
  publicación de un flujo, y volver a una al borrador sin publicarla. Si el borrador tiene cambios sin publicar
  responde 409 `draft_has_unpublished_changes`; `force=True` los reemplaza.
- **`runs.cancel(run_id)`** (contrato 3.156.0): cancela un run en curso. Pasa a `cancelled`, no empieza ninguna
  etapa nueva y, si lo abriste con `runs.stream()`, el stream recibe `run.cancelled`. Lo que ya ejecutó se cobró
  y queda en su costo. Cancelar un run ya terminado no lanza: devuelve el run como quedó. `RUN_TERMINAL_STATUSES`
  incluye `cancelled`, así que `runs.wait()` vuelve también con un run cancelado.
- **Un `POST` sin llave no se reintenta salvo ante un `429`.** Antes, si vencía el timeout, se cortaba la red o
  volvía un 5xx, el cliente lo reintentaba hasta dos veces, y el servidor podía haber ejecutado cada intento. Ahora
  un `POST` sin `Idempotency-Key` solo se reintenta ante un `429`, que garantiza que no se procesó. Las operaciones
  sin llave que dejan el mismo estado si se repiten (`skills.activate`, `skills.deactivate`, `skills.link_to_agent`,
  `functions.link`, `agents.link_skill`, `contacts.mark_read`, `contacts.pause_autopilot`) conservan el reintento
  ante 5xx y red. Los demás llevan la llave automática, la misma en cada intento, y el servidor reconoce el
  reintento.
- **`runs.create()` espera hasta 15 min** (`RUN_CREATE_TIMEOUT`, ahora exportado desde `meteor_ia`), no los 60 s
  por defecto del cliente. Se respeta un timeout explícito: el orden es `create(..., timeout=)`, después el
  `timeout` que pasaste al construir el cliente (`Met(key, timeout=...)`) y, solo si no pasaste ninguno, los 15 min.

## 0.8.0 — 2026-11-25

- `channels.whatsapp.message_status(channel_id, wa_message_id)` (contrato 3.141.0, scope `channels:read`): si un
  mensaje llegó (`status`, y `error_code`/`error` si falló). Los envíos responden `409 contact_without_whatsapp` o
  `409 recipient_is_own_line` cuando el contacto no tiene a dónde recibir por WhatsApp.
- `agents.handoff_rules(agent_id)` y `agents.set_handoff_rules(agent_id, rules)` (contrato 3.125.0): las reglas
  que el Met cita al pasar la conversación a una persona. `agents.list(external_key=)` encuentra el Met por su
  llave externa, que aceptan `create`/`update` junto con `tool_rules`.
- `conversations.import_quick_replies(rows=, dry_run=)` (contrato 3.126.0, scope `conversations:write`): crea o
  actualiza atajos en lote por `shortcut`; nunca borra.
- `met.partner.webhook_endpoints` (contrato 3.123.0, scope `partner:webhooks:manage`): los avisos del saldo global y
  de las cuentas de un Tech Partner por webhook. `event_types()`, `list()`, `create()` (devuelve el `secret` una sola
  vez), `update()`, `delete()`, `deliveries()` y `construct_event()` para verificar la firma HMAC.
- `met.partner.energy` (contrato 3.122.0): el saldo global de un Tech Partner de Case o de Distribución
  (`partner:billing:manage`): `balance()`, `recharge()`, `assign()` (por `workspace_id` o `external_ref`; `402` sin
  saldo y sin `recargar_faltante`, no cobra), `return_energy()`, `movements()`, `accounts.list()` / `.get()` /
  `.update()` y `settings()`. `workspaces.create()` acepta `external_ref`.
- `workspaces.create()`: `owner_phone` pasa a ser opcional (contrato 3.118.0). Si ya lo tiene otro usuario de
  Meteor, la llamada responde `409 PHONE_TAKEN`.
- `business.retrieve()` trae el horario y la zona horaria del negocio (contrato 3.124.0, scope
  `business:read`): `timezone` y `business_hours`, tal como se editan en el panel (`null` si no hay).
- `workspaces.change_plan(workspace_id, plan_slug=)` y `workspaces.partner_balance()` (contrato 3.111.0):
  cambiar de plan una cuenta cuya licencia ya pagas (`PUT /workspaces/{id}/subscription`, scope
  `workspaces:provision`, se habilita por acuerdo) y leer tu saldo de partner (`GET /partner/balance`, scope
  `partner:billing:manage`, solo lectura).
- ``met.studio`` (contrato 3.106.0): las recetas de autor de Meteor Studio —`list_recipes()`,
  `retrieve_recipe(key)`, `create_recipe(**params)`, `update_recipe(key, **params)` y `delete_recipe(key)`,
  scopes `agents:read` / `agents:write`— y los proyectos de Clip: `list_projects()` y
  `list_project_versions(project_id)`, scope `files:read`. Ninguna consume Energía.
- `routines.start(routine_id, group_id=)`, `routines.retrieve_run(run_id)`, `routines.choose_path(run_id, step=, path=,
  text=, format=)`, `routines.pick_variants(run_id, step=, variants=)` y `routines.cancel_run(run_id)`: correr una
  rutina (contrato 3.115.0, scope `routines:run`). Elegir un camino que hace un Met consume Energía; aprobar y
  publicar siguen en Met.
- Dos eventos salientes nuevos para suscribirte (contrato 3.105.0, scope `tasks:read`):
  `task.created` y `task.updated` (este con `previous_attributes`).
- `agents.list_prompt_versions(agent_id, limit=)`, `agents.retrieve_prompt_version(agent_id, version_id)` y
  `agents.restore_prompt_version(agent_id, version_id)`: el historial del prompt de un Met (contrato 3.103.0).
  Cada cambio de `instructions` guarda la versión que se reemplaza; restaurar guarda a su vez la actual
  (`source: restore`), así que no se pierde nada.
- `workspaces.create(..., case=, connectors=)` y `workspaces.set_partner_connector_secret(workspace_id, template,
  secret=)`: la cuenta del partner nace con su case y su conector, y la credencial se entrega o rota con el
  scope nuevo `connectors:credentials:write` (contrato 3.162.0). La credencial nunca se devuelve.

## 0.7.0 — 2026-10-30

> Versión lista en el repositorio (`pyproject.toml` y `VERSION` en 0.7.0). La publica Alejandro en
> PyPI; hasta entonces `pip install meteor-ia` sigue entregando 0.6.1.

- `groups.messages(group_id)` y `groups.send_message(group_id, text)`: leer y escribir en un grupo
  como la persona de la sesión (`groups:read` / `groups:write`). Un Met solo responde si lo
  mencionas. Mismo contrato que la API 3.67.0 (P-0295).
- `workspaces.whatsapp_disconnect(workspace_id, waba_id=None)`: un Tech Partner desconecta el
  WhatsApp de un comercio que tiene atribuido (`channels:manage`), lo mismo que el botón del
  panel. Mismo contrato que la API 3.68.0 (P-0283).
- `workspaces.pause_account(workspace_id, reason=)`, `workspaces.resume_account(workspace_id)` y
  `workspaces.account_pause(workspace_id)`: la pausa de una cuenta (contrato 3.86.0, solo Tech Partners).
  Sus Mets no responden ni ejecutan; no significa cero Energía.
- `workspaces.accounts_health(limit=, starting_after=)` y `workspaces.health(workspace_id)`: la salud
  de las cuentas (contrato 3.84.0; `partner:clients:read` solo Tech Partners y `channels:read`).
- `workspaces.whatsapp_business_profile(workspace_id, line_id)` y
  `workspaces.update_whatsapp_business_profile(workspace_id, line_id, **campos)`: leen
  (`channels:read`) y cambian (`channels:manage`) el perfil de negocio de una línea de WhatsApp:
  foto, «about», descripción, dirección, correo, sitios y sector. Con la key de tu workspace, tus
  líneas (API 3.72.0); un Tech Partner, las de comercios atribuidos (API 3.71.0) (P-0283).
- `sites.get_text(site)` y `sites.update_text(site, changes=[...])`: leer y cambiar el texto de
  una página de Meteor Web —las casillas de un brief— sin tocar el diseño ni publicar
  (`pages:read` / `pages:write`). Mismo contrato que la API 3.73.0 (P-0295).
- `sites.list_blocks(q=None, limit=None)` y `sites.copy(site, name=...)`: encontrar un sitio de
  Meteor Web —por ejemplo la plantilla de un brief— y copiarlo como borrador (`pages:read` /
  `pages:write`). `get_text` y `update_text` ahora devuelven `editor_url` y `public_url`. Mismo
  contrato que la API 3.76.0 (P-0295).

### Agregado

- **`agent_groups.set_topics(group_id, topics)`** (contrato 3.53.0, `PUT /agent-groups/{id}/topics`):
  turnos por tema en un grupo de agentes; cada tema reparte en su propia fila con los mismos
  miembros. Los grupos traen `topics` y `topic_turns`.
- **`met.sites`** (contrato 3.42.0, scopes `sites:write` y `sites:read`): publica un sitio
  ya construido —HTML, CSS, JS e imágenes— en `https://<slug>.metsite.co`.
  - `sites.create_static(name=..., slug=...)` (`POST /sites/static`): crea el sitio sin
    publicar; un `slug` tomado responde 409.
  - `sites.deploy_zip(site_id, content, activate=None, filename="sitio.zip")`
    (`POST /sites/{siteId}/deploys`): sube una versión desde un zip en `bytes`
    (máx. 50 MB).
  - `sites.deploy_files(site_id, files=[...], activate=None)`
    (`POST /sites/{siteId}/deploys/files`): sube una versión desde archivos
    `{path, content, encoding}` en `utf8` o `base64`; el cuerpo tiene un tope de 10 MB.
  - `sites.list_deploys(site_id, limit=None)` (`GET /sites/{siteId}/deploys`): las
    versiones, con `is_active` en la que está en línea.
  - `sites.activate(site_id, deploy_id)`
    (`POST /sites/{siteId}/deploys/{deployId}/activate`): pone en línea una versión ya
    subida, para publicar una que subiste con `activate=False` o para volver atrás.
  - `sites.list(limit=None, starting_after=None)` y `sites.iterate()` (`GET /sites/static`,
    contrato 3.56.0): los sitios estáticos del workspace con su `slug`, su URL y la versión
    en línea, en la forma estándar `{data, has_more, next_cursor}`.
- **`met.custom_connectors`** (contrato 3.56.0, scopes `integrations:read` e
  `integrations:manage`): los conectores propios —el servidor MCP del negocio, por su URL—,
  los mismos de la pantalla de Conexiones. `list()`, `templates()`, `retrieve(id)`,
  `create(url=..., auth_mode=..., secret=...)` o `create(template=...)`, `test(id)`,
  `set_disabled_actions(id, disabled)`, `update_credentials(id, auth_mode=..., secret=...)` y
  `delete(id)`. Lo que no pasas no viaja en el cuerpo. La credencial se escribe y nunca se
  devuelve; un conector `oauth` se crea por API y se autoriza en Met.
- **`met.agenda`** (scopes `agenda:read` y `agenda:write`): la agenda del negocio.
  - `agenda.event_types()`, `agenda.resources()` y
    `agenda.slots(event_type_id=..., from_=..., to=..., resource_id=None)`: los
    servicios agendables, quién atiende y los huecos libres (fechas `YYYY-MM-DD`, hasta
    31 días). `from_` lleva guion bajo porque `from` es palabra reservada; en el wire
    viaja como `from`.
  - `agenda.bookings.list(...)` / `iterate(...)` / `retrieve(booking_id)`: las citas,
    con filtros `from_`, `to`, `contact_id`, `resource_id` y `status`.
  - `agenda.bookings.create(event_type_id=..., contact_id=..., starts_at=..., resource_id=None, modality=None, notes=None, idempotency_key=None)`,
    `reschedule(booking_id, starts_at=..., resource_id=None)` y
    `cancel(booking_id, reason=None)`. `create` genera una `Idempotency-Key` si no
    pasas una: un reintento de red no duplica la cita.
- **`met.approvals`** (scope `approvals:read`, solo lectura): `list(...)`, `iterate(...)`
  y `retrieve(approval_id)` sobre las acciones que un Met dejó esperando aprobación.
  `status` acepta uno o una lista (`["pending", "failed"]`). Aprobar o rechazar se hace
  en Met, nunca con una key.
- **`met.routines`** (contrato 3.53.0, scope `routines:read`, solo lectura): `list()` y
  `retrieve(routine_id)` sobre las rutinas disponibles en el negocio, con sus pasos y
  caminos. Los ids son texto: la lista crece.
- **`met.groups`** (contrato 3.53.0, scope `groups:read`, solo lectura): `list(...)`,
  `iterate(...)` y `retrieve(group_id)` sobre los grupos de la persona, con
  `members["people"]` y `members["mets"]` por separado.
- Las tareas traen `origin` (de dónde nacieron: `routine`, `group` o `conversation`), o
  `None` si no lo guardan.
- **`met.web_widget`** (scopes `channels:read` y `channels:write`): `retrieve()` y
  `update(**campos)` del widget de chat web — apariencia, bienvenida, Met y dominios.
  `update` manda solo lo que pases; `primary_met_id=None` quita el Met.
- **`met.lead_ads`** (scope `contacts:read`): `list_forms(...)`, `iterate_forms(...)` y
  `retrieve_form(form_id)` sobre los formularios de Meta conectados. Los leads llegan
  por el evento `lead.received`.
- **`met.ai_fields`** (scope `items:generate`; leer una corrida pide `items:read`):
  `generate(collection_id, item_id, field)` llena una celda;
  `create_run(collection_id, field, item_ids=None, limit=None, only_empty=None, starting_after=None)`
  llena hasta 100 filas en segundo plano; `retrieve_run(run_id)` y
  `wait_for_run(run_id, timeout=300.0, ...)` siguen la corrida. **Consume Energía por
  cada celda.**
- **`channels.status()`** (scope `channels:read`): si WhatsApp, Instagram, Messenger y
  correo están conectados, con qué cuenta y su salud (`ok`, `attention`,
  `disconnected`).
- **`conversions.report_web()`** acepta `gclid`, `gbraid` y `wbraid` (los identificadores
  de clic de Google Ads que el contrato ya recibía). Los que no pases no se mandan.
- Tres eventos salientes nuevos para suscribirte (contrato 3.52.0, scope `agenda:read`):
  `booking.created`, `booking.updated` y `booking.cancelled`.

### Corregido

- El docstring de `contacts.bulk_add_tags` / `bulk_remove_tags` decía `{contact_ids, tags}`;
  el cuerpo es `{"contact_ids": [...], "tag": "..."}`, una etiqueta por llamada.

### Cambiado (contrato 3.55.0)

- El `model` que devuelven `images.generate()`, `images.edit()` e `images.video()` es
  ahora el **nivel** con que se generó (`agil`, `brillante` o `genio`, o `None`), nunca el
  modelo del proveedor. La docstring de `met.images` dice además el scope correcto,
  `images:generate`.
- `agenda.bookings.reschedule()` documenta sus errores; `booking_not_confirmed` responde
  ahora `409` (antes `400`), igual que al cancelar.

### Deprecado (contrato 3.55.0, se retira el 2027-04-22)

- `automations.list(task_id=...)`: una automatización ya no dispara tareas y con ese
  filtro la lista sale vacía.

Por qué: el portal integró aprobaciones (B2), agenda (B3) y widget web, Lead Ads,
Campo IA y estado de canales (B6) en el SDK de TypeScript, y el de Python se había
quedado sin esas 18 operaciones. Una feature no está terminada si el SDK no escaló
con ella.

## 0.6.1 — 2026-10-09

> La 0.6.0 no llegó a publicarse: esta versión la reemplaza e incluye todo lo de abajo.

### Agregado

- **`runs.wait(run_id, timeout=300.0, interval=1.0, max_interval=10.0)`**: espera a
  que un run llegue a `completed` o `failed` y lo devuelve. Consulta
  `GET /runs/{id}` con una pausa (en segundos) que arranca en 1 s y crece hasta 10 s.
- **`flows.wait_run(run_id, timeout=300.0, interval=1.0, max_interval=10.0, workspace_id=None)`**:
  lo mismo para una ejecución lanzada con `flows.run()`. Termina en `success`,
  `failed` o `cancelled` y devuelve el detalle de `find_run()`; `waiting` (un nodo
  interactivo esperando al contacto) no es terminal.
- Los dos esperan lo que pida `Retry-After` cuando reciben un 429 por minuto, y
  lanzan el 429 de cupo agotado (`is_quota`) sin esperar. Al pasar `timeout`
  (default 5 min) lanzan **`MetWaitTimeoutError`** (`code == "wait_timeout"`, con
  `run_id` y `last_status`); la ejecución sigue en el servidor.
- `timeout` es un tope duro: cada consulta de la espera usa como timeout lo que
  queda y no pasa por los reintentos del cliente; un 5xx o un error de red se
  vuelve a consultar en la siguiente vuelta, dentro del tope.
- `client.request()` acepta `timeout` (segundos) y `max_retries` por request;
  pisan los del cliente solo para esa llamada.

### Corregido

- `Retry-After` en formato de fecha HTTP (`Wed, 21 Oct 2026 07:28:00 GMT`) se
  respeta igual que en segundos, como en el SDK de TypeScript; antes se ignoraba.

Por qué: en octubre, 847 de los 1.519 rechazos 429 de la API vinieron de una sola
integración consultando `GET /flow-runs/{id}` en bucle hasta que la ejecución
terminara. Si no necesitas el resultado en el momento, el webhook `run.completed` /
`run.failed` (runs) o `automation.run.failed` (flujos) evita sondear.

## 0.5.2 — 2026-10-09

La 0.5.1 no llegó a publicarse: todo lo suyo sale en esta.

### Agregado

Lo de la tercera entrega del reporte de brechas (contrato 3.34.0). Los scopes
`channels:write` y `members:read` son nuevos: ninguna clave los tiene hasta que
se los agregues.

- **`channels.whatsapp.update_line(channel_id, line_id, alias=..., flow_id=...)`**
  (`PATCH /channels/{channelId}/whatsapp/lines/{lineId}`, scope `channels:write`):
  cambia el alias y el flujo de entrada de una línea. `flow_id=None` la deja
  heredando el de su cuenta o el del canal; la respuesta trae
  `effective_flow_id` y `effective_flow_source`.
- **`channels.update_template(channel_id, template_id, components=..., category=..., waba_id=...)`**
  (`PATCH /channels/{channelId}/templates/{templateId}`, scope `channels:manage`):
  edita una plantilla sin cambiarle el nombre. Vuelve a revisión de Meta
  (`template_status`); un cambio que Meta no permite responde
  `400 template_edit_rejected`.
- **`broadcasts.recipients(broadcast_id, limit=..., starting_after=...)`** y
  **`broadcasts.iterate_recipients(broadcast_id)`**
  (`GET /workspaces/{workspaceId}/broadcasts/{id}/recipients`, scope
  `channels:read`): el resultado de cada destinatario (`outcome`, acuse de
  WhatsApp, error, id del mensaje), sin nombres ni teléfonos.
- **`met.team`** — `team.list(limit=..., starting_after=...)` y `team.iterate()`
  (`GET /workspaces/{workspaceId}/team`, scope `members:read`): las personas del
  workspace con `id`, `name`, `email`, `role` e `is_active`, incluidas las
  desactivadas.
- **`events.list` acepta `contact_id`, `since` y `until`** (ISO 8601 con zona;
  `since` inclusivo, `until` exclusivo).

### Corregido

- **`contacts.update(id, first_name="Ana")` fallaba** con «first_name no es un campo
  válido… data debe ser un objeto»: la API solo acepta `data`. Ahora `name`,
  `first_name`, `last_name`, `email` y `phone` sueltos se pasan a `data` con su `$`
  (`$first_name`…), y cualquier otra clave va a `data` tal cual. La forma de la API,
  `update(id, data={"$first_name": "Ana"})`, sigue igual y gana si vienen las dos.

### Cambiado

- **`contacts.create` ya no devuelve en silencio a otra persona** (contrato 3.32.0):
  la respuesta trae `created` y `matched_by`, y responde 409
  `contact_identity_conflict` si esa identidad es de un contacto con otro teléfono.

## 0.5.1 — 2026-10-08

La 0.5.0 no llegó a publicarse: todo lo suyo sale en esta.
La 0.4.4 no llegó a publicarse: todo lo suyo sale en esta.
La 0.4.3 no llegó a publicarse: todo lo suyo sale en esta.

### Agregado

- **Iteradores para las listas que crecen solas.** Estas listas se cortaban en
  silencio (100 tareas, 50 conversaciones, 200 notas, 50 facturas…) y ahora se recorren
  enteras. Cada iterador pide la forma nueva del endpoint con `paginate=true` y
  sigue `next_cursor` en `starting_after` hasta que `has_more` sea falso:
  `tasks.iterate`, `tasks.iterate_activity`, `tasks.iterate_linked_items`,
  `tasks.iterate_workspace_activity`, `tasks.comments.iterate`,
  `conversations.iterate`, `conversations.iterate_messages`,
  `broadcasts.iterate`, `contacts.iterate_notes`,
  `contacts.iterate_search_messages`, `contacts.iterate_duplicates`,
  `items.comments.iterate`, `items.links.iterate`, `files.iterate`,
  `events.iterate_item_activity`, `reminders.iterate` y `billing.iterate_invoices`.
  Los métodos de siempre (`list()`, `notes()`, `activity()`…) no cambian de
  firma ni de retorno.

  ```python
  for tarea in met.tasks.iterate(limit=100):
      print(tarea["id"], tarea["status"])
  ```

- **`client.paginate()` usa `next_cursor` cuando la respuesta lo trae**, y si no,
  el `id` del último elemento, como hasta ahora (`/events`, `/runs`, `/contacts`).
  `client.paginate_list(path, query=...)` es el atajo que agrega `paginate=true`.

- **`met.business`**: los ajustes de «Mi negocio» del workspace. `retrieve()`
  devuelve nombre, descripción, logo y el prompt del negocio con su largo y su
  tope (`business_prompt_max`); `update(description=..., business_prompt=...)`
  cambia uno o los dos y devuelve lo mismo que `retrieve()`. El prompt se
  **reemplaza** entero: léelo, edítalo y mándalo completo. Para vaciar un campo
  pasa `""`. Scopes `business:read` y `business:write`.

  ```python
  negocio = met.business.retrieve()
  met.business.update(business_prompt=negocio["business_prompt"] + "\n\n## Domicilios\nSolo en Chapinero.")
  ```

- **`recharge_url` en el error de Energía.** Cuando el workspace se queda sin
  Energía, el `MetInvalidRequestError` con `code == "energy_depleted"` trae en
  `recharge_url` la página del panel donde se recarga (Facturación). En los demás
  errores llega `None`.

### Cambiado

- **`met.me.retrieve()` funciona con cualquier key**: `GET /me` pide ahora
  `identity:read`, un scope que toda key tiene sin marcarlo (antes `runs:read`).
- **Generar imágenes y video pide `images:generate`** en vez de
  `integrations:execute`. Las keys que ya tenían `integrations:execute` recibieron
  `images:generate`; una key nueva tiene que marcarlo.

### Deprecado

Dejan de responder el **2027-04-08** y lo dicen en su docstring: `events.activity`
(usa `events.changes`), `items.create_orphan` (usa `items.create`),
`items.patch_field` (usa `items.patch_merge`), `contacts.delete_all` (usa
`contacts.bulk_delete`), `skills.test` (usa `runs.create`), y sin reemplazo, porque
son el orden del menú del panel: `collections.pin`, `collections.reorder_views`,
`folders.reorder`, `folders.reorder_collections_in_folder`,
`folders.reorder_root_collections` y el `reorder` de las vistas de tareas.

## 0.4.2 — 2026-10-07

### Agregado

- **`met.channels.get_config(channel_id)`**: la configuración operativa de un
  canal para auditarlo (estado, flujo vinculado, enrutamiento, Mets y cada
  línea con el flujo que de verdad se aplica). Solo lectura: no repara ni crea
  nada y nunca devuelve secretos. Scope `channels:read`.

  ```python
  cfg = met.channels.get_config(232)
  for linea in cfg["lines"]:
      print(linea["display"], linea["is_active"], linea["effective_flow_id"])
  ```

## 0.4.1 — 2026-10-07

Primera versión publicable desde 0.2.0: incluye lo de 0.3.0, 0.3.1 y 0.4.0, que se versionaron pero nunca se publicaron.

### Agregado

- **`met.agent_groups.set_assignment_rules(group_id, rules)`**: reemplaza las
  reglas de asignación de un grupo de agentes. Es una lista ordenada y gana la
  primera regla que coincide con los datos del contacto; `[]` las borra.
  `operator`: `in` (es uno de), `contains` (contiene) o `member` (el valor
  del campo nombra a un asesor del grupo, sin `user_id`).

  ```python
  met.agent_groups.set_assignment_rules(4, [
      {"field": "$region", "operator": "in", "values": ["Cundinamarca", "Boyacá"], "user_id": 162},
  ])
  ```

## 0.3.1 — 2026-10-07 (no publicada; su contenido sale en 0.4.1)

### Agregado

- **`met.channels.whatsapp.list_lines(channel_id)`**: las líneas de WhatsApp del
  canal, sin credenciales. El `sender_line_id` de cada una se pasa a
  `send_template` para elegir desde qué número sale la plantilla.

  ```python
  lineas = met.channels.whatsapp.list_lines("chan_1")["data"]
  otp = next(l for l in lineas if l["alias"] == "Autenticación")
  met.channels.whatsapp.send_template(
      "chan_1", contact_id=123, template_name="codigo_otp", language="es",
      sender_line_id=otp["sender_line_id"],
  )
  ```

## 0.3.0 — 2026-09-25 (no publicada; su contenido sale en 0.4.1)

### Agregado

- **`met.webhooks.subscriptions.update(endpoint_id, ...)`**: cambia los eventos,
  la URL o la descripción de un endpoint **sin cambiar su secreto de firma**.
  Antes, sumar un evento obligaba a borrar el endpoint y crear otro, con un
  secreto nuevo. `enabled_events` reemplaza la lista completa.

  ```python
  ep = met.webhooks.subscriptions.list()[0]
  met.webhooks.subscriptions.update(
      ep["id"], enabled_events=ep["enabled_events"] + ["contact.message.failed"]
  )
  ```

### Cambiado

- **Los 429 de cupo agotado ya no se reintentan.** Hasta ahora el cliente
  reintentaba cualquier 429 (dos veces, esperando hasta 60 s cada vez). Con
  `daily_request_limit_exceeded` (tope diario de peticiones del workspace, con
  `Retry-After` hasta las 00:00 UTC), `quota_exceeded`, `test_run_daily_cap` y
  `budget_exceeded` eso solo gastaba hasta dos minutos y terminaba en el mismo
  error. Ahora el `MetRateLimitError` llega de una, con `code`, `message` y
  `retry_after`. El 429 `rate_limited` (por minuto) se sigue reintentando como antes.
- **Un 429 con `Retry-After` mayor a 60 s tampoco se reintenta.** Antes se
  esperaban 60 s y se volvía a pedir antes de tiempo; ahora te llega el error con
  el `retry_after` completo y decides tú.
- Aplica igual a `request`, `request_multipart` y `request_binary`.

### Añadido

- `MetRateLimitError.is_quota`: `True` si el 429 es un cupo agotado.
- `QUOTA_ERROR_CODES` e `is_quota_error_code(code)`, exportados desde `meteor_ia`.
- **`met.billing.limits()`** (`GET /billing/limits`, scope `billing:read`): todos
  los límites del plan en una llamada —miembros, contactos, tareas al día,
  peticiones de API al día, números de WhatsApp, cuentas de Meta, minutos de
  llamada— con `used`, `included`, `extra`, `limit`, `enforcement`, `resets_at` y
  los complementos que amplían cada uno. Tipos `PlanLimits`, `PlanLimitsPlan`,
  `PlanLimitResource` y `PlanLimitAddon`, exportados desde `meteor_ia`.

## 0.2.0 — 2026-07-22

Paridad con `@meteor.ia/sdk` 0.7.0: cobertura completa de la superficie pública de
meteorus (todo aditivo).

### Añadido

- **Skills por lote**: `skills.batch_for_agent()` aplica de forma idempotente el
  estado final de varias habilidades vinculadas a un Met.
- **Recursos nuevos**: `met.files`, `met.folders`, `met.reminders`, `met.slugs`,
  `met.assets` (+`assets.folders`), `met.agent_groups`, `met.contact_tags`.
- **Sub-recursos**: `met.items.comments`/`content`/`links` y `met.tasks.comments`/
  `steps`/`triggers`/`views`.
- **`met.runs.steps(run_id)`** — proyección read-only del trace de un run (eventos
  `run.step`).
- **`met.conversations.thread_messages(thread_id)`**.
- **Cobertura método-a-método** en recursos existentes: `collections` (campos/
  vistas/`pin`), `contacts` (`timeline`/`pipeline_summary`/`search_messages`/
  `tool_calls`/`set_autopilot`/`pause_autopilot`/`delete_all`), `items`
  (`find_orphans`/`patch_merge`/`set_code`/`set_visibility`/`import_items`/
  thumbnails), `tasks` (`workspace_activity`), `flows` (runs/nodos/`mcps`),
  `agents` (`tools`/`list_skills`/`mcps`/`set_disabled_tools`), `webhooks`
  (`connect_flow`/`disconnect_flow`/`update_mappings`), `variables` (`available`/
  `resolve`), `billing` (`addons`/`my_addons`), `integrations` (`register`/
  `active_mcps`), `automations` (`catalog`).

### Cambiado

- **Cliente**: soporte de subida multipart (`request_multipart`, con campos extra)
  y descarga binaria (`request_binary`), reusando el loop de reintentos/timeout.

## 0.1.0 — 2026-07-22

Primer release público del SDK oficial de Python. Sin dependencias de runtime
(solo `urllib` de la stdlib); mismo diseño y curación que el SDK de TypeScript.

### Añadido

- **Cliente** `Met(api_key, workspace_id=...)` — reintentos 429/5xx con backoff +
  `Retry-After`, timeout, des-envuelto del sobre `{success, data}`, errores
  tipados, paginación transparente (`iterate`) y streaming SSE (`for event, data
  in met.runs.stream(...)`).
- **Recursos con paridad frente al SDK de TS**: `runs` (create/stream/retrieve/
  list/iterate), `agents` (+`model`), `functions` (con mapeo wire ES↔EN), `flows`,
  `contacts` (+ masivas/IA: import/counts/bulk_*/enrich/extract/duplicates),
  `events` (+ `stream`), `tasks` (+ HITL approve/reject/complete_human_step),
  `collections`, `items`, `variables` (+ upsert `set`), `images`, `snapshots`,
  `channels.whatsapp`, `conversations`, `broadcasts`, `automations`, `skills`,
  `billing`, `integrations`, `webhooks` (+ `subscriptions`).
- **Verificación de webhooks salientes** — `construct_event`/`verify_webhook_signature`
  (HMAC con timestamp, sin red).
- **Partner API** — namespace `met.partner`.
