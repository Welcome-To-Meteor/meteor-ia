# Skills públicas que Clip recomienda

Clip no las trae dentro: cada una es de su autor, vive en su repositorio y tiene su propia licencia. Instala las que
vayas a usar. Son las mismas con que trabaja Clip en Meteor; el commit es el que Clip usa hoy (por si una versión
nueva cambia algo).

Revisado el 14-dic-2026. Las licencias se leyeron en cada repositorio ese día: antes de usarlas en trabajo de clientes,
léelas tú también.

## Cómo se instalan

**Repositorios que son marketplace de Claude Code** (traen `.claude-plugin/marketplace.json`). Dentro de Claude Code:

```
/plugin marketplace add <dueño>/<repo>
/plugin install <plugin>@<marketplace>
```

Desde la terminal es lo mismo con `claude plugin marketplace add <dueño>/<repo>` y `claude plugin install <plugin>@<marketplace>`.
Las skills quedan con el nombre del plugin delante (por ejemplo `gsap-skills:gsap-core`).

**Repositorios que solo traen carpetas de skills.** Dos caminos:

- A mano: copia la carpeta de la skill (la que tiene el `SKILL.md`) a `~/.claude/skills/<nombre>/` (en Windows,
  `C:\Users\<tú>\.claude\skills\<nombre>\`). Claude Code la carga en todos tus proyectos desde la siguiente sesión.
- Con el instalador de skills que recomiendan esos mismos repositorios, `npx skills add <dueño>/<repo>`
  ([vercel-labs/skills](https://github.com/vercel-labs/skills)): te deja elegir cuáles y para qué agente (elige Claude Code).

## Remotion

| Skill | Para qué | Repo (commit) | Licencia |
|---|---|---|---|
| `remotion-best-practices` | Cómo se escribe bien un video en Remotion | remotion-dev/skills (`95b307d`) | Ver nota de Remotion |
| `remotion-render` | Renderizar: códecs, calidad, concurrencia | remotion-dev/skills | Ver nota |
| `remotion-captions` | Subtítulos y palabras sincronizadas | remotion-dev/skills | Ver nota |
| `remotion-multimedia` | Audio, video e imágenes dentro de la composición | remotion-dev/skills | Ver nota |
| `remotion-create` | Arrancar un proyecto | remotion-dev/skills | Ver nota |
| `remotion-maps` | Mapas animados | remotion-dev/skills | Ver nota |
| `remotion-docs`, `remotion-studio` | Buscar en la documentación; abrir el Studio de Remotion para previsualizar | remotion-dev/skills | Ver nota |
| `remotion-3d-ticker`, `remotion-candlestick`, `remotion-vinyl-player` | Piezas listas: cinta 3D, gráfico de velas, vinilo | vibe-motion/skills (`f558ec4`) | Sin licencia declarada |

Instalar: `npx skills add remotion-dev/skills` (o, dentro de un proyecto de Remotion, `npx remotion skills add`), o
copia `skills/<nombre>/` a `~/.claude/skills/`.

**Nota de Remotion.** El repositorio de skills no trae archivo de licencia: es una copia de `packages/skills` del
repositorio de Remotion. Remotion (la librería con que Clip renderiza) tiene licencia propia: es gratis para
personas y para empresas de **hasta 3 personas**; una empresa más grande necesita la **licencia de empresa**
(«Remotion for Creators», US$25 al mes por puesto, para crear videos a mano en el computador; «Remotion for
Automators» si se renderiza en lote). Fuente: [remotion.dev/docs/license/pricing](https://www.remotion.dev/docs/license/pricing),
consultada el 14-dic-2026. Esto le toca a cada persona o empresa que renderiza con Remotion en su computador, no a
Meteor.

## HyperFrames

| Skill | Para qué | Repo (commit) | Licencia |
|---|---|---|---|
| `hyperframes` | Componer videos en HTML + GSAP | heygen-com/hyperframes (`24fae12`) | Apache-2.0 |
| `hyperframes-cli` | init, check, render | heygen-com/hyperframes | Apache-2.0 |
| `hyperframes-registry` | Bloques listos del registro | heygen-com/hyperframes | Apache-2.0 |
| `media-use` | Usar video, audio e imágenes en la composición | heygen-com/hyperframes | Apache-2.0 |
| `slideshow` | Videos de diapositivas | heygen-com/hyperframes | Apache-2.0 |
| `reverse-any-video` | Rehacer un video de referencia como composición | heygen-com/hyperframes | Apache-2.0 |
| `remotion-to-hyperframes` | Pasar una composición de Remotion a HyperFrames | heygen-com/hyperframes | Apache-2.0 |

Instalar: `/plugin marketplace add heygen-com/hyperframes` y `/plugin install hyperframes@hyperframes` (todas) o
`/plugin install core-skills@hyperframes` (las seis básicas, sin `slideshow` ni `remotion-to-hyperframes`).
El plugin `hyperframes` trae también `style-sampling` (sus plantillas piden HyperFrames Pro, de pago) y `figma`:
Clip no las usa.

## GSAP

| Skill | Para qué | Repo (commit) | Licencia |
|---|---|---|---|
| `gsap-core`, `gsap-timeline` | Animar y encadenar en una línea de tiempo | greensock/gsap-skills (`aed9cfd`) | MIT |
| `gsap-plugins`, `gsap-utils` | SplitText, MorphSVG, utilidades | greensock/gsap-skills | MIT |
| `gsap-performance` | Que no se trabe | greensock/gsap-skills | MIT |
| `gsap-react`, `gsap-frameworks`, `gsap-scrolltrigger` | GSAP en React y otros marcos | greensock/gsap-skills | MIT |

Instalar: `/plugin marketplace add greensock/gsap-skills` y `/plugin install gsap-skills@gsap-skills`.
GSAP (la librería) es gratis también para uso comercial, con todos sus plugins; lo único prohibido es usarlo en una
herramienta para armar animaciones sin código que compita con la de Webflow
([gsap.com/standard-license](https://gsap.com/standard-license/), consultada el 14-dic-2026).

## Motion design (principios, dirección, efectos)

| Skill | Para qué | Repo (commit) | Licencia |
|---|---|---|---|
| `animation-principles`, `motion-art-direction`, `shot-composition`, `color-motion` | Principios y dirección de arte | iart-ai/motion-design-skills (`1af5229`) | MIT |
| `motion-background`, `beat-sync-editing`, `logo-animation` | Fondos, cortes al ritmo, logos animados | iart-ai/motion-design-skills | MIT |
| `kinetic-typography` | Texto que se mueve | iart-ai/kinetic-typography-skills (`d87bc83`) | MIT |
| `javascript-animation`, `soundtrack` | Animación en JS; música y sonido | iart-ai/javascript-animation-skills (`096fc18`) | MIT |
| `particle-system`, `shader-glsl`, `threejs-animation` | Partículas, shaders, 3D | iart-ai/webgl-animation-skills (`e4430a8`) | MIT |
| `motion-design` | Tiempos, easing y criterios de calidad | LottieFiles/motion-design-skill (`d77a9fc`) | MIT |
| `bang-motion` | Motion graphics con su propio método | bangtutorial/bang-motion (`c1aa65e`) | MIT |
| `line-art-animation` | Animación de trazo | JDhruv14/line-art-animation (`f9be468`) | MIT |
| `disney-animation-rule-skill`, `light-spotlight-render`, `perspective-illusion`, `pixel2motion`, `printed-curtain-render`, `colorize`, `brand-launch-video-star` | Efectos y piezas de autor | vibe-motion/skills (`f558ec4`) | Sin licencia declarada |

Instalar:
- iart-ai: `/plugin marketplace add iart-ai/<repo>` y `/plugin install <repo>@<repo>` (el plugin y el marketplace se
  llaman como el repositorio; por ejemplo `motion-design-skills@motion-design-skills`).
- `/plugin marketplace add bangtutorial/bang-motion` y `/plugin install bang-motion@bang-motion`.
- `/plugin marketplace add JDhruv14/line-art-animation` y `/plugin install line-art-animation@line-art-animation-kit`
  (este plugin trae además un servidor MCP propio).
- `npx skills add LottieFiles/motion-design-skill` y `npx skills add vibe-motion/skills`, o copia la carpeta a
  `~/.claude/skills/`.

**vibe-motion/skills no declara licencia.** Sin licencia, por defecto el autor se reserva los derechos: úsalas como
guía para tu trabajo, no las copies ni las redistribuyas, y pregúntale al autor antes de basar un producto en ellas.
Su README cita además partes con CC BY-SA 4.0 y material de muestra con CC BY-NC 4.0 (no comercial).

## Explicativos

| Skill | Para qué | Repo (commit) | Licencia |
|---|---|---|---|
| `explainer-video`, `diagram-animation`, `whiteboard-animation`, `isometric-animation`, `wrapped-video` | Explicar con diagramas, pizarra, isométricos, resúmenes tipo «Wrapped» | iart-ai/explainer-video-skills (`9daaea4`) | MIT |
| `explainer-default`, `explainer-engaging`, `explainer-high-energy` | Tres ritmos de explicativo | Barty-Bart/motion-graphics (`3d83d98`) | MIT |
| `motion-broll`, `object-separation` | B-roll animado; recortar objetos | Barty-Bart/motion-graphics | MIT |
| `sound-effects` (Clip la llama `motion-sound-effects`) | Efectos de sonido, con sus archivos | Barty-Bart/motion-graphics | MIT; los efectos, CC0 |

Instalar: `/plugin marketplace add iart-ai/explainer-video-skills` y `/plugin install explainer-video-skills@explainer-video-skills`;
`npx skills add Barty-Bart/motion-graphics` (o copia `skills/<nombre>/` a `~/.claude/skills/`). En Barty-Bart, las
fuentes Geist van con SIL Open Font License y los íconos vienen de Lucide (ISC).

## Redes y anuncios

| Skill | Para qué | Repo (commit) | Licencia |
|---|---|---|---|
| `short-form-video`, `caption-animation`, `countdown-video`, `lower-thirds` | Reels, shorts, subtítulos, cuentas regresivas, rótulos | iart-ai/tiktok-video-skills (`51e1a78`) | MIT |
| `ad-creative-video`, `launch-video`, `testimonial-video` | Anuncios, lanzamientos, testimonios | iart-ai/ad-video-skills (`b4375b4`) | MIT |

Instalar: `/plugin marketplace add iart-ai/tiktok-video-skills` y `/plugin install tiktok-video-skills@tiktok-video-skills`;
lo mismo con `ad-video-skills`.

## Las que Clip NO recomienda

- Las de ElevenLabs (voz, música, efectos, transcripción): llaman a ElevenLabs con una llave propia. La voz de Clip va
  por Meteor: las voces de los Mets, los tiempos por palabra y el mismo cobro en Energía.
- `style-sampling` (de HyperFrames): sus plantillas piden HyperFrames Pro, de pago.
