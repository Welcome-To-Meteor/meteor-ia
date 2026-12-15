/**
 * Meteor adentro — registra, una sola vez, el endpoint que recibe las líneas.
 *
 *   MET_MI_CUENTA_KEY=… APP_ORIGIN=https://… npx tsx registrar-webhook.ts
 *
 * Va con una key de WORKSPACE de tu propia cuenta Met (scope `webhooks:manage`),
 * no con la de partner: `channel.line.connected` y `channel.line.failed` te
 * llegan a esa cuenta si tu partner está vinculado a ella.
 *
 * Imprime el `secret` de firma UNA sola vez: guárdalo como MET_WEBHOOK_SECRET.
 */
import Met from '@meteor.ia/sdk';

const key = process.env.MET_MI_CUENTA_KEY;
const origen = process.env.APP_ORIGIN;
if (!key || !origen) {
  console.error('Faltan MET_MI_CUENTA_KEY o APP_ORIGIN. Mira el README.');
  process.exit(1);
}

const met = new Met(key, process.env.MET_API_BASE ? { baseUrl: process.env.MET_API_BASE } : {});

met.webhooks.subscriptions
  .create({
    url: `${new URL(origen).origin}/met/eventos`,
    enabled_events: ['channel.line.connected', 'channel.line.failed'],
    description: 'Meteor adentro (app de referencia)',
  })
  .then((sub) => {
    console.log('Endpoint registrado:', sub.id, '→', sub.url);
    console.log('Guarda este secret como MET_WEBHOOK_SECRET (no se vuelve a mostrar):');
    console.log('   ', sub.secret);
  })
  .catch((err) => {
    console.error('Falló:', err.code ?? err.name, '-', err.message);
    process.exit(1);
  });
