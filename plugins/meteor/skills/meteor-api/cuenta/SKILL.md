---
name: meteor-api-cuenta
description: Saber cuánta Energía queda y qué plan tienes, activar integraciones o revisar la actividad reciente.
---

# Consumo, integraciones y eventos de la cuenta

**Cuándo:** Saber cuánta Energía queda y qué plan tienes, activar integraciones o revisar la actividad reciente.

Cubre 14 herramienta(s) de Meteor (Integraciones, Facturación, Eventos).

## Herramientas

### `met_set_skill_credentials`

Guarda las credenciales (API key, token, usuario…) de la conexión que usa una habilidad y la activa. Úsala cuando una habilidad está en `pending_credentials`: así NO funciona aunque esté vinculada. Pide antes el `mcp_id` y los nombres de los campos con met_get_skill_setup. Las credenciales son de solo escritura: no se pueden volver a leer y esta tool no las repite en su respuesta. REEMPLAZA las que hubiera guardadas, por eso exige `confirm: true`. Las conexiones que se autorizan con inicio de sesión (Google, Meta) se conectan desde la app, no aquí.

_Scope:_ `integrations:manage`

### `met_get_plan_usage`

En qué plan está la cuenta, el estado de la suscripción (prueba, activa, en gracia) y cuándo vence el período, y cuánto se ha usado de cada límite: miembros, contactos y Mets (usados contra el máximo; `unlimited: true` —un máximo de 0— es sin tope, no «cero permitidos»), tareas de automatización de hoy contra el techo diario, y los complementos contratados que suben esos límites. Dice también si la cuenta está bloqueada (`access.blocked`) y por qué. Úsala cuando la persona pregunte por su plan o cuando algo falla por límites y no por permisos. Para el saldo de Energía usa met_get_energy_balance. Cambiar de plan o comprar complementos se hace en la app. No consume Energía.

_Scope:_ `billing:read`

### `met_get_energy_balance`

Responde «¿cuánta Energía me queda?»: el saldo actual (en USD, que es como se mide la Energía), cuánto se gastó en los últimos `days` días y en cuántas ejecuciones, el gasto promedio por día y una estimación de cuántos días alcanza el saldo a ese ritmo. Incluye la recarga automática: si está encendida, con qué umbral y monto, y si el tope mensual ya no deja recargar. La estimación es orientativa: cambia si sube el uso o entra una recarga. En una cuenta que administra un proveedor, los montos están al precio de ese proveedor y la recarga se la pide la persona a él. Para ver en qué se va, sigue con met_get_energy_consumption. Recargar se hace en la app. No consume Energía.

_Scope:_ `billing:read`

### `met_get_energy_consumption`

Reparte el consumo de Energía (en USD) de un período por Met, por contacto, por conversación, por miembro del equipo o por línea de WhatsApp, con cuántas ejecuciones y cuánto tiempo de trabajo se ahorró. Responde «¿quién se está gastando la Energía?», que es distinto del total (ese sale de met_get_energy_balance). Solo cubre Energía: no incluye la suscripción ni los complementos. `dim_key` es el id del Met, contacto, conversación o miembro según `by`; con `by=line` la línea sale en `whatsapp_line` (id y número enmascarado) y se cuenta desde la versión 3.51.0. En una cuenta que administra un proveedor, los montos están al precio de ese proveedor. No consume Energía.

_Scope:_ `billing:read`

### `met_list_energy_movements`

El libro de movimientos del saldo de Energía, del más reciente al más viejo: recargas (`recharge`), regalos (`bonus`), Energía incluida en el plan (`plan_credit`), débitos por uso (`consumption`), devoluciones (`refund`) y correcciones (`correction`, p. ej. Energía que el proveedor de la cuenta devolvió a su saldo), cada uno con su monto en USD y el saldo antes y después. En una cuenta que administra un proveedor, los montos están al precio de ese proveedor. Úsala cuando la persona pregunte cuándo recargó, si le llegó un bono o por qué el saldo no le cuadra. Los consumos son muchos: filtra por `type` para ver solo recargas o bonos. No consume Energía.

_Scope:_ `billing:read`

### `met_list_integrations`

Lista las integraciones que la cuenta puede usar (HubSpot, Shopify, Google Calendar, servidores MCP propios…) con si ya está conectada (`connected`) y el resultado de su última prueba de conexión (`connection_status`). Con `connected_only: true` responde «¿qué integraciones tengo?»; con `search` encuentra una por nombre. El `id` es el que piden met_list_integration_tools y, para conectarla con API key o token, met_set_skill_credentials (como `mcp_id`); los campos que pide salen de met_get_skill_setup de la habilidad que la usa. Las que se conectan con inicio de sesión (Google, Meta) se conectan desde la app. Nunca devuelve credenciales. No consume Energía.

_Scope:_ `integrations:read`

### `met_list_integration_tools`

Lista las acciones que expone una integración (nombre, qué hace y qué datos pide). Sirve para responder «¿qué puedo hacer con X?» antes de dársela a un Met. Para una integración de tu propio servidor, Meteor le pregunta a ese servidor en el momento, así que tarda un poco más y falla si el servidor no responde. El `integration_id` sale de met_list_integrations. No consume Energía.

_Scope:_ `integrations:read`

### `met_list_events`

Los eventos de la cuenta de los últimos 30 días, del más reciente al más viejo: conversaciones que pasaron a una persona (`conversation.handoff`), mensajes recibidos y enviados, contactos creados, tareas completadas, ejecuciones de Mets que fallaron (`run.failed`), automatizaciones con error, plantillas aprobadas o rechazadas, Energía baja o agotada (`billing.energy.low`, `billing.energy.depleted`), recargas y más. Responde «¿qué pasó recientemente en mi cuenta?». Filtra con `types` y pagina con `starting_after`. Solo aparecen los tipos que tu key tiene permiso de leer. Para quién cambió qué registro usa met_list_activity. No consume Energía.

_Scope:_ `events:read`

### `met_get_event`

Un evento puntual con todo lo que trae (`data`): el contacto, el mensaje, la ejecución o el cobro al que se refiere. El id sale de met_list_events. Responde 404 si el evento ya salió de la ventana de 30 días o si tu key no puede leer ese tipo. No consume Energía.

_Scope:_ `events:read`

### `met_list_activity`

Los últimos cambios hechos en la cuenta, del más reciente al más viejo: qué registro se creó, editó o borró (`entity_type`, `entity_id`, `action`), qué campos cambiaron (`diff`: de qué valor a qué valor) y quién lo hizo (`user_id`; vacío si fue un Met, un canal o una key de API). Responde «¿quién cambió esto?» o «¿qué se tocó hoy?». Por defecto no trae el registro completo antes y después; pídelo con `detail: true` solo si necesitas ver lo que se borró. No consume Energía.

_Scope:_ `events:read`

### `met_list_custom_connectors`

Los servidores MCP propios que el negocio conectó en Met (Conexiones › Conector propio): nombre, estado (`connected`, `needs_reauth`…), si tiene credencial configurada (`credential_status.configured`) y sus acciones, encendidas y apagadas. La URL sale solo con su dominio y la credencial nunca sale. Conectar uno nuevo se hace desde Met. No consume Energía.

_Scope:_ `integrations:read`

### `met_get_custom_connector`

Un conector propio con todas sus acciones (`actions[].name`, si está encendida y por qué se apagó) y las descartadas. El `connector_id` sale de met_list_custom_connectors. La credencial nunca sale. No consume Energía.

_Scope:_ `integrations:read`

### `met_test_custom_connector`

Vuelve a conectarse al servidor del conector con la credencial guardada, trae su lista de acciones y actualiza el estado. Las acciones nuevas entran según las reglas del alta; las que se apagaron siguen apagadas. Si el servidor rechaza la credencial, el conector queda en `needs_reauth` y hay que renovarla desde Met. No ejecuta ninguna acción del tercero. No consume Energía.

_Scope:_ `integrations:manage`

### `met_set_custom_connector_actions`

Define qué acciones del conector quedan APAGADAS. `disabled` es la lista COMPLETA de apagadas (con su `actions[].name`): reemplaza a la anterior y todo lo que no esté queda encendido. Encender una acción les da a los Mets algo que el tercero hace de verdad (puede borrar, cobrar o escribir), así que lee antes met_get_custom_connector, dile a la persona qué se enciende y qué se apaga, y exige `confirm: true`. No consume Energía.

_Scope:_ `integrations:manage`

## Para leer entero

- [Operación del workspace](https://developers.meteor.com.co/guias/operacion-del-workspace.md) — Consumo y facturación, archivos, conversaciones, recordatorios, autopiloto, grupos de agentes y Mi negocio — lo que se consulta cuando ya estás en producción.
- [Límites y cuotas](https://developers.meteor.com.co/guias/limites.md) — Límite diario de peticiones por workspace, rate limit por key, cabeceras, cuota mensual de los planes Developer y Tech Partner, y qué hacer con cada 429.
- [Eventos](https://developers.meteor.com.co/guias/eventos.md) — Escucha los eventos del workspace en vivo por SSE, o léelos del registro de los últimos 30 días.
- [Webhooks entrantes](https://developers.meteor.com.co/guias/webhooks.md) — Registra endpoints que reciben eventos de terceros, con firma HMAC, y conéctalos a un flujo.
- [Conversiones para Meta y Google Ads](https://developers.meteor.com.co/guias/conversiones.md) — Avísale a Meta y a Google Ads qué compras, citas y leads salieron de tus anuncios, pasando por la compuerta que decide qué califica.

---

Si una de estas herramientas no aparece en tu cliente MCP, tu API key no tiene su
scope. No es un error del servidor: el catálogo se filtra por lo que la key puede
hacer. Revisa los scopes de la key antes de buscar la herramienta por otro nombre.
