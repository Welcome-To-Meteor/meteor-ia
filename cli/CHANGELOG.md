# Changelog — @meteor.ia/cli

El formato sigue [Keep a Changelog](https://keepachangelog.com/) y versionado semántico.

## 0.8.0 — pendiente de publicación

> Depende de `@meteor.ia/sdk ^0.17.0`, que trae `met.sites`. Se publica DESPUÉS del SDK
> 0.17.0: con el SDK 0.16.0 del registry, `met sites` revienta con `is not a function`
> (es lo que `check-publish.mjs` atrapa en `prepublishOnly`).

### Agregado

- **`met runs list --status cancelled`**: filtra los runs cancelados (contrato 3.156.0).
- **`met runs cancel <run_id>`** (contrato 3.156.0): cancela un run en curso. Si ya había terminado,
  lo dice y sale sin error. `--json` imprime el run.
- **`met sites`** — publicar un sitio ya construido desde la terminal o desde CI:
  - `met sites deploy <carpeta|sitio.zip> --site <id|slug> [--no-activate]`: comprime la
    carpeta (sin dependencias nuevas), la sube por el endpoint del zip (hasta 50 MB) y
    por defecto la pone en línea. Deja fuera lo oculto (`.git/`, `.env`, `.DS_Store`)
    salvo `.well-known/`, y avisa si no hay `index.html`. `--site` también sale de
    `MET_SITE`, para el paso de CI.
  - `met sites list`, `met sites create <slug> --name "<nombre>"`,
    `met sites versions <id|slug>` y `met sites rollback <id|slug> [<deploy_id>]`. Sin
    `deploy_id`, `rollback` vuelve a la versión lista anterior a la que está en línea.
  - Todos aceptan `--json`. stdout lleva solo el id (o el JSON); el progreso va a stderr.

### Cambiado

- La dependencia del SDK sube de `^0.10.0` a `^0.17.0`.
- **`met run --stream` reconoce `run.cancelled`**: si cancelan el run mientras lo sigues, lo dice y sale
  con código 1, igual que un run que falla. Antes el stream terminaba sin salida y con código 0.

## 0.7.1 — 2026-09-28

### Corregido

- Alinea la dependencia de `@meteor.ia/sdk` con la versión `^0.10.0` del
  workspace. Esto restablece las instalaciones limpias con `npm ci` y evita que
  los despliegues de los backends fallen antes de compilar.

## 0.7.0 — 2026-09-04

### Retirado

- **`met tasks run` y `met tasks executions`**, y el historial de ejecuciones
  dentro de `met tasks show`. La API dejó de ejecutar tareas (P-0122,
  `ed0dd591c`): esos endpoints devuelven 404 en producción, así que los comandos
  ya estaban rotos — lo que cambia es que ahora lo dicen.

  Quien los invoque recibe un error que **explica y redirige**, no el genérico de
  uso: un cron con `met tasks run` merece leer que la función se retiró y que lo
  que corre solo se arma en Flujos, no un «uso: …» que hace pensar que se
  escribió mal el comando.

  Es un cambio incompatible, y por eso sube la minor. `met tasks list` y
  `met tasks show` siguen igual.

## 0.6.1 — 2026-08-20

### Corregido

- Sube la dependencia del SDK a `^0.8.0`. La 0.6.0 se etiquetó el 06-08 y nunca
  llegó a npm —el robot de publicación murió con `403` por 2FA y después quedó
  apagado por facturación—, y aunque hubiera publicado habría salido rota: sus
  comandos llaman métodos que la 0.7.1 del SDK no traía. Es exactamente lo que
  `check-publish.mjs` existe para atrapar, y lo atrapó.

## 0.6.0 — 2026-08-05

### Corregido

- **`met webhooks sample` no disparaba una prueba**, aunque lo afirmaba. El comando
  llamaba al endpoint de muestra de un webhook **entrante** (`GET`), que solo devuelve
  el último payload recibido por Meteor; ahora lo imprime con su semántica real.
- **`met webhooks events` formateaba eventos entrantes como si fueran entregas salientes**
  (`response_status` y `event_type`), por lo que escondía los campos que sí existen.

### Añadido

- **`met inbound-webhooks list|show|events|sample`** para inspeccionar explícitamente
  el ingreso de terceros hacia Meteor.
- **`met webhook-endpoints list|deliveries|test|retry`** para endpoints salientes de
  Meteor hacia tu servidor. `test` y `retry` usan las operaciones reales del SDK y
  terminan con exit code `1` si el receptor no confirma la entrega.

### Deprecado

- **`met webhooks`** se conserva como alias temporal de `met inbound-webhooks` y avisa
  por stderr. No representa ni prueba entregas salientes.

## 0.5.1 — 2026-07-30

### Corregido

- **Seis subcomandos no funcionaban en la versión instalada desde npm**: `billing
  ejecuciones`, `flows pull`, `flows push` y los tres `partner tickets` fallaban con
  `TypeError`. El CLI llamaba a métodos del SDK que existían en el desarrollo pero no en
  la versión publicada de `@meteor.ia/sdk`. Ahora depende de la `0.7.1`, que sí los trae.
- **`met tasks executions` no aparecía en `met --help`** aunque el comando existía.
- Mensajes de `met whoami`, `met items` y `met contacts` que se habían escrito en voseo.

## 0.5.0 — 2026-07-30

### Añadido

- **`met snapshots list|show|claim|install`** — monta una plantilla completa en el
  workspace desde un script o desde CI, que es lo que necesitas al dar de alta un cliente
  nuevo. `show <slug>` imprime las variables que pide, con `*` en las obligatorias. La
  instalación es aditiva e idempotente y todo llega desactivado; `install` imprime el id
  de la instalación en stdout, así que en un pipeline lo guardas y revisas antes de
  prender nada. Aquí `--set` **no convierte tipos**: un teléfono o un NIT quedan como
  texto; si una variable de verdad no es texto, pásala en JSON con `--vars`.
- **`met partner tickets list|show|reply`** — la primera escritura del grupo `partner`, y
  la única que va en una terminal: responder soporte se hace de a uno y suele ser urgente.
  Abrir y cerrar un ticket siguen siendo del panel.

## 0.4.0 — 2026-07-30

### Añadido

- **`met agents list|show`** — `met run --met <nombre>` pedía un nombre que no había forma
  de averiguar desde la terminal. `show` imprime además sus herramientas, que responde la
  pregunta siguiente: *"¿por qué el Met no hace X?"* casi nunca es el prompt, es que no
  tiene la herramienta.
- **`met billing resumen|ejecuciones|saldo`** — la pregunta que peor se contesta desde el
  panel es *"¿por qué la factura no cuadra?"*, y el agregado nunca lo dice. `ejecuciones`
  recorre todas y las ordena por costo; arriba casi siempre aparece un Met que se llama a
  sí mismo en un bucle. `saldo` avisa si la recarga automática está apagada: en una
  integración desatendida, quedarse sin Energía **detiene las ejecuciones** y se ve igual
  que una API caída.
- **`met webhooks list|show|events|sample`** — el par de `met listen`. Ese trae los eventos
  a tu máquina; esto responde la otra mitad: *"el webhook está configurado, ¿por qué mi
  servidor no recibe nada?"*. Si `events` sale vacío, la respuesta ya está: nunca se
  disparó, así que el problema está en el disparador y no en tu endpoint. Solo lectura y
  prueba a propósito — un secreto rotado desde la terminal queda en el historial de shell.

## 0.3.0 — 2026-07-30

### Añadido

- **`met collections list|show`** — las colecciones son el paso previo obligado de
  `met items`: sin el id de una colección no se lista ni se crea nada adentro. `show`
  imprime el **esquema de campos**, porque esas claves son las que después van en
  `met items --set`.
- **`met items list|show|create|update`** — los valores van con `--set campo=valor`
  (repetible) en vez de un JSON pegado en la línea de comandos, que es lo que uno
  quiere en una terminal. Para cargas grandes, `--data '<json>'`, que gana si pasas
  las dos. Del shell todo llega como texto, así que `--set` tipa solo lo que no tiene
  ambigüedad: `007`, `1.50` y `1e3` quedan como texto porque no sobreviven el viaje de
  ida y vuelta. Lo que **no** puede distinguir es un teléfono `3001234567` de una
  cantidad — para esos, `--data`.
- **`met contacts list|show|send`** — `send` manda como **operador humano**, no como
  Met: es el equivalente de escribir desde la bandeja. Si querés que responda un Met,
  eso es `met run`.
- **`met whoami`** — verifica la key activa distinguiendo los tres casos que desde
  afuera se ven iguales: **401** (key mal, vencida o revocada), **403** (key válida
  a la que le falta el scope — el más confuso, porque autentica bien y aun así "no
  funciona") y **2xx**. Reemplaza a `met keys`.
- **Los primeros tests del CLI.** Cubren la decisión del tipo con el que se guarda cada
  campo, que es lo único que no es cableado: un error ahí no lanza excepción ni rompe
  el build, guarda `"true"` donde iba un booleano y se descubre semanas después.

### Cambiado

- **`met keys` ya no existe.** Estaba en la ayuda e imprimía un párrafo informativo sin
  llamar a nada; listar keys no es posible porque la API pública no tiene endpoint de
  introspección y las keys se crean solo desde el panel. Un comando que existe y no
  hace nada es peor que no tenerlo. El alias sigue respondiendo —con código de salida
  `2`— para no dejar colgado a quien ya lo tenía tipeado, y apunta a `met whoami`.

## 0.2.1 — 2026-07-30

### Corregido

- **La `0.2.0` publicada en npm no funcionaba: salió sin `dist/`.** El tarball traía
  tres archivos (`package.json`, `README.md`, `CHANGELOG.md`) y el `bin` apuntaba a
  `dist/index.js`, que no existía — así que `met` no arrancaba. Se publicó sin
  compilar antes, y `npm publish` no avisa: `files` lista `dist` y si la carpeta no
  está, simplemente no incluye nada. **Usa `0.2.1`**; la `0.2.0` está deprecada.
- Guardrail para que no vuelva a pasar: `prepublishOnly` compila y después corre
  `scripts/check-publish.mjs`, que verifica que el archivo del `bin` exista, que
  arranque de verdad y que `met --version` coincida con el `package.json`. Publicar
  un paquete vacío ahora falla antes de subir.
- **El `build` no declaraba que depende del SDK.** El CLI compila contra
  `packages/@meteor/sdk/dist/index.d.ts`, así que en un checkout donde el SDK nunca
  se construyó `tsc` fallaba con cinco `TS2307: Cannot find module '@meteor.ia/sdk'`.
  No se notaba porque quien ya había construido el SDK una vez lo tenía en disco: el
  build pasaba por un artefacto viejo, no porque la dependencia estuviera declarada.
  Ahora `build` construye el SDK primero.

## 0.2.0 — 2026-07-29 · **no usar** (publicada sin `dist/`, ver 0.2.1)

### Añadido

- **`met tasks list|run|show|executions`** — el CLI ya puede **disparar** una tarea,
  no solo listarla. `met tasks run <id> --wait` espera el estado final y el **código
  de salida refleja el resultado** (`0` completada, `1` falló o se canceló): sin
  `--wait` el comando sale `0` por haber podido disparar, que en un cron es una
  mentira. `--timeout <s>` sube el tope (300 s por defecto).
- **`met partner clients|leads|projects|commissions|payouts`** — lectura del negocio
  del partner. Una key de partner no tiene workspace y estos comandos no lo
  necesitan. Solo lectura a propósito: crear una oportunidad o mover una etapa se
  hace por SDK o desde el panel.
- **`--partner-base-url`** (y `MET_PARTNER_BASE_URL`, y `met config set
  --partner-base-url`). La API de Partners la sirve otro backend, así que **no se
  deriva de `--base-url`**: antes, apuntar el CLI a otro entorno movía un host y
  dejaba el otro en producción.
- `met keys` quedó documentado en `met help`. Ya existía y respondía; no estaba en la
  ayuda, así que parecía un comando inexistente.

### Corregido

- El error por falta de workspace decía "pásalo en `new Met(key, { workspaceId })`",
  que es lenguaje del SDK y no le sirve a nadie en una terminal. Ahora nombra
  `--workspace`, `MET_WORKSPACE` y `met config set --workspace`.

## 0.1.0 — 2026-07-22

Primer release público del CLI `met`. Reusa `@meteor.ia/sdk` (dogfooding); sin
framework (Node `util.parseArgs`), diseño clig.dev (stdout=datos / stderr=progreso,
detección de TTY, `NO_COLOR`, exit codes `0`/`1`/`2`).

### Añadido

- **`met run <input>`** — ejecuta un Met; streaming por default en TTY, `--no-stream`,
  `--json`.
- **`met runs list`** — historial del workspace con `--status`, `--conversation-id`,
  `--limit`, `--json`.
- **`met chat`** — REPL interactivo sobre el stream de Runs.
- **`met listen`** — escucha los eventos del workspace en vivo (SSE) reusando
  `met.client.stream()` (framing SSE correcto, sin parser crudo duplicado);
  `--forward <url>` reenvía firmado con la misma HMAC que producción; reconexión
  automática con backoff exponencial (`--no-reconnect` para desactivar).
- **`met config set`/`show`** — guarda/enmascara key/workspace/base-url.
