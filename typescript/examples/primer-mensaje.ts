/**
 * Primer mensaje de WhatsApp en 5 minutos.
 *
 * Antes:
 *   1. Tu workspace de Meteor tiene WhatsApp conectado (panel → Canales → WhatsApp).
 *   2. Creaste una key en Ajustes → Desarrolladores, entorno live, con los scopes
 *      `contacts:write` y `channels:send`. Una key `met_test_` no envía WhatsApp.
 *   3. Desde tu celular le escribiste «hola» a tu número de WhatsApp de negocio.
 *      Eso abre la ventana de 24 horas en la que WhatsApp deja responder con texto libre.
 *
 *   MET_API_KEY=met_live_... MI_CELULAR=+573001234567 npx tsx examples/primer-mensaje.ts
 */
import Met, { MetError } from '@meteor.ia/sdk';

const met = new Met(requireEnv('MET_API_KEY'));

async function main() {
  // Crea el contacto o, si ya existe con ese teléfono, lo devuelve sin cambiarlo.
  const contacto = await met.contacts.create({ phone: requireEnv('MI_CELULAR'), name: 'Yo' });
  console.log(contacto.created ? 'Contacto creado:' : 'Contacto existente:', contacto.id);

  try {
    const mensaje = await met.contacts.sendMessage(contacto.id, 'Hola desde la API de Meteor IA 👋');
    console.log('Enviado:', mensaje);
  } catch (err) {
    if (err instanceof MetError && err.code === 'service_window_closed') {
      // No es un límite de Meteor: WhatsApp solo deja texto libre 24 h después
      // del último mensaje de la persona. Escríbele «hola» a tu número y repite,
      // o envía una plantilla aprobada (ver la guía de plantillas).
      console.error('La ventana de 24 h está cerrada. Escribe «hola» a tu número de negocio y vuelve a correrlo.');
      return;
    }
    throw err;
  }
}

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Falta la variable de entorno ${name}`);
  return v;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
