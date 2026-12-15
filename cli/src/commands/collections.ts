import { parseArgs } from 'node:util';
import { buildClient, COMMON_OPTIONS, commonFlags } from '../client.js';
import { c, errMessage, fail, info } from '../term.js';

const USAGE = 'uso: met collections <list|show> [id] [--json]';

/**
 * `met collections` — las colecciones son las bases de datos no-code del workspace, y
 * son el paso previo obligado de `met items`: sin saber el id de una colección no se
 * puede listar ni crear nada adentro. Por eso `show` imprime el **esquema de campos**
 * y no solo el nombre: esas claves son las que después van en `met items create --set`.
 */
export async function cmdCollections(args: string[]): Promise<void> {
  const sub = args[0];
  if (!sub || !['list', 'show'].includes(sub)) fail(USAGE, 2);

  const { values, positionals } = parseArgs({
    args: args.slice(1),
    options: { ...COMMON_OPTIONS },
    allowPositionals: true,
  });
  const flags = commonFlags(values);

  const met = await buildClient(flags);
  try {
    if (sub === 'list') {
      const collections = await met.collections.list();
      if (flags.json) {
        process.stdout.write(JSON.stringify(collections, null, 2) + '\n');
        return;
      }
      if (collections.length === 0) {
        info(c.dim('(sin colecciones)'));
        return;
      }
      for (const col of collections) {
        const id = String(col.id ?? '');
        process.stdout.write(`${c.dim(id.padStart(6))}  ${col.name ?? ''}\n`);
      }
      return;
    }

    // sub === 'show'
    const id = Number(positionals[0]);
    if (!Number.isFinite(id)) fail(`falta el id numérico de la colección. ${USAGE}`, 2);
    const col = (await met.collections.retrieve(id)) as {
      name?: string;
      fields?: { name?: string; type?: string; required?: boolean }[];
    };
    if (flags.json) {
      process.stdout.write(JSON.stringify(col, null, 2) + '\n');
      return;
    }
    process.stdout.write(`${c.bold(col.name ?? String(id))}  ${c.dim(`#${id}`)}\n`);
    const fields = col.fields ?? [];
    if (fields.length === 0) {
      info(c.dim('(sin campos)'));
      return;
    }
    process.stdout.write(c.dim(`\ncampos (${fields.length}):\n`));
    for (const f of fields) {
      const req = f.required ? c.dim(' obligatorio') : '';
      process.stdout.write(`  ${(f.name ?? '').padEnd(24)} ${c.cyan(f.type ?? '')}${req}\n`);
    }
  } catch (err) {
    fail(errMessage(err));
  }
}
