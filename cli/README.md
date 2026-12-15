# @meteor.ia/cli

CLI oficial de Meteor — ejecuta y conversa con tus Mets desde la terminal. Reusa
`@meteor.ia/sdk` por dentro (dogfooding: cada bug del CLI es un bug del SDK
encontrado gratis).

```bash
npm i -g @meteor.ia/cli

met config set --key met_live_xxx --workspace 7
met run "Resume los leads de hoy"
met chat --met ventas
met listen --forward http://localhost:3000/webhooks
```

## Comandos

| Comando | Qué hace |
|---|---|
| `met run <input>` | Ejecuta un Met y muestra la salida. Streaming por default en TTY; `--no-stream` espera el resultado, `--json` lo devuelve estructurado. |
| `met runs list` | Historial de runs del workspace. `--status queued\|running\|completed\|failed`, `--conversation-id <id>`, `--limit <n>`, `--json`. |
| `met chat` | REPL interactivo con un Met sobre el stream de Runs. |
| `met listen` | Escucha los eventos del workspace en vivo (SSE). `--forward <url>` los reenvía a tu app local firmados; `--types a,b` filtra por tipo; reconecta con backoff (`--no-reconnect` para desactivar). |
| `met inbound-webhooks` | Inspecciona webhooks que un tercero envía a Meteor: `list`, `show <id>`, `events <id>` y `sample <id>`. |
| `met webhook-endpoints` | Opera endpoints salientes de Meteor hacia tu servidor: `list`, `deliveries <id>`, `test <id>` y `retry <id> <delivery>`. |
| `met config set` | Guarda `--key` / `--workspace` / `--base-url` en `~/.config/met/config.json` (permisos 600). |
| `met config show` | Muestra la config activa (la key va enmascarada). |

### Webhooks entrantes y salientes

Son dos flujos distintos y se depuran con grupos distintos:

```bash
# Un tercero hace POST a Meteor. Muestra lo que Meteor recibió.
met inbound-webhooks events 12
met inbound-webhooks sample 12

# Meteor hace POST firmado a tu servidor. Prueba o reintenta una entrega real.
met webhook-endpoints test we_123
met webhook-endpoints deliveries we_123
met webhook-endpoints retry we_123 del_456
```

`sample` **no dispara** tráfico: imprime el último payload entrante guardado para
configurar su mapeo. En cambio, `test` y `retry` sí hacen una entrega saliente firmada.
Salen con código `0` solo cuando el servidor receptor la confirma; una entrega fallida
sale con `1`, incluso si Meteor pudo iniciar la prueba correctamente. Esto permite usar
el comando en CI. El alias `met webhooks` sigue funcionando temporalmente para los
webhooks entrantes, pero avisa que está deprecado.

### `met listen` — dev-loop de webhooks

Escucha `GET /api/v1/events/stream` (scope `events:read`) y, con `--forward`, reenvía
cada evento a tu servidor local con la **misma firma HMAC** que en producción:

```bash
met listen --forward http://localhost:3000/webhooks
# → Secreto de firma: whsec_a1b2c3…   (configúralo en tu handler local)
```

El CLI genera un secreto de firma efímero (o fijalo con `--secret whsec_…` para que
matchee tu `.env`) y firma cada POST con `X-Met-Signature: t=…,v1=…`. Así tu handler
corre exactamente la misma verificación (`constructEvent`) que usará en vivo. El stream
respeta el scope y el modo (`met_test_` solo ve eventos de test) y **reconecta solo con
backoff exponencial** (tope 30 s) si la conexión se corta; `Ctrl+C` sale limpio.
Es el compañero de desarrollo; la entrega garantizada con reintentos en producción son
los **webhooks** persistentes.

## Diseño (clig.dev)

- **Precedencia**: flags > env (`MET_API_KEY`, `MET_WORKSPACE`, `MET_BASE_URL`) > config.
- **stdout = datos**, **stderr = progreso** — `met run ... | jq` funciona.
- **Detección de TTY**: sin TTY no hay colores, spinners ni prompts (los agentes y el CI no responden preguntas).
- **`NO_COLOR`** respetado. **Exit codes**: `0` ok · `1` error · `2` uso.

## Estado

Sin oclif (Node `util.parseArgs` + el SDK): arranca sin framework y es verificable
con `tsc`. `met listen` reusa `met.client.stream()` del SDK (mismo framing SSE y
validación anti-downgrade que el resto del cliente — sin parser crudo duplicado). El
binario compilado con `bun --compile` y el resto del árbol (`met trigger`,
`met logs tail`) llegan en fases siguientes (§3.17).
