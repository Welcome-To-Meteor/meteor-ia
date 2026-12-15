---
name: meteor-api-data
description: Leer o escribir los datos del negocio que el Met consulta al responder.
---

# Colecciones, ítems y variables

**Cuándo:** Leer o escribir los datos del negocio que el Met consulta al responder.

Cubre 32 herramienta(s) de Meteor (Variables, Colecciones, Ítems, Archivos).

## Herramientas

### `met_list_contact_fields`

Lista los campos personalizados de contacto definidos en este workspace: su `field_key` (la clave con la que se leen y escriben), su etiqueta visible, su tipo y, para los de tipo `select`, sus opciones válidas. Es el diccionario que hace falta para leer el `data` de met_get_contact y para escribir con met_update_contact sin inventar claves.

_Scope:_ `variables:read`

### `met_list_collections`

Lista TODAS las colecciones (bases de datos no-code) del workspace: id, nombre, carpeta y sus campos como `clave (tipo) — etiqueta`. De aquí sale el id numérico que piden met_list_items y met_create_item. Las reglas de cada campo y las vistas están en met_get_collection.

_Scope:_ `collections:read`

### `met_search_items`

Busca items por texto en TODAS las colecciones a la vez y devuelve a qué colección pertenece cada resultado. Es la forma de encontrar un pedido, un producto o una propiedad cuando no sabes en qué colección vive ni cuál es su id — met_list_items solo trae la primera página de UNA colección y no sirve para eso. A diferencia de met_list_items, esta sí pagina: `page` avanza. Sin `q` devuelve los más recientes.

_Scope:_ `items:read`

### `met_list_items`

Lista los items (filas) de una colección. Devuelve la PRIMERA página, hasta 100 filas, y no acepta desplazamiento: una colección más grande no se puede recorrer entera con esta tool. Los valores viven en `data`, con la clave del campo (su `name`, no la etiqueta que se ve en pantalla).

_Scope:_ `items:read`

### `met_get_item`

Devuelve un item (fila) por su id numérico propio — el que trae met_list_items, no la posición dentro de la colección. Los valores vienen en `data`, con la clave del campo.

_Scope:_ `items:read`

### `met_create_item`

Crea un item (fila) en una colección. Los campos van en `data`, con las claves del esquema de la colección: usa met_list_collections para verlas. El título del item es el primer campo del esquema, no una clave `name` aparte.

_Scope:_ `items:write`

### `met_update_item`

Modifica los campos de un item existente. `data` es un merge parcial: las claves que no mandes quedan como estaban, así que para borrar un valor hay que mandarlo vacío explícitamente. Cada clave es el `name` del campo, no su etiqueta visible.

_Scope:_ `items:write`

### `met_list_variables`

Lista las variables del workspace con su nombre y tipo. Son los tokens que se interpolan en prompts, plantillas y mensajes: consúltalas antes de redactar contenido para este workspace. El valor de las que guardan un secreto (token, clave, contraseña) sale como «[redactado]».

_Scope:_ `variables:read`

### `met_list_assets`

Lista los archivos de la mediateca del workspace con su `id`, nombre, tipo y enlace público. Úsalo para encontrar el catálogo, la lista de precios o la ficha que hay que enviarle a un contacto, y mándaselo con met_send_message pasando su `id` en `asset_id`: le llega como archivo, no como enlace. Para subir un archivo nuevo usa met_upload_asset.

_Scope:_ `files:read`

### `met_upload_asset`

Sube una imagen, un video, un audio (MP3, M4A, WAV u OGG, como una nota de voz) o un PDF a la mediateca del workspace (la misma del panel) y devuelve el asset con su `id` y su `url`. OJO: el archivo (también un audio) queda con un enlace público que no vence; cualquiera que tenga el enlace puede abrirlo, sin iniciar sesión. Así sirve para publicarlo en redes, mandarlo en un mensaje o pasárselo a un Met. Por eso no subas aquí documentos privados: esos se suben desde la pantalla de Meteor, en los archivos del registro donde los necesitas, no en la Mediateca, que también es pública. Si solo quieres que un Met LEA un archivo, pásalo en `attachments` de met_run_agent. Si el archivo ya está en una URL https pública, pásala en `url` (hasta 25 MB) y Met la descarga. Si está en tu disco, `data_base64` + `mime_type` + `name` (hasta 15 MB). Un video casi nunca cabe en base64 en tu respuesta: súbelo primero a un enlace público y pasa la `url`. El mismo archivo dos veces no se duplica: devuelve el que ya estaba, con `deduplicated: true`, con su nombre y su carpeta aunque sean otros que los que pediste.

_Scope:_ `files:write`

### `met_prepare_studio_video`

Deja listo un video en Meteor Studio para que la persona lo PRODUZCA en Meteor: crea el proyecto con su guion (o lo cambia, con `proyecto_id` y su `version`) y devuelve lo que costaría producirlo (`costo`, en Energía y contra el saldo) y el `enlace` que lo abre en Studio. Desde aquí NO se genera ni se cobra nada: producirlo es el botón «Producir video» de Studio, donde la persona revisa y aprueba el costo. Dale el enlace y el costo. El guion es el de las recetas reel, promo y explicador (`escenas` en orden, cada una con `tipo` y `duracion` en segundos) o montaje (`clips`, al menos 2, con `url`), más `formato` y `marca` (`colorPrimario` y `colorSecundario` en #RRGGBB, `nombre`; tómalos del kit de marca). Las imágenes y videos tienen que estar en la Mediateca: súbelos antes con met_upload_asset y usa su `url`. Las recetas con voz (y la voz de la persona) se graban con Clip en Studio, no aquí. Si devuelve `preparado: false`, corrige el guion con sus `errores`: no se guardó nada. No consume Energía.

_Scope:_ `files:write`

### `met_create_contact_field`

Crea un campo personalizado del contacto: lo que el Met llena al calificar (necesidad, presupuesto, urgencia, estado) y lo que leen las condiciones de los seguimientos, las reglas de los grupos de atención y las difusiones. El Met escribe por la clave (`field_key`): sin el campo creado, el dato no queda en la ficha. Si no mandas `field_key` se arma desde el nombre, igual que en el panel («Estado de la relación» → `estado_de_la_relacion`). Los de tipo `select` llevan sus `options` exactas: el Met solo acepta esos valores. Si la clave ya existe, no crea otro y te devuelve el que hay (`created: false`). Mira antes met_list_contact_fields. No consume Energía.

_Scope:_ `variables:write`

### `met_update_contact_field`

Cambia el nombre visible, la descripción, las opciones o si se ve siempre en la ficha (`siempre_visible`) de un campo personalizado del contacto. La clave y el tipo no se cambian: romperían lo que ya está guardado en los contactos. `options` REEMPLAZA la lista completa, en el orden que la mandes; quitar una opción no limpia a los contactos que ya la tenían, y una condición de seguimiento que la pida deja de coincidir con quien la tenga distinta. El `id` sale de met_list_contact_fields. No consume Energía.

_Scope:_ `variables:write`

### `met_get_file_text`

El texto que Met ya sacó de un archivo: el contenido de un PDF, una hoja de cálculo o un documento (en markdown), o la transcripción de un audio. Pasa el `url` de un archivo de met_list_assets o de un adjunto de met_get_messages. Llega por tramos: si `has_more` es true, vuelve a llamar con `offset` = `next_offset`. Si `status` es `pending` o `processing`, todavía se está extrayendo: espera unos segundos. No vuelve a extraer y no consume Energía.

_Scope:_ `files:read`

### `met_get_collection`

Devuelve una colección con su esquema: cada campo con su `id`, su `name` (la clave que usan los items en `data`), su etiqueta visible (`label`), su tipo, si es obligatorio y sus reglas (opciones de una lista, moneda). Trae también sus vistas guardadas. Léela antes de crear items, agregar campos o armar una vista: de aquí salen el `field_id` y el `view_id` que piden las demás tools. El id de la colección sale de met_list_collections. No consume Energía.

_Scope:_ `collections:read`

### `met_create_collection`

Crea una colección nueva (una tabla de datos: productos, pedidos, propiedades…) y, si mandas `fields`, le agrega esos campos en el mismo paso. Si un campo falla, la colección y los demás campos quedan creados y la respuesta dice cuál falló y por qué (`fields_failed`): corrígelo con met_add_collection_field, no vuelvas a crear la colección.

_Scope:_ `collections:write`

### `met_add_collection_field`

Agrega un campo (una columna) a una colección que ya existe.

_Scope:_ `collections:write`

### `met_update_collection_field`

Cambia la etiqueta visible, el tipo o las reglas de un campo (las opciones de una lista, la moneda, la colección a la que apunta un campo item). El `name` no se puede cambiar. Las opciones se REEMPLAZAN como lista completa: lee las actuales con met_get_collection y manda la lista entera. Cambiar el tipo no convierte los valores que ya tienen los items, y endurecer las reglas no corrige los que ya estaban guardados. Las demás reglas que no cambias se conservan (también `opciones_de` y `mostrar_si`; mándalas en null para quitarlas). El `field_id` sale de met_get_collection.

_Scope:_ `collections:write`

### `met_create_collection_view`

Guarda una vista de la colección: una pestaña con su forma de verse (`mode`: list, grid, kanban, excel o calendar), filtros, orden y columnas ocultas. En kanban, `kanban_field` es el campo select cuyas opciones son las columnas del tablero. Los campos se nombran por su `name` (de met_get_collection), no por su etiqueta. Una vista no cambia qué pueden leer los Mets ni la API: solo cómo se ve en la app.

_Scope:_ `collections:write`

### `met_update_collection_view`

Cambia el nombre, el modo, los filtros, el orden o las columnas de una vista guardada. Solo cambia lo que mandes; `filters` y `hidden_columns` se reemplazan como lista completa. El `view_id` sale de met_get_collection (`views[].id`).

_Scope:_ `collections:write`

### `met_update_collection`

Cambia el nombre, la descripción, el emoji, la vista por defecto de una colección o si los Mets pueden verla (`expose_to_agent`). Solo cambia lo que mandes. Los campos no se editan aquí: usa met_add_collection_field o met_update_collection_field.

_Scope:_ `collections:write`

### `met_set_item_status`

Cambia el estado de un item: `active` (en uso) o `vacation` (pausado: sigue existiendo y se puede consultar, pero queda marcado como fuera de servicio). Es la forma de sacar algo de circulación sin borrarlo ni perder su historial; para borrarlo de verdad está met_delete_item.

_Scope:_ `items:write`

### `met_list_item_comments`

Lista los comentarios de un item, del más antiguo al más reciente, con su autor (una persona o un Met). Con `field` trae solo el hilo de esa celda. Para hilos largos usa `limit` y `page`. No consume Energía.

_Scope:_ `items:read`

### `met_comment_item`

Deja un comentario en un item, a tu nombre (el de la persona dueña de la conexión). Con `field` el comentario queda anclado a esa celda en vez de al item entero. Sirve para dejar contexto al equipo sin tocar los datos del item.

_Scope:_ `items:write`

### `met_delete_collection_field`

Quita un campo del esquema de una colección: deja de verse, de validarse y de ofrecérsele a los Mets. Se pierden su etiqueta, su tipo y sus reglas (las opciones de una lista). Los valores que ya tenían los items no se borran de `data`; si vuelves a crear un campo con el mismo `name`, reaparecen. Exige `confirm: true`.

_Scope:_ `collections:write`

### `met_delete_item`

Borra un item para siempre: no se archiva y no hay forma de recuperarlo. Puede disparar las automatizaciones que escuchan cuando se borra un item de esa colección. Si solo quieres sacarlo de circulación, usa met_set_item_status con `vacation`. Exige `confirm: true`.

_Scope:_ `items:write`

### `met_delete_collection`

Borra una colección para siempre con TODOS sus items, sus campos y sus vistas. No hay forma de recuperarla. Los Mets y las automatizaciones que la usaban dejan de encontrarla. Antes de llamarla, di a la persona cuántos items tiene (met_list_items) y confírmalo. Exige `confirm: true`.

_Scope:_ `collections:write`

### `met_get_item_content`

Los bloques de contenido de un item, en orden: el cuerpo largo (notas, títulos, tareas, referencias a otros items o contactos), aparte de los campos de `data`. Cada bloque trae su `id`, que es el que piden met_update_content_block, met_move_content_blocks y met_delete_content_block. No consume Energía.

_Scope:_ `items:read`

### `met_add_content_block`

Agrega un bloque al final del contenido del item, o justo después de otro si pasas `after_block_id`. Es la forma de escribir el contenido de a poco, sin reenviar todo.

_Scope:_ `items:write`

### `met_update_content_block`

Reemplaza el `data` de un bloque (el tipo no cambia). Manda el `data` completo del bloque, no solo lo que cambia: lo que no venga se pierde.

_Scope:_ `items:write`

### `met_move_content_blocks`

Reordena el contenido del item. `order` es la lista COMPLETA de ids de bloque en el orden nuevo: tienen que estar todos, una sola vez, sin faltar ni sobrar ninguno (léelos antes con met_get_item_content). Si alguien agregó o quitó un bloque entretanto, responde error y hay que volver a leer. No borra nada. No consume Energía.

_Scope:_ `items:write`

### `met_delete_content_block`

Borra un bloque del contenido del item. Es IRREVERSIBLE: el bloque y lo que tenía (texto, imagen, referencia) no se recuperan. Si era un bloque de tarea, la tarea sigue existiendo en Tareas. Los demás bloques conservan su orden. Muéstrale a la persona qué bloque se va a borrar y exige `confirm: true`.

_Scope:_ `items:write`

## Para leer entero

- [Datos: colecciones e ítems](https://developers.meteor.com.co/guias/colecciones-e-items.md) — Guarda datos estructurados en colecciones, créalos, búscalos por texto y contrólalos.
- [Archivos de los ítems](https://developers.meteor.com.co/guias/archivos.md) — Adjunta archivos a los ítems de una colección —subiendo los bytes o desde una URL—, descárgalos, renómbralos y bórralos.
- [Variables del workspace](https://developers.meteor.com.co/guias/variables.md) — Guarda valores y secretos del workspace (como el token de una Función HTTP) y descubre los campos del CRM.
- [Imágenes](https://developers.meteor.com.co/guias/imagenes.md) — Genera, edita y anima imágenes por Meteor — misma key, debitando Energía, sin proveedor externo.
- [Sincronizar tu sistema con colecciones](https://developers.meteor.com.co/guias/receta-sincronizar-datos.md) — Espeja un catálogo, un inventario o una lista de precios dentro de Meteor para que tus Mets lo consulten sin que programes un endpoint por cada consulta.

---

Si una de estas herramientas no aparece en tu cliente MCP, tu API key no tiene su
scope. No es un error del servidor: el catálogo se filtra por lo que la key puede
hacer. Revisa los scopes de la key antes de buscar la herramienta por otro nombre.
