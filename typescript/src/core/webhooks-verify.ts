import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Verificación de la firma HMAC de eventos salientes de Meteor (§3.11) — espejo
 * exacto del firmante del backend. Esquema estilo Stripe:
 *
 *   X-Met-Signature: t=<unix_ts>,v1=<hex(hmac_sha256(secret, `${t}.${payload}`))>
 *
 * El timestamp va DENTRO del MAC → un payload viejo no se puede replayear con un
 * `t` nuevo. Nadie debería escribir esto a mano — de ahí `met.webhooks.constructEvent`.
 *
 * ── Varias firmas: la ventana de rotación ────────────────────────────────────
 * Cuando rotas el secreto, el anterior sigue siendo válido un rato y durante ese
 * lapso la cabecera trae DOS `v1` —el vigente y el anterior—, igual que Stripe:
 *
 *   X-Met-Signature: t=<ts>,v1=<con el vigente>,v1=<con el anterior>
 *
 * Por eso se prueban TODAS: verifica el que ya guardó el secreto nuevo y también
 * el que todavía tiene el viejo, y no se pierde una sola entrega mientras dura
 * el cambio. Una versión que solo mirara una de las dos rompería justo a quien
 * hizo lo correcto: rotar y actualizar su servidor enseguida.
 *
 * Node-only (usa `node:crypto`): los handlers de webhooks corren en el servidor.
 */

/** Error de verificación de firma — el handler debe responder 400 y NO procesar. */
export class MetSignatureVerificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MetSignatureVerificationError';
  }
}

function parseHeader(header: string): { t: number; v1s: string[] } | null {
  const parts = header.split(',').map((p) => p.trim());
  let t: number | null = null;
  const v1s: string[] = [];
  for (const p of parts) {
    const [k, v] = p.split('=');
    if (k === 't') t = Number(v);
    else if (k === 'v1' && v) v1s.push(v);
  }
  if (t == null || !Number.isFinite(t) || v1s.length === 0) return null;
  return { t, v1s };
}

/** Verifica la firma. `toleranceSec` acota el replay (default 5 min). */
export function verifyWebhookSignature(
  payload: string,
  header: string,
  secret: string,
  toleranceSec = 300,
): boolean {
  const parsed = parseHeader(header);
  if (!parsed) return false;
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - parsed.t) > toleranceSec) return false;

  const expected = createHmac('sha256', secret).update(`${parsed.t}.${payload}`).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  // Se recorren TODAS las candidatas sin cortar en la primera que coincide: el
  // early-return volvería a filtrar por tiempo cuál de las firmas era la buena,
  // que es justo lo que `timingSafeEqual` está evitando.
  let ok = false;
  for (const candidata of parsed.v1s) {
    const b = Buffer.from(candidata, 'utf8');
    if (a.length !== b.length) continue;
    if (timingSafeEqual(a, b)) ok = true;
  }
  return ok;
}

/**
 * Verifica y parsea un evento entrante. Lanza `MetSignatureVerificationError` si
 * la firma no verifica (el handler debe responder 400 sin procesar). Devuelve el
 * evento tipado si es válido.
 */
export function constructEvent<T = MetWebhookEvent>(
  payload: string | Buffer,
  header: string,
  secret: string,
  opts: { toleranceSec?: number } = {},
): T {
  const raw = typeof payload === 'string' ? payload : payload.toString('utf8');
  if (!header) throw new MetSignatureVerificationError('Falta el header X-Met-Signature.');
  if (!verifyWebhookSignature(raw, header, secret, opts.toleranceSec ?? 300)) {
    throw new MetSignatureVerificationError('Firma de webhook inválida o expirada.');
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new MetSignatureVerificationError('El payload no es JSON válido.');
  }
}

/** Evento saliente de Meteor (§3.11). */
export interface MetWebhookEvent {
  id: string;
  object: 'event';
  type: string;
  created: number;
  livemode: boolean;
  data: Record<string, unknown>;
}
