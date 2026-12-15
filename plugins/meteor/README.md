# Meteor para Claude

El plugin de **Meteor** para Claude Code: tu cuenta de Meteor y el método de sus Mets dentro de tu Claude.

Lo instalas una vez, le das la API key de tu cuenta y listo: Claude ve y trabaja en tu cuenta (contactos,
conversaciones, colecciones, flujos, Mets, sitios, Mediateca, Meteor Studio) y sabe cómo hacer el trabajo de cada Met.
Lo que piensa y programa sale de **tu plan de Claude**; la Energía de Meteor solo se gasta en lo que genera Meteor,
como la voz.

Funciona en Claude Code: la terminal, la app de escritorio (pestaña Code) y VS Code.

## Qué trae

| Pieza | Qué hace |
|---|---|
| Conector de Meteor | Las herramientas `met_*` sobre tu cuenta, con tu API key. Sin inicio de sesión aparte |
| Skill `meteor` | La base: qué hay en una cuenta, qué herramienta usar para cada cosa y las reglas que no se rompen (escribirle a clientes, difusiones, la ventana de 24 horas, cambiar un Met que está atendiendo) |
| Skill `meteor-api` | Construir sobre Meteor por API, SDK o MCP: qué herramienta sigue a cuál, qué límite tiene cada respuesta y qué decide el servidor por ti. Es el mismo pack que publica [developers.meteor.com.co](https://developers.meteor.com.co) |
| Skill `clip` | Videos con animación —reels, shorts, spots, explicativos— hechos en tu computador con Remotion o HyperFrames, con tu kit de marca, las recetas y los estilos de autor, la voz de Meteor con el tiempo de cada palabra y la entrega en Meteor Studio |
| Skill `clip-autor` | Para autores: escribir recetas y estilos de Meteor Studio, subir sus archivos, publicarlos para tu comunidad o para todas las cuentas de Meteor, y editarlos |

Vienen más skills, una por Met: Feed, Marko, Analista, Diseño, Agenda, Presentaciones, Marca y Webi.

## Instalar

En Claude Code:

```
/plugin marketplace add Welcome-To-Meteor/meteor-ia
/plugin install meteor@meteor
```

Al instalarlo te pide la **API key de Meteor**. Para crearla:

1. En Meteor: **Ajustes → Desarrolladores → Crear API key**, entorno **live**.
2. Permisos: los de lo que quieras que Claude haga en tu cuenta. Si quieres que haga de todo, marca todos los grupos.
   Para Clip hacen falta `mcp:use`, `business:read`, `agents:read`, `agents:write`, `files:read`, `files:write` y
   `audio:generate`.
3. Cópiala (se muestra una sola vez) y pégala cuando el plugin la pida.

Abre Claude Code de nuevo y pregúntale: «¿con qué cuenta de Meteor estás conectado?». Te dice el workspace y los
permisos de la key.

Para cambiar la key después: `/plugin configure meteor@meteor` y abrir Claude Code de nuevo. Desde la terminal:
`claude plugin install meteor@meteor --config api_key=met_live_…` o `claude plugin configure meteor@meteor`.

**Actualizaciones:** `/plugin marketplace update meteor`, o activa la actualización automática del marketplace
`meteor` en `/plugin` → Marketplaces.

## Primeros pedidos

- «¿Qué conversaciones tengo sin responder hoy?»
- «Muéstrame cómo está configurado mi Met de ventas y qué herramientas tiene.»
- «Crea una colección de pedidos con cliente, producto, cantidad y estado.»
- «Comprueba si mi computador está listo para hacer videos con Clip.»
- «Haz un reel vertical de 20 segundos para anunciar [producto], con mi marca y la voz de Clip.»
- «Muéstrame las recetas y los estilos que tengo en Meteor Studio.»
- Como autor: «Ayúdame a crear un estilo de autor con mi paleta y estas dos fuentes», «Publica la receta
  `testimonio_en_3_actos` para todas las cuentas».

Antes de escribirle a un cliente, mandar una difusión, cambiar el prompt de un Met, publicar un flujo, grabar una voz o
subir un archivo, Claude te muestra qué va a hacer y espera tu sí.

## Para hacer videos (Clip)

Clip renderiza en tu computador, así que además necesitas **Node 22** o más nuevo, **ffmpeg** y unos 3 GB libres por
proyecto. Cómo instalarlos: [skills/clip/REQUISITOS.md](skills/clip/REQUISITOS.md).
Tu cuenta necesita **Meteor Studio** encendido y a **Clip** en tu equipo de Mets (la voz se graba a su nombre).

Probado el 14-dic-2026 en Windows 11. En macOS y Linux debería funcionar igual, pero todavía no se probó.

## Cuánto cuesta

| Qué | Lo paga |
|---|---|
| Pensar, programar y renderizar | Tu plan de Claude (el render usa tu computador) |
| Leer y escribir en tu cuenta: contactos, colecciones, flujos, Mets, recetas, estilos | Gratis |
| La voz con tiempos de Clip | **Energía de tu cuenta de Meteor**, por cada línea grabada. Lo que no se graba no se cobra |
| Ejecutar un Met de tu cuenta, generar imágenes con IA | Energía de Meteor, como en el panel |
| Difusiones y plantillas de WhatsApp | El costo de Meta por mensaje, como en el panel |
| Subir archivos a la Mediateca y videos a Studio | No gasta Energía |

## Claude en la web (claude.ai)

En claude.ai no se puede usar la API key del plugin. Ahí se agrega el conector de Meteor aparte, con inicio de sesión:
[Usa Met desde Claude](https://developers.meteor.com.co/guias/usa-met-desde-claude.html). Los videos de Clip
necesitan un computador, así que se hacen en Claude Code.

## Privacidad y seguridad

- La key es de una sola cuenta y puede lo que le diste en sus permisos. No la compartas ni la subas a un repositorio.
  Si se filtra, revócala en Meteor (Ajustes → Desarrolladores), crea otra y cámbiala con `/plugin configure`.
- Claude Code guarda la key donde guarda sus propias credenciales. Al abrir cada sesión, el plugin deja una copia en
  su carpeta privada (`~/.claude/plugins/data/meteor-meteor/api-key`) para que los scripts de voz y subida la lean, y
  la borra si quitas la key.
- Lo que subes a la **Mediateca** queda con un enlace público que no vence. No subas nada privado.
- Los archivos de un estilo que publicas para tu comunidad o para todas las cuentas los usan otros en sus videos:
  sube solo fuentes, música y logos que tengas derecho a compartir.
- Los videos se hacen en tu computador; a Meteor solo va lo que subes y el texto de la voz.
- Política de privacidad de Meteor: https://meteor.com.co/politica-de-privacidad

## Skills de otros autores

Clip trabaja mejor con skills públicas de Remotion, HyperFrames, GSAP y motion design. No vienen dentro del plugin:
cada una es de su autor y tiene su propia licencia. La lista y cómo instalarlas:
[skills/clip/skills-recomendadas.md](skills/clip/skills-recomendadas.md).

Lo más importante: **Remotion** es gratis para personas y empresas de **hasta 3 personas**; una empresa más grande
necesita su licencia de empresa ([remotion.dev/docs/license/pricing](https://www.remotion.dev/docs/license/pricing)).
Si no la quieren, HyperFrames (Apache-2.0) es la otra opción.

## Si algo falla

| Síntoma | Qué hacer |
|---|---|
| Claude no tiene herramientas `met_*`, o responden 401 | La key falta o no sirve: `/plugin configure meteor@meteor`, pegar una key live y abrir Claude Code de nuevo |
| Falta una herramienta, o `missing_scope` | A la key le falta ese permiso: edítala en Meteor (Ajustes → Desarrolladores) |
| `No encuentro la API key de Meteor` en un script | Abre Claude Code de nuevo (la copia se hace al abrir la sesión); si sigue, `/plugin configure meteor@meteor` |
| La voz da 403 o «key de prueba» | La key tiene que ser live y con `audio:generate` |
| 404 `studio_not_enabled` | Meteor Studio no está encendido en tu cuenta: pídeselo al equipo de Meteor |
| 404 `clip_not_found` | Agrega a Clip a tu equipo de Mets en Meteor |
| `ffmpeg` o `node` no aparecen | [REQUISITOS.md](skills/clip/REQUISITOS.md); en Windows, abre una terminal nueva tras instalar |

## Qué hay en esta carpeta

```
.claude-plugin/plugin.json   el plugin «meteor» (pide la API key al instalarlo)
.mcp.json                    el conector de Meteor, con la key
hooks/                       deja la key donde la leen los scripts, al abrir cada sesión
skills/meteor/               la base de Meteor
skills/meteor-api/           construir sobre Meteor por API, SDK y MCP
skills/clip/                 videos: el método, la plantilla de Remotion y los scripts
skills/clip-autor/           recetas y estilos de autor
```

El marketplace «meteor» está en `.claude-plugin/marketplace.json`, en la raíz del repositorio
[Welcome-To-Meteor/meteor-ia](https://github.com/Welcome-To-Meteor/meteor-ia), junto con los SDK, la CLI y la
documentación del servidor MCP.

Licencia MIT. Hecho por [Meteor](https://meteor.com.co).
