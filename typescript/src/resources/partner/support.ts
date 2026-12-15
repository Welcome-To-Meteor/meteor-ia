import type { MetClient } from '../../core/client.js';

/**
 * Estados de un ticket de soporte. `resolved` es el final: un ticket resuelto no
 * se reabre. El servidor no acepta `closed`, que ya no existe.
 */
export type PartnerTicketStatus =
  | 'new'
  | 'in_progress'
  | 'waiting_client'
  | 'resolved';

/** Datos para abrir un ticket. */
export interface PartnerTicketCreateParams {
  subject: string;
  description: string;
  /**
   * Workspace del cliente, que debe estar en tu cartera. Omitirlo abre un ticket
   * propio del partner hacia Meteor.
   */
  workspace_id?: number;
  /** Id del motivo (ver `reasons()`). */
  reason_id?: number;
  /** Motivo libre, si ninguno del catálogo aplica. */
  reason_other?: string;
}

/**
 * `met.partner.support` — tickets de soporte (scopes `partner:support:read` y
 * `partner:support:write`). Ves y gestionas tus tickets propios y los de los
 * clientes de tu cartera.
 *
 * Con `workspace_id` el ticket se abre a nombre de un cliente y ese cliente lo ve
 * en su Met; sin él es un ticket tuyo hacia Meteor. Las notas internas del equipo
 * de Meteor nunca salen por esta superficie, y los tickets de prioridad crítica
 * los gestiona solo Meteor.
 *
 * Requiere una key de partner (`owner_type='partner'`). Una key de workspace no
 * puede portar scopes `partner:*` (D4).
 */
export class PartnerSupportResource {
  constructor(private readonly client: MetClient) {}

  /** Catálogo de motivos para abrir un ticket. */
  reasons(): Promise<unknown> {
    return this.client.request('GET', '/partner/tickets/reasons');
  }

  /** Lista tus tickets y los de los clientes de tu cartera. */
  list(params: { limit?: number } = {}): Promise<unknown> {
    return this.client.request('GET', '/partner/tickets', {
      query: { limit: params.limit },
    });
  }

  /** Detalle del ticket con su hilo de mensajes. */
  get(id: number): Promise<unknown> {
    return this.client.request('GET', `/partner/tickets/${id}`);
  }

  /** Abre un ticket. */
  create(params: PartnerTicketCreateParams): Promise<unknown> {
    return this.client.request('POST', '/partner/tickets', { body: params });
  }

  /** Responde en el hilo del ticket. */
  reply(id: number, body: string): Promise<unknown> {
    return this.client.request('POST', `/partner/tickets/${id}/messages`, { body: { body } });
  }

  /** Cambia el estado del ticket. Los críticos los gestiona solo Meteor. */
  updateStatus(id: number, status: PartnerTicketStatus): Promise<unknown> {
    return this.client.request('PATCH', `/partner/tickets/${id}/status`, { body: { status } });
  }
}
