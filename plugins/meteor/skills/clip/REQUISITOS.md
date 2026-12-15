# Lo que necesita tu computador para hacer videos con Clip

Comprueba todo de una vez con `scripts/comprobar-equipo.mjs` de esta skill (no instala ni cambia nada). Claude lo
corre con la ruta completa que dice el SKILL.md; también se lo puedes pedir: «comprueba si mi computador está listo
para Clip».

Sale `OK`, `AVISO` (funciona, pero algo puede fallar) o `FALTA` (arréglalo antes de empezar), con el arreglo al lado.

## Obligatorio

| Qué | Para qué | Cómo comprobarlo a mano |
|---|---|---|
| **Node 22 o más nuevo** | Remotion, HyperFrames y los scripts de Clip | `node -v` → `v22.x` o más |
| **npm con red a registry.npmjs.org** | Instalar Remotion o HyperFrames en cada proyecto | `npm ping` → `PONG` |
| **ffmpeg y ffprobe 6 o más nuevos**, con libx264 | Preparar la voz, mezclar el sonido, revisar el video | `ffmpeg -version` y `ffprobe -version` |
| **3 GB libres** | Un proyecto con su `node_modules` y el navegador de render ocupa ~1,5 GB | — |

Recomendado: 8 GB de memoria o más (con menos, renderiza con `--concurrency=2`).

## Instalar lo que falte

**Windows** (PowerShell; después cierra y abre la terminal, y reinicia Claude Code, para que tome el PATH nuevo):

```powershell
winget install OpenJS.NodeJS.LTS
winget install Gyan.FFmpeg
```

**macOS** (con [Homebrew](https://brew.sh)):

```bash
brew install node ffmpeg
```

**Linux** (Debian o Ubuntu):

```bash
# Node 22 con nvm (https://github.com/nvm-sh/nvm) o con el paquete de NodeSource
nvm install 22
sudo apt install -y ffmpeg
# Lo que pide el navegador con que renderiza Remotion (remotion.dev/docs/miscellaneous/linux-dependencies)
sudo apt install -y libnss3 libdbus-1-3 libatk1.0-0 libgbm-dev libasound2 libxrandr2 libxkbcommon-dev \
  libxfixes3 libxcomposite1 libxdamage1 libpango-1.0-0 libcairo2 libcups2 libatk-bridge2.0-0
```

## El navegador de render

No se instala aparte: lo baja cada motor la primera vez.

- Remotion: `npx remotion browser ensure` dentro del proyecto (~150 MB, queda en `node_modules/.remotion`).
- HyperFrames: lo baja solo en el primer `render` (o `npx hyperframes browser`).

## La API key de Meteor (para la voz y para subir a Studio)

Es la misma key que el plugin te pidió al instalarlo; sirve para el conector, la voz y las subidas.

1. En Meteor: **Ajustes → Desarrolladores → Crear API key**. Entorno **live** (una de prueba no graba voz). Para
   Clip, los permisos `mcp:use`, `business:read`, `agents:read`, `agents:write`, `files:read`, `files:write` (subir a
   la Mediateca y a Studio) y `audio:generate` (la voz). Se muestra una sola vez.
2. Si el plugin no te la pidió o quieres cambiarla: en Claude Code, `/plugin configure meteor@meteor`, pégala y abre
   Claude Code de nuevo. Claude Code la guarda donde guarda sus propias credenciales; al abrir cada sesión, el plugin
   deja una copia en su carpeta privada (`~/.claude/plugins/data/meteor-meteor/`) para que los scripts la lean.
3. Si prefieres una variable de entorno, `METEOR_API_KEY` manda sobre la del plugin en los scripts (el conector usa
   siempre la del plugin).

No compartas la key ni la subas a un repositorio. Si se filtra, revócala en Meteor donde la creaste, crea otra y
cámbiala con `/plugin configure meteor@meteor`.

## Probado

14-dic-2026, Windows 11 con Node 24.18, npm 11.16 y ffmpeg 9.0.2: Remotion 4.0.528 (video de 6,4 s en ~1 minuto con
16 núcleos) y HyperFrames 0.10.43 (3 s en ~50 s). macOS y Linux no se probaron todavía con este plugin.
