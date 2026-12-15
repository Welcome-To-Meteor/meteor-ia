// Meteor adentro — la página de tu plataforma. Corre en el navegador.
// La key de partner nunca llega aquí: todo lo que la necesita pasa por servidor.ts.
import { connectWhatsapp, MetWhatsappConnectError } from '/sdk/index.js';

const $ = (id) => document.getElementById(id);
let workspaceId = null;

// Si el servidor tiene DEMO_TOKEN, ábrela como https://…/#token=<DEMO_TOKEN>.
// El fragmento no viaja al servidor ni queda en sus logs.
const TOKEN = new URLSearchParams(location.hash.slice(1)).get('token');
const AUTORIZACION = TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {};

async function post(ruta, cuerpo = {}) {
  const r = await fetch(ruta, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...AUTORIZACION },
    body: JSON.stringify(cuerpo),
  });
  const datos = await r.json();
  if (!r.ok) throw new Error(datos.message ?? datos.error ?? `HTTP ${r.status}`);
  return datos;
}

// ── 1. Crear la cuenta ───────────────────────────────────────────────────────
$('alta').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const cuenta = await post('/api/cuentas', Object.fromEntries(new FormData(e.target)));
    workspaceId = cuenta.workspace_id;
    $('estado').textContent = `Cuenta ${workspaceId} creada. Cárgale energía antes de su primer mensaje.`;
    for (const id of ['conectar', 'refrescar', 'abrir']) $(id).disabled = false;
  } catch (err) {
    $('estado').textContent = `No se pudo crear la cuenta: ${err.message}`;
  }
});

// ── 2. Conectar WhatsApp ─────────────────────────────────────────────────────
// Se llama EN el clic: connectWhatsapp abre la ventana ya, y navega al
// connect_url cuando tu backend devuelve la sesión (así no la bloquea el navegador).
$('conectar').addEventListener('click', async () => {
  try {
    const r = await connectWhatsapp(() => post(`/api/cuentas/${workspaceId}/whatsapp`));
    $('estado').textContent = `El navegador dice: conectado ${r.phone_number ?? ''}. Esperando el webhook…`;
  } catch (err) {
    // err.code: popup_blocked, popup_closed, session_expired, connection_failed…
    $('estado').textContent = err instanceof MetWhatsappConnectError ? err.message : String(err);
  }
});

// ── 3. Lo que confirmó el webhook ────────────────────────────────────────────
$('refrescar').addEventListener('click', async () => {
  const r = await fetch(`/api/cuentas/${workspaceId}`, { headers: AUTORIZACION });
  $('estado').textContent = JSON.stringify(await r.json(), null, 2);
});

// ── 4. La bandeja incrustada y su puente postMessage ─────────────────────────
// Esta página es solo el anfitrión: la bandeja es la de Met, servida en el iframe.
const PREFIJO = 'meteor.inbox:';
const marco = $('bandeja');
let origenBandeja = null;
let nonce = null;
let sesion = null;

function enviar(event, payload = {}) {
  if (!nonce || !origenBandeja) return; // todavía no llegó el primer mensaje
  marco.contentWindow.postMessage(PREFIJO + JSON.stringify({ version: 1, nonce, event, payload }), origenBandeja);
}

const tema = () => ($('oscuro').checked ? 'dark' : 'light');

window.addEventListener('message', (e) => {
  if (e.origin !== origenBandeja || e.source !== marco.contentWindow) return;
  if (typeof e.data !== 'string' || !e.data.startsWith(PREFIJO)) return;
  let m;
  try { m = JSON.parse(e.data.slice(PREFIJO.length)); } catch { return; }
  if (m.version !== 1) return;
  if (!nonce && m.nonce) nonce = m.nonce; // el primer mensaje anuncia el nonce
  if (m.nonce !== nonce) return;

  switch (m.event) {
    case 'ready':
      enviar('init', { theme: tema(), brand_color: $('color').value, language: $('idioma').value });
      break;
    case 'unread.changed':
      $('sin-leer').textContent = m.payload.total ? `${m.payload.total} sin leer` : '';
      break;
    case 'session.expired':
      // Venció o la revocaste: se pide otra sesión, nunca se reusa la URL.
      cerrarMarco();
      $('estado').textContent = 'La sesión de la bandeja venció. Ábrela de nuevo.';
      break;
    case 'error':
      console.warn('Bandeja:', m.payload.code, m.payload.event ?? '');
      break;
  }
});

$('abrir').addEventListener('click', async () => {
  try {
    sesion = await post(`/api/cuentas/${workspaceId}/bandeja`, {
      theme: tema(),
      brand_color: $('color').value,
      language: $('idioma').value,
      hide_search: String($('sin-buscador').checked),
    });
    origenBandeja = new URL(sesion.inbox_url).origin;
    nonce = null;
    marco.src = sesion.inbox_url; // sirve una vez: no se guarda
    marco.hidden = false;
    $('cerrar').disabled = false;
  } catch (err) {
    $('estado').textContent = `No se pudo abrir la bandeja: ${err.message}`;
  }
});

// Tema, color e idioma cambian en vivo; `hide` no: se fija al crear la sesión.
$('oscuro').addEventListener('change', () => enviar('set_theme', { theme: tema() }));
$('color').addEventListener('change', () => enviar('set_theme', { brand_color: $('color').value }));
$('idioma').addEventListener('change', () => enviar('set_language', { language: $('idioma').value }));

$('cerrar').addEventListener('click', async () => {
  if (sesion) await post(`/api/cuentas/${workspaceId}/bandeja/${sesion.session_id}/revocar`);
  cerrarMarco();
});

function cerrarMarco() {
  marco.hidden = true;
  marco.removeAttribute('src');
  nonce = null;
  sesion = null;
  $('cerrar').disabled = true;
  $('sin-leer').textContent = '';
}
