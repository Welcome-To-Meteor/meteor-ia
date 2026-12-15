---
name: clip-autor
description: Para autores de Meteor Studio (partners y creadores) que escriben recetas y estilos de video para Clip desde Claude. Explica qué poner en cada campo de una receta y de un estilo de autor, con un ejemplo completo de cada uno, cómo subir fuentes, logos y texturas a la Mediateca y usarlos en el estilo, cómo publicar para tu comunidad o para todas las cuentas de Meteor y cómo editar o retirar después. Úsala cuando pidan crear, revisar, publicar o cambiar una receta o un estilo de Clip o de Meteor Studio.
---

# Escribir recetas y estilos de Clip en Meteor

Una **receta** dice QUÉ video se hace y en qué orden: para qué sirve, qué hace falta antes de empezar, los pasos y
tus reglas. Un **estilo** dice CÓMO se ve y se mueve: paleta, letras, movimiento, composición, ritmo, lo que nunca
se hace, y sus archivos. Clip los sigue por encima de sus gustos, tanto en Meteor como en el computador de quien
tenga el plugin. Se piden por su clave o su nombre: «un reel con la receta `testimonio_en_3_actos` y el estilo
`cuaderno_de_obra`».

Todo va por el conector de Meteor y no gasta Energía. Antes de empezar, `met_whoami` dice con qué cuenta estás
conectado: para publicar a tu comunidad o a todas las cuentas tiene que ser **la cuenta propia de tu partner**.

## Las operaciones

| Qué | Herramienta | `operation_id` |
|---|---|---|
| Ver lo que ves y para qué puedes publicar | `met_call_read_operation` | `StudioRecipesController_list` · `StudioStylesController_list` |
| Leer una | `met_call_read_operation` | `StudioRecipesController_get` · `StudioStylesController_get` (`path_params: { "key": "…" }`) |
| Crear | `met_call_write_operation` | `StudioRecipesController_create` · `StudioStylesController_create` (`body`) |
| Editar | `met_call_write_operation` | `StudioRecipesController_update` · `StudioStylesController_update` (`path_params` + `body`) |
| Borrar | `met_call_write_operation` | `StudioRecipesController_remove` · `StudioStylesController_remove` (pide `confirm: true`) |

Si dudas de un campo, `met_describe_operation` con el `operation_id` muestra el contrato al día. Las listas traen
`publishes: { community, all }`: lo que tu cuenta puede publicar. Con `available: false`, las recetas o los estilos
de autor todavía no están encendidos en esa cuenta (pídeselo al equipo de Meteor).

Cómo trabajar con el autor: pregúntale lo que no sepas (para qué es, qué nunca debe pasar, un video de referencia),
arma el cuerpo completo, **muéstraselo antes de crearlo**, créalo como `draft`, haz un video de prueba con la skill
`clip` y, cuando le guste, pásalo a `ready` con la visibilidad que quiera.

## Una buena receta

| Campo | Qué poner | Límite |
|---|---|---|
| `key` | El id con que se pide. Minúsculas, números y `_`. **No cambia después.** No puede ser el id de una receta de Meteor. Sin ella sale del nombre | 2 a 60 |
| `base` | La receta de Meteor sobre la que se arma; en Meteor pone el aspecto y cómo se graba. Una de las `bases` de la lista: `gancho`, `lista`, `objecion`, `oferta`, `antes_despues`, `personaje`, `reemplazar_persona`, `reel`, `promo`, `explicador`, `montaje` | obligatoria |
| `name` | Cómo la ve la gente y cómo se la pide a Clip | 2 a 80 |
| `purpose` | Cuándo usarla, en una línea: el problema que resuelve | hasta 300 |
| `instructions` | Tus reglas para Clip: tono, orden, duración, cuántas escenas, cómo abre y cómo cierra, lo que NUNCA hace. Mandan sobre las de Clip | hasta 8.000 |
| `ingredients` | Lo que hace falta además de lo de la base: `name`, `type`, `required`, `purpose` (para qué), `if_missing` (cómo se consigue ANTES de empezar), `reusable` (se guarda en la cuenta para la próxima). Un `id` igual al de un ingrediente de la base lo reemplaza | hasta 12 |
| `steps` | Los pasos en orden: `what`, `who` (`clip`, `design`, `feed` o `person`) y `approval: true` donde la persona dice sí antes de seguir (lo que cuesta o lo que se publica). Sin pasos, los de la base | hasta 15 |
| `example_url` | Un video de referencia (https) | — |
| `visibility`, `status`, `author_name` | Ver «Publicar» | — |

Tipos de ingrediente: `avatar`, `character_on_camera`, `video`, `person_video`, `videos`, `images`, `product`,
`screenshots`, `voice`, `brand`.

Lo que hace buena una receta: instrucciones que se pueden comprobar en un cuadro («máximo 3 escenas», «el logo solo
en el cierre», «la primera frase es la del cliente») y no adjetivos («dinámico», «moderno»); un `if_missing` que
dice exactamente qué pedirle a la persona; aprobación antes de lo que gasta Energía (la voz) y antes de entregar.

Ejemplo completo (`StudioRecipesController_create`):

```json
{
  "key": "testimonio_en_3_actos",
  "base": "antes_despues",
  "name": "Testimonio en 3 actos",
  "purpose": "Mostrar el resultado de un cliente real en menos de 40 segundos, para Reels y TikTok.",
  "instructions": "Vertical 9:16, de 25 a 40 segundos.\nActo 1 (problema, 0-8 s): abre con la frase del cliente en pantalla, nunca con el logo.\nActo 2 (giro, 8-25 s): qué cambió, con un solo dato concreto (número, plazo o ahorro) en grande.\nActo 3 (resultado, 25-40 s): el cliente hoy y una pregunta al espectador; el logo solo en los últimos 2 segundos.\nVoz: en segunda persona, frases de menos de 12 palabras.\nNUNCA: precios, descuentos, «el mejor», música con letra, más de 3 escenas.",
  "ingredients": [
    {
      "id": "testimonio",
      "name": "Video del cliente hablando a cámara",
      "type": "person_video",
      "required": true,
      "purpose": "la prueba social: el cliente contando el antes y el después con su voz",
      "if_missing": "pídele a la persona un video vertical de 20 a 40 segundos del cliente hablando a cámara, con buena luz"
    },
    {
      "id": "dato",
      "name": "El dato del resultado",
      "type": "brand",
      "required": true,
      "purpose": "el número que va en grande en el acto 2",
      "if_missing": "pregúntale a la persona cuál fue el resultado medible del cliente (cuánto, en cuánto tiempo)"
    }
  ],
  "steps": [
    { "what": "Escribir el guion en 3 actos con la frase del cliente y el dato", "who": "clip", "approval": true },
    { "what": "Grabar la voz del guion aprobado", "who": "clip" },
    { "what": "Armar y renderizar el video con el estilo pedido", "who": "clip" },
    { "what": "Revisar la hoja de cuadros y aprobar la entrega", "who": "person", "approval": true }
  ],
  "example_url": "https://www.youtube.com/watch?v=…",
  "status": "draft"
}
```

## Un buen estilo

| Campo | Qué poner | Límite |
|---|---|---|
| `key` | El id con que se pide. Minúsculas, números y `_`. **No cambia después.** No puede ser el id de un estilo de Meteor (`editorial_lineal`, `neon_brillante`, `papel_recortado`, `holograma`, `acuarela`, `risografia`…) | 2 a 60 |
| `name` | Cómo lo ve la gente y cómo se lo pide a Clip | 2 a 80 |
| `purpose` | Para qué videos sirve, en una línea | hasta 300 |
| `guide` | La guía en markdown. Ver abajo | hasta 20.000 |
| `files` | Fuentes, logos, texturas, audios y videos de referencia: `name`, `url` (**de tu Mediateca**), `kind` (`font`, `logo`, `image`, `video`, `audio`, `other`) y `purpose` (para qué lo usa el estilo) | hasta 20 |
| `example_url` | Un video de ejemplo con el estilo (https) | — |
| `visibility`, `status`, `author_name` | Ver «Publicar» | — |

La `guide` es lo que Clip lee y sigue. Escríbela con estas secciones, en este orden, con valores exactos:

1. **Paleta**: cada color con su hex y su papel (fondo, texto, acento, prohibido). Contraste mínimo.
2. **Tipografías**: familia, pesos y tamaños por uso (titular, cuerpo, rótulo), mayúsculas o no, interletrado. Qué
   archivo de `files` es cada una.
3. **Movimiento**: cómo entra y sale cada cosa, duraciones en segundos o cuadros, easing (curva o nombre de GSAP o
   `spring` de Remotion), transiciones permitidas.
4. **Composición y encuadre**: márgenes, zona segura, alineación, cuántos elementos a la vez, dónde va el logo.
5. **Ritmo**: cada cuánto cambia el plano, cómo se sigue a la voz o al beat.
6. **Textos en pantalla**: cuántas palabras por cuadro, palabra resaltada, subtítulos sí o no.
7. **Sonido**: tipo de música y efectos, qué archivo de `files` usar.
8. **Lo que nunca se hace**: la lista corta de errores que delatan que no es tu estilo.

Sin código: un estilo no es una plantilla de Remotion ni de HyperFrames, es una guía que Clip aplica en cualquiera de
los dos. La marca del cliente pone el logo, el nombre y lo que se dice; tu estilo pone el look.

### Los archivos del estilo: siempre desde tu Mediateca

Cada `files[].url` **tiene que ser la URL pública de un archivo de la Mediateca de la cuenta que crea el estilo**.
Otra URL (Google Drive, Dropbox, tu sitio, la Mediateca de otra cuenta) da 400 `invalid_style`. Por qué: el
computador con que Clip hace los videos en Meteor solo alcanza el Storage de Meteor; una fuente de otro sitio no la
podría bajar y el video saldría sin ella, sin aviso.

Para subirlos (usa la API key del plugin; necesita el permiso `files:write`):

```bash
node "${CLAUDE_PLUGIN_ROOT}/skills/clip/scripts/subir-a-meteor.mjs" "<ruta>/MiLetra-Bold.ttf"
```

Imprime el `url` de cada archivo: ese va en `files[].url`, tal cual. Sirve para fuentes (`.ttf`, `.otf`, `.woff2`),
logos, texturas, audios y videos de hasta 25 MB. Si el archivo ya está en un enlace https público y es imagen, video,
audio o PDF, también sirve la herramienta del conector `met_upload_asset` con `url` (no acepta fuentes).

Ojo antes de subir:
- Lo que entra a la Mediateca queda con un **enlace público que no vence**: cualquiera con el enlace lo baja.
- Si publicas el estilo para tu comunidad o para todas las cuentas, otros van a usar esos archivos en sus videos.
  Sube solo lo que tienes derecho a compartir: fuentes con licencia que permita incrustarlas y redistribuirlas (por
  ejemplo, las de SIL Open Font License), música y efectos con licencia para eso, y logos tuyos, no de clientes.

Ejemplo completo (`StudioStylesController_create`):

```json
{
  "key": "cuaderno_de_obra",
  "name": "Cuaderno de obra",
  "purpose": "Explicativos y reels de oficios: se ve como un cuaderno de taller, a mano y con calma.",
  "guide": "## Paleta\n- Fondo papel #F3EBDD; nunca blanco puro.\n- Tinta #1F1B16 para texto y trazos.\n- Acento lápiz rojo #C8412B: UNA palabra o un trazo por escena.\n- Prohibidos: degradados, neón, negro puro.\n\n## Tipografías\n- Titulares: Caveat Bold (archivo «Caveat Bold»), 120-160 px en 1080x1920, minúsculas.\n- Cuerpo y rótulos: Inter SemiBold (archivo «Inter SemiBold»), 44-56 px, interletrado 0.\n\n## Movimiento\n- El texto se escribe: aparece por palabras, 3 cuadros entre una y otra, sin rebote.\n- Trazos y flechas se dibujan (stroke-dashoffset) en 12-18 cuadros, easing power2.out.\n- Entre escenas: la hoja pasa como página (0,4 s). Nada de zoom ni giros de cámara.\n- Todo quieto al menos 1 s antes de cambiar.\n\n## Composición\n- Márgenes de 90 px; texto entre y=260 e y=1520 en vertical.\n- Máximo 2 elementos nuevos por escena; alineado a la izquierda.\n- Logo del cliente abajo a la derecha, 120 px de ancho, solo en el cierre.\n\n## Ritmo\n- Un plano por frase de la voz; la palabra en rojo cae justo cuando se dice.\n\n## Textos en pantalla\n- Máximo 7 palabras por pantalla. Sin subtítulos completos.\n\n## Sonido\n- Música acústica suave (archivo «Cama acústica») a −24 dB bajo la voz; efecto «Lápiz» en cada trazo.\n\n## Nunca\n- Íconos de stock, emojis, sombras duras, más de un color de acento, texto centrado.",
  "files": [
    { "name": "Caveat Bold", "url": "https://<tu-storage>/…/workspace-assets/<tu-cuenta>/<archivo>.ttf", "kind": "font", "purpose": "Titulares, en minúsculas" },
    { "name": "Inter SemiBold", "url": "https://<tu-storage>/…/workspace-assets/<tu-cuenta>/<archivo>.ttf", "kind": "font", "purpose": "Cuerpo y rótulos" },
    { "name": "Textura de papel", "url": "https://<tu-storage>/…/workspace-assets/<tu-cuenta>/<archivo>.jpg", "kind": "image", "purpose": "Fondo de todas las escenas, al 100 %" },
    { "name": "Cama acústica", "url": "https://<tu-storage>/…/workspace-assets/<tu-cuenta>/<archivo>.mp3", "kind": "audio", "purpose": "Música de fondo" },
    { "name": "Lápiz", "url": "https://<tu-storage>/…/workspace-assets/<tu-cuenta>/<archivo>.wav", "kind": "audio", "purpose": "Efecto en cada trazo" }
  ],
  "status": "draft"
}
```

(Las URLs de `files` son las que imprimió `subir-a-meteor.mjs`; aquí van abreviadas.)

## Publicar

| `visibility` | Quién la ve | Quién la puede publicar |
|---|---|---|
| `private` | Solo tu cuenta | Cualquiera |
| `community` | Tu cuenta y las cuentas de tu comunidad (las atribuidas a tu partner) | Solo la cuenta propia del partner |
| `all` | Toda cuenta de Meteor, en su Studio y para su Clip | Solo la cuenta propia de un partner **activo** |

- Sin `visibility`: `community` si tu cuenta es la del partner, `private` si no. Desde otra cuenta, `community` o
  `all` dan 403 `community_not_allowed`. Antes de intentarlo, mira `publishes` en la lista.
- `status: "draft"`: solo tu cuenta la ve mientras la terminas, sea cual sea la visibilidad. `ready` la publica.
- `author_name`: cómo firma (por ejemplo, tu nombre). Sin él, el nombre del partner.
- El equipo de Meteor puede **retirar** una receta o un estilo del catálogo de todas las cuentas sin borrarlo: tú y
  tu comunidad lo siguen viendo, y la respuesta lo marca con `withdrawn: true`. Si te pasa, escríbele al equipo de
  Meteor para saber por qué.

## Editar después

- `…_update` con `path_params: { "key": "<clave>" }` y en `body` **solo lo que cambia**; lo demás queda igual.
- Reemplazan el valor entero: en una receta, `ingredients` y `steps` (manda la lista completa; `steps: []` vuelve a
  los pasos de la base); en un estilo, `guide` y `files`. Lee primero con `…_get`, cambia sobre eso y manda todo.
- La clave no cambia nunca (es con la que Clip la pide). Para otra clave, crea otra y borra la vieja.
- Los cambios valen desde el próximo video; los que ya se hicieron no cambian.
- Pasar de `community` a `all` (o al revés) es una edición de `visibility`.
- Borrar (`…_remove`, con `confirm: true`) la saca para todos; los videos hechos con ella siguen. Si solo quieres
  esconderla mientras la arreglas, mejor `status: "draft"`.

## Prueba antes de publicar

Con la receta o el estilo en `draft`, pide un video corto con la skill `clip` («un reel de 15 segundos con el estilo
`cuaderno_de_obra`, sin voz») y mira la hoja de cuadros: si Clip no hizo algo que la guía pide, la guía no lo dice
con claridad. Ajusta, prueba otra vez y publica.

Errores comunes: 409 `recipe_key_taken` / `style_key_taken` (esa clave ya existe o es de Meteor), 400
`invalid_recipe` / `invalid_style` (el mensaje dice qué campo; en un estilo casi siempre es una URL que no es de tu
Mediateca), 404 `…_not_found` (no es de tu cuenta o tu cuenta no la ve), 503 `…_unavailable` (todavía no están
encendidas en esa cuenta).
