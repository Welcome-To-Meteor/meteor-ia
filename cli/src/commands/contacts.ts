import { parseArgs } from 'node:util';
import { buildClient, COMMON_OPTIONS, commonFlags } from '../client.js';
import { c, errMessage, fail, info } from '../term.js';

const USAGE = 'uso: met contacts <list|show|send> [id] [mensaje] [--limit <n>] [--json]';

/**
 * `met contacts` — el CRM desde la terminal.
 *
 * `send` manda como **operador humano**, no como Met: es el equivalente de escribir
 * desde la bandeja, no de disparar un run. Si querés que responda un Met, eso es
 * `met run`. La distinción importa porque el mensaje queda atribuido a una persona en
 * el historial del contacto.
 */
export async function cmdContacts(args: string[]): Promise<void> {
  const sub = args[0];
  if (!sub || !['list', 'show', 'send'].includes(sub)) fail(USAGE, 2);

  const { values, positionals } = parseArgs({
    args: args.slice(1),
    options: { ...COMMON_OPTIONS, limit: { type: 'string' } },
    allowPositionals: true,
  });
  const flags = commonFlags(values);

  const met = await buildClient(flags);
  try {
    if (sub === 'list') {
      const page = await met.contacts.list({
        limit: values.limit ? Number(values.limit) : undefined,
      });
      if (flags.json) {
        process.stdout.write(JSON.stringify(page, null, 2) + '\n');
        return;
      }
      const contactos = page.data ?? [];
      if (contactos.length === 0) {
        info(c.dim('(sin contactos)'));
        return;
      }
      for (const ct of contactos) {
        const nombre = ct.name ?? c.dim('(sin nombre)');
        const canal = ct.phone ?? ct.email ?? '';
        process.stdout.write(
          `${c.dim(String(ct.id ?? '').padStart(8))}  ${String(nombre).padEnd(28)} ${c.dim(String(canal))}\n`,
        );
      }
      if (page.has_more) info(c.dim('… hay más. Sube --limit o pide --json y pagina.'));
      return;
    }

    const id = Number(positionals[0]);
    if (!Number.isFinite(id)) fail(`falta el id numérico del contacto. ${USAGE}`, 2);

    if (sub === 'show') {
      const [contacto, mensajes] = await Promise.all([
        met.contacts.retrieve(id),
        met.contacts.messages(id, { limit: 10 }),
      ]);
      if (flags.json) {
        process.stdout.write(JSON.stringify({ contacto, mensajes }, null, 2) + '\n');
        return;
      }
      process.stdout.write(`${c.bold(String(contacto.name ?? id))}  ${c.dim(`#${id}`)}\n`);
      const canal = contacto.phone ?? contacto.email;
      if (canal) process.stdout.write(c.dim(String(canal)) + '\n');
      const historial = mensajes;
      process.stdout.write(c.dim(`\núltimos mensajes (${historial.length}):\n`));
      for (const m of historial) {
        const quien = m.direction === 'outbound' ? c.cyan('→') : c.green('←');
        const texto = String(m.content ?? '').replace(/\s+/g, ' ');
        process.stdout.write(`  ${quien} ${texto.length > 70 ? texto.slice(0, 69) + '…' : texto}\n`);
      }
      return;
    }

    // sub === 'send'
    // El mensaje son TODOS los positionals después del id, unidos: así
    // `met contacts send 5 hola como estas` funciona sin obligar a poner comillas.
    const mensaje = positionals.slice(1).join(' ').trim();
    if (!mensaje) fail('falta el mensaje: met contacts send <id> "texto"', 2);
    const enviado = await met.contacts.sendMessage(id, mensaje);
    if (flags.json) {
      process.stdout.write(JSON.stringify(enviado, null, 2) + '\n');
      return;
    }
    info(c.green('✓') + ' mensaje enviado');
  } catch (err) {
    fail(errMessage(err));
  }
}
