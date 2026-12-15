/**
 * Webhooks entrantes: registrar un endpoint HMAC y guardar el secret.
 *
 *   MET_API_KEY=met_live_... MET_WORKSPACE_ID=7 npx tsx examples/webhook-register.ts
 *
 * Requiere una key con scope webhooks:manage.
 *
 * El webhook creado dispara una tarea (binding_type='task') o emite un evento
 * ('generic') cuando un tercero le hace POST. El `secret` HMAC se devuelve UNA
 * sola vez — guárdalo apenas lo recibes.
 */
import Met from '@meteor.ia/sdk';

const met = new Met(process.env.MET_API_KEY!, {
  workspaceId: Number(process.env.MET_WORKSPACE_ID ?? 0) || undefined,
});

async function main() {
  const wh = await met.webhooks.create({
    name: 'Entrada de leads (ejemplo SDK)',
    binding_type: 'generic',
    verifier_type: 'hmac_sha256',
  });

  console.log('Webhook', wh.id, '→', wh.url ?? '(url en el panel)');
  if (wh.secret) {
    console.log('⚠️  Guarda este secret AHORA (no se vuelve a mostrar):');
    console.log('   ', wh.secret);
  }

  // Rotar el secret cuando sospeches que se filtró (invalida el anterior):
  // const rotated = await met.webhooks.rotateSecret(wh.id);
  // console.log('Nuevo secret:', rotated.secret);

  // Ver las últimas entregas recibidas:
  const events = await met.webhooks.events(wh.id, { limit: 20 });
  console.log(`Entregas recientes: ${events.length}`);
}

main().catch((err) => {
  console.error('Falló:', err.code ?? err.name, '-', err.message);
  process.exit(1);
});
