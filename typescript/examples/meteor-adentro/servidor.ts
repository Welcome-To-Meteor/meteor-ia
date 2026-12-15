/**
 * Meteor adentro — app de referencia para Tech Partners.
 *
 * Hace los cuatro pasos de la guía «Meteor adentro» con el SDK:
 *   1. crea la cuenta del comercio            POST /api/cuentas
 *   2. le da la sesión para conectar WhatsApp POST /api/cuentas/:id/whatsapp
 *   3. recibe y verifica el webhook           POST /met/eventos
 *   4. abre su bandeja incrustada             POST /api/cuentas/:id/bandeja
 *
 *   MET_PARTNER_KEY=… MET_WEBHOOK_SECRET=… APP_ORIGIN=https://… npx tsx servidor.ts
 *
 * Las variables están en el README. Ninguna credencial vive en el código.
 *
 * Es una referencia, no un producto: guarda todo en memoria y sus rutas /api solo
 * se protegen con DEMO_TOKEN, si lo defines. En tu plataforma, esas rutas van
 * detrás de tu propio login y el estado va a tu base de datos.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import Met, { constructEvent, MetSignatureVerificationError, type MetWebhookEvent } from '@meteor.ia/sdk';

function requerida(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor) {
    console.error(`Falta la variable de entorno ${nombre}. Mira el README.`);
    process.exit(1);
  }
  return valor;
}

const MET_PARTNER_KEY = requerida('MET_PARTNER_KEY');
const MET_WEBHOOK_SECRET = requerida('MET_WEBHOOK_SECRET');
// El origen https público de esta app (tu dominio o un túnel). Tiene que estar
// en los orígenes permitidos de tu partner: es el `return_origin` de la conexión
// y el `parent_origin` de la bandeja.
const APP_ORIGIN = new URL(requerida('APP_ORIGIN')).origin;
const PORT = Number(process.env.PORT ?? 8787);
// Opcional: si lo defines, las rutas /api/* lo exigen como `Authorization: Bearer …`.
// La página lo toma del fragmento de la URL (#token=…), que no viaja al servidor.
const DEMO_TOKEN = process.env.DEMO_TOKEN || null;
const TOPE_DEL_CUERPO = 256 * 1024; // bytes; un evento o un formulario caben de sobra
const TOPE_DE_EVENTOS_VISTOS = 1_000;

const met = new Met(MET_PARTNER_KEY, process.env.MET_API_BASE ? { baseUrl: process.env.MET_API_BASE } : {});

// ── Estado en memoria (en tu plataforma: tu base de datos) ──────────────────
interface Comercio {
  workspace_id: number;
  business_name: string;
  connect_session_id?: string;
  line_id?: string | null;
  phone_number?: string | null;
  line_error?: string;
}
const comercios = new Map<number, Comercio>();
const eventosVistos = new Set<string>(); // un reintento de entrega trae el mismo `id`

function recordarEvento(id: string) {
  eventosVistos.add(id);
  // Un Set conserva el orden de entrada: se olvidan los más viejos.
  if (eventosVistos.size > TOPE_DE_EVENTOS_VISTOS) eventosVistos.delete(eventosVistos.values().next().value!);
}

// ── Rutas ────────────────────────────────────────────────────────────────────

/** Paso 1. Crea la cuenta del comercio. Nace atribuida a ti y sin energía. */
async function crearCuenta(cuerpo: Record<string, string>) {
  const cuenta = await met.workspaces.create(
    {
      business_name: cuerpo.business_name,
      owner_email: cuerpo.owner_email,
      owner_name: cuerpo.owner_name,
      owner_phone: cuerpo.owner_phone,
      country: cuerpo.country || 'CO',
    },
    // Con el correo del dueño como clave, un reintento devuelve la misma cuenta.
    // En tu plataforma, usa el id de tu comercio.
    { idempotencyKey: `alta-${cuerpo.owner_email}` },
  );
  comercios.set(cuenta.id, { workspace_id: cuenta.id, business_name: cuerpo.business_name });
  return { workspace_id: cuenta.id };
}

/**
 * Paso 2. La sesión de conexión. La pide la página con `connectWhatsapp()`: el
 * `connect_url` sirve una vez, así que no se guarda ni se escribe en logs.
 */
async function sesionDeWhatsapp(workspaceId: number) {
  const comercio = comercios.get(workspaceId);
  if (!comercio) return null;
  const sesion = await met.workspaces.whatsappConnectSession(workspaceId, { return_origin: APP_ORIGIN });
  comercio.connect_session_id = sesion.session_id;
  return { session_id: sesion.session_id, connect_url: sesion.connect_url };
}

/** Paso 3. El webhook: primero la firma, después el evento. */
async function recibirEvento(req: IncomingMessage, res: ServerResponse) {
  const crudo = await leerCrudo(req); // la firma se calcula sobre el cuerpo tal cual llegó
  let evento: MetWebhookEvent;
  try {
    evento = constructEvent(crudo, String(req.headers['x-met-signature'] ?? ''), MET_WEBHOOK_SECRET);
  } catch (e) {
    if (e instanceof MetSignatureVerificationError) return responder(res, 400, { error: 'firma_invalida' });
    throw e;
  }
  if (eventosVistos.has(evento.id)) return responder(res, 200, { ok: true });
  recordarEvento(evento.id);

  if (evento.type === 'channel.line.connected' || evento.type === 'channel.line.failed') {
    const d = evento.data as {
      workspace_id: number;
      connect_session_id: string;
      line_id: string | null;
      phone_number: string | null;
      error_code?: string;
    };
    const comercio = comercios.get(d.workspace_id);
    // `connect_session_id` es el `session_id` del paso 2: así sabes qué intento terminó.
    if (comercio && comercio.connect_session_id === d.connect_session_id) {
      if (evento.type === 'channel.line.connected') {
        comercio.line_id = d.line_id;
        comercio.phone_number = d.phone_number;
        delete comercio.line_error;
      } else {
        comercio.line_error = d.error_code;
      }
    }
  }
  responder(res, 200, { ok: true });
}

/** Paso 4. La sesión de bandeja: se pide cada vez que se va a mostrar. */
async function sesionDeBandeja(workspaceId: number, cuerpo: Record<string, string>) {
  const comercio = comercios.get(workspaceId);
  if (!comercio) return null;
  const bandeja = await met.workspaces.inboxSession(workspaceId, {
    parent_origin: APP_ORIGIN,
    ...(comercio.line_id ? { line_id: comercio.line_id } : {}),
    language: cuerpo.language === 'en' ? 'en' : 'es',
    theme: cuerpo.theme === 'dark' || cuerpo.theme === 'light' ? cuerpo.theme : 'system',
    ...(/^#[0-9a-fA-F]{6}$/.test(cuerpo.brand_color ?? '') ? { brand_color: cuerpo.brand_color } : {}),
    ...(cuerpo.hide_search === 'true' ? { hide: ['search' as const] } : {}),
    operator: { external_id: 'operador-demo', name: 'Operador de la demo' },
  });
  return { session_id: bandeja.session_id, inbox_url: bandeja.inbox_url };
}

// ── Servidor ─────────────────────────────────────────────────────────────────

const PUBLICO = join(dirname(fileURLToPath(import.meta.url)), 'public');
// `@meteor.ia/sdk/browser` se sirve tal cual sale del paquete: no hace falta bundler.
const SDK_NAVEGADOR = dirname(createRequire(import.meta.url).resolve('@meteor.ia/sdk/browser'));

const servidor = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const ruta = url.pathname;
  try {
    if (req.method === 'POST' && ruta === '/met/eventos') return await recibirEvento(req, res);

    if (ruta.startsWith('/api/') && !autorizado(req)) return responder(res, 401, { error: 'no_autorizado' });

    if (req.method === 'POST' && ruta === '/api/cuentas') {
      return responder(res, 201, await crearCuenta(await leerJson(req)));
    }

    const conCuenta = ruta.match(/^\/api\/cuentas\/(\d+)(\/whatsapp|\/bandeja|\/bandeja\/([0-9a-f-]+)\/revocar)?$/);
    if (conCuenta) {
      const id = Number(conCuenta[1]);
      const [, , accion, sesionId] = conCuenta;
      let r: unknown = null;
      if (req.method === 'GET' && !accion) r = comercios.get(id) ?? null;
      else if (req.method === 'POST' && accion === '/whatsapp') r = await sesionDeWhatsapp(id);
      else if (req.method === 'POST' && accion === '/bandeja') r = await sesionDeBandeja(id, await leerJson(req));
      else if (req.method === 'POST' && sesionId) r = await met.workspaces.revokeInboxSession(id, sesionId);
      return r ? responder(res, 200, r) : responder(res, 404, { error: 'no_encontrado' });
    }

    if (req.method === 'GET') return await servirArchivo(res, ruta);
    responder(res, 404, { error: 'no_encontrado' });
  } catch (e) {
    // El SDK lanza errores con `code` estable y `message` en español.
    const err = e as { status?: number; code?: string; message?: string };
    console.error('Falló:', err.code ?? 'error', '-', err.message);
    responder(res, err.status && err.status >= 400 && err.status < 500 ? err.status : 502, {
      error: err.code ?? 'error',
      message: err.message,
    });
  }
});

servidor.listen(PORT, () => {
  console.log(`Meteor adentro escuchando en :${PORT}. Ábrelo desde ${APP_ORIGIN}`);
});

// ── Utilidades ───────────────────────────────────────────────────────────────

const TIPOS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

async function servirArchivo(res: ServerResponse, ruta: string) {
  const [base, relativa] = ruta.startsWith('/sdk/')
    ? [SDK_NAVEGADOR, ruta.slice('/sdk/'.length)]
    : [PUBLICO, ruta === '/' ? 'index.html' : ruta.slice(1)];
  const archivo = normalize(join(base, relativa));
  if (!archivo.startsWith(base + sep)) return responder(res, 404, { error: 'no_encontrado' });
  try {
    const contenido = await readFile(archivo);
    const extension = archivo.slice(archivo.lastIndexOf('.'));
    // Sin `Cross-Origin-Opener-Policy: same-origin`: esa cabecera corta el aviso
    // de la ventana de conexión de WhatsApp.
    res.writeHead(200, { 'Content-Type': TIPOS[extension] ?? 'application/octet-stream' });
    res.end(contenido);
  } catch {
    responder(res, 404, { error: 'no_encontrado' });
  }
}

/** Un error que el manejador de rutas convierte en respuesta 4xx. */
function errorDeEntrada(status: number, code: string, message: string) {
  return Object.assign(new Error(message), { status, code });
}

function leerCrudo(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const partes: Buffer[] = [];
    let total = 0;
    req.on('data', (p: Buffer) => {
      total += p.length;
      if (total > TOPE_DEL_CUERPO) {
        reject(errorDeEntrada(413, 'cuerpo_muy_grande', 'El cuerpo pasa del tope.'));
        req.removeAllListeners('data');
        req.resume(); // descarta el resto sin guardarlo, y la respuesta 413 sí sale
        return;
      }
      partes.push(p);
    });
    req.on('end', () => resolve(Buffer.concat(partes).toString('utf8')));
    req.on('error', reject);
  });
}

async function leerJson(req: IncomingMessage): Promise<Record<string, string>> {
  const crudo = await leerCrudo(req);
  if (!crudo) return {};
  try {
    return JSON.parse(crudo) as Record<string, string>;
  } catch {
    throw errorDeEntrada(400, 'json_invalido', 'El cuerpo no es JSON válido.');
  }
}

function autorizado(req: IncomingMessage): boolean {
  if (!DEMO_TOKEN) return true;
  const recibido = Buffer.from(String(req.headers.authorization ?? ''));
  const esperado = Buffer.from(`Bearer ${DEMO_TOKEN}`);
  return recibido.length === esperado.length && timingSafeEqual(recibido, esperado);
}

function responder(res: ServerResponse, status: number, cuerpo: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(cuerpo));
}
