import type { MetClient } from '../../core/client.js';

/**
 * `met.partner.clients` — clientes (workspaces) atribuidos al partner de la key
 * (scope `partner:clients:read`). Solo lectura: estado, plan y consumo de cada
 * cliente, tal como los ve el partner en su panel.
 *
 * Requiere una key de partner (`owner_type='partner'`). Una key de workspace no
 * puede portar scopes `partner:*` (D4).
 */
export class PartnerClientsResource {
  constructor(private readonly client: MetClient) {}

  /** Lista los clientes atribuidos, con plan/estado/comisión/energía. */
  list(
    params: { page?: number; limit?: number; search?: string } = {},
  ): Promise<unknown> {
    return this.client.request('GET', '/partner/clients', {
      query: { page: params.page, limit: params.limit, search: params.search },
    });
  }
}
