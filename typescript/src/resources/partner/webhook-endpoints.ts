import type { MetClient } from '../../core/client.js';
import { constructEvent as verificarYParsear } from '../../core/webhooks-verify.js';

/** Los eventos de partner (contrato 3.123.0; `energy_low` desde 3.152.0; `execution_charged` desde 3.165.0). `*` = todos, incluidos los que se agreguen después. */
export type PartnerWebhookEventType =
  | 'partner.balance.low'
  | 'partner.balance.recharged'
  | 'partner.balance.recharge_failed'
  | 'partner.account.energy_assigned'
  | 'partner.account.energy_returned'
  | 'partner.account.energy_depleted'
  | 'partner.account.energy_low'
  | 'partner.account.execution_charged';

export interface PartnerWebhookEndpoint {
  id: string;
  object: 'partner_webhook_endpoint';
  url: string;
  enabled_events: Array<PartnerWebhookEventType | '*'>;
  description: string | null;
  /** `disabled` = lo apagó el apagado automático (días sin responder bien). */
  status: 'active' | 'disabled';
  created_at: string;
  last_delivery_at: string | null;
  disabled_reason: string | null;
}

export interface PartnerWebhookEndpointCreated extends PartnerWebhookEndpoint {
  /** El secreto de firma (`whsec_…`). Viaja UNA sola vez: guárdalo. */
  secret: string;
}

export interface PartnerWebhookDelivery {
  id: string;
  event_id: string;
  event_type: string;
  status: 'pending' | 'succeeded' | 'failed';
  attempts: number;
  response_status: number | null;
  error: string | null;
  created_at: string;
  delivered_at: string | null;
}

/** Un evento de partner, ya verificado. Los montos son lo que Meteor te cobra (USD). */
export interface PartnerWebhookEvent {
  id: string;
  object: 'event';
  type: PartnerWebhookEventType;
  created: number;
  livemode: true;
  /** En los `partner.account.*`: `workspace_id` y `external_ref` de la cuenta. */
  data: Record<string, unknown>;
}

/**
 * `met.partner.webhookEndpoints` — los webhooks a nivel de PARTNER (scope
 * `partner:webhooks:manage`, contrato 3.123.0): los avisos de tu saldo global y
 * de tus cuentas (`partner.balance.*`, `partner.account.*`) llegan a tu URL, no
 * solo por correo y panel.
 *
 * Cada entrega viaja firmada en `X-Met-Signature` con HMAC-SHA256, igual que los
 * webhooks de cuenta: verifícala con `constructEvent()` sobre el cuerpo CRUDO.
 */
export class PartnerWebhookEndpointsResource {
  constructor(private readonly client: MetClient) {}

  /** El catálogo de eventos de partner, con cuándo sale cada uno. */
  eventTypes(): Promise<{ object: 'list'; data: Array<{ type: PartnerWebhookEventType; description: string }> }> {
    return this.client.request('GET', '/partner/webhook-endpoints/event-types');
  }

  list(): Promise<{ object: 'list'; data: PartnerWebhookEndpoint[] }> {
    return this.client.request('GET', '/partner/webhook-endpoints');
  }

  /** Registra tu URL. Devuelve el `secret` UNA sola vez. */
  create(params: {
    url: string;
    enabled_events: Array<PartnerWebhookEventType | '*'>;
    description?: string;
  }): Promise<PartnerWebhookEndpointCreated> {
    return this.client.request<PartnerWebhookEndpointCreated>('POST', '/partner/webhook-endpoints', { body: params });
  }

  /** Cambia la URL, los eventos (reemplaza la lista) o la descripción. El secreto no cambia. */
  update(
    id: string,
    params: { url?: string; enabled_events?: Array<PartnerWebhookEventType | '*'>; description?: string | null },
  ): Promise<PartnerWebhookEndpoint> {
    return this.client.request<PartnerWebhookEndpoint>('PATCH', `/partner/webhook-endpoints/${encodeURIComponent(id)}`, { body: params });
  }

  del(id: string): Promise<{ id: string; object: 'partner_webhook_endpoint'; deleted: true }> {
    return this.client.request('DELETE', `/partner/webhook-endpoints/${encodeURIComponent(id)}`);
  }

  /** El registro de entregas de un endpoint (las 50 más nuevas por defecto, máx 100). */
  deliveries(id: string, params: { limit?: number } = {}): Promise<{ object: 'list'; data: PartnerWebhookDelivery[] }> {
    return this.client.request('GET', `/partner/webhook-endpoints/${encodeURIComponent(id)}/deliveries`, {
      query: { limit: params.limit },
    });
  }

  /**
   * Verifica la firma de una entrega y devuelve el evento. Lanza
   * `MetSignatureVerificationError` si la firma no coincide o venció (5 min por
   * defecto): responde 400 y no proceses. `payload` es el cuerpo CRUDO.
   */
  constructEvent(payload: string | Buffer, header: string, secret: string, opts: { toleranceSec?: number } = {}): PartnerWebhookEvent {
    return verificarYParsear<PartnerWebhookEvent>(payload, header, secret, opts);
  }
}
