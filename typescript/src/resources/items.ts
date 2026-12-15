import type { ContentBlockRemovedResponseDto, ContentBlockResponseDto, ItemCommentFileAttachmentDto, ItemCommentMessageResponseDto, ItemCommentResponseDto, ItemCommentRowResponseDto, ItemContentResponseDto, ItemContentUploadResponseDto, ItemImageUploadResponseDto, ItemImportResultDto, ItemLinkResponseDto, ItemMessageResponseDto, ItemOkResponseDto, ItemThumbnailResponseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import type { Item, Paginated } from './types.js';

function toBlob(source: Blob | ArrayBuffer | ArrayBufferView, contentType?: string): Blob {
  return source instanceof Blob ? source : new Blob([source as BlobPart], contentType ? { type: contentType } : {});
}

/** `met.items.comments` — comentarios de un item. */
class ItemCommentsResource {
  constructor(private readonly client: MetClient) {}

  list(itemId: number): Promise<ItemCommentResponseDto[]> {
    return this.client.request('GET', `/items/${itemId}/comments`);
  }

  /**
   * Itera TODOS los comentarios del item, del más antiguo al más nuevo
   * (auto-paginado). Con `field` recorre el hilo de esa celda.
   */
  iterate(itemId: number, params: { field?: string; limit?: number } = {}): AsyncGenerator<ItemCommentResponseDto> {
    return this.client.paginateList(`/items/${itemId}/comments`, { field: params.field, limit: params.limit });
  }

  create(itemId: number, body: Record<string, unknown>): Promise<ItemCommentRowResponseDto> {
    return this.client.request('POST', `/items/${itemId}/comments`, { body });
  }

  delete(itemId: number, commentId: number): Promise<ItemCommentMessageResponseDto> {
    return this.client.request('DELETE', `/items/${itemId}/comments/${commentId}`);
  }

  /** Adjunta un archivo a un comentario (multipart). */
  upload(
    itemId: number,
    source: Blob | ArrayBuffer | ArrayBufferView,
    opts: { filename: string; contentType?: string },
  ): Promise<ItemCommentFileAttachmentDto> {
    const form = new FormData();
    form.append('file', toBlob(source, opts.contentType), opts.filename);
    return this.client.request('POST', `/items/${itemId}/comments/upload`, { body: form });
  }
}

/** `met.items.content` — bloques de contenido (documento) de un item. */
class ItemContentResource {
  constructor(private readonly client: MetClient) {}

  get(itemId: number): Promise<ItemContentResponseDto> {
    return this.client.request('GET', `/items/${itemId}/content`);
  }

  /** Reemplaza el contenido completo. */
  replace(itemId: number, body: Record<string, unknown>): Promise<ContentBlockResponseDto[]> {
    return this.client.request('PUT', `/items/${itemId}/content`, { body });
  }

  addBlock(itemId: number, body: Record<string, unknown>): Promise<ContentBlockResponseDto> {
    return this.client.request('POST', `/items/${itemId}/content/blocks`, { body });
  }

  updateBlock(itemId: number, blockId: string, body: Record<string, unknown>): Promise<ContentBlockResponseDto> {
    return this.client.request('PATCH', `/items/${itemId}/content/blocks/${blockId}`, { body });
  }

  removeBlock(itemId: number, blockId: string): Promise<ContentBlockRemovedResponseDto> {
    return this.client.request('DELETE', `/items/${itemId}/content/blocks/${blockId}`);
  }

  reorder(itemId: number, order: string[]): Promise<ContentBlockResponseDto[]> {
    return this.client.request('POST', `/items/${itemId}/content/reorder`, { body: { order } });
  }

  /** Sube una imagen para insertar en el contenido (multipart). */
  uploadImage(
    itemId: number,
    source: Blob | ArrayBuffer | ArrayBufferView,
    opts: { filename: string; contentType?: string },
  ): Promise<ItemContentUploadResponseDto> {
    const form = new FormData();
    form.append('file', toBlob(source, opts.contentType), opts.filename);
    return this.client.request('POST', `/items/${itemId}/content/upload-image`, { body: form });
  }
}

/** `met.items.links` — vínculos entre items. */
class ItemLinksResource {
  constructor(private readonly client: MetClient) {}

  list(itemId: number): Promise<ItemLinkResponseDto[]> {
    return this.client.request('GET', `/items/${itemId}/links`);
  }

  /** Itera TODOS los vínculos del item, en los dos sentidos (auto-paginado). */
  iterate(itemId: number, params: { limit?: number } = {}): AsyncGenerator<ItemLinkResponseDto> {
    return this.client.paginateList(`/items/${itemId}/links`, { limit: params.limit });
  }

  create(itemId: number, body: Record<string, unknown>): Promise<ItemLinkResponseDto> {
    return this.client.request('POST', `/items/${itemId}/links`, { body });
  }

  delete(linkId: number): Promise<ItemMessageResponseDto> {
    return this.client.request('DELETE', `/item-links/${linkId}`);
  }
}

/**
 * `met.items` — registros de una colección (scopes `items:read`/`items:write`).
 * Cada item pertenece a una colección (o es "huérfano" a nivel workspace).
 * Sub-recursos: `items.comments`, `items.content`, `items.links`.
 */
export class ItemsResource {
  /** Comentarios de un item. */
  readonly comments: ItemCommentsResource;
  /** Bloques de contenido (documento) de un item. */
  readonly content: ItemContentResource;
  /** Vínculos entre items. */
  readonly links: ItemLinksResource;

  constructor(private readonly client: MetClient) {
    this.comments = new ItemCommentsResource(client);
    this.content = new ItemContentResource(client);
    this.links = new ItemLinksResource(client);
  }

  /** Una página de items de una colección. */
  list(collectionId: number, params: { limit?: number; starting_after?: string } = {}): Promise<Paginated<Item>> {
    return this.client.request<Paginated<Item>>('GET', `/collections/${collectionId}/items`, {
      query: { limit: params.limit, starting_after: params.starting_after },
    });
  }

  /** Itera TODOS los items de una colección (auto-paginado). */
  iterate(collectionId: number, params: { limit?: number } = {}): AsyncGenerator<Item> {
    return this.client.paginate<Item>(`/collections/${collectionId}/items`, { query: { limit: params.limit } });
  }

  retrieve(id: number): Promise<Item> {
    return this.client.request<Item>('GET', `/items/${id}`);
  }

  /** Items huérfanos (sin colección) del workspace. */
  findOrphans(params: { limit?: number; workspaceId?: number } = {}): Promise<Item[]> {
    return this.client.request<Item[]>('GET', '/items/orphans', { query: { limit: params.limit } });
  }

  /**
   * Busca items en todo el workspace por texto. Es búsqueda **léxica** (coincidencia
   * de texto sobre los campos), NO semántica/vectorial: no hay embeddings ni
   * ranking por similitud de significado — buscá por las palabras que aparecen.
   */
  search(query: string, params: { limit?: number; workspaceId?: number } = {}): Promise<Item[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Item[]>('GET', `/workspaces/${ws}/items/search`, {
      query: { q: query, limit: params.limit },
    });
  }

  /**
   * Recorre todos los resultados de una búsqueda.
   *
   * Este endpoint pagina por `page` y no por `offset` — de ahí el `modo`. Es la clase de
   * diferencia que no se nota hasta que el bucle devuelve siempre lo mismo.
   */
  iterateSearch(
    query: string,
    params: { limit?: number; workspaceId?: number } = {},
  ): AsyncGenerator<Item> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.paginateOffset<Item>(`/workspaces/${ws}/items/search`, {
      limit: params.limit,
      modo: 'page',
      query: { q: query },
    });
  }

  create(collectionId: number, body: Record<string, unknown>): Promise<Item> {
    return this.client.request<Item>('POST', `/collections/${collectionId}/items`, { body });
  }

  /**
   * Crea un item huérfano (sin colección) a nivel workspace.
   *
   * @deprecated Deja de responder el 2027-04-08. Usa `create` (`POST /collections/{collectionId}/items`).
   */
  createOrphan(body: Record<string, unknown>, params: { workspaceId?: number } = {}): Promise<Item> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Item>('POST', `/workspaces/${ws}/items`, { body });
  }

  /** Importa items en lote a una colección (CSV/JSON mapeado). */
  import(collectionId: number, body: Record<string, unknown>): Promise<ItemImportResultDto> {
    return this.client.request('POST', `/collections/${collectionId}/items/import`, { body });
  }

  /** Reemplaza el item (PUT). */
  update(collectionId: number, id: number, body: Record<string, unknown>): Promise<Item> {
    return this.client.request<Item>('PUT', `/collections/${collectionId}/items/${id}`, { body });
  }

  /** Merge parcial del item (PATCH): solo pisa los campos enviados. */
  patchMerge(collectionId: number, id: number, body: Record<string, unknown>): Promise<Item> {
    return this.client.request<Item>('PATCH', `/collections/${collectionId}/items/${id}`, { body });
  }

  /**
   * Actualiza un solo campo del item.
   *
   * @deprecated Deja de responder el 2027-04-08. Usa `patchMerge` (`PATCH /collections/{collectionId}/items/{id}` con `data`).
   */
  patchField(collectionId: number, id: number, field: string, value: unknown): Promise<Item> {
    return this.client.request<Item>('PATCH', `/collections/${collectionId}/items/${id}/field`, {
      body: { field, value },
    });
  }

  setStatus(id: number, status: string): Promise<Item> {
    return this.client.request<Item>('PATCH', `/items/${id}/status`, { body: { status } });
  }

  /** Fija el código legible del item. */
  setCode(id: number, code: string): Promise<Item> {
    return this.client.request<Item>('PATCH', `/items/${id}/code`, { body: { code } });
  }

  /** Cambia la visibilidad del item (`private`/`visible`/`listed`). */
  setVisibility(id: number, visibility: string): Promise<Item> {
    return this.client.request<Item>('PATCH', `/items/${id}/visibility`, { body: { visibility } });
  }

  /** Sube una imagen asociada al item (multipart). */
  uploadImage(
    id: number,
    source: Blob | ArrayBuffer | ArrayBufferView,
    opts: { filename: string; contentType?: string },
  ): Promise<ItemImageUploadResponseDto> {
    const form = new FormData();
    form.append('file', toBlob(source, opts.contentType), opts.filename);
    return this.client.request('POST', `/items/${id}/upload-image`, { body: form });
  }

  /** Sube/reemplaza la miniatura del item (multipart). */
  uploadThumbnail(
    id: number,
    source: Blob | ArrayBuffer | ArrayBufferView,
    opts: { filename: string; contentType?: string },
  ): Promise<ItemThumbnailResponseDto> {
    const form = new FormData();
    form.append('file', toBlob(source, opts.contentType), opts.filename);
    return this.client.request('POST', `/items/${id}/thumbnail`, { body: form });
  }

  clearThumbnail(id: number): Promise<ItemOkResponseDto> {
    return this.client.request('DELETE', `/items/${id}/thumbnail`);
  }

  delete(id: number): Promise<ItemMessageResponseDto> {
    return this.client.request('DELETE', `/items/${id}`);
  }
}
