import { toMetError, MetError, isQuotaErrorCode } from './errors.js';
import { VERSION } from '../version.js';

/**
 * Tag de runtime para el User-Agent. Seguro en edge/Deno/Workers, donde `process`
 * no está declarado (un `process.version` pelado lanzaría ReferenceError, no
 * `undefined`: el optional chaining no cubre identificadores no declarados).
 */
const RUNTIME =
  typeof process !== 'undefined' && process.versions?.node ? `node/${process.versions.node}` : 'unknown';
const USER_AGENT = `meteor.ia-sdk/${VERSION} (${RUNTIME})`;

export const DEFAULT_BASE_URL = 'https://api.met.meteor.com.co/api/v1';
/**
 * Base de la API propia de Partners (§3.14). La superficie `met.partner.*` la
 * sirve otro backend (`apps/partners/backend`), en otro host — por eso el SDK
 * enruta ese dominio a esta base y no a la de meteorus.
 */
export const DEFAULT_PARTNER_BASE_URL = 'https://api.partners.meteor.com.co';
const DEFAULT_TIMEOUT_MS = 60_000;
const DEFAULT_MAX_RETRIES = 2;

export interface MetClientOptions {
  /** Base de la API. Default: producción. */
  baseUrl?: string;
  /**
   * Base de la API de Partners (`met.partner.*`). Default: producción de
   * partners. Solo aplica a keys de partner.
   */
  partnerBaseUrl?: string;
  /**
   * Reintentos automáticos ante 429/5xx (backoff exponencial). Default: 2. Los
   * 429 de cupo agotado (`MetRateLimitError.isQuota`) y los que piden esperar más
   * de 60 s no se reintentan: se lanzan de una.
   */
  maxRetries?: number;
  /** Timeout por request en ms. Default: 60s. */
  timeout?: number;
  /** Workspace por defecto para rutas que lo requieren (keys de workspace). */
  workspaceId?: number;
  /** `fetch` inyectable (para tests o entornos sin global fetch). */
  fetch?: typeof fetch;
}

export interface RequestOptions {
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  /** Header `Idempotency-Key`. En POSTs se genera solo si no se pasa. */
  idempotencyKey?: string;
  /** Desactiva la idempotencia automática en un POST puntual. */
  noIdempotency?: boolean;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Timeout de este request en ms. Default: el `timeout` del cliente. */
  timeout?: number;
  /**
   * Reintentos de este request ante 429/5xx/red. Default: el `maxRetries` del cliente.
   * Un POST sin `Idempotency-Key` (`noIdempotency`) solo se reintenta ante un 429.
   */
  maxRetries?: number;
  /**
   * @internal Marca interna de los recursos, no opción pública: el POST sin
   * `Idempotency-Key` se puede repetir sin riesgo (vincular, activar, marcar leído:
   * el segundo intento deja el mismo estado), así que vuelve a reintentarse ante
   * 5xx y error de red como un GET.
   */
  retrySafe?: boolean;
  /** Solo para `stream()`: aborta el stream si no llega ningún dato en N ms. */
  streamIdleTimeout?: number;
}

/** Respuesta binaria (descarga de archivos): bytes + metadata de headers. */
export interface BinaryResponse {
  /** Bytes del archivo. `Uint8Array` (agnóstico de runtime: Node/browser/edge). */
  data: Uint8Array;
  /** `Content-Type` reportado por el server, si vino. */
  contentType: string | null;
  /** Filename del `Content-Disposition`, si vino. */
  filename: string | null;
}

/** Página cruda del wire de un endpoint de lista (§3.9). */
interface ListPage<T> {
  data: T[];
  has_more: boolean;
  /**
   * Cursor opaco de la página siguiente. Lo traen las listas que se piden con
   * `paginate=true`; `/events` y `/runs` no lo mandan y ahí el cursor es el `id`
   * del último elemento.
   */
  next_cursor?: string | null;
}

const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);
/**
 * Tope del `Retry-After` que honramos (evita que el server nos cuelgue). Si el
 * server pide esperar más que esto, no se reintenta: se lanza el error con su
 * `retryAfter` y el caller decide.
 */
const MAX_RETRY_AFTER_SEC = 60;
/** Sentinela para la carrera read()-vs-idle en `stream()`. */
const IDLE = Symbol('idle');

/**
 * Rechaza bases no-HTTPS (anti-downgrade): con `http://` el Bearer `met_*` viaja
 * en claro y un MITM lo captura. Se permite `http` solo a loopback para
 * desarrollo local.
 */
function assertSecureBaseUrl(raw: string): void {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new Error(`MetClient: baseUrl inválida: ${raw}`);
  }
  const isLoopback = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(u.hostname);
  if (u.protocol !== 'https:' && !isLoopback) {
    throw new Error(
      `MetClient: baseUrl debe ser https:// (la API key viaja en el header y no puede ir en claro). Recibe: ${u.protocol}//${u.hostname}`,
    );
  }
}

/**
 * Cliente HTTP del SDK. Autentica con la API key `met_*`, reintenta 429/5xx con
 * backoff, aplica timeout, **des-envuelve** el sobre `{ success, data }` del wire
 * (el usuario recibe el recurso directo) y mapea los errores a clases tipadas.
 * Sin dependencias de runtime — usa el `fetch` global (Node ≥20).
 */
export class MetClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly maxRetries: number;
  private readonly timeout: number;
  /**
   * @internal Si el integrador pasó `timeout` al construir el cliente. Un recurso
   * con espera propia más larga (`runs.create`) la usa solo cuando nadie eligió.
   */
  readonly timeoutExplicito: boolean;
  private readonly fetchImpl: typeof fetch;
  readonly workspaceId?: number;

  constructor(apiKey: string, options: MetClientOptions = {}) {
    if (!apiKey || !apiKey.startsWith('met_')) {
      throw new Error('MetClient: la API key debe empezar con "met_".');
    }
    this.apiKey = apiKey;
    if (options.baseUrl) assertSecureBaseUrl(options.baseUrl);
    if (options.partnerBaseUrl) assertSecureBaseUrl(options.partnerBaseUrl);
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '');
    this.maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
    this.timeout = options.timeout ?? DEFAULT_TIMEOUT_MS;
    this.timeoutExplicito = options.timeout !== undefined;
    this.workspaceId = options.workspaceId;
    const f = options.fetch ?? globalThis.fetch;
    if (!f) throw new Error('MetClient: no hay `fetch` disponible. Usa Node ≥20 o pasa opts.fetch.');
    this.fetchImpl = f;
  }

  /** Headers comunes: auth + workspace + overrides del caller (`opts.headers`). */
  private authHeaders(opts: RequestOptions, accept: string): Record<string, string> {
    return {
      Authorization: `Bearer ${this.apiKey}`,
      Accept: accept,
      'User-Agent': USER_AGENT,
      // En rutas planas (sin `/workspaces/:id`) el backend resuelve el tenant por
      // este header — clave para keys de partner. En rutas con `:id` en el path,
      // el backend usa el path y lo ignora. `opts.headers` puede sobrescribirlo.
      ...(this.workspaceId !== undefined ? { 'X-Workspace-Id': String(this.workspaceId) } : {}),
      ...opts.headers,
    };
  }

  /**
   * Loop de fetch con reintentos (429/5xx + errores de red) y timeout. Devuelve la
   * `Response` cruda; el parseo (JSON des-envuelto o binario) queda al caller.
   */
  private async send(
    method: string,
    url: string,
    headers: Record<string, string>,
    body: BodyInit | undefined,
    opts: RequestOptions,
  ): Promise<Response> {
    const maxRetries = opts.maxRetries ?? this.maxRetries;
    const timeout = opts.timeout ?? this.timeout;
    // Un POST sin `Idempotency-Key` no se puede repetir a ciegas: si el primer
    // intento venció por timeout, se cortó la red o volvió un 5xx, el servidor
    // pudo haberlo ejecutado igual, y repetirlo ejecuta la operación otra vez
    // (rotar un secreto, mandar una prueba, reintentar una entrega). Ese POST
    // solo se reintenta ante un 429, que garantiza que no se procesó. Con la
    // llave, el servidor reconoce el reintento: devuelve la respuesta guardada o
    // un 409 `idempotency_in_progress` mientras el primero sigue corriendo. Los
    // recursos marcan con `retrySafe` los POST sin llave que dejan el mismo
    // estado si se repiten (vincular, activar, marcar leído).
    const reintentable =
      method.toUpperCase() !== 'POST' || opts.retrySafe === true || tieneLlaveDeIdempotencia(headers);
    let attempt = 0;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeout);
      const combined = opts.signal ? anySignal([opts.signal, controller.signal]) : null;
      const signal = combined?.signal ?? controller.signal;

      let res: Response;
      try {
        res = await this.fetchImpl(url, { method, headers, body, signal });
      } catch (err) {
        clearTimeout(timer);
        combined?.cleanup();
        // Lo canceló quien llamó: no es un error de red y no se reintenta.
        if (opts.signal?.aborted) throw opts.signal.reason ?? err;
        // Error de red/timeout → reintentar si quedan intentos y es seguro repetirlo.
        if (reintentable && attempt < maxRetries) {
          await sleep(backoffMs(attempt));
          attempt++;
          continue;
        }
        throw err;
      }
      clearTimeout(timer);
      combined?.cleanup();

      if (RETRYABLE_STATUS.has(res.status) && (reintentable || res.status === 429) && attempt < maxRetries) {
        const waitMs = await retryWaitMs(res, attempt);
        if (waitMs != null) {
          await sleep(waitMs);
          attempt++;
          continue;
        }
      }

      return res;
    }
  }

  /** Ejecuta un request y devuelve el recurso ya des-envuelto (`{ success, data }` → data). */
  async request<T = unknown>(method: string, path: string, opts: RequestOptions = {}): Promise<T> {
    const url = this.buildUrl(path, opts.query);
    const headers = this.authHeaders(opts, 'application/json');

    let body: BodyInit | undefined;
    if (opts.body !== undefined) {
      if (isRawBody(opts.body)) {
        // FormData/Blob/bytes: se envían tal cual. Para FormData el runtime fija el
        // Content-Type con el boundary correcto — no lo tocamos.
        body = opts.body;
      } else {
        body = JSON.stringify(opts.body);
        headers['Content-Type'] = 'application/json';
      }
    }

    // Idempotencia automática en POSTs con efectos (evita duplicar en retries).
    if (method === 'POST' && !opts.noIdempotency) {
      headers['Idempotency-Key'] = opts.idempotencyKey ?? randomKey();
    }

    const res = await this.send(method, url, headers, body, opts);
    return this.parse<T>(res);
  }

  /**
   * Descarga binaria: bytes crudos + metadata de headers (para archivos, p.ej.
   * `met.files.download`). No des-envuelve JSON. Ante error, lanza el `MetError`
   * tipado leyendo el body de error como `request`.
   */
  async requestBinary(method: string, path: string, opts: RequestOptions = {}): Promise<BinaryResponse> {
    const url = this.buildUrl(path, opts.query);
    const headers = this.authHeaders(opts, 'application/octet-stream');
    const res = await this.send(method, url, headers, undefined, opts);
    if (!res.ok) {
      await this.parse(res); // siempre lanza en !ok
      throw new MetError(res.status, { type: 'api_error', code: 'download_failed', message: `HTTP ${res.status}` });
    }
    return {
      data: new Uint8Array(await res.arrayBuffer()),
      contentType: res.headers.get('content-type'),
      filename: parseContentDispositionFilename(res.headers.get('content-disposition')),
    };
  }

  /**
   * Itera todas las páginas de un endpoint de lista transparentemente (cursor
   * opaco `starting_after`). `for await (const item of client.paginate(...))`.
   *
   * El cursor de la página siguiente es el `next_cursor` de la respuesta si
   * viene (las listas que se piden con `paginate=true`), y si no, el `id` del
   * último elemento (`/events`, `/runs`, `/contacts`). Termina con
   * `has_more: false`.
   */
  async *paginate<T>(path: string, opts: RequestOptions = {}): AsyncGenerator<T> {
    let startingAfter: string | number | undefined;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const page = await this.request<ListPage<T>>('GET', path, {
        ...opts,
        query: { ...opts.query, starting_after: startingAfter },
      });
      for (const item of page.data) yield item;
      if (!page.has_more || page.data.length === 0) return;
      const ultimo = page.data[page.data.length - 1] as { id?: string | number } | undefined;
      startingAfter = page.next_cursor ?? ultimo?.id;
      if (startingAfter === undefined || startingAfter === null) return;
    }
  }

  /**
   * Itera una lista que tiene las dos formas (P-0235 · R8): pide la nueva con
   * `paginate=true` y la recorre con `starting_after` = `next_cursor` hasta
   * `has_more: false`. La forma de siempre del endpoint no cambia: esto es solo
   * la manera de pedir **todo**.
   */
  paginateList<T>(path: string, query: RequestOptions['query'] = {}, opts: RequestOptions = {}): AsyncGenerator<T> {
    return this.paginate<T>(path, { ...opts, query: { ...query, paginate: true } });
  }

  /**
   * Itera todas las páginas de un endpoint que pagina por **desplazamiento**
   * (`limit`+`offset`, o `limit`+`page`).
   *
   * ── Por qué hacen falta dos iteradores y no uno ───────────────────────────
   * `paginate()` encadena `starting_after` con el `id` del último elemento, y eso solo
   * funciona donde el endpoint acepta ese cursor. De las 12 operaciones paginadas del
   * contrato, **solo 2 son de cursor**: las otras diez —consumo, ejecuciones de
   * facturación, Mediateca, eventos, entregas de webhook, búsqueda de ítems— paginan
   * por desplazamiento. Sobre ellas `paginate()` pide un parámetro que el endpoint
   * ignora, así que devuelve la primera página una y otra vez: un bucle infinito que
   * *parece* funcionar porque cada request responde 200.
   *
   * ── El corte ─────────────────────────────────────────────────────────────
   * Termina cuando una página vuelve **más corta que `limit`**. No se puede usar
   * `has_more` porque varios de estos endpoints devuelven un array pelado, sin
   * envoltorio. Se acepta `{ data: [...] }` y el array directo, en ese orden.
   *
   * ⚠️ La paginación por desplazamiento **no es estable si el conjunto cambia mientras
   * la recorres**: una fila nueva al principio corre todo y una fila puede salir dos
   * veces o ninguna. Es una limitación del endpoint, no de este método — para un
   * barrido exacto sobre datos que se mueven, el que sirve es el de cursor.
   */
  async *paginateOffset<T>(
    path: string,
    opts: RequestOptions & { limit?: number; modo?: 'offset' | 'page' } = {},
  ): AsyncGenerator<T> {
    const limit = opts.limit ?? 100;
    const modo = opts.modo ?? 'offset';
    let n = modo === 'page' ? 1 : 0;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const res = await this.request<ListPage<T> | T[]>('GET', path, {
        ...opts,
        query: {
          ...opts.query,
          limit,
          ...(modo === 'page' ? { page: n } : { offset: n }),
        },
      });
      const lote = Array.isArray(res) ? res : (res?.data ?? []);
      for (const item of lote) yield item;
      if (lote.length < limit) return;
      n += modo === 'page' ? 1 : limit;
    }
  }

  /**
   * Abre un stream SSE y emite cada evento `{ event, data }` a medida que llega.
   * No reintenta (un stream a medias no es reanudable transparentemente). Si el
   * API responde JSON en vez de SSE (la repetición de una petición idempotente
   * que ya terminó), emite un solo evento `{ event: 'json', data }` ya des-envuelto.
   */
  async *stream(
    method: string,
    path: string,
    opts: RequestOptions = {},
  ): AsyncGenerator<{ event: string; data: unknown }> {
    const url = this.buildUrl(path, opts.query);
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      Accept: 'text/event-stream',
      'User-Agent': USER_AGENT,
      ...(this.workspaceId !== undefined ? { 'X-Workspace-Id': String(this.workspaceId) } : {}),
      ...opts.headers,
    };
    let bodyStr: string | undefined;
    if (opts.body !== undefined) {
      bodyStr = JSON.stringify(opts.body);
      headers['Content-Type'] = 'application/json';
    }

    const idleMs = opts.streamIdleTimeout;
    const res = await this.fetchImpl(url, { method, headers, body: bodyStr, signal: opts.signal });
    if (!res.ok) {
      await this.parse(res); // lanza el MetError tipado
      return;
    }
    // Un reintento con la misma Idempotency-Key de un stream que ya terminó no
    // vuelve a abrir el stream: el API responde el resultado guardado como JSON.
    // Se entrega como un único evento `json` para que quien llama no lo confunda
    // con un stream vacío.
    if ((res.headers.get('content-type') ?? '').includes('application/json')) {
      yield { event: 'json', data: await this.parse<unknown>(res) };
      return;
    }
    if (!res.body) return;

    // Lectura con idle-timeout activo: cada `read()` compite contra un timer, así
    // un proxy que corta el stream sin cerrarlo no deja el iterador colgado para
    // siempre. Sin `streamIdleTimeout` se lee sin límite (comportamiento previo).
    const reader = (res.body as ReadableStream<Uint8Array>).getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    try {
      // eslint-disable-next-line no-constant-condition
      while (true) {
        let result: ReadableStreamReadResult<Uint8Array> | typeof IDLE;
        if (idleMs === undefined) {
          result = await reader.read();
        } else {
          const readP = reader.read();
          readP.catch(() => {}); // si gana el idle, no dejar la lectura como rejection colgada
          let timer: ReturnType<typeof setTimeout>;
          const idle = new Promise<typeof IDLE>((resolve) => {
            timer = setTimeout(() => resolve(IDLE), idleMs);
          });
          try {
            result = await Promise.race([readP, idle]);
          } finally {
            clearTimeout(timer!);
          }
        }
        if (result === IDLE) {
          throw new MetError(408, {
            type: 'api_error',
            code: 'stream_idle_timeout',
            message: `El stream no recibió datos en ${idleMs} ms.`,
          });
        }
        if (result.done) break;
        buffer += decoder.decode(result.value, { stream: true });
        let sep: number;
        while ((sep = buffer.indexOf('\n\n')) !== -1) {
          const frame = buffer.slice(0, sep);
          buffer = buffer.slice(sep + 2);
          const parsed = parseSseFrame(frame);
          if (parsed) yield parsed;
        }
      }
    } finally {
      try {
        await reader.cancel();
      } catch {
        /* stream ya cerrado */
      }
    }
  }

  private async parse<T>(res: Response): Promise<T> {
    const requestId = res.headers.get('x-request-id') ?? undefined;
    const text = await res.text();
    let json: any = undefined;
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        // Respuesta no-JSON.
      }
    }

    if (!res.ok) {
      const retryAfter = parseRetryAfter(res.headers.get('retry-after'));
      const body = json?.error ?? { message: text || `HTTP ${res.status}` };
      throw toMetError(res.status, body, requestId, retryAfter);
    }

    // Des-envuelto del wire: { success, data } → data. Si no viene envuelto
    // (SSE u otros), se devuelve tal cual.
    if (json && typeof json === 'object' && 'success' in json && 'data' in json) {
      return json.data as T;
    }
    return json as T;
  }

  private buildUrl(path: string, query?: RequestOptions['query']): string {
    const url = new URL(this.baseUrl + (path.startsWith('/') ? path : `/${path}`));
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
      }
    }
    return url.toString();
  }

  /** Resuelve el workspace de una ruta (arg explícito o el default del cliente). */
  resolveWorkspace(explicit?: number): number {
    const ws = explicit ?? this.workspaceId;
    if (ws === undefined) {
      throw new MetError(400, {
        type: 'invalid_request_error',
        code: 'workspace_required',
        message: 'Falta el workspaceId: pásalo en el método o en `new Met(key, { workspaceId })`.',
      });
    }
    return ws;
  }
}

// ─────────────────────────── helpers ───────────────────────────

/** Parsea un frame SSE (`event: x\ndata: {...}`). `data` se intenta como JSON. */
function parseSseFrame(frame: string): { event: string; data: unknown } | null {
  let event = 'message';
  const dataLines: string[] = [];
  for (const line of frame.split('\n')) {
    if (line.startsWith(':')) continue; // heartbeat/comment
    if (line.startsWith('event:')) event = line.slice(6).trim();
    else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
  }
  if (dataLines.length === 0) return null;
  const raw = dataLines.join('\n');
  let data: unknown = raw;
  try {
    data = JSON.parse(raw);
  } catch {
    /* data queda como string */
  }
  return { event, data };
}

/** `true` si el body debe enviarse tal cual (multipart/bytes), no serializado a JSON. */
function isRawBody(b: unknown): b is BodyInit {
  return (
    (typeof FormData !== 'undefined' && b instanceof FormData) ||
    (typeof Blob !== 'undefined' && b instanceof Blob) ||
    (typeof ArrayBuffer !== 'undefined' && b instanceof ArrayBuffer) ||
    ArrayBuffer.isView(b) ||
    (typeof URLSearchParams !== 'undefined' && b instanceof URLSearchParams) ||
    (typeof ReadableStream !== 'undefined' && b instanceof ReadableStream)
  );
}

/** Extrae el filename de un header `Content-Disposition` (soporta `filename*=UTF-8''`). */
function parseContentDispositionFilename(cd: string | null): string | null {
  if (!cd) return null;
  const star = /filename\*=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd);
  if (star?.[1]) {
    try {
      return decodeURIComponent(star[1]);
    } catch {
      /* cae al filename simple */
    }
  }
  const simple = /filename="?([^";]+)"?/i.exec(cd);
  return simple?.[1] ?? null;
}

function randomKey(): string {
  // crypto.randomUUID está en Node ≥16.7 y en browsers modernos.
  const c = (globalThis as any).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return `idem_${Date.now()}_${Math.floor(Math.random() * 1e9)}`;
}

function backoffMs(attempt: number): number {
  // 250ms, 500ms, 1s, ... con un jitter chico.
  const base = 250 * 2 ** attempt;
  return base + Math.floor(Math.random() * 100);
}

function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined;
  const n = Number(value);
  if (Number.isFinite(n)) return n;
  // Formato HTTP-date (RFC 7231): segundos que faltan hasta esa fecha.
  const when = Date.parse(value);
  if (Number.isFinite(when)) {
    const secs = Math.ceil((when - Date.now()) / 1000);
    return secs > 0 ? secs : 0;
  }
  return undefined;
}

/**
 * Cuánto esperar antes de reintentar una respuesta con status reintentable, o
 * `null` si no vale la pena reintentarla. Un 429 NO se reintenta cuando:
 *   - su `code` es de cupo agotado (`daily_request_limit_exceeded`,
 *     `quota_exceeded`, `test_run_daily_cap`, `budget_exceeded`): esperar
 *     segundos no lo resuelve y solo gasta tiempo;
 *   - su `Retry-After` pasa de `MAX_RETRY_AFTER_SEC`: antes se esperaba el tope y
 *     se reintentaba igual, y el server volvía a responder 429.
 * El body se lee de un `clone()`, así `parse()` lo sigue pudiendo leer.
 */
async function retryWaitMs(res: Response, attempt: number): Promise<number | null> {
  const retryAfter = parseRetryAfter(res.headers.get('retry-after'));
  if (res.status === 429) {
    if (isQuotaErrorCode(await errorCodeOf(res))) return null;
    if (retryAfter != null && retryAfter > MAX_RETRY_AFTER_SEC) return null;
  }
  return retryAfter != null ? Math.min(retryAfter, MAX_RETRY_AFTER_SEC) * 1000 : backoffMs(attempt);
}

/** Si el request lleva `Idempotency-Key` (sin importar mayúsculas, puede venir en `opts.headers`). */
function tieneLlaveDeIdempotencia(headers: Record<string, string>): boolean {
  return Object.keys(headers).some((k) => k.toLowerCase() === 'idempotency-key' && Boolean(headers[k]));
}

/** `error.code` del body de una respuesta de error, sin consumirla. `undefined` si no se puede leer. */
async function errorCodeOf(res: Response): Promise<string | undefined> {
  if (typeof res.clone !== 'function') return undefined;
  try {
    const json: any = JSON.parse(await res.clone().text());
    const code = json?.error?.code;
    return typeof code === 'string' ? code : undefined;
  } catch {
    return undefined;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Combina varias señales de abort en una (para timeout + señal del usuario).
 * `cleanup()` quita los listeners: sin eso, cada request de una espera larga deja
 * uno colgado en la señal del usuario hasta el MaxListenersExceededWarning. No se
 * usa `AbortSignal.any` porque llegó en Node 20.3 y el SDK promete Node ≥20.
 */
function anySignal(signals: AbortSignal[]): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  const escuchadas: AbortSignal[] = [];
  for (const s of signals) {
    if (s.aborted) {
      controller.abort();
      break;
    }
    s.addEventListener('abort', onAbort, { once: true });
    escuchadas.push(s);
  }
  return {
    signal: controller.signal,
    cleanup: () => {
      for (const s of escuchadas) s.removeEventListener('abort', onAbort);
    },
  };
}
