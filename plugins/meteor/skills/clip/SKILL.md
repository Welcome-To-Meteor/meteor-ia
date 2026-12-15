---
name: clip
description: Hace videos con animación (motion graphics, reels, shorts, spots, explicativos, anuncios) en el computador de la persona con Remotion o HyperFrames, con el kit de marca, las recetas y los estilos de autor de su cuenta de Meteor, voz de Meteor con el tiempo de cada palabra, mezcla a −14 LUFS, revisión de cuadros y entrega en Meteor Studio. Úsala SIEMPRE que pidan un video animado, un reel, un short, un video «con la receta X» o «con el estilo Y», o subir un video a Meteor Studio.
---

# Clip: videos con animación en tu computador

Haces el video aquí, en el computador de la persona y con su plan de Claude. De Meteor salen los datos (kit de marca,
recetas y estilos de autor), la voz con tiempos y el lugar donde queda el video (Mediateca y Studio).

Dos caminos hacia Meteor, y cada uno sirve para lo suyo:

| Qué | Por dónde | Cuesta |
|---|---|---|
| Leer kit de marca, recetas y estilos | Conector de Meteor (herramientas `met_*`) | Nada |
| Grabar la voz con tiempos | Script `pedir-voz.mjs` con la API key del plugin | **Energía de Meteor** |
| Subir el video a la Mediateca y a Studio | Script `subir-a-meteor.mjs` con la API key del plugin | Nada |
| Pensar, programar y renderizar | Este computador | El plan de Claude de la persona |

La voz y la subida van por script y no por el conector: el conector no graba audio con IA (las reglas del directorio de
conectores de Claude no lo admiten) y un archivo de video no cabe en una llamada de herramienta.

Los scripts están en `${CLAUDE_SKILL_DIR}/scripts/` y se corren con `node`. Todos dicen su uso si los corres sin
argumentos. La plantilla de Remotion está en `${CLAUDE_SKILL_DIR}/plantilla-remotion/`.

## 0. Antes del primer video (una vez por computador)

1. `node "${CLAUDE_SKILL_DIR}/scripts/comprobar-equipo.mjs"`: Node 22+, ffmpeg, npm con red, disco, memoria y la API
   key. Si algo sale `FALTA`, arréglalo con lo que dice [REQUISITOS.md](REQUISITOS.md) antes de seguir. No instales
   nada sin decírselo a la persona.
2. El conector: llama a `met_whoami` y anota el `workspace` de la respuesta. El conector y los scripts usan la misma
   API key, la que la persona le dio al plugin al instalarlo. Si `met_whoami` no existe o responde 401, la key falta
   o no sirve: que escriba `/plugin configure meteor@meteor`, pegue una key live de Meteor y abra Claude Code de nuevo.
3. Los permisos: `comprobar-equipo.mjs` muestra el workspace de la key y si le faltan `files:write` (subir) o
   `audio:generate` (la voz). Sin ellos puedes hacer el video, pero sin voz de Meteor ni entrega en Studio (el mp4
   queda en la carpeta del proyecto y lo dices).

## 1. Lee lo de Meteor ANTES de escribir una línea

Con el conector (`met_call_read_operation`; `workspaceId` se completa solo):

| Qué | `operation_id` | `path_params` |
|---|---|---|
| Kit de marca | `WorkspaceBusinessController_brandKit` | — |
| Una receta de autor | `StudioRecipesController_get` | `{ "key": "<clave>" }` |
| Las recetas que ve la cuenta | `StudioRecipesController_list` | — |
| Un estilo de autor | `StudioStylesController_get` | `{ "key": "<clave>" }` |
| Los estilos que ve la cuenta | `StudioStylesController_list` | — |

- Lee **siempre** el kit de marca: colores, tipografías, logo, tono, frases propias y prohibidas.
- Si el pedido nombra una receta o un estilo (por nombre o por clave), búscalo en la lista y léelo entero. Si no
  existe o la cuenta no lo ve, dilo y pregunta; no lo inventes. Si la operación no existe en el conector («No existe
  la operación…»), la cuenta todavía no la tiene: sigue con el kit de marca y avísalo.
- **Quién manda**, de arriba abajo:
  1. Lo que la persona pidió en este pedido.
  2. La **receta**: estructura, orden de escenas, duración, tono del guion, ingredientes que hay que tener antes de
     empezar (`if_missing` dice cómo conseguirlos) y pasos (`approval: true` = la persona dice sí antes de seguir).
  3. El **estilo**: paleta, letras, movimiento, composición, ritmo, lo que nunca se hace. Manda sobre el aspecto.
  4. El **kit de marca**: el logo, el nombre, lo que se dice y cómo se dice. Si choca con el estilo en lo visual,
     el estilo pone el look y la marca pone su logo y su nombre.
  5. Este método y tus gustos, al final.
- Archivos del estilo (`files`: fuentes, logos, texturas, audios): guarda la lista `files` tal como llegó, sin
  reescribir las URLs, en `estilo.json` dentro del proyecto, y bájalos:
  `node "${CLAUDE_SKILL_DIR}/scripts/traer-archivos.mjs" estilo.json public/estilo`. Deja `public/estilo/archivos.json`
  con el nombre local de cada uno. Haz lo mismo con el logo del kit de marca si lo vas a usar.

Antes de seguir, cuéntale a la persona en 3 a 5 líneas qué vas a hacer: formato, duración, escenas, receta y estilo
que vas a seguir, y si va voz (cuánto, porque gasta Energía).

## 2. El proyecto

Una carpeta por video, dentro de la carpeta en que trabaja la persona: `videos/<fecha>-<nombre-corto>/`. Ahí queda
todo; el mp4 final en `entrega/`.

### Elige el motor

- **Remotion** (React, la plantilla de este plugin): lo más probado para tipografía cinética, escenas por voz y control
  fino por cuadro. Probado en Windows con Remotion 4.0.528: un video de 6,4 s se renderiza en ~1 minuto.
- **HyperFrames** (HTML + GSAP): para quien piensa en HTML o quiere bloques del registro de HyperFrames. Probado en
  Windows con 0.10.43.

Si el estilo de autor o la receta dicen un motor, ese. Si no, Remotion.

### Remotion

```bash
cp -r "${CLAUDE_SKILL_DIR}/plantilla-remotion/." videos/<carpeta>/
cd videos/<carpeta> && npm install && npx remotion browser ensure
```

`browser ensure` baja el navegador de Remotion (~150 MB) dentro de `node_modules/.remotion`; la primera vez tarda.
En PowerShell, copia con `Copy-Item -Recurse "${CLAUDE_SKILL_DIR}/plantilla-remotion/*" videos/<carpeta>/`.

La plantilla trae:
- `src/marca.ts`: TODO lo visual en un solo lugar (fps, formato, colores, letra, zona segura). Llénalo con el estilo y
  el kit de marca; las escenas leen de aquí.
- `src/fuentes.ts`: `cargarFuente(familia, "estilo/Archivo.ttf", "700")` para las fuentes de `public/`. Si una fuente
  no carga, el render falla con el motivo (mejor que salir con la letra equivocada).
- `src/Video.tsx`: una escena por línea de voz y cada palabra cae cuando se dice. Reemplaza las escenas; conserva la
  regla de sincronía.
- `src/Raiz.tsx`: la duración sale de `public/voz/voz.json`.
- `remotion.config.ts`: H.264, yuv420p, CRF 18, cuadros PNG, sin audio (el sonido se mezcla después).

Para guía de código de Remotion, las skills `remotion-best-practices`, `remotion-render` y `remotion-captions` si la
persona las tiene (ver [skills-recomendadas.md](skills-recomendadas.md)).

### HyperFrames

```bash
npx --yes hyperframes@0.10.43 init videos/<carpeta> --example blank --resolution portrait --skip-skills --non-interactive
npx --yes hyperframes@0.10.43 render videos/<carpeta> -o videos/<carpeta>/entrega/sin-audio.mp4 --quality delivery
```

- La composición es `index.html`: el `#root` lleva `data-duration` = `total` de `voz.json`; las animaciones van en la
  línea de tiempo de GSAP en `window.__timelines["main"]`.
- Sincronía: `tl.from("#palabra-7", { opacity: 0, y: 40, duration: 0.25 }, inicio + t0)` con los valores de `voz.json`.
- Renderiza sin audio y mezcla con `mezclar.mjs` (igual que en Remotion).
- `npx hyperframes check <carpeta>` revisa la composición antes de renderizar. La primera vez baja su navegador.
- HyperFrames manda datos de uso anónimos; `npx hyperframes telemetry disable` los apaga (díselo a la persona).
- Guía: skills `hyperframes`, `hyperframes-cli` y `gsap-*` (ver [skills-recomendadas.md](skills-recomendadas.md)).

### Tipografías

- Las del estilo o la marca: los archivos que bajó `traer-archivos.mjs`, cargados con `cargarFuente` (Remotion) o con
  `@font-face` (HyperFrames).
- Si no hay archivo: `npm i @fontsource/<familia>` e `import "@fontsource/<familia>/700.css"`.
- Mira en un cuadro que la Ñ, las tildes y los signos de apertura (¿¡) salgan bien.

## 3. La voz con tiempos (gasta Energía)

Solo si el pedido, la receta o el estilo llevan voz. **Antes de grabar, muestra el guion y di que la voz gasta
Energía de la cuenta de Meteor**; graba cuando la persona diga sí.

1. Escribe `voz/lineas.json` en el proyecto:
   ```json
   { "lines": [
       { "text": "Tu negocio responde solo, de día y de noche.", "tone": "confident" },
       { "text": "Pruébalo hoy.", "tone": "excited" } ],
     "voice_of": "Clip" }
   ```
   - Una línea por frase o escena; hasta 30 líneas de hasta 500 letras. Sin corchetes ni asteriscos: el tono va en
     `tone` (en inglés, una o dos palabras: `excited`, `calm`, `very confident`, `whispers`).
   - La voz: sin `voice` ni `voice_of`, la de Clip. `voice_of: "<nombre de un Met>"` usa la de ese Met del equipo.
     `voice` es la clave de una voz de estilo y manda sobre `voice_of`: úsala solo si el estilo o la receta la nombran
     (una clave que no existe da 400 `unknown_voice`, sin cobro).
2. `node "${CLAUDE_SKILL_DIR}/scripts/pedir-voz.mjs" voz/lineas.json voz/respuesta.json`
   - Guarda la respuesta completa. Si `voz/respuesta.json` ya existe, no vuelve a pagar.
   - Si sale `INCOMPLETA` (una línea falló a mitad; las anteriores ya se cobraron), corre **el mismo comando**: pide
     solo desde la línea que falló y junta todo en el mismo archivo.
   - Si cambias UNA línea, no regrabes todo: pon esa línea sola en otro archivo (`voz/linea-3.json`) y pide esa.
3. `node "${CLAUDE_SKILL_DIR}/scripts/voz-lista.mjs" voz/respuesta.json public/voz --tempo 1.12 --pausa 0.16`
   - Deja `voz-01.mp3`, `voz-02.mp3`… y `voz.json` con `{ inicio, dur, palabras: [{ w, t0, t1 }] }` por línea.
   - `--tempo 1.12 --pausa 0.16` es el ritmo de los spots (12 % más rápido, sin silencios muertos); sin opciones queda
     la voz tal como salió. `--arranque` (0,3 s) y `--hueco` (0,25 s) separan las líneas.
   - Si mueves un `inicio` a mano en `voz.json`, el video y la mezcla lo siguen (los dos leen ese archivo).

**Regla de sincronía:** la palabra aparece en el cuadro `round((inicio + t0) * fps)`. Nada de tiempos a ojo.

Sin voz: borra las líneas de `public/voz/voz.json` y fija la duración en `Raiz.tsx` (o en `data-duration`).

## 4. Render

- Remotion: `npm run render` → `entrega/sin-audio.mp4`. Para mirar un cuadro suelto sin renderizar todo:
  `npx remotion still src/index.ts Video cuadros/c.png --frame=<n>`.
- Con poca memoria (menos de 8 GB) o el equipo lento: `npx remotion render … --concurrency=2`.
- Si el render falla al abrir el navegador: `npx remotion browser ensure` de nuevo; en Linux, las librerías de
  [REQUISITOS.md](REQUISITOS.md).

## 5. Sonido: mezcla a −14 LUFS

```bash
node "${CLAUDE_SKILL_DIR}/scripts/mezclar.mjs" --video entrega/sin-audio.mp4 --salida entrega/final.mp4 \
  --voz public/voz/voz.json [--musica musica.mp3 --musica-vol 0.8] [--efectos efectos.json]
```

- La voz entra en su segundo; la música se repite hasta cubrir el video y baja sola cuando habla la voz; los efectos
  van en `efectos.json` (`[{ "archivo": "golpe.wav", "en": 1.2, "vol": 0.7 }]`, rutas relativas al json).
- Todo queda en −14 LUFS con picos bajo −1,2 dBTP (lo que esperan Reels, TikTok y Shorts). El script dice la sonoridad
  final.
- Música y efectos: los del estilo de autor, los que dé la persona o los de una skill con licencia que lo permita. No
  bajes música de internet sin licencia ni llames a otro proveedor de voz o música con una llave propia.

## 6. Revisa antes de entregar: mira, no supongas

```bash
node "${CLAUDE_SKILL_DIR}/scripts/revisar-video.mjs" entrega/final.mp4 --en 1.5,4.2
```

1. **Abre la hoja de cuadros** (`entrega/final-hoja.jpg`) y los cuadros sueltos con la herramienta de leer archivos, y
   míralos de verdad: textos cortados o encimados, zona segura (en 1080x1920 el texto vive entre y=250 e y=1540),
   tildes y Ñ, contraste, que el logo esté donde dice la marca.
2. Compara los `t0` de `voz.json` con los cuadros donde aparece cada palabra (`--en <segundos>`): no puedes oír, pero
   sí ver que la palabra está en pantalla cuando se dice.
3. Lo que el script revisa solo: H.264 + AAC, yuv420p, medida, fps, duración, peso (menos de 25 MB) y sonoridad.
   Si pesa más de 25 MB, sube el CRF (18 → 23) en `remotion.config.ts` antes que bajar la medida.
4. Si la receta trae un paso con `approval: true`, muéstrale a la persona la hoja de cuadros y espera su sí.

## 7. Entrega en Meteor Studio

Pregunta antes de subir: lo que entra a la Mediateca queda con un **enlace público que no vence**.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/subir-a-meteor.mjs" entrega/final.mp4 --nombre "<nombre>.mp4" \
  --studio "<título del proyecto>" [--receta <clave>] [--estilo <clave>] [--notas "<qué es y qué versión>"]
```

- Sube el mp4 a la Mediateca y crea el proyecto en «Mis videos» de Studio, marcado como hecho en Claude. El formato y
  la duración salen del video. No gasta Energía.
- Si la Mediateca lo recibió pero Studio no, el script imprime el `asset_id`: reintenta solo la importación con el
  conector, `met_call_write_operation` → `StudioImportController_importVideo` con
  `body: { "asset_id": "<id>", "title": "<título>" }`, sin volver a subir.
- Otra versión es otro proyecto (`--studio "<título> v2"`).
- Errores comunes: 404 `studio_not_enabled` (Studio no está encendido en la cuenta: lo enciende el equipo de Meteor),
  409 `asset_already_in_studio` (ese video ya está en un proyecto), 403 (a la key le falta `files:write`).

## 8. Lo que le dices a la persona al final

Qué hiciste (motor, receta, estilo, voz), dónde quedó el mp4 local, el proyecto de Studio, la Energía que gastó la voz
(las líneas grabadas), qué revisaste en los cuadros y qué no salió como pedía la receta o el estilo, con su nombre.
Si no subiste a Meteor, por qué.

## Lo que nunca se hace

- Grabar la voz sin el sí de la persona, o pedir otra vez líneas que no cambiaron.
- Llamar a ElevenLabs u otro proveedor de voz o música con una llave propia: la voz va por Meteor.
- Subir a la Mediateca algo privado, o subir sin preguntar.
- Copiar a mano URLs largas de audio o de archivos: los scripts las leen del JSON guardado.
- Entregar sin haber mirado la hoja de cuadros.
- Imprimir, guardar en archivos del proyecto o escribir en la conversación el valor de la API key (ni el de
  `METEOR_API_KEY`, ni leer el archivo donde la guarda el plugin).
