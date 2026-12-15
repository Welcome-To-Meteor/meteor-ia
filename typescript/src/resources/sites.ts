import type { CreateStaticDeployFilesDto, CreateStaticDeployPatchDto, CreateStaticSiteDto, SiteDeployResponseDto, SiteDuplicatedDto, SiteListDto, SitePageTextDto, SitePageTextUpdateDto, StaticDeployFileContentDto, StaticDeployFilesDto, StaticSiteListPageDto, StaticSiteResponseDto, StaticSiteSummaryDto, UpdateSitePageTextDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

/**
 * `met.sites` — publica un sitio ya construido (HTML, CSS, JS e imágenes) y
 * Meteor lo aloja en `https://<slug>.metsite.co`. Cada subida es una versión
 * inmutable; volver atrás es activar una anterior. Scopes `sites:write`
 * (crear, subir, activar) y `sites:read` (listar versiones).
 *
 * Y el TEXTO de las páginas de bloques de Meteor Web (sitios y presentaciones):
 * `getText` (`pages:read`) y `updateText` (`pages:write`), sin tocar el diseño y
 * sin publicar.
 */
export class SitesResource {
  constructor(private readonly client: MetClient) {}

  /**
   * Una página de los sitios estáticos del workspace, del más nuevo al más viejo
   * (scope `sites:read`): `{ data, has_more, next_cursor }`. Sigue `next_cursor`
   * en `starting_after`, o usa `iterate()`. Sirve para pasar de un `slug` al
   * `site_id` que piden los deploys.
   */
  list(params: { limit?: number; starting_after?: string } = {}): Promise<StaticSiteListPageDto> {
    return this.client.request('GET', '/sites/static', {
      query: { limit: params.limit, starting_after: params.starting_after },
    });
  }

  /** Itera TODOS los sitios estáticos (auto-paginado). */
  iterate(params: { limit?: number } = {}): AsyncGenerator<StaticSiteSummaryDto> {
    return this.client.paginate<StaticSiteSummaryDto>('/sites/static', { query: { limit: params.limit } });
  }

  /** Crea un sitio estático. Nace sin publicar: queda en línea con el primer deploy activado. */
  createStatic(params: CreateStaticSiteDto): Promise<StaticSiteResponseDto> {
    return this.client.request('POST', '/sites/static', { body: params });
  }

  /**
   * Publica una versión desde un zip (máx. 50 MB). `source` puede ser un
   * `Blob`/`File`, un `Uint8Array`/`ArrayBuffer` o un `Buffer`. Con
   * `activate: false` se sube sin ponerla en línea.
   */
  deployZip(
    siteId: number,
    source: Blob | ArrayBuffer | ArrayBufferView,
    opts: { activate?: boolean; filename?: string } = {},
  ): Promise<SiteDeployResponseDto> {
    const blob =
      source instanceof Blob ? source : new Blob([source as BlobPart], { type: 'application/zip' });
    const form = new FormData();
    form.append('file', blob, opts.filename ?? 'sitio.zip');
    if (opts.activate !== undefined) form.append('activate', String(opts.activate));
    return this.client.request('POST', `/sites/${siteId}/deploys`, { body: form });
  }

  /**
   * Publica una versión desde archivos: `content` en `utf8` para texto o en
   * `base64` para binarios. El cuerpo entero tiene un tope de 10 MB; un sitio
   * más grande va por `deployZip`. Cada llamada es una versión completa.
   */
  deployFiles(siteId: number, params: CreateStaticDeployFilesDto): Promise<SiteDeployResponseDto> {
    return this.client.request('POST', `/sites/${siteId}/deploys/files`, { body: params });
  }

  /**
   * Publica una versión que cambia SOLO algunos archivos (scope `sites:write`):
   * parte de la versión en línea (o de `base_deploy_id`), reemplaza o agrega los
   * de `files` y quita las rutas de `delete`. Lo demás se conserva sin volver a
   * subirlo, y la versión base queda para volver atrás. Así se mantiene un sitio
   * sin tener sus archivos: `listFiles` → `getFile` → editar → `updateFiles`.
   */
  updateFiles(siteId: number, params: CreateStaticDeployPatchDto): Promise<SiteDeployResponseDto> {
    return this.client.request('POST', `/sites/${siteId}/deploys/patch`, { body: params });
  }

  /**
   * Los archivos de una versión, sin contenido (scope `sites:read`). Sin
   * `deployId`, la que está en línea.
   */
  listFiles(siteId: number, params: { deployId?: string } = {}): Promise<StaticDeployFilesDto> {
    return this.client.request('GET', `/sites/${siteId}/deploys/${encodeURIComponent(params.deployId ?? 'active')}/files`);
  }

  /**
   * El contenido de un archivo de una versión (scope `sites:read`): texto en
   * `utf8`, lo demás en `base64`. Hasta 2 MB. Sin `deployId`, la que está en línea.
   */
  getFile(siteId: number, path: string, params: { deployId?: string } = {}): Promise<StaticDeployFileContentDto> {
    return this.client.request('GET', `/sites/${siteId}/deploys/${encodeURIComponent(params.deployId ?? 'active')}/files/content`, {
      query: { path },
    });
  }

  /** Lista las versiones, de la más reciente a la más vieja, con `is_active` en la que está en línea. */
  listDeploys(siteId: number, params: { limit?: number } = {}): Promise<SiteDeployResponseDto[]> {
    return this.client.request('GET', `/sites/${siteId}/deploys`, { query: { limit: params.limit } });
  }

  /**
   * Los textos de una página de bloques (scope `pages:read`), en orden: cada uno
   * con su `node_id`, el texto de hoy, si está vacío, el `placeholder` de la
   * casilla y `context` (la pregunta o el título más cercano). `site` es el id o
   * el slug; sin `path`, la portada. Con `role: 'answer'`, solo las casillas.
   */
  getText(site: number | string, params: { path?: string; role?: 'answer' | 'text' } = {}): Promise<SitePageTextDto> {
    return this.client.request('GET', `/sites/${encodeURIComponent(String(site))}/text`, {
      query: { path: params.path, role: params.role },
    });
  }

  /**
   * Cambia el texto de hasta 200 nodos y nada más (scope `pages:write`). Todo o
   * nada, sin publicar: una página publicada responde 409 `page_published`. La
   * versión anterior queda en el historial de la página.
   */
  updateText(site: number | string, params: UpdateSitePageTextDto): Promise<SitePageTextUpdateDto> {
    return this.client.request('PATCH', `/sites/${encodeURIComponent(String(site))}/text`, { body: params });
  }

  /**
   * Los sitios hechos con bloques (scope `pages:read`), los más recientes primero,
   * con su título y sus enlaces (`editor_url`, `public_url`). Para encontrar una
   * plantilla antes de copiarla. `q` busca sin tildes ni mayúsculas.
   */
  listBlocks(params: { q?: string; limit?: number } = {}): Promise<SiteListDto> {
    return this.client.request('GET', '/sites/blocks', { query: { q: params.q, limit: params.limit } });
  }

  /**
   * Copia un sitio con todas sus páginas como uno NUEVO en borrador (scope
   * `pages:write`): así nace un brief desde su plantilla. No publica.
   */
  copy(site: number | string, params: { name: string }): Promise<SiteDuplicatedDto> {
    return this.client.request('POST', `/sites/${encodeURIComponent(String(site))}/copy`, { body: { name: params.name } });
  }

  /** Pone en línea una versión ya subida (para publicar una con `activate: false` o volver atrás). */
  activate(siteId: number, deployId: string): Promise<SiteDeployResponseDto> {
    return this.client.request('POST', `/sites/${siteId}/deploys/${encodeURIComponent(deployId)}/activate`);
  }
}
