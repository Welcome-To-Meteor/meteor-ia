import { parseArgs } from 'node:util';
import { buildClient, COMMON_OPTIONS, commonFlags } from '../client.js';
import { c, errMessage, fail, info } from '../term.js';

const SUBS = ['list', 'show', 'claim', 'install'] as const;
const USAGE =
  'uso: met snapshots <list|show|claim|install> [slug|id] [--vertical <v>] [--set clave=valor] [--json]';

/**
 * `met snapshots` — el catálogo de plantillas y su instalación.
 *
 * El caso que justifica un CLI para un dominio que por lo demás es de panel:
 * **provisionar un workspace desde un script o desde CI**. Un `met snapshots install`
 * en el arranque de un cliente nuevo deja el workspace con su vertical montada sin
 * que nadie haga clic; hacerlo por el panel no se puede automatizar.
 *
 * `claim` está porque `install` exige acceso previo a la plantilla: sin él, el primer
 * install de una plantilla gratuita falla con un permiso y el script se queda sin
 * salida. Las de pago se compran en el panel — no hay cobro desde la terminal.
 */
export async function cmdSnapshots(args: string[]): Promise<void> {
  const sub = args[0];
  if (!sub || !(SUBS as readonly string[]).includes(sub)) fail(USAGE, 2);

  const { values, positionals } = parseArgs({
    args: args.slice(1),
    options: {
      ...COMMON_OPTIONS,
      vertical: { type: 'string' },
      set: { type: 'string', multiple: true },
      vars: { type: 'string' },
    },
    allowPositionals: true,
  });
  const flags = commonFlags(values);

  const met = await buildClient(flags);
  try {
    if (sub === 'list') {
      const plantillas = await met.snapshots.list({ vertical: values.vertical as string | undefined });
      if (flags.json) {
        process.stdout.write(JSON.stringify(plantillas, null, 2) + '\n');
        return;
      }
      if (plantillas.length === 0) {
        info(c.dim('(sin plantillas publicadas)'));
        return;
      }
      for (const p of plantillas) {
        process.stdout.write(
          `${String(p.slug ?? '').padEnd(28)} ${c.dim(String(p.vertical ?? '—').padEnd(16))} ${p.name ?? ''}\n`,
        );
      }
      info(c.dim('\nLa ficha, con qué incluye y qué variables pide: met snapshots show <slug>'));
      return;
    }

    if (sub === 'show') {
      const slug = positionals[0];
      if (!slug) fail(`falta el slug de la plantilla. ${USAGE}`, 2);
      const ficha = await met.snapshots.retrieve(slug);
      if (flags.json) {
        process.stdout.write(JSON.stringify(ficha, null, 2) + '\n');
        return;
      }
      process.stdout.write(`${c.bold(String(ficha.name ?? slug))}  ${c.dim(String(ficha.id ?? ''))}\n`);
      if (ficha.description) process.stdout.write(`${ficha.description}\n`);
      const vars = ficha.variables ?? [];
      if (vars.length > 0) {
        process.stdout.write(c.dim(`\nvariables (${vars.length}):\n`));
        for (const v of vars) {
          const marca = v.required ? c.yellow('*') : ' ';
          process.stdout.write(`  ${marca} ${String(v.key).padEnd(24)} ${c.dim(v.label ?? '')}\n`);
        }
        info(c.dim('\n* obligatoria. Se pasan con --set clave=valor al instalar.'));
      }
      const canales = ficha.requirements?.channels ?? [];
      if (canales.length > 0) process.stdout.write(c.dim(`\ncanales a conectar: ${canales.join(', ')}\n`));
      return;
    }

    const id = positionals[0];
    if (!id) fail(`falta el id (UUID) de la plantilla. ${USAGE}`, 2);

    if (sub === 'claim') {
      const res = await met.snapshots.claim(id);
      if (flags.json) {
        process.stdout.write(JSON.stringify(res, null, 2) + '\n');
        return;
      }
      info(c.green('✓') + ` plantilla reclamada; ya puedes instalarla`);
      return;
    }

    // sub === 'install'
    const variables = construirVariables(values);
    const inst = await met.snapshots.install(id, { variables });
    if (flags.json) {
      process.stdout.write(JSON.stringify(inst, null, 2) + '\n');
      return;
    }
    process.stdout.write(`${inst.id}\n`);
    info(
      c.green('✓') +
        ` instalación ${inst.id} en estado ${inst.status}. Todo llega desactivado: revísalo antes de prenderlo.`,
    );
  } catch (err) {
    fail(errMessage(err));
  }
}

/**
 * Valores de las variables del negocio, desde `--set clave=valor` (repetible) o
 * `--vars '<json>'`, que gana si se pasan los dos.
 *
 * **Todo queda como texto**, a diferencia del `--set` de `met items`, que tipa
 * números y booleanos. Las variables de una plantilla son datos del negocio —
 * nombre, teléfono, NIT, dirección— y ahí convertir `3001234567` a número es
 * siempre un error. Para un valor que de verdad no sea texto está `--vars`.
 */
export function construirVariables(values: Record<string, unknown>): Record<string, unknown> {
  if (typeof values.vars === 'string') {
    try {
      const parsed = JSON.parse(values.vars) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        fail('--vars tiene que ser un objeto JSON.', 2);
      }
      return parsed as Record<string, unknown>;
    } catch {
      fail('--vars no es JSON válido.', 2);
    }
  }
  const out: Record<string, unknown> = {};
  for (const par of (values.set as string[] | undefined) ?? []) {
    const i = par.indexOf('=');
    if (i <= 0) fail(`--set espera clave=valor, llegó: ${par}`, 2);
    out[par.slice(0, i)] = par.slice(i + 1);
  }
  return out;
}
