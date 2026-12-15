/**
 * Errores del SDK — mapean 1:1 la taxonomía cerrada del contrato (§3.9). El
 * `type` del cuerpo del error decide la clase; los `code` crecen con el tiempo
 * pero los `type` (y por ende las clases) no.
 */

export type MetErrorType =
  | 'authentication_error'
  | 'invalid_request_error'
  | 'rate_limit_error'
  | 'agent_error'
  | 'api_error';

export interface MetErrorBody {
  type?: MetErrorType | string;
  code?: string;
  message?: string;
  param?: string;
  /** Solo en `energy_depleted` (402): la página del panel donde se recarga Energía. */
  recharge_url?: string;
  request_id?: string;
}

/** Base de todos los errores de la API. Nunca se instancia directamente. */
export class MetError extends Error {
  readonly type: string;
  readonly code: string;
  readonly status: number;
  readonly param?: string;
  readonly requestId?: string;
  /** Solo en `energy_depleted` (402): dónde se recarga Energía (Facturación del panel). */
  readonly rechargeUrl?: string;

  constructor(status: number, body: MetErrorBody, requestId?: string) {
    super(body.message || `Meteor API error (${status})`);
    this.name = new.target.name;
    this.status = status;
    this.type = body.type || 'api_error';
    this.code = body.code || 'unknown';
    this.param = body.param;
    this.requestId = body.request_id || requestId;
    if (body.recharge_url) this.rechargeUrl = body.recharge_url;
  }
}

/** 401 — key inválida/revocada/expirada o killswitch. */
export class MetAuthError extends MetError {}

/**
 * 400/402/403/404/409 — request inválido, scope faltante, no encontrado, etc.
 *
 * Dos `code` que conviene distinguir: `workspace_blocked` (403) es la cuenta
 * cortada y falla toda la API; `energy_depleted` (402) es el workspace sin
 * Energía y solo lo devuelven las operaciones que la consumen (runs, imágenes,
 * análisis de contactos) — lo demás sigue respondiendo. Ninguno se reintenta solo.
 * El de Energía trae en `rechargeUrl` la página donde se recarga.
 */
export class MetInvalidRequestError extends MetError {}

/**
 * Códigos de 429 que son un **cupo agotado**, no un pico de tráfico: el tope
 * diario de peticiones del workspace, la cuota mensual de la key, el tope diario
 * de runs de prueba y el presupuesto de Energía de la key. Reintentar en segundos
 * no los resuelve (el `Retry-After` puede ser de horas), así que el cliente no
 * los reintenta: lanza el error de una. `rate_limited` (por minuto) sí se reintenta.
 */
export const QUOTA_ERROR_CODES: readonly string[] = Object.freeze([
  'daily_request_limit_exceeded',
  'quota_exceeded',
  'test_run_daily_cap',
  'budget_exceeded',
]);

/** `true` si el `code` de un 429 es de cupo agotado (ver `QUOTA_ERROR_CODES`). */
export function isQuotaErrorCode(code: string | undefined | null): boolean {
  return !!code && QUOTA_ERROR_CODES.includes(code);
}

/**
 * 429 — límite por minuto (`rate_limited`) o cupo agotado (`isQuota`). Trae
 * `retryAfter` en segundos si el server lo indicó.
 */
export class MetRateLimitError extends MetError {
  readonly retryAfter?: number;
  /** `true` si es un cupo agotado (tope diario, cuota mensual, runs de prueba, presupuesto): no se resuelve reintentando. */
  readonly isQuota: boolean;
  constructor(status: number, body: MetErrorBody, requestId?: string, retryAfter?: number) {
    super(status, body, requestId);
    this.retryAfter = retryAfter;
    this.isQuota = isQuotaErrorCode(this.code);
  }
}

/** El Met falló durante un Run (§3.9 `agent_error`). */
export class MetAgentError extends MetError {}

/** 5xx u otros errores del servidor. */
export class MetApiError extends MetError {}

/** Construye la subclase correcta a partir del cuerpo tipado del error. */
export function toMetError(
  status: number,
  body: MetErrorBody,
  requestId?: string,
  retryAfter?: number,
): MetError {
  switch (body.type) {
    case 'authentication_error':
      return new MetAuthError(status, body, requestId);
    case 'invalid_request_error':
      return new MetInvalidRequestError(status, body, requestId);
    case 'rate_limit_error':
      return new MetRateLimitError(status, body, requestId, retryAfter);
    case 'agent_error':
      return new MetAgentError(status, body, requestId);
    default:
      return new MetApiError(status, body, requestId);
  }
}
