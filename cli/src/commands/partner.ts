import { parseArgs } from 'node:util';
import type MetType from '@meteor.ia/sdk';
import { buildClient, COMMON_OPTIONS, commonFlags } from '../client.js';
import { c, errMessage, fail, info, statusColor } from '../term.js';
const PARTNER_RESOURCES = ['clients', 'leads', 'projects', 'commissions', 'payouts'] as const;
const TICKET_SUBS = ['list', 'show', 'reply'] as const;

/**
 * `met partner` — la superficie `met.partner.*`, que hasta ahora no tenía ningún
 * camino en el CLI: `met` está pensado alrededor de un workspace y una key de
 * partner no tiene workspace. No hacía falta cambiar nada del cliente para
 * soportarlo (el namespace del SDK ya usa su propio host); faltaban los comandos.
 *
 * Los cinco recursos de arriba son solo lectura a propósito: crear una oportunidad
 * o mover una etapa desde la terminal es fácil de disparar sin querer y no es lo que
 * a alguien le falta — lo que le falta es mirar su negocio sin abrir el panel.
 *
 * `tickets` es la excepción, y la única escritura del grupo: responderle a soporte
 * se hace de a uno, suele ser urgente y pasa mientras uno ya está en la terminal
 * mirando por qué algo falla. Abrir un ticket y cerrarlo quedan fuera — sin `close`,
 * un `create` desde acá deja objetos que solo se pueden terminar en el panel.
 */
export async function cmdPartner(args: string[]): Promise<void> {
  const resource = args[0];
  if (resource === 'tickets') return partnerTickets(args.slice(1));
  if (!resource || !(PARTNER_RESOURCES as readonly string[]).includes(resource)) {
    fail(
      `uso: met partner <${PARTNER_RESOURCES.join('|')}|tickets> [--status <s>] [--limit <n>] [--json]`,
      2,
    );
  }

  const { values } = parseArgs({
    args: args.slice(1),
    options: {
      ...COMMON_OPTIONS,
      limit: { type: 'string' },
      status: { type: 'string' },
      period: { type: 'string' },
    },
    allowPositionals: true,
  });
  const flags = commonFlags(values);
  const limit = values.limit ? Number(values.limit) : undefined;
  const status = values.status as string | undefined;
  const period = values.period as string | undefined;

  const met = await buildClient(flags);
  try {
    const data = await fetchPartnerResource(met, resource, { limit, status, period });
    if (flags.json) {
      process.stdout.write(JSON.stringify(data, null, 2) + '\n');
      return;
    }
    const rows = Array.isArray(data)
      ? data
      : ((data as { data?: unknown[]; items?: unknown[] })?.data ??
         (data as { items?: unknown[] })?.items ??
         [data]);
    if (rows.length === 0) {
      info(c.dim('(sin resultados)'));
      return;
    }
    for (const r of rows as Array<Record<string, unknown>>) {
      const id = String(r.id ?? '').padEnd(10);
      const label = String(r.name ?? r.title ?? r.legal_name ?? r.email ?? '—');
      const st = r.status ?? r.stage ?? r.phase ?? '';
      process.stdout.write(`${c.dim(id)}  ${statusColor(st ? String(st) : undefined)}  ${label}\n`);
    }
  } catch (err) {
    fail(errMessage(err));
  }
}

/**
 * `met partner tickets <list|show|reply>` — soporte desde la terminal.
 *
 * `show` imprime el hilo completo, no solo la cabecera: un ticket sin sus mensajes
 * no dice nada, y el siguiente comando que uno va a escribir es `reply`.
 */
async function partnerTickets(args: string[]): Promise<void> {
  const sub = args[0];
  const USAGE = `uso: met partner tickets <${TICKET_SUBS.join('|')}> [id] ["mensaje"] [--json]`;
  if (!sub || !(TICKET_SUBS as readonly string[]).includes(sub)) fail(USAGE, 2);

  const { values, positionals } = parseArgs({
    args: args.slice(1),
    options: { ...COMMON_OPTIONS, limit: { type: 'string' } },
    allowPositionals: true,
  });
  const flags = commonFlags(values);
  const met = await buildClient(flags);

  try {
    if (sub === 'list') {
      const data = await met.partner.support.list({
        limit: values.limit ? Number(values.limit) : undefined,
      });
      if (flags.json) {
        process.stdout.write(JSON.stringify(data, null, 2) + '\n');
        return;
      }
      const rows = (Array.isArray(data) ? data : ((data as { items?: unknown[] })?.items ?? [])) as Array<
        Record<string, unknown>
      >;
      if (rows.length === 0) {
        info(c.dim('(sin tickets)'));
        return;
      }
      for (const t of rows) {
        const id = String(t.id ?? '').padStart(6);
        process.stdout.write(
          `${c.dim(id)}  ${statusColor(t.status ? String(t.status) : undefined)}  ${String(t.subject ?? '—')}\n`,
        );
      }
      return;
    }

    const id = Number(positionals[0]);
    if (!Number.isFinite(id)) fail(`falta el id numérico del ticket. ${USAGE}`, 2);

    if (sub === 'show') {
      const ticket = (await met.partner.support.get(id)) as {
        subject?: string;
        status?: string;
        messages?: Array<{ author_name?: string; author_type?: string; body?: string; created_at?: string }>;
      };
      if (flags.json) {
        process.stdout.write(JSON.stringify(ticket, null, 2) + '\n');
        return;
      }
      process.stdout.write(
        `${c.bold(String(ticket.subject ?? `#${id}`))}  ${statusColor(ticket.status).trim()}\n`,
      );
      const mensajes = ticket.messages ?? [];
      if (mensajes.length === 0) {
        info(c.dim('(sin mensajes)'));
        return;
      }
      for (const m of mensajes) {
        const quien = m.author_name || m.author_type || '—';
        process.stdout.write(`\n${c.cyan(quien)} ${c.dim(String(m.created_at ?? ''))}\n${m.body ?? ''}\n`);
      }
      return;
    }

    // sub === 'reply'
    const body = positionals.slice(1).join(' ').trim();
    if (!body) fail(`falta el mensaje: met partner tickets reply ${id} "tu respuesta"`, 2);
    const msg = await met.partner.support.reply(id, body);
    if (flags.json) {
      process.stdout.write(JSON.stringify(msg, null, 2) + '\n');
      return;
    }
    info(c.green('✓') + ` respuesta enviada al ticket ${id}`);
  } catch (err) {
    fail(errMessage(err));
  }
}

function fetchPartnerResource(
  met: MetType,
  resource: string,
  params: { limit?: number; status?: string; period?: string },
): Promise<unknown> {
  const { limit, status, period } = params;
  switch (resource) {
    case 'clients':
      return met.partner.clients.list({ limit });
    case 'leads':
      return met.partner.leads.list({ limit, status });
    case 'projects':
      return met.partner.projects.list({ limit });
    case 'commissions':
      return met.partner.commissions.list({ limit, status });
    case 'payouts':
      // Los payouts se filtran por periodo, no por estado — el estado lo lleva la
      // comisión, no el pago.
      return met.partner.payouts.list({ limit, period_id: period });
    default:
      return Promise.reject(new Error(`recurso desconocido: ${resource}`));
  }
}
