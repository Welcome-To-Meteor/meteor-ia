import { parseArgs } from 'node:util';
import { buildClient, COMMON_OPTIONS, commonFlags } from '../client.js';
import { c, errMessage, fail, info, statusColor, summarizeStep } from '../term.js';

/** `met run`, `met runs list` y `met runs cancel` — ejecutar un Met, ver el historial y cancelar. */
export async function cmdRun(args: string[]): Promise<void> {
  const { values, positionals } = parseArgs({ args, options: COMMON_OPTIONS, allowPositionals: true });
  const flags = commonFlags(values);
  const input = positionals.join(' ').trim();
  if (!input) fail('falta el input. Uso: met run "tu mensaje"', 2);

  const met = await buildClient(flags);
  const streaming = flags.stream && !flags.json;

  try {
    if (streaming) {
      let output = '';
      for await (const ev of met.runs.stream({ met: flags.met, input })) {
        const accion = accionDelEvento(ev, output !== '');
        if (accion.tipo === 'aviso') info(c.dim(accion.texto));
        else if (accion.tipo === 'salida') {
          output = accion.texto;
          process.stdout.write(output);
        } else if (accion.tipo === 'fallo') {
          fail(accion.texto, accion.codigo);
        }
      }
      if (output && !output.endsWith('\n')) process.stdout.write('\n');
    } else {
      const run = await met.runs.create({ met: flags.met, input });
      if (flags.json) process.stdout.write(JSON.stringify(run, null, 2) + '\n');
      else process.stdout.write((run.output ?? '') + '\n');
    }
  } catch (err) {
    fail(errMessage(err));
  }
}

/** Lo que `met run --stream` hace con un evento. Puro: se prueba sin red ni `process.exit`. */
export type AccionDelEvento =
  | { tipo: 'aviso'; texto: string }
  | { tipo: 'salida'; texto: string }
  | { tipo: 'fallo'; texto: string; codigo: number }
  | { tipo: 'nada' };

export function accionDelEvento(
  ev: { type: string; data: unknown; replayed?: boolean },
  yaHuboSalida = false,
): AccionDelEvento {
  const data = (ev.data ?? {}) as { output?: string | null; error?: string | null; id?: string };
  switch (ev.type) {
    case 'run.started':
      return { tipo: 'aviso', texto: '· run iniciado' };
    case 'run.step':
      return { tipo: 'aviso', texto: '· ' + summarizeStep(ev.data) };
    case 'run.output':
      return { tipo: 'salida', texto: String(data.output ?? '') };
    case 'run.failed':
      return { tipo: 'fallo', texto: String(data.error ?? 'run falló'), codigo: 1 };
    case 'run.cancelled':
      // Desde el contrato 3.156.0. Termina como un fallo: no hubo resultado.
      return {
        tipo: 'fallo',
        texto: `el run${data.id ? ` ${data.id}` : ''} se canceló antes de terminar. Lo que alcanzó a ejecutar se cobró.`,
        codigo: 1,
      };
    case 'run.completed':
      // Repetición de un stream que ya había terminado: el SDK entrega el run completo
      // en `run.completed` (con `replayed`), sin un `run.output` antes.
      if (ev.replayed && !yaHuboSalida && data.output) return { tipo: 'salida', texto: String(data.output) };
      return { tipo: 'nada' };
    default:
      return { tipo: 'nada' };
  }
}

/** Mínimo del cliente del SDK que usa `met runs cancel` (existe desde SDK 0.1). */
interface ClienteParaCancelar {
  client: {
    resolveWorkspace(explicit?: number): number;
    request<T = unknown>(method: string, path: string): Promise<T>;
  };
}

/**
 * `POST /workspaces/{ws}/runs/{id}/cancel` (contrato 3.156.0). Va por `met.client` y no
 * por `met.runs.cancel()` porque la CLI puede correr con un SDK publicado que aún no
 * lo trae; la ruta y la respuesta son las mismas.
 */
export function cancelarRun(
  met: ClienteParaCancelar,
  runId: string,
): Promise<{ id: string; status: string }> {
  const ws = met.client.resolveWorkspace();
  return met.client.request('POST', `/workspaces/${ws}/runs/${encodeURIComponent(runId)}/cancel`);
}

/** Qué decirle a quien canceló: si llegó a tiempo, o en qué estado ya estaba el run. */
export function mensajeDeCancelacion(run: { id: string; status: string }): string {
  if (run.status === 'cancelled') return `run ${run.id} cancelado. Lo que alcanzó a ejecutar se cobró.`;
  return `el run ${run.id} ya había terminado (${run.status}); no hubo nada que cancelar.`;
}

async function cmdRunsCancel(args: string[]): Promise<void> {
  const { values, positionals } = parseArgs({ args, options: COMMON_OPTIONS, allowPositionals: true });
  const flags = commonFlags(values);
  const runId = positionals[0]?.trim();
  if (!runId) fail('falta el id del run. Uso: met runs cancel <run_id> [--json]', 2);

  const met = await buildClient(flags);
  try {
    const run = await cancelarRun(met, runId);
    if (flags.json) process.stdout.write(JSON.stringify(run, null, 2) + '\n');
    else info(mensajeDeCancelacion(run));
  } catch (err) {
    fail(errMessage(err));
  }
}

export async function cmdRuns(args: string[]): Promise<void> {
  const sub = args[0];
  if (sub === 'cancel') return cmdRunsCancel(args.slice(1));
  if (sub !== 'list') fail('uso: met runs list [--status <estado>] [--limit <n>] [--json] | met runs cancel <run_id>', 2);

  const { values } = parseArgs({
    args: args.slice(1),
    options: {
      ...COMMON_OPTIONS,
      limit: { type: 'string' },
      status: { type: 'string' },
      'conversation-id': { type: 'string' },
    },
    allowPositionals: true,
  });
  const flags = commonFlags(values);
  const limit = values.limit ? Number(values.limit) : undefined;
  const conversationId = values['conversation-id'] ? Number(values['conversation-id']) : undefined;

  // `cancelled` desde el contrato 3.156.0 (P-0505 · M08).
  const RUN_STATUSES = ['queued', 'running', 'completed', 'failed', 'cancelled'] as const;
  const rawStatus = values.status as string | undefined;
  const status =
    rawStatus && (RUN_STATUSES as readonly string[]).includes(rawStatus)
      ? (rawStatus as (typeof RUN_STATUSES)[number])
      : undefined;
  if (rawStatus && !status) fail(`status inválido: ${rawStatus}. Válidos: ${RUN_STATUSES.join(', ')}.`, 2);

  const met = await buildClient(flags);
  try {
    // El SDK publicado del que depende la CLI todavía no tipa `cancelled`; el servidor
    // lo acepta desde 3.156.0. El cast solo afloja el tipo: el valor viaja tal cual.
    const page = await met.runs.list({ limit, status: status as 'queued' | 'running' | 'completed' | 'failed' | undefined, conversation_id: conversationId });
    if (flags.json) {
      process.stdout.write(JSON.stringify(page, null, 2) + '\n');
      return;
    }
    const rows = page.data ?? [];
    if (rows.length === 0) {
      info(c.dim('(sin runs)'));
      return;
    }
    for (const r of rows) {
      const id = (r.id ?? '').padEnd(28);
      const st = statusColor(r.status);
      const met_ = (r.met ?? '—').padEnd(14);
      const when = (r.created_at ?? '').slice(0, 19).replace('T', ' ');
      process.stdout.write(`${c.dim(id)}  ${st}  ${met_}  ${c.dim(when)}\n`);
    }
    if (page.has_more) info(c.dim(`\n… hay más. Usa --limit o pagina con starting_after=${rows[rows.length - 1]?.id}.`));
  } catch (err) {
    fail(errMessage(err));
  }
}
