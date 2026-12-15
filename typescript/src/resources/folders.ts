import type { CollectionMoveResponseDto, FolderHierarchyResponseDto, FolderMessageResponseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import type { Collection, CreateFolderParams, Folder, UpdateFolderParams } from './types.js';

/**
 * `met.folders` — carpetas que organizan las colecciones del workspace (scopes
 * `collections:read`/`collections:write`). Los ids de carpeta son UUID (string);
 * los de colección son numéricos.
 */
export class FoldersResource {
  constructor(private readonly client: MetClient) {}

  /** Lista las carpetas del workspace. */
  list(workspaceId?: number): Promise<Folder[]> {
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<Folder[]>('GET', `/workspaces/${ws}/folders`);
  }

  /** Árbol de jerarquía de carpetas + colecciones. */
  hierarchy(workspaceId?: number): Promise<FolderHierarchyResponseDto> {
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/folders/hierarchy`);
  }

  retrieve(folderId: string): Promise<Folder> {
    return this.client.request<Folder>('GET', `/folders/${folderId}`);
  }

  create(params: CreateFolderParams, opts: { workspaceId?: number } = {}): Promise<Folder> {
    const ws = this.client.resolveWorkspace(opts.workspaceId);
    return this.client.request<Folder>('POST', `/workspaces/${ws}/folders`, { body: params });
  }

  update(folderId: string, params: UpdateFolderParams): Promise<Folder> {
    return this.client.request<Folder>('PUT', `/folders/${folderId}`, { body: params });
  }

  delete(folderId: string): Promise<FolderMessageResponseDto> {
    return this.client.request('DELETE', `/folders/${folderId}`);
  }

  /** Mueve la carpeta bajo otra (o a la raíz con `null`). */
  move(folderId: string, parentFolderId: string | null): Promise<Folder> {
    return this.client.request<Folder>('POST', `/folders/${folderId}/move`, {
      body: { parent_folder_id: parentFolderId },
    });
  }

  /**
   * Reordena las carpetas del workspace (lista de ids en el orden deseado).
   *
   * @deprecated Deja de responder el 2027-04-08. Sin reemplazo: es el orden del menú del panel, no un dato del workspace.
   */
  reorder(order: string[], opts: { workspaceId?: number } = {}): Promise<FolderMessageResponseDto> {
    const ws = this.client.resolveWorkspace(opts.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/folders/reorder`, { body: { order } });
  }

  /**
   * Reordena las colecciones dentro de una carpeta (ids de colección).
   *
   * @deprecated Deja de responder el 2027-04-08. Sin reemplazo: es el orden del menú del panel, no un dato del workspace.
   */
  reorderCollectionsInFolder(folderId: string, order: number[]): Promise<FolderMessageResponseDto> {
    return this.client.request('POST', `/folders/${folderId}/collections/reorder`, { body: { order } });
  }

  /**
   * Reordena las colecciones de la raíz (sin carpeta).
   *
   * @deprecated Deja de responder el 2027-04-08. Sin reemplazo: es el orden del menú del panel, no un dato del workspace.
   */
  reorderRootCollections(order: number[], opts: { workspaceId?: number } = {}): Promise<FolderMessageResponseDto> {
    const ws = this.client.resolveWorkspace(opts.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/collections/reorder`, { body: { order } });
  }

  /** Mueve una colección a una carpeta (o a la raíz con `null`). */
  moveCollection(collectionId: number, folderId: string | null): Promise<CollectionMoveResponseDto> {
    return this.client.request('POST', `/collections/${collectionId}/move`, { body: { folder_id: folderId } });
  }

  /** Mueve varias colecciones a una carpeta (o a la raíz con `null`). */
  moveCollectionsBulk(
    collectionIds: number[],
    folderId: string | null,
    opts: { workspaceId?: number } = {},
  ): Promise<FolderMessageResponseDto> {
    const ws = this.client.resolveWorkspace(opts.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/collections/move-bulk`, {
      body: { collection_ids: collectionIds, folder_id: folderId },
    });
  }

  /** Busca colecciones del workspace por texto. */
  searchCollections(query: string, opts: { workspaceId?: number } = {}): Promise<Collection[]> {
    const ws = this.client.resolveWorkspace(opts.workspaceId);
    return this.client.request<Collection[]>('GET', `/workspaces/${ws}/collections/search`, {
      query: { q: query },
    });
  }

  /** Busca carpetas del workspace por texto. */
  searchFolders(query: string, opts: { workspaceId?: number } = {}): Promise<Folder[]> {
    const ws = this.client.resolveWorkspace(opts.workspaceId);
    return this.client.request<Folder[]>('GET', `/workspaces/${ws}/folders/search`, { query: { q: query } });
  }
}
