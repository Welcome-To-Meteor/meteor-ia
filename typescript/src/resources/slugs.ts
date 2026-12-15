import type { ResolvedCodeCollectionDto, ResolvedCodeItemDto, ResolvedCollectionDto, ResolvedFolderDto, ResolvedItemDto, ResolvedPathDto, SlugUpdatedResponseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

/**
 * `met.slugs` — resuelve slugs/códigos cortos a sus recursos y edita los slugs de
 * items y colecciones (scopes `collections:read`/`collections:write`). Útil para
 * exponer URLs públicas amigables.
 */
export class SlugsResource {
  constructor(private readonly client: MetClient) {}

  /** Resuelve una ruta (`carpeta/coleccion/item`) a su recurso. */
  resolvePath(path: string, workspaceId?: number): Promise<ResolvedCollectionDto | ResolvedPathDto> {
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/resolve/${path}`);
  }

  /** Resuelve un código corto a su recurso (acotado al workspace de la key). */
  resolveByCode(code: string): Promise<ResolvedCodeCollectionDto | ResolvedCodeItemDto> {
    return this.client.request('GET', `/resolve/code/${encodeURIComponent(code)}`);
  }

  resolveCollectionBySlug(slug: string, workspaceId?: number): Promise<ResolvedCollectionDto> {
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/collections/by-slug/${encodeURIComponent(slug)}`);
  }

  resolveItemBySlug(collectionId: number, slug: string): Promise<ResolvedItemDto> {
    return this.client.request('GET', `/collections/${collectionId}/items/by-slug/${encodeURIComponent(slug)}`);
  }

  resolveFolderBySlug(slug: string): Promise<ResolvedFolderDto> {
    return this.client.request('GET', `/resolve/folder-slug/${encodeURIComponent(slug)}`);
  }

  /** Actualiza el slug de un item. */
  updateItemSlug(itemId: number, slug: string): Promise<SlugUpdatedResponseDto> {
    return this.client.request('PUT', `/items/${itemId}/slug`, { body: { slug } });
  }

  /** Actualiza el slug de una colección. */
  updateCollectionSlug(collectionId: number, slug: string): Promise<SlugUpdatedResponseDto> {
    return this.client.request('PUT', `/collections/${collectionId}/slug`, { body: { slug } });
  }
}
