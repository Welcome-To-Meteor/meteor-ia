/**
 * Conexión de WhatsApp incrustable, del lado del navegador (P-0408 · H1).
 *
 * `met.workspaces.whatsappConnectSession()` corre en tu backend (la key es
 * secreta) y devuelve un `connect_url` de un solo uso. Este ayudante corre en tu
 * página: abre ese enlace en una ventana emergente y resuelve con lo que la
 * página de Meteor avisa por `postMessage` (`type: 'meteor.whatsapp.connect'`).
 *
 * Solo acepta el mensaje si viene del origen de Meteor (el del `connect_url`, o
 * `meteorOrigin` si lo fijas), de la ventana que abrió y con el `session_id` de
 * la sesión. Cualquier otro mensaje se ignora en silencio.
 *
 * No importa nada del cliente HTTP: es un subpath aparte (`@meteor.ia/sdk/browser`)
 * para que el bundle del navegador no arrastre el SDK de servidor, y para que
 * importar el SDK desde Node no toque `window`.
 */

/** El `type` del mensaje que manda la página de conexión de Meteor. */
export const WHATSAPP_CONNECT_MESSAGE_TYPE = 'meteor.whatsapp.connect';

/**
 * El `type` de los avisos que NO son el resultado. Hoy solo `status: 'cancelled'`:
 * el comercio cerró la ventana de Meta sin terminar y puede reintentar ahí mismo.
 * Va con otro `type` para que quien solo espera el resultado no lo confunda con un fallo.
 */
export const WHATSAPP_CONNECT_PROGRESS_MESSAGE_TYPE = 'meteor.whatsapp.connect.progress';

/** Tope por defecto para esperar el resultado: los mismos 15 minutos que dura la sesión abierta. */
export const DEFAULT_WHATSAPP_CONNECT_TIMEOUT_MS = 15 * 60_000;

const INTERVALO_DE_CIERRE_MS = 500;
const VENTANA_ANCHO = 520;
const VENTANA_ALTO = 720;

/** Lo mínimo de la sesión que necesita el ayudante: lo que devuelve `whatsappConnectSession()`. */
export interface WhatsappConnectSessionLike {
  session_id: string;
  connect_url: string;
  /** Si falta, se asume `coexistence`, que es el valor por defecto de la sesión. */
  connection_type?: 'coexistence' | 'dedicated';
  /** Si ya pasó, no se abre la ventana: se rechaza con `session_expired`. */
  expires_at?: string;
}

/** Lo que resuelve `connectWhatsapp()` cuando el comercio terminó de conectar. */
export interface WhatsappConnectResult {
  status: 'completed';
  session_id: string;
  /** La línea de WhatsApp que quedó conectada; `null` si Meta no devolvió el id: confírmalo por webhook o estado de la línea. */
  line_id: string | null;
  phone_number: string | null;
  connection_type: 'coexistence' | 'dedicated';
}

/** Por qué no terminó la conexión. Estable: decide por `code`, no por el texto. */
export type WhatsappConnectErrorCode =
  /** El navegador no dejó abrir la ventana emergente. */
  | 'popup_blocked'
  /** El comercio cerró la ventana antes de terminar. */
  | 'popup_closed'
  /** La sesión venció (24 h sin abrir, 15 min desde que se abrió). */
  | 'session_expired'
  /** La sesión ya se usó para conectar. */
  | 'session_used'
  /** No llegó resultado dentro de `timeoutMs`. */
  | 'timeout'
  /** Meteor avisó que la conexión falló; el detalle viene en `errorCode`. */
  | 'connection_failed'
  /** La sesión que le pasaste no sirve (sin `connect_url`, otro origen, no https). */
  | 'invalid_session'
  /** Se llamó fuera de un navegador (por ejemplo, en Node). */
  | 'not_in_browser';

/** El error de `connectWhatsapp()`. `code` es estable; `message` está en español y se puede mostrar. */
export class MetWhatsappConnectError extends Error {
  readonly code: WhatsappConnectErrorCode;
  /** La sesión a la que pertenece, si se conoce. */
  readonly sessionId: string | null;
  /** El `error_code` que mandó la página de Meteor (solo en `connection_failed`, `session_expired`, `session_used`). */
  readonly errorCode: string | null;

  constructor(code: WhatsappConnectErrorCode, message: string, sessionId: string | null = null, errorCode: string | null = null) {
    super(message);
    this.name = 'MetWhatsappConnectError';
    this.code = code;
    this.sessionId = sessionId;
    this.errorCode = errorCode;
  }
}

/** Lo que usa el ayudante de la ventana emergente. Un `Window` real lo cumple. */
export interface WhatsappConnectPopup {
  readonly closed: boolean;
  close(): void;
  location: { href: string };
}

/** Lo que usa el ayudante de tu ventana. Por defecto, `window`; se inyecta en pruebas. */
export interface WhatsappConnectHost {
  open(url: string, target: string, features: string): WhatsappConnectPopup | null;
  addEventListener(type: 'message', listener: (event: MessageEvent) => void): void;
  removeEventListener(type: 'message', listener: (event: MessageEvent) => void): void;
}

export interface ConnectWhatsappOptions {
  /** Cuánto esperar el resultado, en ms. Default: 15 min. Al vencer se cierra la ventana y se rechaza con `timeout`. */
  timeoutMs?: number;
  /**
   * El origen del que se acepta el resultado. Default: el del `connect_url`
   * (`https://met.meteor.com.co` en producción). Si lo fijas y el `connect_url`
   * es de otro origen, se rechaza con `invalid_session` sin abrir nada.
   */
  meteorOrigin?: string;
  /** La ventana desde la que se abre. Default: `window`. */
  window?: WhatsappConnectHost;
  /**
   * El comercio cerró la ventana de Meta sin terminar. **No es un resultado**: la
   * ventana de conexión sigue abierta, la sesión no se gastó y puede reintentar
   * ahí mismo, así que la promesa sigue pendiente. Úsalo para cambiar tu
   * «Esperando…» por algo como «Cancelaste en Meta: vuelve a la ventana para
   * intentarlo de nuevo». Puede llamarse más de una vez.
   */
  onCancelled?: (aviso: { session_id: string }) => void;
}

type SesionDeEntrada =
  | WhatsappConnectSessionLike
  | Promise<WhatsappConnectSessionLike>
  | (() => Promise<WhatsappConnectSessionLike>);

const PIDE_OTRA = 'Crea una sesión nueva con whatsappConnectSession() en tu backend.';

function falla(code: WhatsappConnectErrorCode, message: string, sessionId: string | null = null, errorCode: string | null = null) {
  return new MetWhatsappConnectError(code, message, sessionId, errorCode);
}

function esLocal(host: string): boolean {
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

/** El origen del que se aceptará el resultado, o un error si la sesión no sirve. */
function origenEsperado(sesion: WhatsappConnectSessionLike, meteorOrigin?: string): string | MetWhatsappConnectError {
  const id = typeof sesion?.session_id === 'string' && sesion.session_id ? sesion.session_id : null;
  if (!id || typeof sesion.connect_url !== 'string' || !sesion.connect_url) {
    return falla('invalid_session', 'La sesión no trae session_id ni connect_url. Pásale a connectWhatsapp() lo que devolvió whatsappConnectSession().', id);
  }
  let url: URL;
  try {
    url = new URL(sesion.connect_url);
  } catch {
    return falla('invalid_session', 'El connect_url de la sesión no es una URL válida.', id);
  }
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && esLocal(url.hostname))) {
    return falla('invalid_session', 'El connect_url tiene que ser https.', id);
  }
  if (meteorOrigin && url.origin !== meteorOrigin) {
    return falla('invalid_session', `El connect_url es de ${url.origin} y esperabas ${meteorOrigin}. Revisa que la sesión venga del ambiente correcto de Meteor.`, id);
  }
  if (sesion.connection_type && sesion.connection_type !== 'coexistence' && sesion.connection_type !== 'dedicated') {
    return falla('invalid_session', 'connection_type tiene que ser coexistence o dedicated.', id);
  }
  if (sesion.expires_at && Date.parse(sesion.expires_at) <= Date.now()) {
    return falla('session_expired', `Esta sesión venció el ${sesion.expires_at}. ${PIDE_OTRA}`, id);
  }
  return url.origin;
}

function errorDelPuente(sessionId: string, errorCode: string | null): MetWhatsappConnectError {
  if (errorCode === 'connect_session_expired') {
    return falla('session_expired', `La sesión venció mientras el comercio conectaba: dura 15 minutos desde que se abre. ${PIDE_OTRA}`, sessionId, errorCode);
  }
  if (errorCode === 'connect_session_used') {
    return falla('session_used', `Esta sesión ya se usó para conectar. ${PIDE_OTRA}`, sessionId, errorCode);
  }
  const detalle = errorCode ? ` (${errorCode})` : '';
  return falla(
    'connection_failed',
    `La conexión de WhatsApp no se completó${detalle}. El comercio ya vio el motivo en la ventana; puedes ofrecerle intentarlo de nuevo con una sesión nueva.`,
    sessionId,
    errorCode,
  );
}

function caracteristicasDeLaVentana(): string {
  return `popup=yes,width=${VENTANA_ANCHO},height=${VENTANA_ALTO}`;
}

/**
 * Abre la ventana de conexión de WhatsApp y resuelve cuando el comercio terminó.
 *
 * Llámalo **dentro del clic** del usuario: el navegador bloquea una ventana
 * emergente que se abre después de un `await`. Si la sesión todavía la estás
 * pidiendo a tu backend, pasa la promesa (o una función que la devuelva): la
 * ventana se abre en blanco en el clic y navega al `connect_url` cuando llega.
 *
 * ```ts
 * import { connectWhatsapp } from '@meteor.ia/sdk/browser';
 *
 * boton.onclick = async () => {
 *   const resultado = await connectWhatsapp(() => fetch('/api/whatsapp/sesion').then((r) => r.json()));
 *   console.log(resultado.line_id, resultado.phone_number);
 * };
 * ```
 *
 * El resultado del navegador es un aviso, no la verdad: confírmalo en tu
 * backend (estado de la línea o el webhook) antes de dar la línea por conectada.
 *
 * @throws {MetWhatsappConnectError} con `code` `popup_blocked`, `popup_closed`,
 *   `session_expired`, `session_used`, `timeout`, `connection_failed`,
 *   `invalid_session` o `not_in_browser`.
 */
export function connectWhatsapp(session: SesionDeEntrada, options: ConnectWhatsappOptions = {}): Promise<WhatsappConnectResult> {
  const host: WhatsappConnectHost | undefined = options.window ?? (typeof window !== 'undefined' ? window : undefined);
  if (!host) {
    return Promise.reject(
      falla('not_in_browser', 'connectWhatsapp() corre en el navegador. En tu servidor crea la sesión con met.workspaces.whatsappConnectSession() y pásale el resultado a tu página.'),
    );
  }
  const timeoutMs = options.timeoutMs ?? DEFAULT_WHATSAPP_CONNECT_TIMEOUT_MS;

  const inmediata = typeof session === 'object' && session !== null && !('then' in session);
  let popup: WhatsappConnectPopup | null;
  let sesionLista: Promise<WhatsappConnectSessionLike>;

  if (inmediata) {
    const sesion = session as WhatsappConnectSessionLike;
    const origen = origenEsperado(sesion, options.meteorOrigin);
    if (origen instanceof MetWhatsappConnectError) return Promise.reject(origen);
    popup = host.open(sesion.connect_url, '_blank', caracteristicasDeLaVentana());
    sesionLista = Promise.resolve(sesion);
  } else {
    // La ventana se abre YA, en el mismo clic, y navega cuando llegue la sesión.
    popup = host.open('about:blank', '_blank', caracteristicasDeLaVentana());
    try {
      sesionLista = Promise.resolve(typeof session === 'function' ? session() : session);
    } catch (e) {
      sesionLista = Promise.reject(e);
    }
  }

  if (!popup) {
    sesionLista.catch(() => undefined);
    return Promise.reject(
      falla(
        'popup_blocked',
        'El navegador bloqueó la ventana de conexión de WhatsApp. Llama a connectWhatsapp() directamente en el clic del usuario, sin un await antes, o pídele que permita ventanas emergentes para tu sitio.',
        inmediata ? (session as WhatsappConnectSessionLike).session_id : null,
      ),
    );
  }
  const ventana = popup;

  return sesionLista.then(
    (sesion) => {
      const origen = origenEsperado(sesion, options.meteorOrigin);
      if (origen instanceof MetWhatsappConnectError) {
        cerrar(ventana);
        throw origen;
      }
      if (!inmediata) ventana.location.href = sesion.connect_url;
      return esperarResultado(host, ventana, sesion, origen, timeoutMs, options.onCancelled);
    },
    (error: unknown) => {
      // Tu backend no entregó la sesión: se cierra la ventana en blanco y se propaga tu error tal cual.
      cerrar(ventana);
      throw error;
    },
  );
}

function cerrar(ventana: WhatsappConnectPopup) {
  try {
    if (!ventana.closed) ventana.close();
  } catch {
    /* una ventana de otro origen puede negarse; no cambia el resultado */
  }
}

function esperarResultado(
  host: WhatsappConnectHost,
  ventana: WhatsappConnectPopup,
  sesion: WhatsappConnectSessionLike,
  origen: string,
  timeoutMs: number,
  onCancelled?: ConnectWhatsappOptions['onCancelled'],
): Promise<WhatsappConnectResult> {
  const sessionId = sesion.session_id;
  const connectionType = sesion.connection_type ?? 'coexistence';

  return new Promise<WhatsappConnectResult>((resolve, reject) => {
    let terminado = false;

    const terminar = (fn: () => void) => {
      if (terminado) return;
      terminado = true;
      host.removeEventListener('message', alMensaje);
      clearInterval(vigiaDeCierre);
      clearTimeout(tope);
      fn();
    };

    function alMensaje(event: MessageEvent) {
      if (event.origin !== origen) return;
      if (event.source !== (ventana as unknown)) return;
      const datos = event.data as Record<string, unknown> | null;
      if (!datos || typeof datos !== 'object') return;
      if (datos.session_id !== sessionId) return;
      if (datos.type === WHATSAPP_CONNECT_PROGRESS_MESSAGE_TYPE) {
        // No termina nada: se sigue escuchando. Un estado que este SDK no conoce se ignora.
        if (datos.status === 'cancelled' && onCancelled) {
          try {
            onCancelled({ session_id: sessionId });
          } catch {
            /* un error en tu callback no puede cortar la espera del resultado */
          }
        }
        return;
      }
      if (datos.type !== WHATSAPP_CONNECT_MESSAGE_TYPE) return;

      if (datos.status === 'completed') {
        terminar(() =>
          resolve({
            status: 'completed',
            session_id: sessionId,
            line_id: typeof datos.line_id === 'string' && datos.line_id ? datos.line_id : null,
            phone_number: typeof datos.phone_number === 'string' ? datos.phone_number : null,
            connection_type: connectionType,
          }),
        );
        return;
      }
      // En `failed` la ventana se queda abierta: ahí el comercio lee qué pasó.
      const errorCode = typeof datos.error_code === 'string' ? datos.error_code : null;
      terminar(() => reject(errorDelPuente(sessionId, errorCode)));
    }

    host.addEventListener('message', alMensaje);

    const vigiaDeCierre = setInterval(() => {
      if (!ventana.closed) return;
      terminar(() =>
        reject(
          falla(
            'popup_closed',
            'Se cerró la ventana de conexión antes de terminar. Puedes volver a abrirla; si pasaron más de 15 minutos desde que se abrió, crea una sesión nueva.',
            sessionId,
          ),
        ),
      );
    }, INTERVALO_DE_CIERRE_MS);

    const tope = setTimeout(() => {
      terminar(() => {
        cerrar(ventana);
        const minutos = Math.round((timeoutMs / 60_000) * 10) / 10;
        reject(
          falla(
            'timeout',
            `No llegó el resultado de la conexión en ${minutos} min. Revisa en tu backend si la línea quedó conectada antes de pedir otra sesión.`,
            sessionId,
          ),
        );
      });
    }, timeoutMs);
  });
}
