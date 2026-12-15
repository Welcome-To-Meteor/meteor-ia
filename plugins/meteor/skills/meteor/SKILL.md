---
name: meteor
description: Cómo trabajar dentro de una cuenta de Meteor (Met) con el conector de Meteor. Qué hay en una cuenta (Mets, Mi negocio, contactos y conversaciones, canales de WhatsApp, colecciones, flujos, automatizaciones, difusiones, agenda, sitios, Mediateca, Meteor Studio, Energía), qué herramienta usar para cada cosa y las reglas que no se rompen (escribirle a clientes reales, difusiones, la ventana de 24 horas, cambiar un Met que está atendiendo). Úsala siempre que la persona pida consultar, construir o cambiar algo en su cuenta de Meteor o de Met, o hable de sus Mets, sus chats, sus contactos, sus colecciones o sus flujos.
---

# Trabajar en una cuenta de Meteor

Meteor es la plataforma de **Mets**: agentes de IA que atienden a los clientes de un negocio por WhatsApp, la web,
Instagram y Messenger, y que hacen trabajo por dentro (redes, pauta, diseño, videos, métricas). A la app también se
le dice **Met**. Con este plugin, tú trabajas en la cuenta de la persona con el conector de Meteor (las herramientas
`met_*`), con la API key que ella le dio al plugin: ves y cambias lo mismo que ella en el panel, dentro de los
permisos de esa key.

## Antes de empezar

1. **`met_whoami`**: con qué cuenta (workspace) estás y qué permisos tiene la key. Una key es de una sola cuenta.
2. Si una herramienta no aparece o responde `missing_scope`, a la key le falta ese permiso. Dile a la persona cuál
   (por ejemplo `contacts:write`) y cómo arreglarlo: en Meteor, **Ajustes → Desarrolladores**, editar los permisos
   de la key (o crear otra), y si cambió la key, `/plugin configure meteor@meteor` y abrir Claude Code de nuevo.
3. Si el conector no responde (`401`), la key no es válida o la revocaron: mismo camino.

## Qué hay en una cuenta y con qué se toca

Cada herramienta trae en su descripción cómo se usa; esto es el mapa para saber cuál buscar.

| Pieza | Qué es | Herramientas |
|---|---|---|
| **Mets** | Los agentes de la cuenta: su nombre, cargo, misión, prompt, modelo (`agil`, `brillante`, `genio`), herramientas y habilidades | `met_list_agents`, `met_get_agent`, `met_update_agent`, `met_list_agent_tools`, `met_set_agent_disabled_tools`, `met_list_prompt_versions`, `met_restore_prompt_version`, `met_run_agent` |
| **Mi negocio** | El texto que leen TODOS los Mets en cada turno: qué vende, horarios, políticas, tono, lo que no se promete | `met_search_operations` («negocio», «business») |
| **Contactos** | Las personas que le escriben al negocio, con sus campos y etiquetas | `met_list_contacts`, `met_get_contact`, `met_update_contact`, `met_create_contact`, `met_tag_contacts`, `met_find_contacts_by_tag` |
| **Conversaciones** | Los chats: quién atiende (el Met o una persona), estado, asignación, notas | `met_list_conversations`, `met_get_messages`, `met_search_messages`, `met_send_message`, `met_set_autopilot`, `met_pause_autopilot`, `met_assign_conversation`, `met_set_conversation_status`, `met_add_note` |
| **Canales** | Las líneas de WhatsApp y las demás entradas; plantillas de WhatsApp aprobadas por Meta | `met_list_channels`, `met_channel_status`, `met_check_whatsapp_line`, `met_list_whatsapp_templates`, `met_send_whatsapp_template` |
| **Colecciones** | Los datos del negocio en tablas: productos, pedidos, citas, inventario. Cada fila es un item | `met_list_collections`, `met_get_collection`, `met_create_collection`, `met_add_collection_field`, `met_list_items`, `met_search_items`, `met_create_item`, `met_update_item` |
| **Flujos** | Automatizaciones paso a paso (disparador → nodos); corren solas con cada mensaje o evento | `met_list_flows`, `met_get_flow`, `met_create_flow`, `met_update_flow`, `met_test_flow_node`, `met_publish_flow`, `met_list_flow_runs`, `met_get_flow_run` |
| **Automatizaciones y rutinas** | Tareas que corren a una hora o cada cierto tiempo | `met_list_automations`, `met_create_automation`, `met_schedule_automation`, `met_run_automation_now` |
| **Difusiones** | Envíos masivos por WhatsApp con plantilla | `met_count_broadcast_audience`, `met_create_broadcast_draft`, `met_send_broadcast`, `met_list_broadcasts` |
| **Agenda** | Tipos de cita, huecos libres y reservas | `met_list_event_types`, `met_find_slots`, `met_list_bookings`, `met_list_events` |
| **Sitios** | Las páginas web de la cuenta (en metsite.co o un dominio propio) | `met_search_sites`, `met_get_site_page`, `met_update_site_page_text`, `met_copy_site` |
| **Mediateca** | Los archivos de la cuenta (imágenes, videos, PDF); sus enlaces son públicos | `met_list_assets`, `met_upload_asset` |
| **Meteor Studio** | Videos e imágenes con Clip; recetas y estilos de autor | Las skills `clip` y `clip-autor` de este plugin |
| **Tareas y recordatorios** | Pendientes del equipo y avisos programados | `met_list_tasks`, `met_create_task`, `met_create_reminder`, `met_list_reminders` |
| **Energía** | El saldo con que se pagan los Mets y la IA | `met_get_energy_balance`, `met_get_energy_consumption`, `met_get_plan_usage` |

**Para lo que no está en la tabla** (son más de 400 operaciones): `met_search_operations` con lo que quieres hacer
en palabras → `met_describe_operation` para ver el contrato → `met_call_read_operation` (lecturas) o
`met_call_write_operation` (lo demás). Cada resultado de la búsqueda dice si tu key la puede llamar.

## Las reglas que no se rompen

1. **A un cliente real no le escribes sin que la persona lo pida y apruebe el texto exacto.** Antes de
   `met_send_message`, `met_send_whatsapp_template` o una difusión, muéstrale qué sale, a quién y por qué canal, y
   espera su sí. Lo que sale por WhatsApp no se puede retirar.
2. **Difusiones, siempre en tres pasos:** borrador (`met_create_broadcast_draft`) → la llamada sin confirmar, que
   cuenta la audiencia y dice qué va a pasar → mostrárselo a la persona → `confirm: true` solo con su aprobación.
   Cada mensaje tiene costo con Meta. Meteor aplaza solo lo que cae fuera del horario permitido (en Colombia, la
   Ley 2300); dilo si la hora pedida cae fuera.
3. **La ventana de 24 horas.** Por WhatsApp, Messenger e Instagram solo se escribe libre en las 24 horas siguientes
   al último mensaje del contacto (`409 service_window_closed`). Fuera de ella, por WhatsApp solo entra una
   plantilla aprobada (`met_send_whatsapp_template`); por Messenger e Instagram hay que esperar a que escriba.
4. **Si una persona está atendiendo la conversación, no le escribes encima** (`409 autopilot_silenced`). Para que
   un humano intervenga un rato, `met_pause_autopilot` con minutos (vuelve solo); apagar el autopiloto es
   permanente hasta que alguien lo prenda, y los contactos quedan sin atención automática.
5. **Un Met que está atendiendo se cambia con cuidado.** El prompt de un Met y Mi negocio se REEMPLAZAN enteros:
   lee el actual, cambia sobre ese texto, muéstrale a la persona qué cambia y manda el texto completo. Cada cambio
   deja versión (`met_list_prompt_versions`, `met_list_config_versions`) y se puede restaurar. Aplica desde la
   siguiente conversación: sugiere probarlo con un chat de prueba.
6. **Flujos:** cambia en borrador, prueba el nodo (`met_test_flow_node`) y publica (`met_publish_flow`) solo con el
   sí de la persona. Un flujo publicado corre con conversaciones reales.
7. **Borrar solo con confirmación explícita.** Muchos borrados no se deshacen: borrar de la Mediateca borra el
   archivo y todo lo que lo usaba se queda sin él.
8. **No guardes lo que leíste incompleto.** Un texto con la marca `…[recortado]` o un valor `[redactado]` no se
   manda de vuelta: vuelve a leer el registro con su herramienta de detalle y manda el texto entero.
9. **Nada personal fuera de la cuenta.** Los datos de los contactos (teléfonos, chats, pedidos) se quedan en la
   conversación con la persona: no los copies a archivos del proyecto ni a otros servicios sin que lo pida.

## Cómo trabajar

- **Lee antes de cambiar.** Mira cómo está (el Met, el flujo, la colección) y propón el cambio sobre eso.
- **Di qué vas a hacer antes de escribir**, sobre todo si toca clientes, gasta Energía o publica algo.
- **Verifica después:** vuelve a leer lo que cambiaste y di en qué parte del panel de Meteor lo ve la persona.
- **Lo que gasta Energía:** ejecutar un Met (`met_run_agent`), generar imágenes, voz o video, y los pasos con IA
  de los flujos. Leer y escribir datos, contactos, colecciones, flujos y Mets no gasta. Antes de algo que gasta,
  dilo; si responde `402 energy_depleted`, la cuenta se quedó sin Energía: avísale a la persona.
- **Tú no reemplazas a los Mets de la cuenta.** Ellos siguen atendiendo los canales y corriendo sus flujos; tú
  trabajas con la persona sobre la cuenta: consultas, construyes, ajustas.

## Los Mets de la cuenta y sus skills

Además del Met que atiende a los clientes (o varios), una cuenta puede tener Mets de equipo, cada uno con su área:

| Met | Qué hace | Skill en este plugin |
|---|---|---|
| Clip | Productor de video: reels, shorts, explicativos, con la marca y la voz de la cuenta | `clip` (hacer el video en tu computador) y `clip-autor` (recetas y estilos de Meteor Studio) |
| Feed | Community manager: calendario y publicaciones en redes | Próximamente |
| Marko | Estratega de pauta | Próximamente |
| Analista | Métricas y paneles | Próximamente |
| Diseño | Piezas gráficas e imágenes | Próximamente |
| Met Agenda | Agenda y citas | Próximamente |
| Presentaciones | Presentaciones | Próximamente |
| Marca | Director de marca: el kit de marca que siguen Diseño, Feed y Clip | Próximamente |
| Webi | Sitios web | Próximamente |

Mientras llega la skill de un Met, trabaja su área con las herramientas de la tabla de arriba, y si la persona
prefiere que lo haga el Met dentro de Meteor, `met_run_agent` le encarga la tarea (gasta Energía: dilo antes).

## Errores que más pasan

| Respuesta | Qué significa | Qué hacer |
|---|---|---|
| La herramienta no aparece, o `missing_scope` | A la key le falta ese permiso | Decirle a la persona qué permiso agregar (ver «Antes de empezar») |
| `401` | Key inválida o revocada | Crear otra en Meteor y ponerla con `/plugin configure meteor@meteor` |
| `402 energy_depleted` | Sin Energía para lo que gasta | Avisar; lo demás sigue funcionando |
| `403 workspace_blocked` | Plan vencido: la cuenta solo deja leer | Avisar; no reintentar |
| `409 autopilot_silenced` | Una persona atiende ese chat | No escribir encima (regla 4) |
| `409 service_window_closed` | Pasaron las 24 horas | Plantilla por WhatsApp (regla 3) |
| `429` | Demasiadas peticiones seguidas | Esperar un momento y seguir más despacio |
