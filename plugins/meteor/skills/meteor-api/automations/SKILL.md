---
name: meteor-api-automations
description: Ejecutar pasos definidos de antemano, cuando no hace falta que un Met decida.
---

# Flujos y automatizaciones

**Cuándo:** Ejecutar pasos definidos de antemano, cuando no hace falta que un Met decida.

Cubre 27 herramienta(s) de Meteor (Automatizaciones, Flujos).

## Herramientas

### `met_list_flows`

Lista los flujos (automatizaciones) del workspace y da el id que necesita met_run_flow. Un flujo ejecuta pasos definidos de antemano; cuando lo que hace falta es decidir sobre la marcha, va un Met con met_run_agent.

_Scope:_ `automations:read`

### `met_run_flow`

Dispara un flujo del workspace y devuelve el id de su ejecución. Úsalo cuando el resultado no puede depender del criterio del modelo: cobrar, despachar, notificar. Sus pasos de lógica, datos y mensajería no gastan Energía; solo los que usan IA (Pedirle a Met, imagen, video). Arranca en segundo plano — con el id devuelto, met_get_flow_run dice en qué quedó.

_Scope:_ `automations:execute`

### `met_get_flow_run`

Estado y nodos de una ejecución de flujo. Úsalo con el id que devolvió met_run_flow para saber cómo terminó.

_Scope:_ `automations:read`

### `met_list_flow_nodes`

Empieza por aquí para armar o editar un flujo. Sin `types` devuelve el índice de nodos (tipo, para qué sirve, campos obligatorios y salidas); con `types` devuelve el detalle completo (todos los campos, opciones y valores por defecto) de los que vas a usar. En los campos de texto se referencian datos anteriores con @{trigger.payload.<campo>} (lo que trae el disparador) o @{node:<id>.<campo>} (la salida de un nodo anterior). Los marcados `testable` se pueden probar con met_test_flow_node. Al pedir "mcp.call" trae también las integraciones que ese nodo puede llamar (`mcps`). Orden de trabajo: este catálogo → met_create_flow / met_update_flow → met_test_flow_node → met_publish_flow. No consume Energía.

_Scope:_ `automations:read`

### `met_list_triggers`

Qué eventos pueden arrancar un flujo solo: un mensaje entrante, un cambio en un item, una fecha, un horario recurrente, un webhook… Sin `types` devuelve el índice (tipo, para qué sirve, condiciones obligatorias); con `types`, las condiciones completas y qué datos entrega cada uno al flujo (`exposes`). El `type` es el `trigger_type` que pide met_create_automation (o una entrada de `triggers` en el nodo trigger.start). Los que tienen `enabled: false` todavía no funcionan. No consume Energía.

_Scope:_ `automations:read`

### `met_get_flow`

Devuelve un flujo con su borrador (`draft_definition`: los nodos y conexiones que se editan), si está publicado, si el borrador tiene cambios sin publicar (`has_unpublished_changes`) y las automatizaciones que lo disparan. El id sale de met_list_flows. Léelo SIEMPRE antes de met_update_flow: el borrador se reemplaza entero. Los secretos de los nodos salen como "[oculto]"; déjalos así al guardar y se conservan. No consume Energía.

_Scope:_ `automations:read`

### `met_create_flow`

Crea un flujo nuevo en borrador. Con `draft_definition` le guarda de una vez los nodos y conexiones (si no, nace vacío).

_Scope:_ `flows:write`

### `met_update_flow`

Guarda cambios en el BORRADOR de un flujo; lo publicado sigue corriendo igual hasta met_publish_flow. `draft_definition` REEMPLAZA el borrador entero: lee el actual con met_get_flow, edítalo y manda la definición completa. Si la nueva deja nodos por fuera exige `confirm: true`.

_Scope:_ `flows:write`

### `met_test_flow_node`

Ejecuta UN nodo del borrador con datos de muestra y devuelve su salida real, para mapear los nodos siguientes contra datos de verdad en vez de adivinarlos. Solo sirve en los nodos de petición (los `testable` de met_list_flow_nodes: http.request, mcp.call). Prueba el BORRADOR: guárdalo antes con met_update_flow. La llamada es REAL: una petición POST crea lo que crearía en producción, y una acción de integración que cobra (búsqueda web, generar imagen) gasta Energía igual que en una ejecución. No crea una ejecución ni corre el resto del flujo.

_Scope:_ `automations:execute`

### `met_publish_flow`

Pone el borrador en producción: reemplaza la versión publicada (cada publicación queda en el historial, met_list_flow_versions) y desde ese momento los disparadores del flujo —los del nodo trigger.start y sus automatizaciones— ejecutan esta versión, con sus efectos reales (mensajes, cobros, avisos). Por eso exige `confirm: true`. Solo valida la estructura: revisa antes la `validation` de met_update_flow. Publicar no consume Energía; cada ejecución sí, según sus nodos.

_Scope:_ `automations:execute`

### `met_list_flow_versions`

Lista las publicaciones de un flujo, de la más nueva a la más vieja: cada vez que alguien lo publica (en la app, por API o con met_publish_flow) queda una versión con quién, cuándo, cuántos nodos y la huella de lo publicado (`definition_hash`: dos versiones con la misma huella publicaron lo mismo). Para ver una completa, met_get_flow_version; para volver a ella, met_restore_flow_version. No consume Energía.

_Scope:_ `automations:read`

### `met_get_flow_version`

Devuelve la definición que quedó publicada en una versión del historial del flujo (`definition`). El `version_id` sale de met_list_flow_versions. Los secretos de los nodos salen como "[oculto]". No consume Energía.

_Scope:_ `automations:read`

### `met_restore_flow_version`

Copia la definición de una versión del historial (met_list_flow_versions) al BORRADOR del flujo. No publica: lo que está corriendo sigue igual hasta met_publish_flow. Reemplaza el borrador actual, así que exige `confirm: true`: confírmalo antes con la persona. Si el borrador tiene cambios sin publicar responde `draft_has_unpublished_changes` y no toca nada: dile a la persona que se perderían, y solo si acepta vuelve a llamarla con `force: true`. No consume Energía.

_Scope:_ `flows:write`

### `met_list_flow_runs`

Las ejecuciones de un flujo, de la más reciente a la más vieja, con su estado (running, waiting, success, failed, cancelled) y su error. Es lo primero para saber si un flujo publicado se está disparando y por qué falla; el detalle nodo por nodo de una sale con met_get_flow_run. No consume Energía.

_Scope:_ `automations:read`

### `met_cancel_flow_run`

Detiene una ejecución en curso o en espera: no arranca más nodos y la marca como cancelada. Una generación de imagen o video que ya estaba corriendo termina y se cobra igual. El id sale de met_list_flow_runs o de met_run_flow.

_Scope:_ `automations:write`

### `met_duplicate_flow`

Crea una copia en borrador del BORRADOR de un flujo, sin sus disparadores: nace inerte hasta que la publiques. Sirve para probar una variante sin tocar la que está en uso. No consume Energía.

_Scope:_ `flows:write`

### `met_import_flow`

Trae un flujo exportado (de otro workspace o de un repositorio). Por defecto es un ensayo (`dry_run: true`): valida el documento y lista las dependencias que hay que resolver (Mets, colecciones, integraciones), sin crear nada. Con `dry_run: false` lo crea en borrador, usando los `bindings` que resuelven esas dependencias. Con `target_flow_id` sobrescribe el borrador de ese flujo en vez de crear otro, y exige `confirm: true`. Importar nunca publica. No consume Energía.

_Scope:_ `flows:write`

### `met_delete_flow`

Archiva un flujo: sale de met_list_flows y sus disparadores dejan de ejecutarlo. Conserva su historial, pero desde aquí no se puede desarchivar. Exige `confirm: true`. Si solo quieres que deje de dispararse, pausa su automatización con met_update_automation.

_Scope:_ `flows:write`

### `met_list_automations`

Las automatizaciones del workspace: qué disparador arranca qué flujo, y si están encendidas (`enabled`) o pausadas (con `paused_reason` si las frenó el control de bucles). Incluye los procesos administrados (`is_system_managed`), que solo se pausan o se les cambia el horario. Con `flow_id` muestra solo las de ese flujo. El detalle sale con met_get_automation. No consume Energía.

_Scope:_ `automations:read`

### `met_get_automation`

Una automatización completa: su disparador y condiciones (`conditions`), el flujo que ejecuta, si está encendida, su última ejecución y, si es un proceso administrado, qué se le puede cambiar (`capabilities`). Léela antes de met_update_automation: `conditions` se reemplaza entera. No consume Energía.

_Scope:_ `automations:read`

### `met_create_automation`

Conecta un disparador con un flujo PUBLICADO (si no lo está, publícalo antes con met_publish_flow). El `trigger_type` y las condiciones obligatorias salen de met_list_triggers; ej. todos los días hábiles a las 9: trigger_type "recurrent", conditions { "recurrence_pattern": "0 9 * * 1-5" }. Queda encendida al crearla: desde ese momento el flujo corre solo, con efectos reales, y cada ejecución gasta la Energía de sus nodos. Si el flujo ya declara ese disparador en su nodo trigger.start, no lo repitas aquí o correrá dos veces.

_Scope:_ `automations:write`

### `met_update_automation`

Pausa (`enabled: false`) o reactiva (`enabled: true`) una automatización, o cambia su nombre, condiciones o el flujo que ejecuta. Solo cambia lo que mandes; `conditions` se REEMPLAZA entera (léela con met_get_automation). A un proceso administrado solo se le puede cambiar `enabled`; su horario va con met_schedule_automation. Reactivar una que frenó el control de bucles la vuelve a poner a correr.

_Scope:_ `automations:write`

### `met_schedule_automation`

Cambia cuándo corre una automatización recurrente, propia o proceso administrado, sin tocar sus otras condiciones. Acepta cron de cinco partes en la zona horaria del workspace, por defecto la de Colombia (ej. "0 9 * * 1-5" = días hábiles a las 9:00) o un preset: hourly, daily_9am, weekly_mon_9am. Un proceso administrado solo acepta los horarios que declara seguros. Para crear una nueva usa met_create_automation con trigger_type "recurrent".

_Scope:_ `automations:write`

### `met_run_automation_now`

Corre ahora una automatización recurrente (o un proceso administrado con `manual_run`), sin esperar su horario. Es una ejecución REAL: hace lo mismo que haría sola —manda los mensajes, escribe los datos— y gasta la Energía de sus nodos; por eso exige `confirm: true`. Tiene que estar encendida. Para probar un flujo sin efectos masivos, usa met_test_flow_node sobre un nodo.

_Scope:_ `automations:execute`

### `met_delete_automation`

Elimina una automatización propia: el flujo deja de dispararse por ella (el flujo no se borra). No se recupera; exige `confirm: true`. Un proceso administrado no se elimina: se pausa con met_update_automation y `enabled: false`, que además es reversible. Si nació del nodo trigger.start de un flujo, quítala también de ahí o volverá al publicarlo.

_Scope:_ `automations:write`

### `met_get_met_followups`

Lee SOLO los seguimientos del nodo del Met (`agent.handoff`) de un flujo, sin traer el flujo entero: cuándo sale cada uno, si es una instrucción al Met (hasta 24 h) o un flujo con plantilla (más de 24 h), su condición «solo si…», si cuenta solo el horario de atención y la espera para agrupar mensajes. Dice además si lo publicado es distinto del borrador y si algún seguimiento apunta a un flujo borrado o sin publicar (ese no sale). El flujo del canal sale de met_list_channels o met_list_flows; si no tiene uno propio, es el Flujo principal. Con varios nodos de Met, pasa `node_id`. No consume Energía.

_Scope:_ `automations:read`

### `met_set_met_followups`

Reemplaza la lista de seguimientos del nodo del Met de un flujo y no toca nada más: los demás nodos, las conexiones y los secretos quedan como estaban. `followups` es la lista COMPLETA (una vacía los quita todos); léela antes con met_get_met_followups. Cada seguimiento sale `delay_minutes` después del último mensaje sin respuesta: hasta 1440 (24 h) es una `instruction` al Met, que retoma con sus palabras y puede contar solo el horario de atención (`business_hours_only`); después de 24 h es un `flow_id` publicado que manda la plantilla de WhatsApp. La `condition` es el «solo si…» y se evalúa al salir: úsala para parar (estado No calificado, cita agendada, no contactar). Si el contacto responde, los pendientes se cancelan solos. Lo que no cumple se rechaza con el porqué, y la respuesta trae `warnings` para condiciones que no van a coincidir nunca. Guarda el BORRADOR: no corre hasta met_publish_flow, que al publicar copia los seguimientos a los contactos que ya atiende ese Met; si la respuesta trae `other_unpublished_changes: true`, el borrador tiene además otros cambios sin publicar y publicar los pondría en producción también: díselo a la persona antes. Si alguien edita el mismo flujo en el panel a la vez, el último en guardar gana. No consume Energía.

_Scope:_ `flows:write`

## Para leer entero

- [Funciones y flujos](https://developers.meteor.com.co/guias/funciones-y-flujos.md) — Haz que tu Met llame a tu propio backend: una Función con handler HTTP o un flujo, vinculada al Met.

---

Si una de estas herramientas no aparece en tu cliente MCP, tu API key no tiene su
scope. No es un error del servidor: el catálogo se filtra por lo que la key puede
hacer. Revisa los scopes de la key antes de buscar la herramienta por otro nombre.
