---
name: meteor-api-sitios
description: Publicar o actualizar el sitio del negocio en su URL, ver sus versiones y volver a una anterior; o llenar el texto de una página de Meteor Web, como las casillas de un brief, sin tocar el diseño ni publicar.
---

# Sitios y páginas

**Cuándo:** Publicar o actualizar el sitio del negocio en su URL, ver sus versiones y volver a una anterior; o llenar el texto de una página de Meteor Web, como las casillas de un brief, sin tocar el diseño ni publicar.

Cubre 12 herramienta(s) de Meteor (Sitios, Páginas).

## Herramientas

### `met_list_sites`

Los sitios estáticos del negocio (los que Meteor aloja en `https://<slug>.metsite.co`), del más reciente al más viejo, en `{ data, has_more, next_cursor }`: su `site_id`, `slug`, URL, si están en línea (`status`) y qué versión sirven (`active_deploy_id`). Empieza aquí para pasar de un nombre o un slug al `site_id` que piden las demás tools de sitios. No consume Energía.

_Scope:_ `sites:read`

### `met_list_site_deploys`

Las versiones (deploys) de un sitio, de la más reciente a la más vieja, con `is_active` en la que está en línea, cuántos archivos tiene y si quedó lista (`ready`) o falló (`failed`, con `error`). Úsala antes de volver atrás con met_activate_site_deploy. No consume Energía.

_Scope:_ `sites:read`

### `met_create_site`

Crea un sitio estático vacío en `https://<slug>.metsite.co`. Nace sin publicar: queda en línea con el primer met_deploy_site. El `slug` es único entre todos los sitios de Meteor; si está tomado responde 409 y hay que proponer otro. Antes de crear uno, mira met_list_sites: si el negocio ya tiene el sitio, se publica una versión nueva en ese. No consume Energía.

_Scope:_ `sites:write`

### `met_deploy_site`

Sube una versión COMPLETA del sitio, archivo por archivo, y por defecto la pone en línea en su URL: lo que mandes es lo que queda publicado en internet, y lo que no mandes deja de estar. `index.html` es la portada; `contacto.html` o `contacto/index.html` sirven `/contacto`; un `404.html` se muestra en las rutas que no existen. Texto (HTML, CSS, JS, SVG) en `utf8`; imágenes y fuentes en `base64`. Una sola ruta inválida y no se sube nada (responde 400 con la lista en `errors`). El pedido entero tiene un tope de ${STATIC_DEPLOY_LIMITS.jsonBodyBytes / (1024 * 1024)} MB: un sitio más grande se publica con `met sites deploy` desde la terminal. Muéstrale a la persona qué vas a publicar y, cuando te diga que sí, llama con `confirm: true`. Con `activate: false` se sube sin ponerla en línea. Volver atrás: met_activate_site_deploy. Para cambiar solo algunos archivos de un sitio ya publicado, usa met_update_site_files. La URL puede tardar hasta un minuto en mostrar el cambio (caché de 60 s): si al abrirla ves la versión anterior, espera y vuelve a mirar; no la publiques otra vez. No consume Energía.

_Scope:_ `sites:write`

### `met_list_site_files`

Los archivos de la versión que está en línea (o de otra, con `deploy_id`): ruta, tamaño y tipo, sin el contenido. Úsala para mantener un sitio que ya está publicado cuando no tienes sus archivos en esta conversación: mira qué hay, lee el que cambia con met_get_site_file y publica solo ese con met_update_site_files. No consume Energía.

_Scope:_ `sites:read`

### `met_get_site_file`

El contenido de un archivo del sitio publicado (o de otra versión, con `deploy_id`): HTML, CSS, JS, JSON o SVG en `utf8`; imágenes y fuentes en `base64`. Hasta 2 MB. Léelo antes de editarlo y publica el cambio con met_update_site_files: así no rehaces el sitio. No consume Energía.

_Scope:_ `sites:read`

### `met_update_site_files`

Publica una versión nueva que cambia SOLO los archivos que mandas, sobre la que está en línea: reemplaza o agrega los de `files` y quita los de `delete`; el resto queda igual sin volver a subirlo. Es la forma de mantener un sitio ya publicado («cambia el horario del pie», «agrega la página de precios»). Las rutas van completas, como en met_list_site_files. La versión anterior queda para volver atrás con met_activate_site_deploy. Muéstrale a la persona qué vas a cambiar y, cuando te diga que sí, llama con `confirm: true`. Un sitio que todavía no tiene versión en línea se publica primero con met_deploy_site. La URL puede tardar hasta un minuto en mostrar el cambio (caché de 60 s): si al abrirla ves la versión anterior, espera y vuelve a mirar; no la publiques otra vez. No consume Energía.

_Scope:_ `sites:write`

### `met_activate_site_deploy`

Cambia la versión que sirve el sitio sin volver a subir nada: sirve para volver atrás a una versión anterior o para publicar una que se subió con `activate: false`. Solo se activa una versión `ready` de ese mismo sitio (el `id` sale de met_list_site_deploys). Cambia lo que ve cualquiera que abra el sitio: confírmalo con la persona y llama con `confirm: true`. La URL puede tardar hasta un minuto en mostrar el cambio (caché de 60 s): si al abrirla ves la versión anterior, espera y vuelve a mirar; no la publiques otra vez. No consume Energía.

_Scope:_ `sites:write`

### `met_search_sites`

Los sitios hechos con bloques en Meteor Web (sitios y presentaciones), los más recientes primero, con su id, slug, el título de su portada, si están publicados y sus enlaces: `editor_url` (dónde se abre en Met) y `public_url` (en internet; null si es borrador). Úsala para encontrar una plantilla —por ejemplo la de un brief, que suele llamarse «… Plantilla»— antes de copiarla con met_copy_site, y para darle a la persona el link de lo que llenaste. Busca con `q` (sin tildes ni mayúsculas). Fíjate en el slug y el título: el brief de un cliente no es la plantilla aunque se le parezca. No consume Energía.

_Scope:_ `pages:read`

### `met_copy_site`

Copia un sitio con todas sus páginas como un sitio NUEVO en borrador, con el nombre que digas (su slug sale de ahí: «Brief - Always Rising» → brief-always-rising). Así nace un brief: copias la plantilla y llenas las casillas de la copia con met_update_site_page_text. No publica y no toca el original. Copia la PLANTILLA, nunca el brief ya lleno de otro cliente: búscala con met_search_sites. Confírmale a la persona el nombre antes de copiar, y al terminar dale el `editor_url`. No consume Energía.

_Scope:_ `pages:write`

### `met_get_site_page`

Los textos de una página hecha con bloques en Meteor Web —un sitio o una presentación, como un brief—, en el orden en que se leen. Cada uno trae su `node_id` (el que pide met_update_site_page_text), el texto de hoy, `empty` si está vacío, el `placeholder` de la casilla y `context`: la pregunta o el título más cercano en la misma diapositiva. Las casillas de respuesta vienen con `role: "answer"`; para traer solo esas, pasa `role: "answer"`. Trae también el `updated_at` de la página, que pide met_update_site_page_text, y sus enlaces (`editor_url`, `public_url`) para darle el link a la persona. El sitio va por id o por slug. No consume Energía.

_Scope:_ `pages:read`

### `met_update_site_page_text`

Cambia el texto de los nodos que digas (`node_id` de met_get_site_page) y nada más: no agrega, borra, mueve ni cambia el diseño de ningún bloque. Cada `text` reemplaza entero al de hoy y es texto plano, o markdown sin HTML en los de `format: "markdown"` (un `<`, un `>` o un enlace que no sea http, https o mailto responde 400 `html_not_allowed`). Lee primero la página con met_get_site_page y pasa su `updated_at` en `expected_updated_at`: si cambió desde entonces responde 409 `page_changed` y hay que volver a leerla. Todo o nada: si un `node_id` no existe o no es un texto, no se cambia ninguno. Se guarda como el editor de Met, con la versión anterior en el historial para deshacer. NO publica: solo escribe en páginas sin publicar; una publicada responde 409 `page_published`. Si alguien tiene la página abierta en el editor de Met, pídele que la cierre antes: el editor guarda la página completa y podría reemplazar lo que escribas. Si llenas un brief o un formulario con respuestas que ya existen, copia cada respuesta TAL CUAL —con sus prefijos («Propuesta: …»), viñetas y saltos de línea—: no la resumas, no la reescribas y no cambies su formato. Antes de escribir, muéstrale a la persona qué vas a poner en cada casilla; al terminar, dale el `editor_url` que devuelve. No consume Energía.

_Scope:_ `pages:write`

## Para leer entero

- [Sitios estáticos](https://developers.meteor.com.co/guias/sitios-estaticos.md) — Publica un sitio ya construido —HTML, CSS, JS e imágenes— en tu subdominio de metsite.co, con versiones y vuelta atrás en un paso.
- [CLI (met)](https://developers.meteor.com.co/guias/cli.md) — La CLI de Meteor (met) ejecuta agentes de IA desde la terminal, sigue sus runs y reenvía los eventos del workspace a tu servidor local mientras integras.
- [Errores, idempotencia y paginación](https://developers.meteor.com.co/guias/errores-e-idempotencia.md) — Errores tipados, reintentos seguros con idempotencia, y cómo paginar.

---

Si una de estas herramientas no aparece en tu cliente MCP, tu API key no tiene su
scope. No es un error del servidor: el catálogo se filtra por lo que la key puede
hacer. Revisa los scopes de la key antes de buscar la herramienta por otro nombre.
