/**
 * CRM: crear un contacto, mandarle un mensaje, etiquetarlo y recorrer la base.
 *
 *   MET_API_KEY=met_live_... MET_WORKSPACE_ID=7 npx tsx examples/crm-contacts.ts
 *
 * Requiere una key con scopes contacts:read y contacts:write.
 */
import Met from '@meteor.ia/sdk';

const met = new Met(process.env.MET_API_KEY!, {
  workspaceId: Number(process.env.MET_WORKSPACE_ID ?? 0) || undefined,
});

async function main() {
  // Crear (requiere phone o email). El create es idempotente por reintento.
  const contact = await met.contacts.create({ name: 'Ada Lovelace', phone: '+573001112233' });
  console.log('Contacto', contact.id);

  await met.contacts.addTag(contact.id, 'lead-sdk');
  await met.contacts.sendMessage(contact.id, '¡Hola! Te escribo desde el SDK de Meteor 👋');
  await met.contacts.createNote(contact.id, 'Creado por el ejemplo del SDK.');

  // Recorrer TODA la base sin manejar cursores a mano.
  let total = 0;
  for await (const c of met.contacts.iterate({ limit: 100 })) {
    total++;
    if (total <= 5) console.log(' -', c.id, c.name ?? c.phone);
  }
  console.log(`Total de contactos: ${total}`);
}

main().catch((err) => {
  console.error('Falló:', err.code ?? err.name, '-', err.message);
  process.exit(1);
});
