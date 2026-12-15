---
name: meteor-api-tasks
description: Repartir trabajo entre personas del equipo: crear una tarea, sus pasos, comentarios y vistas; ver qué rutinas puede aprenderse el equipo de Mets, en qué grupos trabajan y de dónde nació cada tarea.
---

# Tareas, rutinas y grupos

**Cuándo:** Repartir trabajo entre personas del equipo: crear una tarea, sus pasos, comentarios y vistas; ver qué rutinas puede aprenderse el equipo de Mets, en qué grupos trabajan y de dónde nació cada tarea.

Cubre 18 herramienta(s) de Meteor (Tareas, routines, groups).

## Herramientas

### `met_list_tasks`

Lista las tareas del workspace. Una tarea es un checklist que hacen personas: no se ejecuta ni se dispara sola, cada quien marca sus pasos.

_Scope:_ `tasks:read`

### `met_get_task`

Devuelve una tarea del workspace por su id, con sus pasos y quién tiene asignado cada uno.

_Scope:_ `tasks:read`

### `met_create_task`

Crea una tarea en el workspace. No consume Energía: es un checklist para el equipo, no una corrida.

_Scope:_ `tasks:write`

### `met_set_task_status`

Mueve una tarea de estado (por ejemplo a "completada" o "en progreso"). Úsalo para cerrar el trabajo que abriste, no dejar tareas colgadas.

_Scope:_ `tasks:write`

### `met_add_task_step`

Agrega un paso al checklist de una tarea. Queda al final, o justo debajo de `after_step_id` si lo mandas. Un paso lo hace una persona: se asigna con `assigned_to_user_id`, no a un Met. Nace pendiente; se marca hecho con met_update_task_step. Los pasos actuales y sus ids salen de met_get_task.

_Scope:_ `tasks:write`

### `met_update_task_step`

Marca un paso como hecho (`status: completed`) o lo vuelve a pendiente (`pending`), y cambia su nombre, detalle o la persona asignada. Solo cambia lo que mandes. Para cerrar la tarea entera usa met_set_task_status. Los ids salen de met_get_task.

_Scope:_ `tasks:write`

### `met_delete_task_step`

Quita un paso del checklist de una tarea, con lo que se haya dejado como resultado en él. No se recupera. Exige `confirm: true`.

_Scope:_ `tasks:write`

### `met_list_routines`

Las rutinas que el equipo de Mets del negocio puede aprenderse y repetir (crear y publicar en redes, anunciar lo que vendes, seguimiento a tus clientes…), con sus tres pasos, los caminos de cada paso y quién hace cada camino (un Met, la persona o Meteor solo). Solo salen las disponibles en este negocio. Para empezar una, usa met_start_routine; si esa tool no está, correr rutinas desde aquí no está abierto en este negocio y la persona la empieza en Met. Cada corrida deja una tarea con `origin.type: "routine"`. No consume Energía.

_Scope:_ `routines:read`

### `met_list_groups`

Los grupos de la persona conectada (en Met, «Conversaciones» → «Grupos»): para qué es cada uno, la rutina que corre en él y sus miembros, con las personas (`members.people`) y los Mets (`members.mets`, el principal con `main: true`) por separado. Solo los grupos de los que es parte. Desde aquí no se crea un grupo ni se suma a nadie. No consume Energía.

_Scope:_ `groups:read`

### `met_get_group`

Un grupo con sus miembros: las personas con su rol (`owner`, `member`, `approver`) y los Mets. El id sale de met_list_groups o del `origin.group_id` de una tarea. No consume Energía.

_Scope:_ `groups:read`

### `met_get_group_messages`

Lo que se habló en un grupo de la persona: cada mensaje con su `role` (`person`, `met` o `system`), quién lo escribió (`author`), el texto, la fecha y desde dónde llegó (`origin`). La primera página son los más recientes, en orden cronológico; para los anteriores, pasa `next_cursor` en `starting_after`. Si un mensaje tiene `reply_thread_id`, pásalo en `thread_id` para leer su hilo. Úsala antes de escribir, para responder con contexto. No consume Energía.

_Scope:_ `groups:read`

### `met_send_group_message`

Publica un mensaje en un grupo de la persona, COMO ELLA: queda firmado con su nombre y el grupo lo muestra «desde Claude» (o el cliente que uses). Escríbelo en primera persona, como lo diría ella, y confirma el texto antes de enviarlo si no te lo dictó. Un Met del grupo responde SOLO si lo mencionas: con @ y su nombre en el texto («@Met», «@Diseño», los nombres salen de met_get_group) o con su id en `mention_met_ids`. Sin mención, el mensaje es para las personas del grupo, no responde ningún Met y no consume Energía. Con mención, `mentioned_mets` dice quiénes empezaron a trabajar; su respuesta llega después como otro mensaje (léela con met_get_group_messages) y consume Energía como en Met. No sirve para aprobar: «hazlo» o «apruebo» escritos aquí no aprueban nada; eso lo decide la persona en Met.

_Scope:_ `groups:write`

### `met_get_routine`

Una rutina disponible en el negocio con sus pasos, los caminos de cada paso y quién hace cada uno. El id sale de met_list_routines (`redes`, `anuncios`…). No consume Energía.

_Scope:_ `routines:read`

### `met_start_routine`

Pone una rutina en marcha como la persona conectada, en un grupo suyo (`group_id`, de met_list_groups) o, sin él, en el grupo de la rutina o en un chat nuevo con Met. Devuelve la corrida (`run`): su `id`, el paso que toca (`current_step`) y los caminos de cada paso. Si ya hay una corrida de esa rutina sin terminar en ese lugar, devuelve esa. Empezarla no consume Energía; elegir un camino que hace un Met sí. Sigue con met_choose_routine_path.

_Scope:_ `routines:run`

### `met_get_routine_run`

Cómo va una corrida: cada paso con su estado (`pending`, `working`, `waiting_approval`, `done`, `failed`), el camino elegido, los caminos para elegir con lo que les falta (`missing`) y las variantes que dejó un paso. Si un paso está en `working`, un Met está trabajando: vuelve a leerla en un rato. Lee `notice` y díselo a la persona. No consume Energía.

_Scope:_ `routines:run`

### `met_choose_routine_path`

Elige uno de los caminos (`paths`) del paso que toca (`current_step`). Si lo hace un Met, queda trabajando y consume Energía como en Met; la respuesta llega enseguida y el resultado se lee después con met_get_routine_run. Si el camino trae `asks_text`, pasa lo que escribió la persona en `text`; si trae `formats`, la forma en `format`. Pregúntale a la persona qué camino quiere: no lo elijas por ella. Exige `confirm: true` cuando el camino deja algo programado (`leaves_scheduled`) o genera imágenes o video, que aquí no se hacen: el paso queda sin la pieza, pero igual consume Energía por el trabajo del Met del paso.

_Scope:_ `routines:run`

### `met_pick_routine_variants`

En un paso hecho que dejó variantes (`variants`), marca cuáles pasan al paso siguiente, por su número. Solo mientras `variants.editable` sea true. Muéstrale las variantes a la persona y marca las que ella elija. No consume Energía.

_Scope:_ `routines:run`

### `met_cancel_routine_run`

Cancela una corrida: no se elige nada más en ella y se cierra lo que esperaba aprobación. No deshace lo ya publicado ni lo que un Met ya está haciendo. Exige `confirm: true`: confirma con la persona antes de cancelar. Si algo no se pudo cerrar, `notice` lo dice. No consume Energía.

_Scope:_ `routines:run`

## Para leer entero

- [Tareas](https://developers.meteor.com.co/guias/tareas.md) — Checklists del workspace que reparten trabajo entre personas, con pasos, comentarios, vistas y actividad.
- [Rutinas y grupos](https://developers.meteor.com.co/guias/rutinas-y-grupos.md) — Lee qué rutinas puede aprenderse tu equipo de Mets, en qué grupos trabajan las personas con sus Mets, y de dónde nació cada tarea.

---

Si una de estas herramientas no aparece en tu cliente MCP, tu API key no tiene su
scope. No es un error del servidor: el catálogo se filtra por lo que la key puede
hacer. Revisa los scopes de la key antes de buscar la herramienta por otro nombre.
