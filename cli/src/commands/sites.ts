import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { parseArgs } from 'node:util';
import type MetType from '@meteor.ia/sdk';
import { buildClient, COMMON_OPTIONS, commonFlags } from '../client.js';
import { c, errMessage, fail, info } from '../term.js';
import { armarZip, CarpetaDemasiadoGrande, esCarpeta, leerCarpeta, type CarpetaLeida } from '../zip.js';

const SUBS = ['list', 'create', 'deploy', 'versions', 'rollback'] as const;
const USAGE = [
  'uso: met sites <list|create|deploy|versions|rollback>',
  '  met sites list',
  '  met sites create <slug> --name "<nombre>"',
  '  met sites deploy <carpeta|sitio.zip> --site <id|slug> [--no-activate]',
  '  met sites versions <id|slug> [--limit <n>]',
  '  met sites rollback <id|slug> [<deploy_id>]',
].join('\n');

/** Tope del zip que acepta `POST /sites/{id}/deploys`. */
export const MAX_ZIP_BYTES = 50 * 1024 * 1024;

type Sitio = Awaited<ReturnType<MetType['sites']['list']>>['data'][number];
type Version = Awaited<ReturnType<MetType['sites']['listDeploys']>>[number];

/**
 * `met sites` — publicar un sitio ya construido desde la terminal o desde CI.
 *
 * Es el caso que justifica la CLI en este dominio (inventario del portal, 20-oct):
 * `npm run build && met sites deploy dist --site mi-sitio` en un paso de CI deja
 * la versión en línea, y `met sites rollback` vuelve atrás sin subir nada.
 *
 * Una carpeta se comprime aquí (sin dependencias, `zip.ts`) y sube por el
 * endpoint del zip, que acepta hasta 50 MB; el de archivos en JSON tiene un
 * tope de 10 MB y obligaría a pasar las imágenes a base64.
 *
 * `--site` acepta el id o el slug, para que el script de CI diga a qué sitio
 * publica con el nombre que la gente reconoce. También sale de `MET_SITE`.
 */
export async function cmdSites(args: string[]): Promise<void> {
  const sub = args[0];
  if (!sub || !(SUBS as readonly string[]).includes(sub)) fail(USAGE, 2);

  const { values, positionals } = parseArgs({
    args: args.slice(1),
    options: {
      ...COMMON_OPTIONS,
      site: { type: 'string' },
      name: { type: 'string' },
      limit: { type: 'string' },
      'no-activate': { type: 'boolean' },
    },
    allowPositionals: true,
  });
  const flags = commonFlags(values);
  const json = (v: unknown) => process.stdout.write(JSON.stringify(v, null, 2) + '\n');

  // Validar el uso antes de crear el cliente: un error de tipeo no debería pedir key.
  if (sub === 'create' && !positionals[0]) fail(`falta el slug del sitio.\n${USAGE}`, 2);
  if (sub === 'deploy' && !positionals[0]) fail(`falta la carpeta o el zip a publicar.\n${USAGE}`, 2);
  if ((sub === 'versions' || sub === 'rollback') && !positionals[0]) fail(`falta el sitio (id o slug).\n${USAGE}`, 2);
  const limit = values.limit !== undefined ? Number(values.limit) : undefined;
  if (limit !== undefined && (!Number.isInteger(limit) || limit < 1 || limit > 100)) fail('--limit va de 1 a 100.', 2);

  const met = await buildClient(flags);
  try {
    if (sub === 'list') {
      // Todas las páginas: una lista de sitios es corta y partirla en la terminal no ayuda.
      const sitios: Sitio[] = [];
      for await (const s of met.sites.iterate({ limit: limit ?? 100 })) sitios.push(s);
      if (flags.json) return void json(sitios);
      if (sitios.length === 0) {
        info(c.dim('(sin sitios estáticos) Crea uno con: met sites create <slug> --name "<nombre>"'));
        return;
      }
      for (const s of sitios) {
        process.stdout.write(
          `${String(s.site_id).padEnd(8)} ${s.slug.padEnd(28)} ${estado(s.status)} ${s.url}  ${c.dim(s.name)}\n`,
        );
      }
      return;
    }

    if (sub === 'create') {
      const slug = positionals[0];
      const nombre = (values.name as string | undefined) ?? slug;
      const sitio = await met.sites.createStatic({ name: nombre, slug });
      if (flags.json) return void json(sitio);
      process.stdout.write(`${sitio.site_id}\n`);
      info(c.green('✓') + ` sitio ${sitio.site_id} creado; queda en línea en ${sitio.url} con el primer deploy.`);
      info(c.dim(`  met sites deploy dist --site ${sitio.slug}`));
      return;
    }

    const site = await resolverSitio(met, sub === 'deploy' ? sitioDeLaFlag(values.site) : positionals[0]);

    if (sub === 'deploy') {
      const ruta = positionals[0];
      const { zip, nombre } = empaquetar(ruta);
      const activate = !values['no-activate'];
      info(c.dim(`subiendo ${nombre} (${kb(zip.length)}) a ${site.slug}…`));
      const v = await met.sites.deployZip(site.site_id, zip, { activate, filename: nombre });
      if (flags.json) return void json(v);
      process.stdout.write(`${v.id}\n`);
      info(
        c.green('✓') +
          ` versión ${v.id}: ${v.file_count} archivos, ${kb(v.total_bytes)}` +
          (v.is_active ? `, en línea en ${v.url}` : ` — subida sin activar. Para publicarla: met sites rollback ${site.slug} ${v.id}`),
      );
      return;
    }

    if (sub === 'versions') {
      const versiones = await met.sites.listDeploys(site.site_id, { limit });
      if (flags.json) return void json(versiones);
      if (versiones.length === 0) {
        info(c.dim(`(${site.slug} no tiene versiones) Publica una con: met sites deploy dist --site ${site.slug}`));
        return;
      }
      for (const v of versiones) {
        const marca = v.is_active ? c.green('● en línea') : c.dim('○        ');
        process.stdout.write(
          `${v.id}  ${marca}  ${estadoDeVersion(v.status)} ${String(v.file_count).padStart(5)} arch.  ${kb(v.total_bytes).padStart(9)}  ${c.dim(v.created_at)}\n`,
        );
      }
      return;
    }

    // sub === 'rollback'
    const deployId = positionals[1] ?? (await versionAnterior(met, site));
    const v = await met.sites.activate(site.site_id, deployId);
    if (flags.json) return void json(v);
    process.stdout.write(`${v.id}\n`);
    info(c.green('✓') + ` ${site.slug} sirve ahora la versión ${v.id} (${v.created_at}) en ${v.url}`);
  } catch (err) {
    fail(errMessage(err));
  }
}

function sitioDeLaFlag(flag: unknown): string {
  const s = (flag as string | undefined) ?? process.env.MET_SITE;
  if (!s) fail('falta el sitio: --site <id|slug> (o exporta MET_SITE).', 2);
  return s!;
}

/**
 * De `812` o `mi-sitio` al sitio. Un id numérico también se busca en la lista:
 * así el mensaje de «no existe» es el mismo para los dos y no un 404 crudo.
 */
export async function resolverSitio(met: Pick<MetType, 'sites'>, ref: string): Promise<Sitio> {
  const quiere = ref.trim().toLowerCase();
  const coincide = (s: Sitio) => (/^\d+$/.test(quiere) ? s.site_id === Number(quiere) : s.slug === quiere);
  // Pagina de a 100 con next_cursor hasta encontrarlo o hasta has_more false.
  const sitios: Sitio[] = [];
  let sitio: Sitio | undefined;
  for (let cursor: string | undefined; ; ) {
    const pagina = await met.sites.list({ limit: 100, starting_after: cursor });
    sitios.push(...pagina.data);
    sitio = pagina.data.find(coincide);
    if (sitio || !pagina.has_more || !pagina.next_cursor) break;
    cursor = pagina.next_cursor;
  }
  if (!sitio) {
    const hay = sitios.slice(0, 5).map((s) => s.slug).join(', ');
    fail(
      `no hay un sitio estático «${ref}» en este workspace.` +
        (hay ? ` Hay: ${hay}${sitios.length > 5 ? '…' : ''}.` : ' Crea uno con: met sites create <slug>.'),
    );
  }
  return sitio!;
}

/**
 * Sin `deploy_id`, volver atrás es poner en línea la versión lista más reciente
 * ANTERIOR a la que está en línea. Si no hay ninguna activa (todo se subió con
 * `--no-activate`), la más reciente lista.
 */
export async function versionAnterior(met: Pick<MetType, 'sites'>, site: Pick<Sitio, 'site_id' | 'slug'>): Promise<string> {
  const versiones: Version[] = await met.sites.listDeploys(site.site_id, { limit: 100 });
  const activa = versiones.findIndex((v) => v.is_active);
  const candidata = versiones.slice(activa + 1).find((v) => v.status === 'ready');
  if (!candidata) {
    fail(
      activa >= 0
        ? `${site.slug} no tiene una versión anterior lista para volver. Mira las que hay: met sites versions ${site.slug}`
        : `${site.slug} no tiene versiones listas.`,
    );
  }
  return candidata!.id;
}

/** Una carpeta se comprime aquí; un `.zip` se sube tal cual. */
export function empaquetar(ruta: string): { zip: Buffer; nombre: string } {
  if (esCarpeta(ruta)) {
    let leida: CarpetaLeida;
    try {
      leida = leerCarpeta(ruta);
    } catch (e) {
      if (e instanceof CarpetaDemasiadoGrande) fail(`no se publica: ${e.message}`);
      throw e;
    }
    const { archivos, saltados, totalBytes } = leida!;
    if (archivos.length === 0) fail(`la carpeta ${ruta} no tiene archivos para publicar.`, 2);
    if (!archivos.some((a) => a.path === 'index.html' || a.path.endsWith('/index.html'))) {
      info(c.yellow('aviso: ') + `no hay un index.html en ${ruta}: la portada del sitio va a responder 404.`);
    }
    if (saltados.length) {
      info(c.dim(`se dejan fuera ${saltados.length} oculto(s): ${saltados.slice(0, 5).join(', ')}${saltados.length > 5 ? '…' : ''}`));
    }
    const zip = armarZip(archivos);
    if (zip.length > MAX_ZIP_BYTES) {
      fail(`el sitio comprimido pesa ${kb(zip.length)} (${kb(totalBytes)} sin comprimir) y el tope es 50 MB.`);
    }
    return { zip, nombre: `${basename(ruta.replace(/[\\/]+$/, '')) || 'sitio'}.zip` };
  }
  if (!/\.zip$/i.test(ruta)) fail(`${ruta} no es una carpeta ni un .zip.`, 2);
  let zip: Buffer;
  try {
    zip = readFileSync(ruta);
  } catch {
    fail(`no se pudo leer ${ruta}.`, 2);
  }
  if (zip!.length > MAX_ZIP_BYTES) fail(`${ruta} pesa ${kb(zip!.length)} y el tope es 50 MB.`);
  return { zip: zip!, nombre: basename(ruta) };
}

function kb(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function estado(s: string): string {
  const pad = s.padEnd(10);
  if (s === 'published') return c.green(pad);
  if (s === 'suspended') return c.red(pad);
  return c.dim(pad);
}

function estadoDeVersion(s: string): string {
  const pad = s.padEnd(9);
  if (s === 'ready') return pad;
  if (s === 'failed') return c.red(pad);
  return c.cyan(pad);
}
