import type { InboundWebhookDto, UpdateMappingsDto, WebhookConnectedFlowResponseDto, WebhookDeletedResponseDto, WebhookDeliveryDto, WebhookEndpointDeletedResponseDto, WebhookSampleDto, WebhookSecretRotatedResponseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import type {
  CreateWebhookParams,
  CreateWebhookSubscriptionParams,
  UpdateWebhookParams,
  UpdateWebhookSubscriptionParams,
  Webhook,
  WebhookDelivery,
  WebhookEvent,
  WebhookEventType,
  WebhookSubscription,
} from './types.js';
import { constructEvent as verifyConstructEvent, type MetWebhookEvent } from '../core/webhooks-verify.js';

/**
 * `met.webhooks` — webhooks **entrantes** del workspace (scope `webhooks:manage`).
 *
 * Registran un endpoint en Meteor que dispara una tarea o emite un evento
 * cuando un tercero le hace POST. El secret HMAC se devuelve UNA sola vez
 * (al crear con `verifier_type='hmac_sha256'` o al rotarlo).
 *
 * Para los webhooks **salientes** (Meteor → tu servidor) usa `constructEvent`
 * para verificar la firma HMAC de cada entrega (§3.11, F4.2).
 */
export class WebhooksResource {
  /**
   * Suscripciones a eventos **salientes** (Meteor → tu servidor). Registra tu
   * endpoint para recibir eventos por push en vez de hacer polling.
   */
  readonly subscriptions: WebhookSubscriptionsResource;

  constructor(private readonly client: MetClient) {
    this.subscriptions = new WebhookSubscriptionsResource(client);
  }

  list(params: { workspaceId?: number } = {}): Promise<Webhook[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Webhook[]>('GET', `/workspaces/${ws}/webhooks`);
  }

  retrieve(id: number, params: { workspaceId?: number } = {}): Promise<Webhook> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Webhook>('GET', `/workspaces/${ws}/webhooks/${id}`);
  }

  /** Crea un webhook entrante libre. Devuelve el `secret` si es HMAC. */
  create(params: CreateWebhookParams): Promise<Webhook> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    const { workspaceId: _ws, ...body } = params;
    return this.client.request<Webhook>('POST', `/workspaces/${ws}/webhooks`, { body });
  }

  update(id: number, params: UpdateWebhookParams & { workspaceId?: number }): Promise<Webhook> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    const { workspaceId: _ws, ...body } = params;
    return this.client.request<Webhook>('PUT', `/workspaces/${ws}/webhooks/${id}`, { body });
  }

  delete(id: number, params: { workspaceId?: number } = {}): Promise<WebhookDeletedResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('DELETE', `/workspaces/${ws}/webhooks/${id}`);
  }

  /** Rota el secret HMAC (invalida el anterior). Devuelve el nuevo `secret` una vez. */
  rotateSecret(id: number, params: { workspaceId?: number } = {}): Promise<Webhook> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Webhook>('POST', `/workspaces/${ws}/webhooks/${id}/rotate-secret`, { noIdempotency: true });
  }

  /** Log de entregas recibidas por este webhook (default 50, máx 200). */
  events(id: number, params: { limit?: number; workspaceId?: number } = {}): Promise<WebhookEvent[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<WebhookEvent[]>('GET', `/workspaces/${ws}/webhooks/${id}/events`, {
      query: { limit: params.limit },
    });
  }

  /** Último payload recibido (útil para configurar el mapeo). */
  sample(id: number, params: { workspaceId?: number } = {}): Promise<WebhookSampleDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/webhooks/${id}/sample`);
  }

  /** Conecta el webhook a un flujo (lo ejecuta al recibir). */
  connectFlow(id: number, flowId: string, params: { workspaceId?: number } = {}): Promise<WebhookConnectedFlowResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('PUT', `/workspaces/${ws}/webhooks/${id}/flow`, { body: { flow_id: flowId } });
  }

  /** Desconecta el flujo del webhook. */
  disconnectFlow(id: number, params: { workspaceId?: number } = {}): Promise<WebhookConnectedFlowResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('DELETE', `/workspaces/${ws}/webhooks/${id}/flow`);
  }

  /** Actualiza el mapeo de campos del payload entrante (cuerpo: `UpdateMappingsDto`). */
  updateMappings(id: number, body: Record<string, unknown>, params: { workspaceId?: number } = {}): Promise<InboundWebhookDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('PUT', `/workspaces/${ws}/webhooks/${id}/mappings`, { body });
  }

  /**
   * Verifica la firma de un evento **saliente** (Meteor → tu servidor, §3.11) y
   * devuelve el evento parseado. Lanza `MetSignatureVerificationError` si la firma
   * no verifica — tu handler debe responder 400 y NO procesar. No hace red.
   *
   * ```ts
   * app.post('/webhooks/met', (req, res) => {
   *   let event;
   *   try {
   *     event = met.webhooks.constructEvent(req.rawBody, req.headers['x-met-signature'], WHSEC);
   *   } catch { return res.status(400).send('bad signature'); }
   *   if (event.type === 'run.completed') { ... }
   *   res.sendStatus(200);
   * });
   * ```
   */
  constructEvent<T = MetWebhookEvent>(
    payload: string | Buffer,
    signature: string,
    secret: string,
    opts: { toleranceSec?: number } = {},
  ): T {
    return verifyConstructEvent<T>(payload, signature, secret, opts);
  }
}

/**
 * `met.webhooks.subscriptions` — suscripciones a eventos **salientes** (§3.11).
 * Registra tu endpoint (scope `webhooks:manage`) para que Meteor le haga POST
 * firmado (`X-Met-Signature`) cuando ocurra un evento. Rutas planas: operan
 * sobre el workspace de la API key.
 */
export class WebhookSubscriptionsResource {
  constructor(private readonly client: MetClient) {}

  /** Catálogo de tipos de evento a los que puedes suscribirte. */
  eventTypes(): Promise<{ object: 'list'; data: Array<{ type: WebhookEventType; description: string; scope: string }> }> {
    return this.client.request('GET', '/webhook-endpoints/event-types');
  }

  list(): Promise<WebhookSubscription[]> {
    return this.client.request<WebhookSubscription[]>('GET', '/webhook-endpoints');
  }

  /**
   * Registra un endpoint. Devuelve el `secret` de firma UNA sola vez — guárdalo
   * para verificar las entregas con `met.webhooks.constructEvent`.
   * `enabled_events`: lista de tipos (o `['*']` para todos).
   */
  create(params: CreateWebhookSubscriptionParams): Promise<WebhookSubscription> {
    return this.client.request<WebhookSubscription>('POST', '/webhook-endpoints', {
      body: { url: params.url, enabled_events: params.enabled_events, description: params.description },
    });
  }

  /**
   * Cambia los eventos, la URL o la descripción de un endpoint **sin cambiar su
   * secreto**: tu verificación de firma sigue igual. `enabled_events` reemplaza
   * la lista completa, así que para sumar un evento manda la actual más el nuevo:
   *
   * ```ts
   * const [ep] = await met.webhooks.subscriptions.list();
   * await met.webhooks.subscriptions.update(ep.id, {
   *   enabled_events: [...ep.enabled_events, 'contact.message.failed'],
   * });
   * ```
   */
  update(id: string, params: UpdateWebhookSubscriptionParams): Promise<WebhookSubscription> {
    return this.client.request<WebhookSubscription>('PATCH', `/webhook-endpoints/${id}`, { body: params });
  }

  delete(id: string): Promise<WebhookEndpointDeletedResponseDto> {
    return this.client.request('DELETE', `/webhook-endpoints/${id}`);
  }

  /** Envía una entrega de prueba firmada al endpoint. */
  sendTest(id: string): Promise<WebhookDeliveryDto> {
    return this.client.request('POST', `/webhook-endpoints/${id}/test`, { noIdempotency: true });
  }

  /**
   * Cambia el secreto de firma sin perder entregas.
   *
   * Devuelve el secreto NUEVO una sola vez, igual que al crear. Durante la
   * ventana de solapamiento (`overlap_hours`, 24 por defecto) cada entrega viaja
   * con DOS firmas `v1` en `X-Met-Signature` —la del nuevo y la del anterior— y
   * `met.webhooks.constructEvent` verifica con cualquiera de los dos. Así puedes
   * desplegar el secreto nuevo cuando te quede cómodo, no en el mismo segundo.
   *
   * Con `overlap_hours: 0` el anterior deja de valer en el acto: es la rotación
   * de emergencia, para cuando el secreto se filtró.
   */
  rotateSecret(
    id: string,
    params: { overlap_hours?: number } = {},
  ): Promise<WebhookSecretRotatedResponseDto> {
    return this.client.request<WebhookSecretRotatedResponseDto>(
      'POST',
      `/webhook-endpoints/${id}/rotate-secret`,
      { body: params, noIdempotency: true },
    );
  }

  /** Log de intentos de entrega del endpoint. */
  deliveries(id: string, params: { limit?: number } = {}): Promise<WebhookDelivery[]> {
    return this.client.request<WebhookDelivery[]>('GET', `/webhook-endpoints/${id}/deliveries`, {
      query: { limit: params.limit },
    });
  }

  /** Reintenta manualmente una entrega puntual. */
  retryDelivery(id: string, deliveryId: string): Promise<WebhookDeliveryDto> {
    return this.client.request('POST', `/webhook-endpoints/${id}/deliveries/${deliveryId}/retry`, { noIdempotency: true });
  }
}
