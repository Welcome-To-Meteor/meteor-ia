---
name: meteor-api-crm
description: Buscar o crear un contacto, mandarle un mensaje, agendarle una cita en un hueco libre, callar al Met para que conteste una persona.
---

# Contactos, canales y conversaciones

**Cuándo:** Buscar o crear un contacto, mandarle un mensaje, agendarle una cita en un hueco libre, callar al Met para que conteste una persona.

Cubre 54 herramienta(s) de Meteor (Contactos, Canales, Conversaciones, Handoff, Recordatorios, agenda).

## Herramientas

### `met_list_contacts`

Lista los contactos del CRM del workspace. `search` cruza nombre, teléfono y email. Devuelve hasta 100 y no acepta cursor, así que en un CRM grande conviene buscar por un dato concreto en vez de listar y filtrar después.

_Scope:_ `contacts:read`

### `met_get_contact`

Devuelve el contacto entero por su id numérico: sus datos de sistema y TODOS sus campos personalizados, que el listado recorta. Léelo antes de escribirle, de agendarle un recordatorio o de actualizarlo — ahí está su etapa, su estado y lo que el equipo ya sabe de él. Las claves de `data` se interpretan con met_list_contact_fields.

_Scope:_ `contacts:read`

### `met_create_contact`

Crea un contacto en el CRM del workspace. Requiere teléfono o email. El contacto nace en el primer canal del workspace donde se puedan crear contactos, y esta tool no permite elegir cuál: en un workspace con varios canales, confirma dónde quedó. Falla si no hay ninguno conectado. Si ya existe un contacto con esa identidad en el canal lo devuelve sin cambiarlo (created: false); si esa identidad es de otra persona (otro teléfono) falla con un conflicto. Busca antes con met_list_contacts.

_Scope:_ `contacts:write`

### `met_update_contact`

Guarda en el contacto lo que averiguaste hablando con él. El merge es SUPERFICIAL: las claves que no mandes quedan como estaban, y mandar `null` guarda un null (no borra la clave). Las claves son las de la convención del CRM — los campos de sistema llevan `$` (`$name`, `$email`, `$phone`, `$status`) y los personalizados van con su `field_key` pelado (`etapa`, `monto`). Consulta met_list_contact_fields antes de escribir un personalizado: una clave que no existe crea un campo suelto que no se ve en ninguna vista.

_Scope:_ `contacts:write`

### `met_send_message`

Envía un mensaje al contacto por su canal activo; queda en el chat como mensaje de operador (no como Met). El canal lo resuelve el contacto: no hay que elegirlo. Si el contacto no tiene un canal conversacional activo, falla en vez de descartar el mensaje en silencio. Si la conversación la está atendiendo una persona —piloto automático apagado o en pausa, o el contacto pidió hablar con un humano— responde `409 autopilot_silenced` y no envía nada: no le escribas por encima al equipo. Para mandar una imagen, un video, un audio o un PDF, pasa en `asset_id` el `id` de un archivo de la mediateca (met_list_assets, o súbelo antes con met_upload_asset): llega como archivo, no como enlace, y `content` es su texto (puede ir vacío). Solo archivos de la mediateca de este workspace; una URL de otro lado se rechaza. Por WhatsApp, Messenger o Instagram el mensaje, sea texto o archivo, sale solo si el contacto escribió en las últimas 24 h (`409 service_window_closed` si no). Fuera de la ventana, por WhatsApp usa met_send_whatsapp_template; por Messenger o Instagram espera a que el contacto escriba. Mira `delivery.ok` en la respuesta: si el archivo no cabe en el canal (WhatsApp: imagen 5 MB, video 16 MB), queda en el chat con `delivery.ok: false` y el motivo.

_Scope:_ `channels:send`

### `met_get_messages`

Devuelve los mensajes del hilo con el contacto, del más viejo al más nuevo. Léelo antes de met_send_message: responder sin ver lo que ya se dijo repite información o contradice al equipo.

_Scope:_ `conversations:read`

### `met_get_message_audio`

Devuelve el archivo de audio de un mensaje de la conversación (una nota de voz de WhatsApp, por ejemplo) con un enlace privado que vence en 1 hora (`expires_at`), su tipo y su transcripción si ya la hay. El `message_id` es el `id` del mensaje en met_get_messages. Para leer solo lo que dice basta met_get_file_text. El enlace es del archivo privado del cliente: úsalo para bajarlo o pasárselo a otra herramienta, no lo publiques ni lo guardes. Si vence, vuelve a pedirlo. No consume Energía.

_Scope:_ `conversations:read`

### `met_set_autopilot`

Prende o apaga el autopiloto del contacto. Apagarlo le pasa el turno a una persona: úsalo cuando no puedas resolver la consulta, en vez de dejarla sin respuesta. Para una intervención puntual usa met_pause_autopilot, que se reanuda solo.

_Scope:_ `handoff:manage`

### `met_pause_autopilot`

Pausa la atención automática del contacto por N minutos y la reanuda sola. Es lo que hay que usar para una intervención puntual: apagar el autopiloto es permanente hasta que alguien lo prenda, y lo que sigue es un contacto sin atención durante semanas porque nadie se acordó. Con 0 minutos se reanuda ya.

_Scope:_ `handoff:manage`

### `met_list_reminders`

Lista los recordatorios agendados del workspace. Filtra por contacto o por estado (pending, sent, cancelled, failed). Consúltalo antes de agendar uno nuevo: si ya hay uno pendiente para ese contacto, el cliente recibiría dos mensajes.

_Scope:_ `reminders:read`

### `met_create_reminder`

Agenda el envío de un mensaje al contacto para una fecha y hora futuras. **Le llega al contacto por WhatsApp**, como una plantilla aprobada: no es una nota interna ni un recordatorio para ti. Úsalo cuando quedas en volver a escribirle. El workspace necesita tener configurada una plantilla de recordatorio; si no la tiene, falla y hay que elegirla en Ajustes.

_Scope:_ `reminders:write`

### `met_update_reminder`

Cambia la fecha/hora de un recordatorio pendiente, o su texto. Es lo que hay que usar cuando el contacto pide moverlo: cancelar y volver a crear pierde la nota. Solo funciona mientras está pendiente.

_Scope:_ `reminders:write`

### `met_cancel_reminder`

Cancela un recordatorio pendiente para que no se envíe. Úsalo en cuanto el motivo deja de existir —el contacto ya compró, ya respondió, pidió que no le escriban—: si no, le llega un mensaje fuera de contexto.

_Scope:_ `reminders:write`

### `met_list_conversations`

Lista las conversaciones de la bandeja del chat, de la más reciente a la más vieja, con su estado, a quién están asignadas, su canal, si tienen mensajes sin leer y el último mensaje. Filtra por estado (`open`, `pending`, `human_requested` = pidió una persona, `finished`, `archived`), por asesor (`assigned_to`, o `unassigned`), por canal, por grupo de atención, por etiqueta o por texto. `last_message_from`: `contact`, `business` o null; si no es `contact`, no se lo atribuyas al contacto. `service_window_open` dice si el contacto escribió en las últimas 24 h: si es `false`, por WhatsApp solo se le puede escribir con met_send_whatsapp_template. El `id` es el del contacto: el que piden met_get_messages, met_send_message y las demás tools de conversación. Para contar sin listar, met_get_inbox_counts. No consume Energía.

_Scope:_ `contacts:read`

### `met_get_inbox_counts`

Cuenta las conversaciones por estado (abiertas, pendientes, las que pidieron una persona, finalizadas, archivadas), sin asignar, por asesor (`byUser`: la clave es el id del asesor), por grupo (`byGroup`) y por canal (`byChannel`: la clave es el NOMBRE del canal). Acepta los mismos filtros que met_list_conversations; cada bloque se cuenta con todos los filtros menos el suyo. Úsala para «¿cuántas hay sin responder?» antes de listar. No consume Energía.

_Scope:_ `contacts:read`

### `met_search_messages`

Busca un texto dentro de la conversación con un contacto (sin distinguir mayúsculas) y devuelve los mensajes que lo contienen, del más viejo al más nuevo, con quién lo dijo (`user` = el contacto, `operator` = tu equipo, `agent` = un Met). Sirve para encontrar «¿cuándo me pasó la dirección?» sin leer todo el hilo con met_get_messages. Busca en UN contacto; para encontrar al contacto usa met_list_conversations con `search`. No consume Energía.

_Scope:_ `conversations:read`

### `met_list_notes`

Devuelve las notas internas que el equipo dejó en la conversación con un contacto, de la más reciente a la más vieja, con quién la escribió (`sent_by_user_id`). El contacto nunca las ve. Léelas antes de responder o de reasignar: ahí suele estar el contexto que no quedó en el chat. No consume Energía.

_Scope:_ `contacts:read`

### `met_add_note`

Deja una nota interna en la conversación con un contacto: queda en el historial para tu equipo y NUNCA se le envía al contacto. Úsala para dejar contexto al asignar o antes de cerrar (ej. "Pidió cotización para 20 unidades, la mando el lunes"). Para escribirle al contacto es met_send_message. Falla con 400 si el contacto no tiene canal vinculado.

_Scope:_ `contacts:write`

### `met_assign_conversation`

Asigna la conversación con un contacto a un asesor (`user_id`) y/o a un grupo de atención (`group_id`), o la deja sin asignar (`unassign: true`). Los ids salen de met_list_attention_groups. Queda registrado en el historial del chat y el asesor recibe un aviso en Met. Asignar NO apaga el Met: si quieres que la persona responda sola, sigue con met_set_autopilot o met_pause_autopilot. Deja una nota con met_add_note para que sepa por qué se la pasaste.

_Scope:_ `contacts:write`

### `met_set_conversation_status`

Cambia el estado de la conversación con un contacto: `open` (abierta), `pending` (esperando algo), `finished` (resuelta) o `archived` (fuera de la bandeja). Queda en el historial del chat. Finalizarla reinicia el presupuesto de la conversación y, si el workspace tiene activos el resumen ejecutivo o la extracción de datos al CRM, los genera: eso gasta Energía. Al finalizar puedes mandar el motivo de cierre (`closing_reason`, uno de met_list_closing_reasons); sin él, cuenta como «Sin motivo».

_Scope:_ `contacts:write`

### `met_list_closing_reasons`

Los motivos que el equipo elige al finalizar un chat (Venta exitosa, PQRS…), en orden, con los archivados al final, y si la bandeja los pide (`mode`: no, opcional u obligatorio). `suggested` es la lista para arrancar.

_Scope:_ `conversations:read`

### `met_set_closing_reasons`

Reemplaza la lista de motivos de cierre y el modo. Manda la lista COMPLETA en orden: para renombrar, mover o archivar uno, con su `id`; uno nuevo, sin `id`. Lo que no venga queda archivado (nunca se borra: sus cierres siguen en el reporte). Lee primero met_list_closing_reasons.

_Scope:_ `conversations:write`

### `met_list_tags`

Devuelve todas las etiquetas del workspace, en orden alfabético: las del catálogo aunque nadie las tenga puestas y las que ya estén en algún contacto. Mírala antes de met_set_conversation_tags para reusar una etiqueta existente en vez de crear una casi igual ("VIP" y "vip " terminan siendo dos). No consume Energía.

_Scope:_ `contacts:read`

### `met_set_conversation_tags`

Pone (`add`) o quita (`remove`) etiquetas del contacto de una conversación. Solo toca las que mandes; las demás quedan como estaban. Poner una que ya tiene o quitar una que no tiene no falla. Una etiqueta nueva queda registrada en el catálogo del workspace. Para etiquetar muchos contactos de una vez está la operación masiva por met_call_write_operation (exige confirmación).

_Scope:_ `contacts:write`

### `met_list_channels`

Lista los canales de Met (WhatsApp, Instagram, Messenger, correo…) con si están conectados en este workspace (`ws_is_active`) y qué Met atiende cada uno. El `id` es el `channel_id` que piden met_list_whatsapp_templates, met_send_whatsapp_template y el filtro de met_list_conversations. No devuelve credenciales. No consume Energía.

_Scope:_ `channels:read`

### `met_list_whatsapp_templates`

Lista las plantillas de WhatsApp aprobadas por Meta que el canal puede enviar, con su `name`, `language`, `category` y `components` (ahí están los parámetros {{1}}, {{2}}… que hay que rellenar al enviar). Con `name` trae solo esa: úsalo para ver una plantilla antes de met_send_whatsapp_template. `include_pending: true` incluye las que siguen en revisión o fueron rechazadas (esas no se pueden enviar). Se consulta en vivo a Meta: no la repitas en bucle. Si el canal tiene varias cuentas y una falla, el motivo viene en `accounts`. No consume Energía.

_Scope:_ `channels:read`

### `met_send_whatsapp_template`

Envía una plantilla aprobada por Meta a un contacto por WhatsApp. Es la ÚNICA forma de escribirle primero a alguien o de retomar una conversación cuando el contacto no ha escrito en las últimas 24 h (`service_window_open: false` en met_list_conversations); dentro de la ventana usa met_send_message, que es texto libre (y archivos de la mediateca). CADA ENVÍO TIENE COSTO CON META, que se cobra a la cuenta de WhatsApp Business del workspace, y le llega a una persona real: confirma plantilla y destinatario con quien te lo pide. `template_name`, `language` y los parámetros salen de met_list_whatsapp_templates. Con `dry_run: true` valida y devuelve el mensaje resuelto sin enviarlo ni cobrar. Si una persona del equipo está atendiendo la conversación (autopiloto apagado o en pausa) responde `409` y no envía nada. También responde `409` `contact_without_whatsapp` si el contacto llegó por otro canal (Instagram, Messenger, web) y no tiene número de WhatsApp, o si WhatsApp ya rechazó ese número; el mensaje dice por dónde sí escribirle. `success` solo significa que WhatsApp lo aceptó: si trae `warnings`, léelos, y confirma la entrega con met_get_whatsapp_message_status.

_Scope:_ `channels:send`

### `met_list_quick_replies`

Lista las respuestas rápidas (atajos) del workspace: textos aprobados que el equipo inserta en el chat con `/atajo`. Úsalas como base al redactar una respuesta con met_send_message para hablar como habla el equipo. Pueden traer `attachments`, que met_send_message no reenvía: solo manda archivos de la mediateca (`asset_id`); los del atajo salen desde el chat del panel. Los `{{contact.X}}` vienen sin reemplazar: complétalos tú con los datos del contacto. No consume Energía.

_Scope:_ `conversations:read`

### `met_save_quick_reply`

Crea una respuesta rápida (sin `id`) o edita una existente (con el `id` de met_list_quick_replies; solo cambia lo que mandes). El `shortcut` va sin la `/` y no se puede repetir en el workspace. El texto admite `{{contact.first_name}}` y otros campos, que se reemplazan al insertarlo. No le escribe a nadie: queda disponible para todo el equipo en el chat.

_Scope:_ `conversations:write`

### `met_delete_quick_reply`

Borra una respuesta rápida del workspace: desaparece del chat para todo el equipo y no se puede recuperar (habría que crearla de nuevo). Los mensajes que ya se enviaron con ella no se tocan. Exige `confirm: true`.

_Scope:_ `conversations:write`

### `met_find_contacts_by_tag`

Los contactos que tienen una etiqueta (exacta, como sale de met_list_tags), del más nuevo al más viejo, con su id, nombre, teléfono, correo, estado y etiquetas. `total` dice cuántos son en total; si `has_more` es true, pasa `next_starting_after` para la página siguiente. La ficha completa de uno sale de met_get_contact. No consume Energía.

_Scope:_ `contacts:read`

### `met_create_tag`

Agrega una etiqueta al catálogo del negocio sin ponérsela a nadie todavía. Mira antes met_list_tags: si ya existe una igual responde 409. No hace falta crearla antes de etiquetar: poner una nueva con met_tag_contacts o met_set_conversation_tags ya la registra. No consume Energía.

_Scope:_ `contacts:write`

### `met_tag_contacts`

Le pone una etiqueta a varios contactos de una vez (hasta 500). Los que ya la tienen quedan igual; la respuesta dice cuántos cambiaron (`updated`) de cuántos pediste (`requested`). Una etiqueta nueva queda en el catálogo: mira antes met_list_tags y reusa la que ya existe, porque una casi igual ("VIP" y "vip") parte el segmento en dos. Exige `confirm: true`: dile a la persona cuántos contactos y qué etiqueta antes. Para un solo contacto, met_set_conversation_tags. No consume Energía.

_Scope:_ `contacts:write`

### `met_untag_contacts`

Le quita una etiqueta a varios contactos de una vez (hasta 500). Los que no la tienen quedan igual; la etiqueta sigue en el catálogo. Ojo: si una difusión o un flujo segmenta por esa etiqueta, esos contactos dejan de entrar. Exige `confirm: true`: dile a la persona cuántos contactos y qué etiqueta antes. Para un solo contacto, met_set_conversation_tags. No consume Energía.

_Scope:_ `contacts:write`

### `met_list_event_types`

Los servicios activos de la agenda del negocio (consulta, demo, clase…) con su duración, modalidad y precio. Su `id` es el `event_type_id` que piden met_find_slots y met_create_booking: llama esto primero. No consume Energía.

_Scope:_ `agenda:read`

### `met_find_slots`

Los huecos libres de un servicio entre dos fechas locales del negocio (YYYY-MM-DD, hasta 31 días). Ya descuenta citas tomadas, bloqueos y lo ocupado en el calendario conectado. Para reservar, copia EXACTOS el `starts_at` y el `resource_id` del hueco elegido; no reconstruyas la hora. No consume Energía.

_Scope:_ `agenda:read`

### `met_list_bookings`

Las citas del negocio, por inicio de la más antigua a la más reciente; sin `from` empieza por las ya pasadas, así que para las próximas pasa `from` = ahora. Filtra por rango (`from`/`to` en ISO 8601 con zona), contacto, recurso o estado; pagina con `starting_after` = el `id` de la última. Con `booking_id` trae solo esa cita. No consume Energía.

_Scope:_ `agenda:read`

### `met_create_booking`

Reserva un hueco de met_find_slots para un contacto del CRM. Si el horario ya se tomó responde `slot_unavailable` y no crea nada: busca huecos otra vez. Si el contacto ya tiene esa cita responde `booking_exists` con su id: no la dupliques. La cita va al calendario conectado y, si la ficha tiene correo, al contacto le llega la invitación. Confirma con la persona servicio, fecha, hora y contacto antes de llamarla. No consume Energía.

_Scope:_ `agenda:write`

### `met_reschedule_booking`

Mueve una cita confirmada a otro horario (de met_find_slots), y opcionalmente a otro recurso. El evento del calendario conectado se mueve con ella. Confirma el nuevo horario con la persona antes. No consume Energía.

_Scope:_ `agenda:write`

### `met_cancel_booking`

Cancela una cita confirmada y su evento en el calendario conectado (una que no está confirmada responde `booking_not_confirmed`); el contacto recibe la cancelación si tenía invitación. El motivo queda en las notas. Confirma con la persona antes. No consume Energía.

_Scope:_ `agenda:write`

### `met_channel_status`

Para WhatsApp, Instagram, Messenger y correo: si están conectados, con qué cuenta (número, @usuario, Página o casilla) y su salud (`ok`, `attention`, `disconnected`, con el motivo en `reason`). Úsala antes de prometer que un mensaje va a salir por un canal. Sale de lo último sincronizado, no le pregunta a Meta en el momento. Conectar o reconectar un canal se hace desde el panel. No consume Energía.

_Scope:_ `channels:read`

### `met_get_web_widget`

La apariencia del widget de chat del sitio (color, avatar, posición, tema), el mensaje de bienvenida, el Met que responde y los dominios donde se puede mostrar. Si el negocio todavía no activó el chat web responde `web_widget_not_found`. No consume Energía.

_Scope:_ `channels:read`

### `met_list_lead_forms`

Los formularios de clientes potenciales de las Páginas de Facebook conectadas, con sus preguntas. Cada lead nuevo crea o actualiza un contacto (búscalo con las tools de contactos). Con `form_id` trae solo ese formulario y cuántos leads suyos hay guardados. Pagina con `starting_after` = el `next_cursor` anterior. No consume Energía.

_Scope:_ `contacts:read`

### `met_list_followups`

Lo que Met tiene programado para volver a escribirle a un contacto si no responde: cuándo sale cada seguimiento, por qué canal, si es el Met retomando (`instruction`) o un flujo con plantilla (`flow`) y quién lo programó (`source`). Úsala antes de escribirle a un contacto por otro lado, para no duplicar el mensaje. Sin `status` trae los pendientes; `status: "all"` trae también los que ya salieron o se cancelaron. Si el contacto responde, los pendientes se cancelan solos. No consume Energía.

_Scope:_ `conversations:read`

### `met_list_whatsapp_alerts`

Lo que Meta avisó sobre la cuenta, los números y las plantillas de WhatsApp del canal: baja de calidad, cambio del límite de mensajes, plantilla rechazada o pausada, restricción de la cuenta. Del más nuevo al más viejo y ya explicado en español (`severity`: `alert` hay que actuar, `notice` informativo, `resolved` se arregló). Úsala cuando un número deja de enviar o para revisar la salud antes de una difusión. El `channel_id` es el del canal WhatsApp (met_list_channels). No consume Energía.

_Scope:_ `channels:read`

### `met_get_whatsapp_message_status`

Dice si un mensaje de WhatsApp que enviaste llegó: `status` (`sent`, `delivered`, `read` o `failed`) y, si falló, `error_code` y `error` (131026 = el número no tiene WhatsApp o no puede recibir). Úsala unos segundos después de met_send_whatsapp_template, con el `wa_message_id` que devolvió: el envío responde `success` apenas WhatsApp lo acepta, y el rechazo llega después. No consume Energía.

_Scope:_ `channels:read`

### `met_check_whatsapp_line`

Le pregunta a Meta, en el momento, si una línea de WhatsApp puede enviar (`can_send_message`: `AVAILABLE`, `LIMITED` o `BLOCKED`), su calidad, su límite de mensajes y qué la limita (número, cuenta, empresa o app, con los códigos de error de Meta). Para el estado de todas las líneas sin ir a Meta usa met_channel_status; esta es para diagnosticar una. El `line_id` es el `sender_line_id` de la línea. No la repitas en bucle: cada llamada va a Meta. No consume Energía.

_Scope:_ `channels:read`

### `met_list_broadcasts`

Las difusiones del negocio (envíos de WhatsApp a un segmento de contactos) con su estado: `draft` (borrador, no sale), `scheduled` (espera su hora), `running` (enviando), `completed` o `cancelled`, y sus contadores. Llega en `{ data, has_more, next_cursor }`. Empieza aquí para pasar de un nombre al `broadcast_id` que piden las demás tools de difusiones. No consume Energía.

_Scope:_ `channels:read`

### `met_get_broadcast`

El detalle de una difusión: su segmento (`filters`), el flujo que ejecuta por cada contacto, cuándo sale y cómo va (cuántos destinatarios, cuántos terminaron y cuántos fallaron). `sent_count` cuenta flujos terminados, no mensajes entregados: el resultado de cada mensaje está en met_list_broadcast_recipients. No consume Energía.

_Scope:_ `channels:read`

### `met_list_broadcast_recipients`

Una fila por destinatario con el resultado REAL de su mensaje (`outcome`: entregado, leído, fallido con su motivo, pendiente o sin enviar), en `{ data, has_more, next_cursor }`. Es donde se ve por qué una difusión no llegó a alguien. No consume Energía.

_Scope:_ `channels:read`

### `met_count_broadcast_audience`

Cuenta cuántos contactos cumplen un segmento SIN mandar nada (`count`), y cuántos de ellos tienen el Met en pausa (`silenced_count`). Ya deja fuera a los dados de baja, los bloqueados y los números sin WhatsApp. Úsala antes de armar una difusión para descubrir un filtro mal puesto antes de escribirle a media base. Sin `filters` cuenta a todos los contactos. No consume Energía.

_Scope:_ `channels:read`

### `met_create_broadcast_draft`

Crea una difusión en BORRADOR (`status: "draft"`): no le escribe a nadie hasta que se envíe con met_send_broadcast. Ejecuta un flujo PUBLICADO por cada contacto del segmento (`flow_id`, de met_list_flows); ese flujo es el que manda el mensaje. Fuera de la ventana de 24 horas WhatsApp solo entrega plantillas aprobadas, así que a una base fría el flujo tiene que mandar una plantilla. En Met el nombre se ve con la marca «· borrador del asistente» hasta que se envía. Cuenta antes la audiencia con met_count_broadcast_audience. Un borrador no tiene hora: si la Ley 2300 la corre, met_send_broadcast dice a qué hora sale de verdad antes de confirmar. No consume Energía.

_Scope:_ `channels:send`

### `met_send_broadcast`

Envía ya, o programa para `send_at`, un borrador de met_create_broadcast_draft o una difusión programada (si ya estaba programada y no mandas `send_at`, conserva su hora). Le escribe por WhatsApp a contactos reales y cada mensaje tiene costo con Meta: lo que sale no se puede retirar. Sin `confirm: true` NO envía nada: cuenta la audiencia y devuelve qué va a pasar (hasta cuántos contactos en `would_send_to`, cuándo y con qué flujo). Muéstraselo a la persona y, solo si lo aprueba, repite la llamada con `confirm: true`. Una plantilla manual que dispara un flujo no se envía por aquí. No consume Energía; el costo es el de Meta por mensaje.

_Scope:_ `channels:send`

### `met_cancel_broadcast`

Detiene una difusión programada o en curso: evita los envíos que faltan, pero lo que ya salió no se retira. Una cancelada no se reanuda (para volver a enviar, arma otra). Confírmalo con la persona antes. No consume Energía.

_Scope:_ `channels:send`

## Para leer entero

- [CRM y contactos](https://developers.meteor.com.co/guias/contactos.md) — Crea contactos, mándales mensajes de WhatsApp, etiquétalos y recorre tu base.
- [Etiquetas de contactos](https://developers.meteor.com.co/guias/etiquetas-de-contactos.md) — Administra el catálogo de etiquetas del CRM, ponlas y quítalas a uno o a cientos de contactos, y filtra tu base por ellas.
- [Agenda y reservas](https://developers.meteor.com.co/guias/agenda.md) — Consulta los huecos libres de un servicio, agenda citas para tus contactos, muévelas o cancélalas, y entérate de cada cambio por webhook.
- [Un agente que contesta WhatsApp](https://developers.meteor.com.co/guias/receta-whatsapp.md) — De un mensaje que entra por WhatsApp a una respuesta del Met, con tu lógica en el medio y el traspaso a una persona cuando hace falta.

---

Si una de estas herramientas no aparece en tu cliente MCP, tu API key no tiene su
scope. No es un error del servidor: el catálogo se filtra por lo que la key puede
hacer. Revisa los scopes de la key antes de buscar la herramienta por otro nombre.
