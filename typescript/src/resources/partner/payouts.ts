import type { MetClient } from '../../core/client.js';

/**
 * `met.partner.payouts` — payouts (liquidaciones) del partner de la key
 * (scope `partner:payouts:read`). Solo lectura.
 */
export class PartnerPayoutsResource {
  constructor(private readonly client: MetClient) {}

  /** Lista los payouts del partner. Filtra por periodo si se pasa. */
  list(
    params: { page?: number; limit?: number; period_id?: string } = {},
  ): Promise<unknown> {
    return this.client.request('GET', '/partner/payouts', {
      query: { page: params.page, limit: params.limit, period_id: params.period_id },
    });
  }

  /** Resumen de wallet: pendiente / aprobado / pagado / próximo payout. */
  summary(): Promise<unknown> {
    return this.client.request('GET', '/partner/payouts/summary');
  }
}
