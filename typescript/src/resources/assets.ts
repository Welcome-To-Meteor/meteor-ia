import type { FileExtractionDto, WorkspaceAssetCleanupResponseDto, WorkspaceAssetDeletedResponseDto, WorkspaceAssetFolderNodeDto, WorkspaceAssetFolderResponseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import type { WorkspaceAsset } from './types.js';

/** `met.assets.folders` — carpetas de la mediateca del workspace. */
export class AssetFoldersResource {
  constructor(private readonly client: MetClient) {}

  /** Árbol de carpetas de assets. */
  list(workspaceId?: number): Promise<WorkspaceAssetFolderNodeDto[]> {
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/asset-folders`);
  }

  create(
    params: { name: string; parent_id?: string | null; position?: number },
    opts: { workspaceId?: number } = {},
  ): Promise<WorkspaceAssetFolderResponseDto> {
    const ws = this.client.resolveWorkspace(opts.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/asset-folders`, { body: params });
  }

  /** Renombra, mueve o reordena una carpeta. */
  update(
    folderId: string,
    params: { name?: string; parent_id?: string | null; position?: number },
    opts: { workspaceId?: number } = {},
  ): Promise<WorkspaceAssetFolderResponseDto> {
    const ws = this.client.resolveWorkspace(opts.workspaceId);
    return this.client.request('PATCH', `/workspaces/${ws}/asset-folders/${folderId}`, { body: params });
  }

  delete(folderId: string, opts: { workspaceId?: number } = {}): Promise<WorkspaceAssetDeletedResponseDto> {
    const ws = this.client.resolveWorkspace(opts.workspaceId);
    return this.client.request('DELETE', `/workspaces/${ws}/asset-folders/${folderId}`);
  }
}

/**
 * `met.assets` — mediateca del workspace: assets sueltos (imágenes/archivos) y sus
 * carpetas (scopes `files:read`/`files:write`). Las carpetas viven en
 * `met.assets.folders`.
 */
export class AssetsResource {
  readonly folders: AssetFoldersResource;

  constructor(private readonly client: MetClient) {
    this.folders = new AssetFoldersResource(client);
  }

  /** Lista assets de la mediateca (filtros opcionales por carpeta/texto/origen/mime). */
  list(
    params: {
      folder_id?: string;
      search?: string;
      source?: 'upload' | 'item_upload' | 'generated' | 'flow_run';
      mime_prefix?: string;
      limit?: number;
      offset?: number;
      workspaceId?: number;
    } = {},
  ): Promise<WorkspaceAsset[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<WorkspaceAsset[]>('GET', `/workspaces/${ws}/assets`, {
      query: {
        folder_id: params.folder_id,
        search: params.search,
        source: params.source,
        mime_prefix: params.mime_prefix,
        limit: params.limit,
        offset: params.offset,
      },
    });
  }

  /**
   * Recorre TODA la Mediateca con los mismos filtros que `list()`.
   *
   * `list()` devuelve una página; auditar qué hay subido —o encontrar los huérfanos de
   * un flujo— necesita el barrido completo, y hacerlo a mano con `offset` es el tipo de
   * bucle que se escribe mal una vez por proyecto.
   */
  iterate(
    params: {
      folder_id?: string;
      search?: string;
      source?: 'upload' | 'item_upload' | 'generated' | 'flow_run';
      mime_prefix?: string;
      limit?: number;
      workspaceId?: number;
    } = {},
  ): AsyncGenerator<WorkspaceAsset> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.paginateOffset<WorkspaceAsset>(`/workspaces/${ws}/assets`, {
      limit: params.limit,
      query: {
        folder_id: params.folder_id,
        search: params.search,
        source: params.source,
        mime_prefix: params.mime_prefix,
      },
    });
  }

  /** Sube un asset suelto (multipart, máx. 25MB). */
  upload(
    source: Blob | ArrayBuffer | ArrayBufferView,
    opts: { filename: string; contentType?: string; folder_id?: string; name?: string; workspaceId?: number },
  ): Promise<WorkspaceAsset> {
    const ws = this.client.resolveWorkspace(opts.workspaceId);
    const blob =
      source instanceof Blob
        ? source
        : new Blob([source as BlobPart], opts.contentType ? { type: opts.contentType } : {});
    const form = new FormData();
    form.append('file', blob, opts.filename);
    if (opts.folder_id !== undefined) form.append('folder_id', opts.folder_id);
    if (opts.name !== undefined) form.append('name', opts.name);
    return this.client.request<WorkspaceAsset>('POST', `/workspaces/${ws}/assets`, { body: form });
  }

  /** Ordena provisionales de Webi (mueve las usadas, borra las huérfanas). `apply=false` = dry-run. */
  cleanupProvisional(apply = false, opts: { workspaceId?: number } = {}): Promise<WorkspaceAssetCleanupResponseDto> {
    const ws = this.client.resolveWorkspace(opts.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/assets/provisional-cleanup`, { body: { apply } });
  }

  /** Renombra o mueve de carpeta un asset. */
  update(
    assetId: string,
    params: { name?: string; folder_id?: string | null },
    opts: { workspaceId?: number } = {},
  ): Promise<WorkspaceAsset> {
    const ws = this.client.resolveWorkspace(opts.workspaceId);
    return this.client.request<WorkspaceAsset>('PATCH', `/workspaces/${ws}/assets/${assetId}`, { body: params });
  }

  /** Borra el asset (también de storage). */
  delete(assetId: string, opts: { workspaceId?: number } = {}): Promise<WorkspaceAssetDeletedResponseDto> {
    const ws = this.client.resolveWorkspace(opts.workspaceId);
    return this.client.request('DELETE', `/workspaces/${ws}/assets/${assetId}`);
  }

  /**
   * El texto que Met ya sacó de un archivo: el markdown de un PDF o documento, o
   * la transcripción de un audio. `url` es el de un asset o el de un adjunto de
   * un mensaje (`attachments[].url`). Llega por tramos: si `has_more`, pide el
   * siguiente con `offset: next_offset`. No vuelve a extraer ni consume Energía.
   * Scope `files:read`.
   */
  extractedText(
    url: string,
    params: { offset?: number; max_chars?: number; workspaceId?: number } = {},
  ): Promise<FileExtractionDto> {
    const { workspaceId, ...query } = params;
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<FileExtractionDto>('GET', `/workspaces/${ws}/file-extractions`, {
      query: { url, ...query },
    });
  }
}
