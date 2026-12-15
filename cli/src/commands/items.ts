import { parseArgs } from 'node:util';
import { buildClient, COMMON_OPTIONS, commonFlags } from '../client.js';
import { c, errMessage, fail, info } from '../term.js';

const USAGE =
  'uso: met items <list|show|create|update> [id] [--collection <id>] [--set campo=valor] [--json]';

/**
 * `met items` — las filas de una colección.
 *
 * Los valores se pasan con `--set campo=valor`, repetible, en vez de pedir un JSON
 * pegado en la línea de comandos: `--set precio=100 --set titulo="Casa en el norte"`
 * se escribe a mano sin escapar nada, y es lo que uno quiere en una terminal. Para
 * cargas grandes está `--data '<json>'`, que gana si se pasan las dos.
 *
 * Todo llega como texto desde el shell, así que hay que decidir qué tipar: ver
 * `parseValor`.
 */
export async function cmdItems(args: string[]): Promise<void> {
  const sub = args[0];
  if (!sub || !['list', 'show', 'create', 'update'].includes(sub)) fail(USAGE, 2);

  const { values, positionals } = parseArgs({
    args: args.slice(1),
    options: {
      ...COMMON_OPTIONS,
      collection: { type: 'string' },
      set: { type: 'string', multiple: true },
      data: { type: 'string' },
      limit: { type: 'string' },
    },
    allowPositionals: true,
  });
  const flags = commonFlags(values);

  const met = await buildClient(flags);
  try {
    if (sub === 'list') {
      const collectionId = Number(values.collection ?? positionals[0]);
      if (!Number.isFinite(collectionId)) {
        fail('falta la colección: met items list --collection <id> (mírala con `met collections list`)', 2);
      }
      const page = await met.items.list(collectionId, {
        limit: values.limit ? Number(values.limit) : undefined,
      });
      if (flags.json) {
        process.stdout.write(JSON.stringify(page, null, 2) + '\n');
        return;
      }
      const items = page.data ?? [];
      if (items.length === 0) {
        info(c.dim('(sin items)'));
        return;
      }
      for (const it of items) {
        process.stdout.write(`${c.dim(String(it.id ?? '').padStart(8))}  ${resumen(it)}\n`);
      }
      if (page.has_more) info(c.dim('… hay más. Sube --limit o pide --json y pagina.'));
      return;
    }

    if (sub === 'create') {
      const collectionId = Number(values.collection);
      if (!Number.isFinite(collectionId)) {
        fail('falta la colección: met items create --collection <id> --set campo=valor', 2);
      }
      const data = construirData(values);
      if (Object.keys(data).length === 0) {
        fail('no pasaste ningún campo. Usa --set campo=valor (repetible) o --data \'<json>\'.', 2);
      }
      const item = await met.items.create(collectionId, { data });
      if (flags.json) {
        process.stdout.write(JSON.stringify(item, null, 2) + '\n');
        return;
      }
      info(c.green('✓') + ` item ${item.id} creado`);
      return;
    }

    const id = Number(positionals[0]);
    if (!Number.isFinite(id)) fail(`falta el id numérico del item. ${USAGE}`, 2);

    if (sub === 'show') {
      const item = await met.items.retrieve(id);
      process.stdout.write(JSON.stringify(item, null, 2) + '\n');
      return;
    }

    // sub === 'update'
    const collectionId = Number(values.collection);
    if (!Number.isFinite(collectionId)) {
      // `PUT /collections/{cid}/items/{id}` lleva las dos partes en la ruta, así que
      // acá no se puede inferir: pedirla explícita es mejor que adivinar mal.
      fail('falta la colección: met items update <id> --collection <id> --set campo=valor', 2);
    }
    const data = construirData(values);
    if (Object.keys(data).length === 0) {
      fail('no pasaste ningún campo a cambiar. Usa --set campo=valor o --data \'<json>\'.', 2);
    }
    const item = await met.items.update(collectionId, id, { data });
    if (flags.json) {
      process.stdout.write(JSON.stringify(item, null, 2) + '\n');
      return;
    }
    info(c.green('✓') + ` item ${id} actualizado`);
  } catch (err) {
    fail(errMessage(err));
  }
}

/* Exportados para test: deciden el TIPO con el que se guarda cada campo. */

/** `--data` gana sobre `--set`: si alguien pasó un JSON completo, es lo que quiso decir. */
export function construirData(values: Record<string, unknown>): Record<string, unknown> {
  if (typeof values.data === 'string') {
    try {
      const parsed = JSON.parse(values.data) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        fail('--data tiene que ser un objeto JSON.', 2);
      }
      return parsed as Record<string, unknown>;
    } catch {
      fail('--data no es JSON válido.', 2);
    }
  }
  const out: Record<string, unknown> = {};
  for (const par of (values.set as string[] | undefined) ?? []) {
    const i = par.indexOf('=');
    if (i <= 0) fail(`--set espera campo=valor, llegó: ${par}`, 2);
    out[par.slice(0, i)] = parseValor(par.slice(i + 1));
  }
  return out;
}

/**
 * Tipa el valor de un `--set`. Del shell todo llega como string, y mandar `"true"`
 * donde el campo espera un booleano lo guarda como texto sin que nadie se queje.
 *
 * Convierte solo lo que no tiene ambigüedad: `true`/`false`, `null`, y números que
 * **sobreviven el viaje de ida y vuelta** (`String(Number(v)) === v`). Ese chequeo
 * salva las cadenas que *parecen* números pero cambiarían al convertirlas: `007`,
 * `1.50`, `1e3`, `0x10` quedan como texto, que es lo que son.
 *
 * Lo que NO salva: un valor que es todo dígitos sin ceros a la izquierda —un teléfono
 * `3001234567`, un NIT— se guarda como número, porque de un `--set` no hay forma de
 * distinguirlo de una cantidad. Para esos casos está `--data '{"telefono":"300..."}'`:
 * ahí el tipo lo pone el JSON y no se infiere nada.
 */
export function parseValor(v: string): unknown {
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (v === 'null') return null;
  if (v !== '' && String(Number(v)) === v) return Number(v);
  return v;
}

/** Primeras claves del item, para que el listado diga algo sin volcar el JSON entero. */
function resumen(item: { data?: Record<string, unknown> }): string {
  const data = item.data ?? {};
  const partes: string[] = [];
  for (const [k, v] of Object.entries(data).slice(0, 3)) {
    if (v === null || v === undefined || v === '') continue;
    const texto = typeof v === 'object' ? '…' : String(v);
    partes.push(`${c.dim(k + '=')}${texto.length > 40 ? texto.slice(0, 39) + '…' : texto}`);
  }
  return partes.join('  ') || c.dim('(vacío)');
}
