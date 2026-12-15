import type { MetClient } from '../../core/client.js';

/**
 * `met.partner.commissions` — comisiones del partner de la key
 * (scope `partner:commissions:read`). Solo lectura: crear o editar comisiones
 * por API queda interno (procesos con reconciliación humana, §3.14).
 */
export class PartnerCommissionsResource {
  constructor(private readonly client: MetClient) {}

  /** Lista las comisiones del partner. Filtra por estado si se pasa. */
  list(
    params: { page?: number; limit?: number; status?: string } = {},
  ): Promise<unknown> {
    return this.client.request('GET', '/partner/commissions', {
      query: { page: params.page, limit: params.limit, status: params.status },
    });
  }
}
