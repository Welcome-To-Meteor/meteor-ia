import { parseArgs } from 'node:util';
import { buildClient, COMMON_OPTIONS, commonFlags } from '../client.js';
import { c, errMessage, fail, info } from '../term.js';

const USAGE = 'uso: met billing <resumen|ejecuciones|saldo> [--from <fecha>] [--to <fecha>] [--json]';

/**
 * `met billing` — cuánta Energía se está gastando.
 *
 * Es la pregunta que más se hace desde una terminal o un cron, y la que peor se responde
 * desde el panel: *"¿por qué la factura no cuadra?"*. El agregado nunca lo dice; el
 * detalle sí. Por eso `ejecuciones` recorre TODO con el iterador en vez de traer una
 * página — la respuesta casi siempre es un Met que se llama a sí mismo en un bucle, y eso
 * se ve al ordenar por costo.
 */
export async function cmdBilling(args: string[]): Promise<void> {
  const sub = args[0];
  if (!sub || !['resumen', 'ejecuciones', 'saldo'].includes(sub)) fail(USAGE, 2);

  const { values } = parseArgs({
    args: args.slice(1),
    options: {
      ...COMMON_OPTIONS,
      from: { type: 'string' },
      to: { type: 'string' },
      limit: { type: 'string' },
    },
    allowPositionals: true,
  });
  const flags = commonFlags(values);

  const met = await buildClient(flags);
  try {
    if (sub === 'resumen') {
      const uso = await met.billing.consumption({
        from: values.from as string | undefined,
        to: values.to as string | undefined,
      });
      process.stdout.write(JSON.stringify(uso, null, 2) + '\n');
      return;
    }

    if (sub === 'saldo') {
      const [sub_, recarga] = await Promise.all([
        met.billing.subscription(),
        met.billing.autoRecharge(),
      ]);
      if (flags.json) {
        process.stdout.write(JSON.stringify({ suscripcion: sub_, recarga }, null, 2) + '\n');
        return;
      }
      process.stdout.write(JSON.stringify(sub_, null, 2) + '\n');
      // Sin recarga automática, quedarse sin Energía DETIENE las ejecuciones, y del lado
      // del cliente eso se ve como "la API dejó de responder". Vale avisarlo acá.
      const r = recarga as { enabled?: boolean } | null;
      if (r && r.enabled === false) {
        info(
          c.yellow('!') +
            ' la recarga automática está apagada: si se agota la Energía, las tareas dejan de ejecutarse',
        );
      }
      return;
    }

    // sub === 'ejecuciones' — el detalle completo, ordenado por costo.
    const tope = values.limit ? Number(values.limit) : 200;
    const filas: Array<Record<string, unknown>> = [];
    for await (const e of met.billing.iterateExecutions({ limit: 100 })) {
      filas.push(e as Record<string, unknown>);
      if (filas.length >= tope) break;
    }
    if (flags.json) {
      process.stdout.write(JSON.stringify(filas, null, 2) + '\n');
      return;
    }
    if (filas.length === 0) {
      info(c.dim('(sin tareas ejecutadas)'));
      return;
    }
    const costo = (f: Record<string, unknown>) => Number(f.cost_final_usd ?? f.cost_usd ?? 0);
    filas.sort((a, b) => costo(b) - costo(a));
    const total = filas.reduce((a, f) => a + costo(f), 0);
    for (const f of filas.slice(0, 20)) {
      const usd = costo(f).toFixed(4).padStart(9);
      const modelo = String(f.model_display ?? f.model ?? '');
      const tipo = String(f.execution_type ?? '');
      const cuando = String(f.created_at ?? '').slice(0, 19).replace('T', ' ');
      process.stdout.write(`${c.dim(cuando)}  ${usd} USD  ${modelo.padEnd(12)} ${c.dim(tipo)}\n`);
    }
    info(
      c.dim(
        `\n${filas.length} tareas ejecutadas · total ${total.toFixed(4)} USD` +
          `${filas.length >= tope ? ` (tope ${tope}, súbelo con --limit)` : ''}`,
      ),
    );
  } catch (err) {
    fail(errMessage(err));
  }
}
