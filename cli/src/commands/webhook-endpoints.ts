import { parseArgs } from 'node:util';
import { buildClient, COMMON_OPTIONS, commonFlags } from '../client.js';
import { c, errMessage, fail, info, statusColor } from '../term.js';

const USAGE =
  'uso: met webhook-endpoints <list|deliveries|test|retry> [endpoint-id] [delivery-id] [--limit <n>] [--json]';

type Delivery = Record<string, unknown>;

/**
 * `met webhook-endpoints` — opera las entregas salientes (Meteor → tu servidor).
 *
 * A diferencia de `inbound-webhooks`, este grupo usa `met.webhooks.subscriptions`:
 * una suscripción recibe eventos firmados, guarda los intentos y permite probar o
 * reintentar una entrega sin abrir el Workbench. `test` y `retry` salen con código 1
 * si la API pudo ejecutar la acción pero el servidor remoto no confirmó la entrega.
 */
export async function cmdWebhookEndpoints(args: string[]): Promise<void> {
  const sub = args[0];
  if (!sub || !['list', 'deliveries', 'test', 'retry'].includes(sub)) fail(USAGE, 2);

  const { values, positionals } = parseArgs({
    args: args.slice(1),
    options: { ...COMMON_OPTIONS, limit: { type: 'string' } },
    allowPositionals: true,
  });
  const flags = commonFlags(values);
  const met = await buildClient(flags);

  try {
    if (sub === 'list') {
      const endpoints = await met.webhooks.subscriptions.list();
      if (flags.json) {
        process.stdout.write(JSON.stringify(endpoints, null, 2) + '\n');
        return;
      }
      if (endpoints.length === 0) {
        info(c.dim('(sin webhook endpoints)'));
        return;
      }
      for (const endpoint of endpoints as Delivery[]) {
        const estado = endpoint.status === 'active' ? c.green('activo') : c.dim(String(endpoint.status ?? '—'));
        process.stdout.write(
          `${c.dim(String(endpoint.id ?? '').padEnd(38))}  ${estado.padEnd(10)}  ${String(endpoint.url ?? '')}\n`,
        );
      }
      return;
    }

    const endpointId = positionals[0];
    if (!endpointId) fail(`falta el id del webhook endpoint. ${USAGE}`, 2);

    if (sub === 'deliveries') {
      const deliveries = await met.webhooks.subscriptions.deliveries(endpointId, {
        limit: parseLimit(values.limit),
      });
      if (flags.json) {
        process.stdout.write(JSON.stringify(deliveries, null, 2) + '\n');
        return;
      }
      if (deliveries.length === 0) {
        info(c.dim('(sin entregas salientes registradas)'));
        return;
      }
      for (const delivery of deliveries as Delivery[]) printDelivery(delivery);
      return;
    }

    if (sub === 'test') {
      const delivery = await met.webhooks.subscriptions.sendTest(endpointId);
      printMutationResult(delivery, flags.json, 'prueba');
      return;
    }

    const deliveryId = positionals[1];
    if (!deliveryId) fail(`falta el id de la entrega. ${USAGE}`, 2);
    const delivery = await met.webhooks.subscriptions.retryDelivery(endpointId, deliveryId);
    printMutationResult(delivery, flags.json, 'reintento');
  } catch (err) {
    fail(errMessage(err));
  }
}

function parseLimit(value: unknown): number | undefined {
  if (value === undefined) return undefined;
  const limit = Number(value);
  if (!Number.isInteger(limit) || limit < 1) fail('--limit debe ser un entero mayor que cero.', 2);
  return limit;
}

function printMutationResult(result: unknown, json: boolean, action: 'prueba' | 'reintento'): void {
  const delivery = (result ?? {}) as Delivery;
  if (json) {
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  } else if (result) {
    printDelivery(delivery);
  }

  // El endpoint puede responder 201 aunque la entrega haya fallado. Para scripts y CI,
  // el éxito es que el servidor remoto aceptó la entrega, no solo que Meteor la intentó.
  if (deliveryExitCode(result) !== 0) {
    const status = result ? String(delivery.status ?? 'sin estado') : 'sin resultado';
    fail(`la ${action} no fue confirmada por el endpoint (${status}).`);
  }
}

export function isSuccessfulDelivery(result: unknown): boolean {
  return Boolean(result && typeof result === 'object' && (result as Delivery).status === 'succeeded');
}

/** Exit code para CI: 201 del API no basta si el receptor devolvió 4xx/5xx. */
export function deliveryExitCode(result: unknown): 0 | 1 {
  return isSuccessfulDelivery(result) ? 0 : 1;
}

function printDelivery(delivery: Delivery): void {
  const cuando = String(delivery.created_at ?? '').slice(0, 19).replace('T', ' ');
  const codigo = delivery.response_status === null || delivery.response_status === undefined
    ? '—'
    : String(delivery.response_status);
  process.stdout.write(
    `${c.dim(cuando)}  ${statusColor(String(delivery.status ?? ''))}  ${codigo.padStart(3)}  ${c.dim(String(delivery.event_type ?? ''))}  ${c.dim(String(delivery.id ?? ''))}\n`,
  );
  if (delivery.error) info(c.dim(`  ${String(delivery.error)}`));
}
