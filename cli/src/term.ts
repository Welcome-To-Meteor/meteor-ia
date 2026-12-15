/**
 * Terminal: color, salida y formato. Todo lo que decide *cómo se ve* algo vive
 * acá, así ningún comando reimplementa el padding de un estado ni escribe a
 * stdout cuando debía escribir a stderr.
 *
 * La regla de clig.dev que sostiene el archivo: **stdout son datos, stderr es
 * progreso**. Si un comando imprime "conectando…" en stdout, rompe el `| jq` de
 * quien lo use en un pipeline.
 */

export const useColor = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR;

export const c = {
  dim: (s: string) => (useColor ? `\x1b[2m${s}\x1b[0m` : s),
  bold: (s: string) => (useColor ? `\x1b[1m${s}\x1b[0m` : s),
  green: (s: string) => (useColor ? `\x1b[32m${s}\x1b[0m` : s),
  red: (s: string) => (useColor ? `\x1b[31m${s}\x1b[0m` : s),
  cyan: (s: string) => (useColor ? `\x1b[36m${s}\x1b[0m` : s),
  yellow: (s: string) => (useColor ? `\x1b[33m${s}\x1b[0m` : s),
};

/** stderr = progreso/diagnóstico (nunca contamina el stdout de datos). */
export function info(msg: string): void {
  process.stderr.write(msg + '\n');
}

/** Aborta con mensaje. Exit codes: 1 = error, 2 = uso incorrecto. */
export function fail(msg: string, code = 1): never {
  process.stderr.write(c.red('error: ') + msg + '\n');
  process.exit(code);
}

/** Estado en columna fija y con color según resultado. */
export function statusColor(status: string | undefined): string {
  const s = status ?? '?';
  const pad = s.padEnd(10);
  if (!useColor) return pad;
  if (s === 'completed' || s === 'succeeded') return c.green(pad);
  if (s === 'failed') return c.red(pad);
  return c.cyan(pad); // queued / running
}

export function summarizeStep(data: unknown): string {
  const d = data as { tool?: string; name?: string; type?: string } | undefined;
  return d?.tool || d?.name || d?.type || 'paso';
}

export function errMessage(err: unknown): string {
  const e = err as { message?: string; code?: string; status?: number };
  // El SDK dice "pásalo en `new Met(key, { workspaceId })`", que es correcto para
  // quien escribe código y no le sirve a nadie en una terminal.
  if (e?.code === 'workspace_required') {
    return 'falta el workspace. Usa --workspace <id>, exporta MET_WORKSPACE, o guárdalo con `met config set --workspace <id>`.';
  }
  if (e?.code) return `${e.code}${e.status ? ` (${e.status})` : ''}: ${e.message ?? ''}`.trim();
  return e?.message ?? String(err);
}

/** `setTimeout` como promesa, cancelable por AbortSignal (para backoff y polling). */
export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) return resolve();
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => { clearTimeout(t); resolve(); }, { once: true });
  });
}
