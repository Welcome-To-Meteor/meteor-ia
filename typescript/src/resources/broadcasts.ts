import type { BaseSubidaDto, BroadcastListaPreviewDto, BroadcastRecipientDto, BroadcastRecipientPageDto, CreateBroadcastListaDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import type {
  Broadcast,
  BroadcastPreviewCount,
  CreateBroadcastParams,
  SegmentCondition,
  UpdateBroadcastParams,
} from './types.js';

/**
 * `met.broadcasts` — difusiones: ejecutar un flujo publicado sobre un segmento de
 * contactos. Leer requiere `channels:read`; crear/editar/cancelar, `channels:send`.
 */
export class BroadcastsResource {
  constructor(private readonly client: MetClient) {}

  /** Lista las difusiones del workspace. */
  list(workspaceId?: number): Promise<Broadcast[]> {
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<Broadcast[]>('GET', `/workspaces/${ws}/broadcasts`);
  }

  /**
   * Itera TODAS las difusiones (auto-paginado). Cada plantilla trae sus corridas
   * en `runs`; `list()` se corta en 500 filas.
   */
  iterate(params: { workspaceId?: number; limit?: number } = {}): AsyncGenerator<Broadcast> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.paginateList<Broadcast>(`/workspaces/${ws}/broadcasts`, { limit: params.limit });
  }

  /** Detalle de una difusión con sus métricas. */
  retrieve(id: string, workspaceId?: number): Promise<Broadcast> {
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<Broadcast>('GET', `/workspaces/${ws}/broadcasts/${id}`);
  }

  /**
   * Una página de destinatarios de una difusión, con el resultado REAL de su
   * mensaje (`outcome`) y el acuse de WhatsApp aunque el flujo siga en curso.
   * Sin nombres ni teléfonos. Sigue `next_cursor` en `starting_after` hasta que
   * `has_more` sea `false`, o usa `iterateRecipients()`. Scope `channels:read`.
   */
  recipients(
    id: string,
    params: { limit?: number; starting_after?: string; workspaceId?: number } = {},
  ): Promise<BroadcastRecipientPageDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<BroadcastRecipientPageDto>('GET', `/workspaces/${ws}/broadcasts/${id}/recipients`, {
      query: { paginate: true, limit: params.limit, starting_after: params.starting_after },
    });
  }

  /** Itera TODOS los destinatarios de una difusión (auto-paginado). */
  iterateRecipients(
    id: string,
    params: { limit?: number; workspaceId?: number } = {},
  ): AsyncGenerator<BroadcastRecipientDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.paginateList<BroadcastRecipientDto>(`/workspaces/${ws}/broadcasts/${id}/recipients`, {
      limit: params.limit,
    });
  }

  /** Cuenta los contactos que cumplen un segmento, sin crear nada. */
  previewCount(filters: SegmentCondition[] = [], workspaceId?: number): Promise<BroadcastPreviewCount> {
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<BroadcastPreviewCount>(
      'POST',
      `/workspaces/${ws}/broadcasts/preview-count`,
      { body: { filters } },
    );
  }

  /** Crea una difusión (queda programada o "ahora" según `send_mode`). */
  create(params: CreateBroadcastParams, workspaceId?: number): Promise<Broadcast> {
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<Broadcast>('POST', `/workspaces/${ws}/broadcasts`, { body: params });
  }

  /**
   * Vista previa de una difusión a una base subida: cuántas filas son válidas y
   * cuáles se descartan, sin enviar nada ni crear contactos. Scope `channels:send`.
   */
  previewLista(base: BaseSubidaDto, workspaceId?: number): Promise<BroadcastListaPreviewDto> {
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<BroadcastListaPreviewDto>('POST', `/workspaces/${ws}/broadcasts/lista/preview`, {
      body: base,
    });
  }

  /**
   * Crea una difusión a una base subida (teléfonos que no son contactos del
   * workspace). No crea contactos: el contacto nace cuando la persona contesta.
   * Scope `channels:send`.
   */
  createLista(params: CreateBroadcastListaDto, workspaceId?: number): Promise<Broadcast> {
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<Broadcast>('POST', `/workspaces/${ws}/broadcasts/lista`, { body: params });
  }

  /** Edita una difusión (solo en estado draft/scheduled). */
  update(id: string, params: UpdateBroadcastParams, workspaceId?: number): Promise<Broadcast> {
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<Broadcast>('PUT', `/workspaces/${ws}/broadcasts/${id}`, { body: params });
  }

  /** Cancela una difusión programada o en curso. */
  cancel(id: string, workspaceId?: number): Promise<Broadcast> {
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<Broadcast>('POST', `/workspaces/${ws}/broadcasts/${id}/cancel`);
  }

  /** Borra una difusión y sus destinatarios. */
  remove(id: string, workspaceId?: number): Promise<{ success?: boolean; [key: string]: unknown }> {
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request('DELETE', `/workspaces/${ws}/broadcasts/${id}`);
  }
}
