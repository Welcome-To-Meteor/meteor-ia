# @meteor.ia/sdk

SDK oficial de TypeScript para la **API de Meteor** — infraestructura agéntica como servicio.

> Server-side only: tu API key (`met_...`) es secreta. Nunca la uses en el browser.

## Instalación

```bash
npm install @meteor.ia/sdk
```

## Primer mensaje de WhatsApp en 5 minutos

1. Conecta WhatsApp a tu workspace de Meteor IA (panel → **Canales → WhatsApp**). Si eres
   una plataforma que conecta los números de sus clientes, el camino es la
   [guía de aprovisionamiento](https://developers.meteor.com.co/guias/aprovisionamiento.html).
2. Crea una key en **Ajustes → Desarrolladores → Crear API key**, entorno live, con los
   scopes `contacts:write` y `channels:send`. Una key `met_test_` no envía WhatsApp.
3. Desde tu celular, escríbele «hola» a tu número de WhatsApp de negocio. WhatsApp solo
   deja responder con texto libre durante las 24 horas siguientes al último mensaje de la
   persona; fuera de esa ventana lo único que entra es una plantilla aprobada.
4. Corre esto:

```ts
import Met from '@meteor.ia/sdk';

const met = new Met(process.env.MET_API_KEY!);

// Crea el contacto o, si ya existe con ese teléfono, lo devuelve sin cambiarlo.
const contacto = await met.contacts.create({ phone: '+573001234567', name: 'Yo' });
await met.contacts.sendMessage(contacto.id, 'Hola desde la API de Meteor IA 👋');
```

Si la ventana de 24 horas está cerrada, la API responde `409` con
`code === 'service_window_closed'`. El ejemplo completo, con ese caso manejado, está en
[`examples/primer-mensaje.ts`](examples/primer-mensaje.ts). Para escribirle primero a
alguien, usa una plantilla aprobada con `met.channels.whatsapp.sendTemplate`: guía de
[plantillas de WhatsApp](https://developers.meteor.com.co/guias/plantillas-whatsapp.html).

## Quickstart

```ts
import Met from '@meteor.ia/sdk';

const met = new Met(process.env.MET_API_KEY!, { workspaceId: 7 });

// Ejecutar un Met y esperar el resultado
const run = await met.runs.create({ met: 'ventas', input: 'Resume los leads de hoy' });
console.log(run.output);

// …o en streaming, evento por evento
for await (const ev of met.runs.stream({ input: 'Hola' })) {
  console.log(ev.type, ev.data); // run.started, run.step, run.output, run.completed
}
```

## Elegir el Met y darle memoria

`met` (nombre o id) ejecuta **ese** Met directo, con sus Funciones y tools, sin pasar por el orquestador. Con `conversation_id`, el primer `met` que envías queda fijado como default de la conversación; los runs siguientes que lo omitan corren el mismo Met (un `met` explícito siempre gana):

```ts
await met.runs.create({ met: 'Valeria', input: '¿Cuántos leads cerré?', conversation_id: 1234 });
```

## Visión: imágenes y archivos

Pasa `attachments` para que el Met "vea" una imagen o lea un documento (OCR automático). Una URL suelta dentro del `input` **no** se ve: tiene que ir en `attachments`.

```ts
await met.runs.create({
  met: 'Valeria',
  input: '¿Este rótulo coincide con el diseño aprobado?',
  attachments: [{ url: 'https://…/foto.jpg', kind: 'image' }], // kind: image | pdf | audio | video | file (document: deprecado, usa pdf o file)
});
```

## Generar imágenes y video

`met.images` produce multimedia sin resolver ids de integración a mano. Debita energía al workspace y devuelve una URL alojada por Meteor (requiere key live `met_live_`):

```ts
const img = await met.images.generate({ prompt: 'rótulo azul en fachada', aspect_ratio: '16:9' });
// img → { url, format, size_bytes, model, energy_debited }
await met.images.edit({ prompt: 'ponlo en acrílico', image_base64 });
await met.images.video({ prompt: 'giro 360', image_base64 });
```

## Recursos

- `met.runs` — ejecutar Mets (`create` con `met`/`attachments`/`conversation_id`, `stream`, `retrieve`, `list`, `iterate`).
- `met.agents` — gestionar Mets (`list`, `retrieve`, `create`, `update` con `disabled_tools`, `tools`, `linkSkill`, `unlinkSkill`).
- `met.images` — generación de multimedia (`generate`, `edit`, `video`). Key live, debita energía.
- `met.variables` — variables del workspace: `list`, `set(name, value, opts)`, `create`, `update`, `delete` (valores) + definiciones de campo.
- `met.integrations` — conectores MCP (`list`, `tools`, `activate`, `deactivate`, `execute`).
- `met.contacts` — CRM (`list`, `iterate`, `retrieve`, `create`, `update`, `delete`, `messages`, `sendMessage`, `sendTemplate`, `notes`, `tags`…).
- `met.collections` — colecciones de datos (`list`, `retrieve`, `create`, `update`, `delete`); `expose_to_agent` controla si el Met la lee.
- `met.items` — registros de una colección (`list`, `iterate`, `retrieve`, `search` léxica, `create`, `patchField`, `setStatus`).
- `met.channels` — canales del workspace: `list`, `getConfig` (configuración operativa de solo lectura, sin secretos), `templates`, `createTemplate`, `deleteTemplate` y `whatsapp.send*`.
- `met.webhooks` — webhooks entrantes (`list`, `create`, `update`, `delete`, `rotateSecret`, `events`, `sample`).
- `met.tasks` — tareas agénticas (`list`, `create`, `retrieve`, `update`, `setStatus`, `execute`, `executions`).
- `met.billing` — plan y consumo, solo lectura (`subscription`, `access`, `limits`, `automationUsage`, `consumption`, `executions`, `invoices`, `transactions`).
- `met.business` — la sección «Empresa»: `retrieve` y `update` de la descripción y el prompt del negocio que leen todos los Mets; `retrieve` trae además la zona horaria y el horario de atención (de solo lectura). `update` reemplaza el prompt entero.
- `met.partner.*` — **solo keys de partner**, read-only: `clients.list`, `commissions.list`, `payouts.list`/`summary`. Lo sirve el backend de partners; el SDK enruta a `partnerBaseUrl` de forma transparente.

## Diagnosticar un canal sin abrir el panel

`met.channels.getConfig(channelId)` (scope `channels:read`) dice qué flujo atiende cada línea y por qué, sin cambiar nada:

```ts
const cfg = await met.channels.getConfig(232);
for (const line of cfg.lines) {
  // effective_flow_source: 'line' | 'account' | 'channel'
  console.log(line.display, line.alias, line.is_active, line.effective_flow_id, line.effective_flow_source);
}
// Referencias rotas: flujos con status 'not_found' y Mets con found: false.
const rotos = [...cfg.flows.filter((f) => f.status === 'not_found'), ...cfg.mets.filter((m) => !m.found)];
```

## Descubrir por qué una Función no aflora

`met.agents.tools(agentId)` lista las herramientas que ve un Met, con `source` y `disabled` — el diagnóstico para saber qué nombres pasar a `agents.update({ disabled_tools })`:

```ts
const tools = await met.agents.tools(agentId);
// [{ name, source: 'collection'|'skill'|'function'|'internal', description, disabled }]
```

## Características del cliente

- **Autenticación** con la key `met_*` en cada request.
- **Reintentos** automáticos ante 429, 5xx y cortes de red o de timeout, con backoff exponencial (respeta `Retry-After`). Un `POST` sin `Idempotency-Key` solo se reintenta ante un 429: ante un timeout, un corte de red o un 5xx te llega el error, porque el servidor pudo haberlo ejecutado. Las pocas operaciones sin llave que dejan el mismo estado si se repiten (activar una skill, vincularla a un Met, marcar leído) conservan el reintento. No reintenta los 429 de cupo agotado ni los que piden esperar más de 60 s: esos te llegan de una (ver abajo).
- **Idempotencia** automática en POSTs con efectos (evita duplicar en retries de red).
- **Des-envuelto** del wire: recibes el recurso directo, nunca `{ success, data }`.
- **Errores tipados**: `MetAuthError`, `MetRateLimitError` (con `retryAfter` e `isQuota`), `MetInvalidRequestError`, `MetAgentError`, `MetApiError`. Cuando una Función HTTP falla, el error indica la causa concreta (variable de auth ausente, 401 del endpoint, timeout) sin exponer secretos.
- **Paginación** transparente: `for await (const run of met.runs.iterate())`.
- **Cero dependencias** de runtime (usa el `fetch` global, Node ≥20).

## Manejo de errores

```ts
import { MetRateLimitError, MetAuthError } from '@meteor.ia/sdk';

try {
  await met.runs.create({ input: 'x' });
} catch (err) {
  if (err instanceof MetRateLimitError && err.isQuota) {
    // Cupo agotado: no se resuelve reintentando. Frena el lote hasta el reinicio.
    console.log(`${err.code}: ${err.message}. Se reinicia en ${err.retryAfter}s`);
  } else if (err instanceof MetRateLimitError) {
    console.log(`Límite por minuto: reintenta en ${err.retryAfter}s`);
  } else if (err instanceof MetAuthError) console.log('Key inválida');
  else throw err;
}
```

### Qué 429 reintenta el SDK

| `code` | Qué es | ¿El SDK reintenta? |
|---|---|---|
| `rate_limited` | Límite de peticiones por minuto | Sí, hasta `maxRetries` veces, respetando `Retry-After` |
| `daily_request_limit_exceeded` | Tope diario de peticiones del workspace | No: lanza de una (`Retry-After` = segundos hasta las 00:00 UTC) |
| `quota_exceeded` | Cuota mensual de la API key | No |
| `test_run_daily_cap` | Tope diario de runs con key de prueba | No |
| `budget_exceeded` | Presupuesto de Energía del mes de la key | No |

Un cupo agotado no se arregla esperando unos segundos, así que el SDK no gasta
tu tiempo reintentándolo: te entrega el `MetRateLimitError` con `code`, `message`,
`retryAfter` e `isQuota: true`. Tampoco reintenta un 429 cuyo `Retry-After` pase
de 60 segundos. La lista de códigos está en `QUOTA_ERROR_CODES` y la puedes
consultar con `isQuotaErrorCode(code)`.

### Mirar el cupo antes de chocarte con él

`met.billing.limits()` (scope `billing:read`) trae todos los límites del plan en
una llamada: por cada recurso, lo usado, lo incluido, lo que suman tus
complementos, el tope que se aplica hoy (`limit`), qué pasa al llegar
(`enforcement`: `hard` bloquea, `soft` avisa y frena a 3 veces el tope, `none`
solo mide) y cuándo se reinicia (`resets_at`, 00:00 UTC).

```ts
const { resources } = await met.billing.limits();
const api = resources.find((r) => r.key === 'api_requests_daily');
if (api && api.limit !== null && api.used + lote.length > api.limit) {
  console.log(`No alcanza: te quedan ${api.limit - api.used} hasta ${api.resets_at}`);
}
```

---

Documentación completa y referencia de la API en **[developers.meteor.com.co](https://developers.meteor.com.co)**. Ver el [CHANGELOG](./CHANGELOG.md) para novedades por versión.
