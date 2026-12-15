import { parseArgs } from 'node:util';
import type { Identity } from '@meteor.ia/sdk';
import { buildClient, COMMON_OPTIONS, commonFlags, resolveConfig } from '../client.js';
import { configPath, saveConfig } from '../config.js';
import { c, errMessage, fail, info } from '../term.js';

/**
 * `met whoami` — con qué identidad estás entrando.
 *
 * ── Por qué esto era una simulación, y qué la reemplazó ───────────────────────
 * Hasta la ficha P1-20 la API pública **no tenía endpoint de introspección**. Este
 * comando fingía uno: llamaba a `met.runs.list({limit:1})` con el límite más chico
 * posible y clasificaba por el código HTTP —401 = key mala, 403 = falta scope,
 * 2xx = anda—, porque los tres casos se ven iguales desde afuera y esa era la
 * pregunta de soporte número uno.
 *
 * El truco respondía "¿sirve?" pero nunca "¿quién soy?". Todo lo que imprimía como
 * identidad —workspace, entorno, key— salía de la **config local**, o sea de lo que
 * el usuario había escrito, no de lo que el servidor resolvió. Si tenías guardado
 * el workspace 7 y la key era del 9, `whoami` decía 7 con un check verde. Y como
 * el CLI no podía preguntar el workspace, obligaba a pasar `--workspace` a mano.
 *
 * Ahora existe `GET /me` (`met.me.retrieve()`) y todos esos campos vienen del
 * servidor. Lo que sobrevive del código viejo es solo el manejo de error: un 401 o
 * un 403 sobre `/me` siguen siendo diagnósticos útiles, pero ya no se usan para
 * *deducir* una identidad — se usan para explicar por qué no se pudo leer.
 *
 * Nota sobre el scope: `/me` pide `runs:read`, exactamente el mismo que este
 * comando ya sondeaba. Ninguna key quedó peor que antes; las que lo tienen pasaron
 * de una deducción a un dato.
 */
export async function cmdWhoami(args: string[]): Promise<void> {
  const { values } = parseArgs({
    args,
    options: { ...COMMON_OPTIONS, 'save-workspace': { type: 'boolean' } },
    allowPositionals: true,
  });
  const flags = commonFlags(values);
  const guardar = Boolean(values['save-workspace']);

  const config = resolveConfig(flags);
  const met = await buildClient(flags);

  let identidad: Identity | undefined;
  let problema: Problema | undefined;
  try {
    identidad = await met.me.retrieve();
  } catch (err) {
    problema = clasificar(err);
    if (!problema) fail(errMessage(err));
  }

  const salida = resumirIdentidad(identidad, {
    baseUrl: config.baseUrl ?? null,
    workspaceLocal: config.workspaceId ?? null,
    problema,
  });

  // Antes de imprimir, para que `--json --save-workspace` también guarde: el aviso
  // va a stderr, así que no ensucia el stdout que alguien esté pasando por `jq`.
  if (identidad?.workspace && guardar) {
    saveConfig({ workspace_id: identidad.workspace.id });
    info(c.green('✓') + ` workspace ${identidad.workspace.id} guardado en ${configPath()}`);
  }

  if (flags.json) {
    process.stdout.write(JSON.stringify(salida, null, 2) + '\n');
    if (salida.estado === 'no-autenticada') process.exit(1);
    return;
  }

  imprimir(salida);

  if (salida.estado === 'ok') {
    if (salida.workspace_desalineado) {
      info(
        c.yellow('!') +
          ` tu config local apunta al workspace ${salida.workspace_local} y la key opera el` +
          ` ${salida.workspace}. Manda el del servidor: corre \`met whoami --save-workspace\`.`,
      );
    } else if (salida.workspace != null && salida.workspace_local == null) {
      info(
        c.dim('·') +
          ` no tienes workspace guardado; la key resuelve el ${salida.workspace} sola.` +
          ' Para fijarlo: `met whoami --save-workspace`.',
      );
    }
    return;
  }
  if (salida.estado === 'sin-introspeccion') {
    info(
      c.yellow('!') +
        ' la key autentica, pero le falta el scope `runs:read` y por eso no se pudo leer' +
        ' su identidad (`GET /me`). Los scopes se editan en el panel (Ajustes →' +
        ' Desarrolladores); una key sin el scope de una operación autentica igual y esa' +
        ' operación falla con 403.',
    );
    if (salida.detalle) info(c.dim(salida.detalle));
    return;
  }
  fail(
    'la key no autentica (401). Revisa que sea la del entorno correcto y que no esté' +
      ' revocada; se crean en el panel (Ajustes → Desarrolladores) y se guardan con' +
      ' `met config set --key met_...`.',
  );
}

/** Los dos errores de `/me` que son un diagnóstico, no una falla del comando. */
type Problema = { estado: 'no-autenticada' | 'sin-introspeccion'; detalle: string };

/**
 * Traduce un error de `/me` al estado que se le muestra a la persona.
 *
 * Solo estos dos: cualquier otro (red, 5xx, host equivocado) es una falla de
 * verdad y tiene que abortar con su mensaje, no disfrazarse de diagnóstico de key.
 */
export function clasificar(err: unknown): Problema | undefined {
  const e = err as { status?: number; message?: string };
  if (e?.status === 401) return { estado: 'no-autenticada', detalle: e.message ?? '' };
  if (e?.status === 403) return { estado: 'sin-introspeccion', detalle: e.message ?? '' };
  return undefined;
}

export interface ResumenWhoami {
  estado: 'ok' | 'sin-introspeccion' | 'no-autenticada';
  base_url: string | null;
  /** ID de la key según el servidor (el mismo del panel). Nunca el secreto. */
  key_id: string | null;
  owner_type: 'workspace' | 'partner' | 'staff' | null;
  entorno: 'live' | 'test' | null;
  livemode: boolean | null;
  workspace: number | null;
  workspace_slug: string | null;
  partner: string | null;
  scopes: string[] | null;
  rate_limit_rpm: number | null;
  monthly_quota: number | null;
  /** Lo que dice la config local. Se muestra solo para poder compararlo. */
  workspace_local: number | null;
  /** `true` si la config local apunta a otro workspace que el que la key opera. */
  workspace_desalineado: boolean;
  detalle?: string;
}

/**
 * Arma la salida a partir de la respuesta del servidor.
 *
 * Está separado del comando —y exportado— porque es lo único que decide algo:
 * qué campo es verdad cuando el servidor y la config local no coinciden. La
 * respuesta es siempre el servidor; la config local se conserva al lado
 * únicamente para poder señalar la diferencia, que es justo el caso que antes
 * pasaba inadvertido.
 */
export function resumirIdentidad(
  identidad: Identity | undefined,
  ctx: { baseUrl: string | null; workspaceLocal: number | null; problema?: Problema },
): ResumenWhoami {
  const workspace = identidad?.workspace?.id ?? null;
  return {
    estado: ctx.problema?.estado ?? 'ok',
    base_url: ctx.baseUrl,
    key_id: identidad?.api_key.id ?? null,
    owner_type: identidad?.api_key.owner_type ?? null,
    entorno: identidad?.api_key.env ?? null,
    livemode: identidad?.livemode ?? null,
    workspace,
    workspace_slug: identidad?.workspace?.slug ?? null,
    partner: identidad?.partner?.id ?? null,
    scopes: identidad?.api_key.scopes ?? null,
    rate_limit_rpm: identidad?.api_key.rate_limit_rpm ?? null,
    monthly_quota: identidad?.api_key.monthly_quota ?? null,
    workspace_local: ctx.workspaceLocal,
    workspace_desalineado:
      workspace != null && ctx.workspaceLocal != null && workspace !== ctx.workspaceLocal,
    ...(ctx.problema?.detalle ? { detalle: ctx.problema.detalle } : {}),
  };
}

const fila = (etiqueta: string, valor: string) =>
  `${c.dim(etiqueta.padEnd(12))} ${valor}\n`;

function imprimir(s: ResumenWhoami): void {
  // La key ya no se enmascara acá: el servidor devuelve su `id`, que identifica
  // la fila sin exponer un solo byte del secreto. La versión anterior imprimía el
  // prefijo y los últimos 4 caracteres — material de credencial que además
  // contradecía a `met config show`, que hace rato muestra solo el prefijo.
  if (s.key_id) process.stdout.write(fila('key', s.key_id));
  if (s.owner_type) process.stdout.write(fila('dueño', s.owner_type));
  if (s.entorno) {
    process.stdout.write(
      fila('entorno', s.entorno + (s.livemode === false ? c.dim(' (livemode: false)') : '')),
    );
  }
  process.stdout.write(
    fila(
      'workspace',
      s.workspace != null
        ? `${s.workspace}${s.workspace_slug ? c.dim(` (${s.workspace_slug})`) : ''}`
        : c.dim('(sin workspace)'),
    ),
  );
  if (s.partner) process.stdout.write(fila('partner', s.partner));
  if (s.scopes) {
    process.stdout.write(fila('scopes', s.scopes.length ? s.scopes.join(' ') : c.dim('(ninguno)')));
  }
  if (s.rate_limit_rpm != null || s.monthly_quota != null) {
    const limites = [
      s.rate_limit_rpm != null ? `${s.rate_limit_rpm} req/min` : null,
      s.monthly_quota != null ? `${s.monthly_quota} req/mes` : null,
    ].filter(Boolean);
    process.stdout.write(fila('límites', limites.join(c.dim(' · '))));
  }
  process.stdout.write(fila('host', s.base_url ?? c.dim('(default)')));

  if (s.estado === 'ok') {
    info(c.green('✓') + ' la key autentica y esta es la identidad que el servidor le reconoce');
  }
}
