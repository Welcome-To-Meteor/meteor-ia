import type { CreateSupportTicketPublicDto, SupportMessageDto, SupportReasonListDto, SupportTicketDetailDto, SupportTicketDto, SupportTicketListDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

/**
 * `met.support` — tickets de soporte con el equipo de Meteor (scopes
 * `support:read` y `support:write`).
 *
 * Abrir y responder le escriben a una persona del equipo: no los uses para
 * pruebas. Cerrar, reasignar o cambiar la prioridad no existe por API. Una key de
 * test no abre ni responde, y una key de partner tampoco (usa `met.partner`).
 */
export class SupportResource {
  constructor(private readonly client: MetClient) {}

  /** El catálogo de motivos: usa el `id` como `reason_id` al abrir un ticket. */
  reasons(params: { workspaceId?: number } = {}): Promise<SupportReasonListDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<SupportReasonListDto>('GET', `/workspaces/${ws}/support/reasons`);
  }

  /** Una página de tickets, del más nuevo al más viejo. Sigue con `starting_after` = `next_cursor`. */
  list(params: { limit?: number; starting_after?: string; workspaceId?: number } = {}): Promise<SupportTicketListDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<SupportTicketListDto>('GET', `/workspaces/${ws}/support/tickets`, {
      query: { limit: params.limit, starting_after: params.starting_after },
    });
  }

  /** Itera TODOS los tickets (auto-paginado). */
  iterate(params: { limit?: number; workspaceId?: number } = {}): AsyncGenerator<SupportTicketDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.paginate<SupportTicketDto>(`/workspaces/${ws}/support/tickets`, { query: { limit: params.limit } });
  }

  /** El ticket (`TKT-…`) con su descripción y su hilo, sin las notas internas del equipo. */
  retrieve(ticketId: string, params: { workspaceId?: number } = {}): Promise<SupportTicketDetailDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<SupportTicketDetailDto>(
      'GET',
      `/workspaces/${ws}/support/tickets/${encodeURIComponent(ticketId)}`,
    );
  }

  /** Abre un ticket. Manda `reason_id` o `reason`. Devuelve el ticket creado. */
  create(params: CreateSupportTicketPublicDto & { workspaceId?: number }): Promise<SupportTicketDetailDto> {
    const { workspaceId, ...body } = params;
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<SupportTicketDetailDto>('POST', `/workspaces/${ws}/support/tickets`, { body });
  }

  /** Responde en el hilo. Si el equipo esperaba tu respuesta, el ticket vuelve a quedar en curso. */
  reply(ticketId: string, params: { body: string; workspaceId?: number }): Promise<SupportMessageDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<SupportMessageDto>(
      'POST',
      `/workspaces/${ws}/support/tickets/${encodeURIComponent(ticketId)}/messages`,
      { body: { body: params.body } },
    );
  }
}
