# AGENTS.md — usar el SDK de Meteor desde un agente

Guía para agentes de código (Claude Code, etc.) que integran `@meteor.ia/sdk`.
Meteor es **infraestructura agéntica como servicio**: ejecutas Mets (agentes),
gestionas el CRM, integraciones MCP, webhooks y facturación por una sola API.

## Instalar y autenticar

```bash
npm install @meteor.ia/sdk
```

```ts
import Met from '@meteor.ia/sdk';

// La key es SECRETA (server-side only). Nunca la pongas en el browser.
const met = new Met(process.env.MET_API_KEY!, { workspaceId: 7 });
```

- La key empieza con `met_` (o `met_test_` en modo test — sin costo, ver portal).
- `workspaceId` es el default de las rutas que lo piden. En rutas planas
  (`contacts`, `billing`, `runs/:id`…) el SDK lo envía como header `X-Workspace-Id`.
  Una key de partner opera el workspace **atribuido** que configures ahí:
  `new Met(partnerKey, { workspaceId })`.
- Base URL default: `https://api.met.meteor.com.co/api/v1`. Override con `{ baseUrl }`.

## Lo primero: ejecutar un Met (Run)

```ts
const run = await met.runs.create({ met: 'ventas', input: 'Resume los leads de hoy' });
console.log(run.status, run.output);
```

- `met` es opcional: sin él, el orquestador del workspace auto-rutea.
- Streaming evento por evento:

```ts
for await (const ev of met.runs.stream({ input: 'Hola' })) {
  // ev.type: 'run.started' | 'run.step' | 'run.output' | 'run.completed' | 'run.failed'
  console.log(ev.type, ev.data);
}
```

## Recursos disponibles

| Recurso | Para qué | Scopes |
|---|---|---|
| `met.runs` | Ejecutar Mets (sync o SSE), historial | `runs:execute`, `runs:read` |
| `met.agents` | CRUD de Mets + vincular skills | `agents:read`, `agents:write` |
| `met.integrations` | Conectores MCP: activar, listar tools, ejecutar | `integrations:*` |
| `met.contacts` | CRM: contactos, mensajes, notas, tags | `contacts:read`, `contacts:write` |
| `met.tasks` | Tareas agénticas: crear, ejecutar, seguimiento | `tasks:read`, `tasks:write` |
| `met.collections` / `met.items` | Datos estructurados | `collections:*`, `items:*` |
| `met.channels` | Canales: listar, configuración de solo lectura (`getConfig`), plantillas, envío por WhatsApp | `channels:read`, `channels:send`, `channels:manage` |
| `met.webhooks` | Webhooks entrantes (disparan tareas/eventos) | `webhooks:manage` |
| `met.billing` | Plan, consumo, facturas (solo lectura) | `billing:read` |
| `met.business` | La sección Empresa: leer y cambiar la descripción y el prompt del negocio (`retrieve`, `update`) | `business:read`, `business:write` |
| `met.partner.*` | **Solo keys de partner** — clientes atribuidos, comisiones, payouts (read-only) | `partner:clients:read`, `partner:commissions:read`, `partner:payouts:read` |

Una key solo puede lo que sus **scopes** permiten. Sin el scope → error
`missing_scope` (403, con `param` = el scope faltante). Pide al dueño de la key
los scopes que necesites.

`met.partner.*` es exclusivo de keys de partner y lo sirve otro backend: el SDK
enruta ese namespace a `partnerBaseUrl` de forma transparente. Una key de
workspace no puede portar scopes `partner:*`.

## Manejo de errores (siempre tipado)

```ts
import { MetRateLimitError, MetAuthError, MetInvalidRequestError } from '@meteor.ia/sdk';

try {
  await met.runs.create({ input: 'x' });
} catch (err) {
  if (err instanceof MetRateLimitError && err.isQuota) {
    // Cupo agotado (tope diario, cuota mensual, runs de prueba, presupuesto): el SDK
    // NO lo reintenta. Frena y avisa; no lo metas en un bucle de reintentos.
    throw new Error(`Cupo agotado (${err.code}); se reinicia en ${err.retryAfter}s`);
  } else if (err instanceof MetRateLimitError) {
    await sleep(err.retryAfter * 1000); // `rate_limited`: el SDK ya reintentó solo; esto es para tu lógica
  } else if (err instanceof MetAuthError) {
    throw new Error('Key inválida o revocada');
  } else if (err instanceof MetInvalidRequestError) {
    console.error(err.code, err.message); // ej. 'workspace_required'
  } else throw err;
}
```

Todos los errores llevan `.type`, `.code`, `.message`, `.status` y `.requestId`
(envíalo al soporte si algo falla). Clases: `MetAuthError`, `MetInvalidRequestError`,
`MetRateLimitError` (con `.retryAfter` e `.isQuota`), `MetAgentError`, `MetApiError`.

## Garantías del cliente (no las reimplementes)

- **Reintentos** automáticos en 429/5xx con backoff (respeta `Retry-After`). Los 429
  de cupo agotado (`daily_request_limit_exceeded`, `quota_exceeded`,
  `test_run_daily_cap`, `budget_exceeded`) y los que piden esperar más de 60 s NO se
  reintentan: llegan de una como `MetRateLimitError` con `isQuota`.
- **Idempotencia** automática en POSTs: reintentar un `create` no duplica.
- **Paginación** transparente: `for await (const c of met.contacts.iterate())`.
- **Des-envuelto**: recibes el recurso directo, nunca `{ success, data }`.

## Reglas para agentes

1. **Nunca** hardcodees la key ni la loguees. Léela de una env var.
2. **No** asumas scopes: si un método da 403, informa qué scope falta, no reintentes.
3. Para bucles de contactos/runs usa `iterate()` (auto-pagina) en vez de `list()` a mano.
4. Antes de gastar Energía en un loop grande, revisa `met.billing.access()` (bloqueo/límites).
5. El `secret` de un webhook se devuelve **una sola vez** (al crear/rotar): guárdalo de inmediato.

## Ejemplos ejecutables

Ver `examples/`: `quickstart-run.ts`, `crm-contacts.ts`, `webhook-register.ts` y `meteor-adentro/` (Tech Partners: cuenta, WhatsApp, webhook y bandeja incrustada).
