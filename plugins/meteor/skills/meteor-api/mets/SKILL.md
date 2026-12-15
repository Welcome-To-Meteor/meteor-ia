---
name: meteor-api-mets
description: Correr un agente sobre un input, elegir cuál lo atiende, ver qué herramientas tiene o qué dejó esperando aprobación.
---

# Ejecutar y configurar Mets

**Cuándo:** Correr un agente sobre un input, elegir cuál lo atiende, ver qué herramientas tiene o qué dejó esperando aprobación.

Cubre 37 herramienta(s) de Meteor (Runs, Agents, Skills, Funciones, approvals).

## Herramientas

### `met_run_agent`

Ejecuta el agente (Met) del workspace sobre un input y devuelve su salida. Debita Energía por run. Es el corazón del plano agéntico: un agente externo invocando a los Mets del workspace como una tool. Para pasos fijos usa un flujo (met_run_flow) o una Función; un Met solo donde hace falta juicio. Pasa `met` si ya sabes cuál: sin él, el orquestador rutea y puede delegar, que es otra ejecución. Para una extracción aislada, sin herramientas ni contexto, la API acepta `tool_policy: "none"` con un `met` fijo (met_call_write_operation sobre ApiRunsController_create). `attachments` le pasa al Met hasta 4 imágenes o PDF para que los vea (PNG, JPEG, WebP o PDF; máx. 5 MB cada uno y 15 MB entre todos): `{ url }` si ya están en una URL https, o `{ data_base64, mime_type, name }` para un archivo LOCAL — lee el archivo del disco, codifícalo en base64 y pásalo así; Met lo guarda como archivo privado del workspace. Leer los adjuntos también gasta Energía, en proporción a su tamaño. Para un trabajo de varios turnos (p. ej. con Clip: guion, cambios, grabar y producir un video), pasa en cada llamada el `conversation_id` que devolvió la anterior: sin él cada run empieza de cero y el Met no recuerda lo que ya hizo.

_Scope:_ `runs:execute`

### `met_list_agents`

Lista los agentes (Mets) del workspace con su nombre. El nombre es lo que se pasa como `met` en met_run_agent para elegir cuál ejecuta; si se omite, el orquestador rutea solo.

_Scope:_ `agents:read`

### `met_get_run`

Devuelve el estado y la salida de un Run ya ejecutado, por su id (run_...). No hace falta para met_run_agent, que espera al Met y ya trae la salida: esta tool es para consultar un run anterior o el de otra sesión.

_Scope:_ `runs:read`

### `met_list_runs`

Lista los Runs recientes del workspace, más nuevos primero. Es una ventana de los últimos (100 como máximo, 20 por defecto) y no acepta cursor: sirve para ver qué pasó hace poco, no para recorrer el historial completo.

_Scope:_ `runs:read`

### `met_list_skills`

Lista las habilidades (skills) instaladas en el workspace. Una habilidad es lo que le da capacidades nuevas a un Met, así que esto responde "qué sabe hacer este workspace" antes de pedirle algo a un Met.

_Scope:_ `skills:read`

### `met_list_attention_groups`

Lista los grupos de atención del workspace (equipos de PERSONAS, no Mets) con sus miembros: `id`, nombre y correo de cada asesor. De aquí salen el `user_id` y el `group_id` que pide met_assign_conversation. `auto_assign: true` significa que el grupo reparte solo los chats nuevos en rotación. No consume Energía.

_Scope:_ `agents:read`

### `met_get_agent`

Devuelve un Met con todo lo que define su comportamiento: nombre, cargo, misión, su prompt (`instructions`), el modelo (`tier`: agil, brillante o genio), si está activo, las acciones que tiene apagadas y las habilidades que tiene vinculadas. El id sale de met_list_agents. Léelo SIEMPRE antes de met_update_agent: al cambiar el prompt se reemplaza entero. No consume Energía.

_Scope:_ `agents:read`

### `met_create_agent`

Crea un Met nuevo. Lo que define cómo se comporta es su prompt (`instructions`): quién es, a qué se dedica, cómo habla y qué debe y no debe hacer. El modelo decide cuánto piensa: `agil` es el más rápido y el que menos Energía gasta por respuesta, `brillante` es el equilibrio, `genio` razona mejor y gasta más; para tareas acotadas (clasificar, extraer, escribir una frase) usa `agil`. Recién creado no tiene habilidades ni Funciones, así que solo conversa: sigue con met_list_agent_skills y met_link_agent_skill. Crear no consume Energía; cada respuesta del Met sí.

_Scope:_ `agents:write`

### `met_update_agent`

Cambia el nombre, cargo, misión, prompt (`instructions`), modelo o estado de un Met. Solo cambia lo que mandes. El prompt se REEMPLAZA entero: lee el actual con met_get_agent, edítalo y manda el texto completo; por eso cambiar `instructions` exige `confirm: true`. El prompt anterior queda en el historial de versiones del Met (met_list_prompt_versions) y se puede restaurar con met_restore_prompt_version; cada cambio de modelo, herramientas o prompt deja además una versión de la configuración completa (met_list_config_versions). Subir el modelo a `genio` hace que cada respuesta gaste más Energía; para tareas acotadas basta `agil`, y un Met con pocas herramientas activas (met_set_agent_disabled_tools) gasta menos en cada turno. `active: false` lo pone de vacaciones (deja de atender). Aplica desde la siguiente conversación.

_Scope:_ `agents:write`

### `met_list_prompt_versions`

Lista las versiones anteriores del prompt de un Met, de la más nueva a la más vieja: cada vez que alguien cambia su prompt (en la app, por API, por este conector o con un entrenamiento) el que se reemplaza queda aquí. Trae quién lo cambió, por dónde (`source`), el largo y los primeros 160 caracteres. Para leer una completa usa met_get_prompt_version; para volver a ella, met_restore_prompt_version. No consume Energía.

_Scope:_ `agents:read`

### `met_get_prompt_version`

Devuelve el prompt completo (`content`) de una versión del historial de un Met. El `version_id` sale de met_list_prompt_versions. No consume Energía.

_Scope:_ `agents:read`

### `met_restore_prompt_version`

Vuelve a poner como prompt actual de un Met el de una versión del historial (met_list_prompt_versions). El prompt que tiene ahora no se pierde: queda guardado como versión nueva. Cambia cómo responde el Met desde la siguiente conversación, así que exige `confirm: true`: confírmalo antes con la persona.

_Scope:_ `agents:write`

### `met_list_config_versions`

Lista las versiones de la configuración de un Met, de la más nueva a la más vieja: cada vez que cambian sus herramientas apagadas, sus reglas de herramientas, su nivel, sus habilidades o Funciones vinculadas o su prompt —por la app, la API, este conector o el propio Met— queda el estado completo que resultó, con quién, por dónde (`source`) y qué cambió (`changes`). La versión 1 con `initial` es cómo estaba antes del primer cambio registrado. Para ver una completa, met_get_config_version; para volver a ella, met_restore_config_version. No consume Energía.

_Scope:_ `agents:read`

### `met_get_config_version`

Devuelve una versión del historial de la configuración: nivel (`level`), herramientas apagadas, reglas de herramientas, habilidades y Funciones vinculadas (con su nombre) y su prompt (`prompt.is_current` dice si es el de hoy; si no, `prompt.prompt_version_id` es la versión de met_get_prompt_version con ese texto). El `version_id` sale de met_list_config_versions. No consume Energía.

_Scope:_ `agents:read`

### `met_restore_config_version`

Deja el Met exactamente con la configuración de una versión del historial (met_list_config_versions): herramientas apagadas, reglas, nivel, habilidades y Funciones, en un solo paso. Con `include_prompt: true` vuelve también a su prompt. No borra nada: deja una versión nueva «Restaurada desde N». Cambia cómo responde el Met (y lo que gasta, si cambia el nivel) desde la siguiente conversación, así que exige `confirm: true`: confírmalo antes con la persona. Si una habilidad o Función de esa versión ya no existe responde 409 y no cambia nada. Si el modelo de esa versión ya no existe, la restaura a su nivel.

_Scope:_ `agents:write`

### `met_list_agent_skills`

Lista las habilidades que este Met puede tener —las del workspace y las de la tienda— con si ya está vinculada (`linked`) y su estado: `active` funciona, `pending_credentials` está vinculada pero NO va a funcionar hasta que cargues sus credenciales (met_get_skill_setup y met_set_skill_credentials), `inactive` no está en uso. De aquí sale el `id` que pide met_link_agent_skill. No consume Energía.

_Scope:_ `skills:read`

### `met_link_agent_skill`

Vincula una habilidad a un Met (el id sale de met_list_agent_skills). Si es de la tienda, se copia al workspace y la respuesta trae el `skill_id` NUEVO: usa ese de ahí en adelante. Una habilidad que pide credenciales queda vinculada pero sin funcionar (`status: pending_credentials`); en ese caso sigue con met_get_skill_setup. Repetirlo no duplica nada.

_Scope:_ `skills:manage`

### `met_get_skill_setup`

Dice si una habilidad está lista (`status`) y, por cada conexión que usa, si ya está conectada (`connected`), qué credenciales pide (`credentials_required`: nombre y tipo de cada campo) y qué acciones expone. El `mcp_id` de la conexión sin conectar es el que pide met_set_skill_credentials. Úsala también después de guardar credenciales para confirmar que quedó en `active`. Nunca devuelve credenciales. No consume Energía.

_Scope:_ `skills:read`

### `met_unlink_agent_skill`

Desvincula una habilidad de un Met. La habilidad sigue en el workspace y en los demás Mets, y se puede volver a vincular con met_link_agent_skill. Aplica desde la siguiente conversación.

_Scope:_ `skills:manage`

### `met_list_functions`

Lista las Funciones del workspace: acciones propias que un Met puede ejecutar (por dentro corren un flujo tuyo o llaman a tu servidor). Existir no alcanza: el Met solo la usa si está vinculada (met_link_agent_function). No consume Energía.

_Scope:_ `functions:read`

### `met_create_function`

Crea una Función: una acción propia que un Met puede ejecutar, como "consultar_pedido". Por dentro corre un flujo (`flow_id`, de met_list_flows) o llama a tu servidor (`http`). La `descripcion` y los `parameters` no son documentación: son lo que el Met lee para decidir cuándo usarla y con qué datos, así que escríbelos para él. Con `http`, Meteor hace una llamada de prueba a tu URL al guardarla. Cada vez que un Met la ejecuta corre el flujo y gasta Energía. Después vincúlala con met_link_agent_function.

_Scope:_ `functions:write`

### `met_update_function`

Cambia una Función existente: su descripción, parámetros, el flujo o servidor que ejecuta, o la apaga (`activo: false`). Solo cambia lo que mandes; `parameters` se reemplaza como lista completa. El cambio lo ven TODOS los Mets que la tienen vinculada desde su siguiente conversación. Si cambias `http`, Meteor hace una llamada de prueba a la URL nueva.

_Scope:_ `functions:write`

### `met_link_agent_function`

Vincula una Función a un Met para que pueda ejecutarla. Repetirlo no duplica nada. Para comprobar que el Met la ve, usa met_list_agent_tools.

_Scope:_ `functions:write`

### `met_unlink_agent_function`

Desvincula una Función de un Met. La Función sigue existiendo y vinculada a los demás Mets; se puede volver a vincular con met_link_agent_function.

_Scope:_ `functions:write`

### `met_list_agent_tools`

Lista todas las acciones que el Met tiene a mano en una conversación (de sus habilidades, sus Funciones y las nativas de Meteor), con cuáles están apagadas (`disabled`). Es el diagnóstico de "el Met no usa mi herramienta": si no aparece aquí, no está vinculada o le faltan credenciales. Los `name` son los que pide met_set_agent_disabled_tools. No consume Energía.

_Scope:_ `agents:read`

### `met_set_agent_disabled_tools`

Apaga o vuelve a prender acciones puntuales SOLO para este Met, sin tocar la habilidad ni a los demás Mets. Sirve para darle una habilidad amplia dejándole solo lo que debe hacer (ej. que pueda consultar la agenda pero no cancelar citas). Los nombres salen de met_list_agent_tools. Solo cambia las que mandes: las demás quedan como estaban.

_Scope:_ `skills:manage`

### `met_list_agent_handoff_rules`

Las reglas con que Meteor acepta que un Met pase el chat a una persona por un motivo del negocio («TH-1: quiere comprar más de un inmueble»), con lo que hace falta para que cada una se acepte (`accepted_when`) y un diagnóstico: códigos que el prompt del Met cita y no están declarados (esos traspasos se rechazan en silencio), reglas declaradas que el prompt no menciona (el Met no las va a usar), reglas de palabras sin palabras y si el Met tiene apagada la herramienta de traspaso o no tiene misión. Pedir una persona o una falla de una herramienta no necesitan regla. No consume Energía.

_Scope:_ `agents:read`

### `met_set_agent_handoff_rule`

Declara (o reemplaza, si ya existe ese código) UNA regla por la que el Met puede pasar el chat a una persona; las demás reglas del Met no se tocan. Al traspasar, el Met cita el `code` y Meteor verifica la prueba que pide `evidence`: `message` = el cliente escribió alguna de las `keywords` desde la última respuesta; `attachment` = mandó un archivo o una imagen; `judgment` = basta el criterio del Met. Escribe además la regla con su código en el prompt del Met (met_update_agent): el Met solo cita lo que su prompt le dice. La respuesta trae el diagnóstico de todas las reglas. No consume Energía.

_Scope:_ `agents:write`

### `met_remove_agent_handoff_rule`

Quita UNA regla de traspaso del Met por su código; las demás no se tocan. Desde ese momento, un traspaso que la cite se rechaza y el Met sigue atendiendo: si el prompt del Met todavía la menciona, quítala también ahí (met_update_agent). Se puede volver a declarar con met_set_agent_handoff_rule. No consume Energía.

_Scope:_ `agents:write`

### `met_create_attention_group`

Crea un grupo de atención vacío (un equipo de PERSONAS que atiende chats, no de Mets). Después suma a cada asesor con met_add_attention_group_member. Antes de crear uno, mira con met_list_attention_groups si ya existe. No consume Energía.

_Scope:_ `agents:write`

### `met_update_attention_group`

Cambia el nombre de un grupo y/o enciende o apaga su reparto automático (`auto_assign: true` reparte los chats que entran al grupo entre sus miembros, por turnos). No toca sus miembros ni las conversaciones ya asignadas. Manda al menos uno de los dos. Si mandas los dos son dos pasos: primero el nombre y después el reparto; si el segundo falla, el nombre ya quedó cambiado. No consume Energía.

_Scope:_ `agents:write`

### `met_add_attention_group_member`

Suma a una persona del equipo (un usuario que ya existe en el negocio) a un grupo de atención: desde ahí le pueden llegar los chats del grupo. No crea cuentas ni manda invitaciones. Solo personas: un Met no se suma a un grupo de atención, y la persona tiene que tener el rol «Agente de chat» en el negocio. El `user_id` de alguien que ya está en otro grupo sale de met_list_attention_groups; el de alguien nuevo, de la lista de personas del negocio (WorkspaceMembersController_list por met_call_read_operation, si el token tiene `members:read`); si no, pídeselo a la persona. No consume Energía.

_Scope:_ `agents:write`

### `met_remove_attention_group_member`

Saca a una persona de un grupo de atención: deja de recibir los chats del grupo. Su cuenta, sus permisos y las conversaciones que ya tiene asignadas no se tocan, y se puede volver a sumar con met_add_attention_group_member. No consume Energía.

_Scope:_ `agents:write`

### `met_set_attention_group_rules`

Guarda las reglas «si el campo del contacto … → este asesor» del grupo. Cuando un chat del grupo necesita asesor gana la PRIMERA regla que coincide; si ninguna coincide sigue el reparto normal. `rules` es la lista COMPLETA y ordenada: reemplaza a la anterior, y una lista vacía borra todas. Lee las reglas actuales con met_list_attention_groups antes de cambiarlas. Cada persona de una regla tiene que ser miembro del grupo. Operadores: `in` (el campo es uno de `values`), `contains` (contiene alguno) y `member` (el valor del campo nombra al asesor; va con `values: []` y `user_id: null`). No consume Energía.

_Scope:_ `agents:write`

### `met_set_attention_group_topics`

Configuración avanzada: con temas, cada tema lleva su propio turno con los mismos miembros (cuando un Met o un flujo mete un chat al grupo diciendo el tema, le toca al siguiente de la fila de ese tema). `topics` es la lista COMPLETA y reemplaza a la anterior; vacía vuelve a una sola fila. No distinguen mayúsculas ni tildes y no se repiten. No consume Energía.

_Scope:_ `agents:write`

### `met_list_approvals`

Las acciones que un Met pidió y que no se ejecutan hasta que una persona del negocio las aprueba: publicar en redes, cobrar, facturar, gastar pauta, enviar una plantilla que Meta cobra o borrar. Cada una trae qué acción es, sobre qué, qué Met la pidió, su estado (`pending` espera, `approved` se está haciendo, `executed`, `failed`, `rejected`), quién decidió y qué salió. Responde «¿qué tengo pendiente de aprobar?» con `status: "pending"`. Desde aquí NO se aprueba ni se rechaza: dile a la persona que lo haga en Met (la tarjeta del chat, el Inicio o WhatsApp). No consume Energía.

_Scope:_ `approvals:read`

### `met_get_approval`

Una aprobación con todo su detalle: la acción, los datos para decidir, lo que redactó el Met, quién la decidió y cuándo, y el resultado (con las piezas que produjo, si se ejecutó). El id sale de met_list_approvals o del `approval_id` de un Run que quedó esperando. No consume Energía.

_Scope:_ `approvals:read`

## Para leer entero

- [Ejecutar Mets (Runs)](https://developers.meteor.com.co/guias/ejecutar-agentes.md) — Ejecuta un agente de IA (Met) por API REST con POST /workspaces/{id}/runs, con memoria opcional, y lee el resultado desde el SDK o con curl.
- [Aprobaciones humanas](https://developers.meteor.com.co/guias/aprobaciones-humanas.md) — Entérate de las acciones que un Met dejó esperando la aprobación de una persona —publicar, cobrar, facturar, gastar pauta— y de cómo terminaron.
- [Streaming (SSE)](https://developers.meteor.com.co/guias/streaming.md) — Recibe los eventos del run en vivo, evento por evento, con Server-Sent Events.
- [Mets y sus herramientas](https://developers.meteor.com.co/guias/mets-y-herramientas.md) — Crea y ajusta Mets, mira qué herramientas ve cada uno y controla a qué colecciones puede acceder.
- [Skills](https://developers.meteor.com.co/guias/skills.md) — Dale capacidades nuevas a un Met — actívalas del catálogo, guarda sus credenciales y vincúlalas.
- [Mostrar un run en vivo en tu UI](https://developers.meteor.com.co/guias/receta-streaming.md) — Pasar el stream del Met desde tu backend hasta el navegador, palabra por palabra, sin exponer la key y sin perder el resultado si el stream se corta.

---

Si una de estas herramientas no aparece en tu cliente MCP, tu API key no tiene su
scope. No es un error del servidor: el catálogo se filtra por lo que la key puede
hacer. Revisa los scopes de la key antes de buscar la herramienta por otro nombre.
