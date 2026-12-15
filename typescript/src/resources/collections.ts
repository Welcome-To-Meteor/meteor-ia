import type { CollectionFieldResponseDto, CollectionMessageResponseDto, CollectionPinResponseDto, CollectionViewResponseDto, CreateFieldDto, UpdateFieldDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import type { Collection, CreateCollectionParams, UpdateCollectionParams } from './types.js';

/**
 * `met.collections` — colecciones de datos estructurados del workspace
 * (scopes `collections:read`/`collections:write`). Los registros de cada
 * colección son `items` (ver `met.items`).
 *
 * `expose_to_agent` controla si el Met puede leer la colección como fuente de
 * datos (default `true`). Ponla en `false` para colecciones internas:
 *
 * ```ts
 * const col = await met.collections.create({ name: 'Notas internas', expose_to_agent: false });
 * await met.collections.update(col.id, { expose_to_agent: true }); // reexponer
 * ```
 */
export class CollectionsResource {
  constructor(private readonly client: MetClient) {}

  list(params: { workspaceId?: number } = {}): Promise<Collection[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Collection[]>('GET', `/workspaces/${ws}/collections`);
  }

  retrieve(id: number): Promise<Collection> {
    return this.client.request<Collection>('GET', `/collections/${id}`);
  }

  create(params: CreateCollectionParams): Promise<Collection> {
    return this.client.request<Collection>('POST', '/collections', { body: params });
  }

  update(id: number, body: UpdateCollectionParams): Promise<Collection> {
    return this.client.request<Collection>('PUT', `/collections/${id}`, { body });
  }

  delete(id: number): Promise<CollectionMessageResponseDto> {
    return this.client.request('DELETE', `/collections/${id}`);
  }

  /**
   * Ancla o desancla la colección del menú lateral.
   *
   * @deprecated Deja de responder el 2027-04-08. Sin reemplazo: es el orden del menú del panel, no un dato del workspace.
   */
  pin(id: number, pinned: boolean): Promise<CollectionPinResponseDto> {
    return this.client.request('PUT', `/collections/${id}/pin`, { body: { pinned } });
  }

  // ── Campos (columnas) de la colección ──

  /** Agrega un campo (columna) a la colección. Cuerpo: `CreateFieldDto`. */
  addField(collectionId: number, body: Record<string, unknown>): Promise<CollectionFieldResponseDto> {
    return this.client.request('POST', `/collections/${collectionId}/fields`, { body });
  }

  /** Actualiza un campo (label, reglas de validación). Cuerpo: `UpdateFieldDto`. */
  updateField(fieldId: number, body: Record<string, unknown>): Promise<CollectionFieldResponseDto> {
    return this.client.request('PATCH', `/fields/${fieldId}`, { body });
  }

  removeField(fieldId: number): Promise<CollectionMessageResponseDto> {
    return this.client.request('DELETE', `/fields/${fieldId}`);
  }

  // ── Vistas guardadas de la colección ──

  listViews(collectionId: number): Promise<CollectionViewResponseDto[]> {
    return this.client.request('GET', `/collections/${collectionId}/views`);
  }

  createView(collectionId: number, body: Record<string, unknown>): Promise<CollectionViewResponseDto> {
    return this.client.request('POST', `/collections/${collectionId}/views`, { body });
  }

  updateView(viewId: number, body: Record<string, unknown>): Promise<CollectionViewResponseDto> {
    return this.client.request('PATCH', `/collection-views/${viewId}`, { body });
  }

  removeView(viewId: number): Promise<CollectionMessageResponseDto> {
    return this.client.request('DELETE', `/collection-views/${viewId}`);
  }

  /**
   * Reordena las vistas guardadas (pestañas arrastrables).
   *
   * @deprecated Deja de responder el 2027-04-08. Sin reemplazo: es el orden del menú del panel, no un dato del workspace.
   */
  reorderViews(collectionId: number, order: number[]): Promise<CollectionViewResponseDto[]> {
    return this.client.request('PATCH', `/collections/${collectionId}/views/reorder`, { body: { order } });
  }
}
