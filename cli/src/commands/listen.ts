import { parseArgs } from 'node:util';
import { createHmac, randomBytes } from 'node:crypto';
import type MetType from '@meteor.ia/sdk';
import { buildClient, COMMON_OPTIONS, commonFlags } from '../client.js';
import { c, errMessage, fail, info, sleep } from '../term.js';
export async function cmdListen(args: string[]): Promise<void> {
  const { values } = parseArgs({
    args,
    options: {
      ...COMMON_OPTIONS,
      forward: { type: 'string' },
      types: { type: 'string' },
      secret: { type: 'string' },
      'no-reconnect': { type: 'boolean' },
    },
    allowPositionals: true,
  });
  const flags = commonFlags(values);
  const forwardUrl = values.forward as string | undefined;
  const types = (values.types as string | undefined)?.trim();

  // Dogfooding: el stream ahora pasa por el cliente del SDK (`met.client.stream`),
  // que hace el framing SSE correcto (data multilínea) y valida anti-downgrade en
  // el constructor — ya no hay un parser SSE crudo duplicado en el CLI.
  let met: MetType;
  try {
    met = await buildClient(flags);
  } catch (err) {
    return fail(errMessage(err), 2);
  }

  // Secreto de firma efímero (estilo Stripe CLI): el CLI firma cada reenvío a
  // localhost con él, así el handler local corre la MISMA verificación HMAC que
  // en producción. `--secret` permite fijarlo (para que matchee tu .env).
  const secret = (values.secret as string) || 'whsec_' + randomBytes(24).toString('hex');
  const query = types ? { types } : undefined;

  info(c.dim('→ escuchando eventos del workspace' + (types ? ` (${types})` : '')));
  if (forwardUrl) {
    info(c.dim(`→ reenviando a ${forwardUrl}`));
    info(`  ${c.bold('Secreto de firma:')} ${c.cyan(secret)}`);
    info(c.dim('  (configúralo en tu handler local para verificar X-Met-Signature)'));
  }
  info(c.dim('  Ctrl+C para salir.\n'));

  // Ctrl+C → aborta el stream en curso y sale limpio (sin reconectar).
  const abort = new AbortController();
  let stopping = false;
  process.on('SIGINT', () => {
    stopping = true;
    abort.abort();
    info(c.dim('\nsaliendo…'));
  });

  const reconnect = !values['no-reconnect'];
  let attempt = 0;
  for (;;) {
    try {
      for await (const frame of met.client.stream('GET', '/events/stream', { query, signal: abort.signal })) {
        attempt = 0; // cualquier frame válido resetea el backoff
        if (frame.event === 'ready') {
          const w = frame.data as { workspace_id?: number; livemode?: boolean } | undefined;
          info(c.green('✓') + ` conectado — workspace ${w?.workspace_id ?? '?'} · ${w?.livemode ? 'live' : 'test'}`);
        } else if (frame.event === 'message') {
          await forwardEvent(frame.data, forwardUrl, secret);
        }
      }
    } catch (err) {
      if (stopping) break;
      if (!reconnect) return fail(`stream cerrado: ${errMessage(err)}`);
      info(c.red('   ✗ ') + c.dim(`stream interrumpido: ${errMessage(err)}`));
    }
    if (stopping || !reconnect) break;
    // El stream cerró (limpio o con error): backoff exponencial con tope 30s.
    const waitMs = Math.min(1000 * 2 ** attempt, 30_000);
    attempt++;
    info(c.dim(`   ↻ reconectando en ${Math.round(waitMs / 1000)}s…`));
    await sleep(waitMs, abort.signal);
    if (stopping) break;
  }
  info(c.dim('stream cerrado.'));
}

/** Imprime un evento y, si hay --forward, lo reenvía firmado a la app local. */
async function forwardEvent(data: unknown, forwardUrl: string | undefined, secret: string): Promise<void> {
  const evt = (data ?? {}) as { id?: string; type?: string };
  const stamp = new Date().toISOString().slice(11, 19);
  process.stdout.write(`${c.dim(stamp)}  ${c.bold(evt.type ?? 'event')}  ${c.dim(evt.id ?? '')}\n`);
  if (!forwardUrl) return;

  // Reserializamos el evento parseado por el SDK; la firma va sobre ESE cuerpo,
  // así el reenvío y su X-Met-Signature son consistentes para el handler local.
  const raw = JSON.stringify(data);
  // Firma HMAC idéntica a la de producción (§4.10): t dentro del MAC → anti-replay.
  const t = Math.floor(Date.now() / 1000);
  const signature = createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex');
  try {
    const r = await fetch(forwardUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Met-Signature': `t=${t},v1=${signature}`,
        'X-Met-Event-Type': evt.type ?? '',
      },
      body: raw,
    });
    info(c.dim(`   → ${forwardUrl} ${r.ok ? c.green(String(r.status)) : c.red(String(r.status))}`));
  } catch (err) {
    info(c.red(`   → error reenviando: ${errMessage(err)}`));
  }
}
