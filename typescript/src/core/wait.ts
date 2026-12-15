import { MetError, MetRateLimitError } from './errors.js';

/** Opciones de `runs.wait()` y `flows.waitRun()`. */
export interface WaitOptions {
  /** Tope total de espera en ms. Al vencer lanza `MetWaitTimeoutError`. Default: 5 min. */
  timeoutMs?: number;
  /** Pausa antes de la segunda consulta, en ms. Crece ×1,5 por intento. Default: 1 s. */
  intervalMs?: number;
  /** Pausa máxima entre consultas, en ms. Default: 10 s. */
  maxIntervalMs?: number;
  /** Cancela la espera (y la consulta en curso). Lanza el `reason` de la señal. */
  signal?: AbortSignal;
}

/**
 * Lo que `pollUntilTerminal` le pasa a cada consulta: el `timeout` es lo que
 * queda de la espera y `maxRetries: 0` saca los reintentos del cliente (que
 * esperan hasta 60 s cada uno). Así `timeoutMs` es un tope duro: ningún request
 * lo cruza, y los 429/5xx/red los reintenta el propio sondeo dentro del tope.
 */
export interface WaitRequestOptions {
  signal: AbortSignal | undefined;
  timeout: number;
  maxRetries: 0;
}

export const DEFAULT_WAIT_TIMEOUT_MS = 5 * 60_000;
const DEFAULT_WAIT_INTERVAL_MS = 1_000;
const DEFAULT_WAIT_MAX_INTERVAL_MS = 10_000;
const WAIT_BACKOFF = 1.5;

/**
 * `wait()` venció sin que la ejecución llegara a un estado terminal. La ejecución
 * **sigue corriendo** en el servidor: esto solo dice que dejaste de esperarla.
 * `lastStatus` es el último estado que se vio (`null` si nunca se pudo leer).
 */
export class MetWaitTimeoutError extends MetError {
  readonly runId: string;
  readonly lastStatus: string | null;
  constructor(runId: string, timeoutMs: number, lastStatus: string | null) {
    super(408, {
      type: 'api_error',
      code: 'wait_timeout',
      message:
        `La ejecución ${runId} no terminó en ${Math.round(timeoutMs / 1000)} s` +
        (lastStatus ? ` (último estado: ${lastStatus})` : '') +
        '. Sigue corriendo en el servidor; vuelve a esperarla o suscríbete al webhook de fin de ejecución.',
    });
    this.runId = runId;
    this.lastStatus = lastStatus;
  }
}

/**
 * Consulta `fetchState` hasta que `statusOf` devuelva un estado de `terminal`.
 *
 * Existe porque sondear a mano sin pausa fue la primera causa de 429 en octubre
 * de 2026: 847 de 1.519 rechazos vinieron de una sola key leyendo
 * `GET /flow-runs/:id` en bucle. Acá la pausa crece de `intervalMs` hasta
 * `maxIntervalMs` y, si aun así llega un 429 por minuto, se espera lo que diga
 * `Retry-After` antes de volver a preguntar. Un 429 de cupo agotado
 * (`isQuota`) no se resuelve esperando: se lanza tal cual.
 */
export async function pollUntilTerminal<T>(
  runId: string,
  fetchState: (req: WaitRequestOptions) => Promise<T>,
  statusOf: (state: T) => string | null | undefined,
  terminal: readonly string[],
  opts: WaitOptions = {},
): Promise<T> {
  const timeoutMs = opts.timeoutMs ?? DEFAULT_WAIT_TIMEOUT_MS;
  const maxInterval = opts.maxIntervalMs ?? DEFAULT_WAIT_MAX_INTERVAL_MS;
  let interval = Math.min(opts.intervalMs ?? DEFAULT_WAIT_INTERVAL_MS, maxInterval);
  const deadline = Date.now() + timeoutMs;
  let lastStatus: string | null = null;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    throwIfAborted(opts.signal);
    let pause = interval;
    try {
      const timeout = deadline - Date.now();
      if (timeout <= 0) throw new MetWaitTimeoutError(runId, timeoutMs, lastStatus);
      const state = await fetchState({ signal: opts.signal, timeout, maxRetries: 0 });
      lastStatus = statusOf(state) ?? null;
      if (lastStatus && terminal.includes(lastStatus)) return state;
      interval = Math.min(Math.ceil(interval * WAIT_BACKOFF), maxInterval);
    } catch (err) {
      throwIfAborted(opts.signal);
      if (err instanceof MetWaitTimeoutError) throw err;
      if (err instanceof MetRateLimitError) {
        if (err.isQuota) throw err;
        // 429 por minuto: el servidor dice cuánto esperar. Sin cabecera, el doble
        // de la pausa actual (nunca menos de lo que ya se esperaba).
        pause = err.retryAfter != null ? Math.max(err.retryAfter * 1000, interval) : interval * 2;
      } else if (err instanceof MetError) {
        // 5xx: se vuelve a preguntar en la próxima vuelta. Un 4xx no se arregla esperando.
        if (err.status < 500) throw err;
      } else if (Date.now() >= deadline) {
        // El request se cortó porque se acabó el tiempo de la espera.
        throw new MetWaitTimeoutError(runId, timeoutMs, lastStatus);
      }
      // Error de red: igual que un 5xx, se reintenta en la próxima vuelta.
      if (Date.now() + pause > deadline) throw err;
    }
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new MetWaitTimeoutError(runId, timeoutMs, lastStatus);
    await abortableSleep(Math.min(pause, remaining), opts.signal);
    if (Date.now() >= deadline) throw new MetWaitTimeoutError(runId, timeoutMs, lastStatus);
  }
}

function throwIfAborted(signal: AbortSignal | undefined): void {
  if (signal?.aborted) throw abortReason(signal);
}

function abortReason(signal: AbortSignal): unknown {
  return signal.reason ?? new Error('La espera se canceló.');
}

function abortableSleep(ms: number, signal: AbortSignal | undefined): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortReason(signal));
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortReason(signal as AbortSignal));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}
