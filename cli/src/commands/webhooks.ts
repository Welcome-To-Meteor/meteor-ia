import { parseArgs } from 'node:util';
import { buildClient, COMMON_OPTIONS, commonFlags } from '../client.js';
import { c, errMessage, fail, info, statusColor } from '../term.js';

const USAGE = 'uso: met inbound-webhooks <list|show|events|sample> [id] [--limit <n>] [--json]';

/**
 * `met inbound-webhooks` — inspeccionar webhooks entrantes desde la terminal.
 *
 * Estos webhooks reciben POSTs de un tercero hacia Meteor. `events` muestra lo que Meteor
 * recibió y `sample` devuelve el último payload para configurar mapeos: NO envía una prueba
 * a ningún servidor. Los webhooks salientes (Meteor → tu servidor) viven en
 * `met webhook-endpoints`.
 *
 * Solo lectura: crear o rotar el secreto de un webhook se hace desde el panel.
 * Un secreto que aparece en el historial de shell es exactamente lo que no se quiere.
 */
export async function cmdInboundWebhooks(args: string[]): Promise<void> {
  const sub = args[0];
  if (!sub || !['list', 'show', 'events', 'sample'].includes(sub)) fail(USAGE, 2);

  const { values, positionals } = parseArgs({
    args: args.slice(1),
    options: { ...COMMON_OPTIONS, limit: { type: 'string' } },
    allowPositionals: true,
  });
  const flags = commonFlags(values);

  const met = await buildClient(flags);
  try {
    if (sub === 'list') {
      const hooks = await met.webhooks.list();
      if (flags.json) {
        process.stdout.write(JSON.stringify(hooks, null, 2) + '\n');
        return;
      }
      if (hooks.length === 0) {
        info(c.dim('(sin webhooks)'));
        return;
      }
      for (const h of hooks) {
        const estado = h.enabled === false ? c.dim('apagado') : c.green('activo');
        process.stdout.write(
          `${c.dim(String(h.id ?? '').padStart(6))}  ${estado}  ${String(h.name ?? h.url ?? '')}\n`,
        );
      }
      return;
    }

    const id = Number(positionals[0]);
    if (!Number.isFinite(id)) fail(`falta el id numérico del webhook. ${USAGE}`, 2);

    if (sub === 'show') {
      const h = await met.webhooks.retrieve(id);
      process.stdout.write(JSON.stringify(h, null, 2) + '\n');
      return;
    }

    if (sub === 'sample') {
      const out = await met.webhooks.sample(id);
      // `sample` es el último payload que YA recibió Meteor; imprimirlo también sin
      // --json permite copiarlo al mapeo. Antes decía que había disparado un evento,
      // aunque la llamada real es GET y no produce ninguna entrega.
      process.stdout.write(JSON.stringify(out, null, 2) + '\n');
      return;
    }

    // sub === 'events'
    const eventos = await met.webhooks.events(id, {
      limit: values.limit ? Number(values.limit) : 20,
    });
    if (flags.json) {
      process.stdout.write(JSON.stringify(eventos, null, 2) + '\n');
      return;
    }
    if (eventos.length === 0) {
      info(c.dim('(sin eventos entrantes registrados)'));
      info(c.dim('Meteor no recibió eventos todavía: revisa el emisor y la URL de ingreso.'));
      return;
    }
    for (const e of eventos as Array<Record<string, unknown>>) {
      const cuando = String(e.received_at ?? e.created_at ?? '').slice(0, 19).replace('T', ' ');
      process.stdout.write(
        `${c.dim(cuando)}  ${statusColor(String(e.status ?? ''))}  ${c.dim(String(e.id ?? ''))}\n`,
      );
    }
  } catch (err) {
    fail(errMessage(err));
  }
}

/**
 * Alias temporal para scripts existentes. La semántica sigue siendo la de un webhook
 * entrante; se avisa por stderr para no contaminar `--json` ni pipelines.
 */
export async function cmdWebhooksDeprecated(args: string[]): Promise<void> {
  info(c.yellow('`met webhooks` está deprecado; usa `met inbound-webhooks`.'));
  return cmdInboundWebhooks(args);
}
