import type { WorkspaceMemberDto, WorkspaceMemberListPageDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

/**
 * `met.team` — las personas del workspace (scope `members:read`).
 *
 * Sirve para traducir los `user_id` de eventos, asignaciones y conversaciones al
 * nombre del asesor. Incluye a las personas desactivadas (`is_active: false`),
 * porque siguen apareciendo en el historial. Nunca trae datos de acceso.
 */
export class TeamResource {
  constructor(private readonly client: MetClient) {}

  /**
   * Una página del equipo, ordenada por `id`. Sigue `next_cursor` en
   * `starting_after` hasta que `has_more` sea `false`, o usa `iterate()`.
   */
  list(
    params: { limit?: number; starting_after?: string; workspaceId?: number } = {},
  ): Promise<WorkspaceMemberListPageDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<WorkspaceMemberListPageDto>('GET', `/workspaces/${ws}/team`, {
      query: { limit: params.limit, starting_after: params.starting_after },
    });
  }

  /** Itera TODO el equipo (auto-paginado). */
  iterate(params: { limit?: number; workspaceId?: number } = {}): AsyncGenerator<WorkspaceMemberDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.paginate<WorkspaceMemberDto>(`/workspaces/${ws}/team`, { query: { limit: params.limit } });
  }
}
