import type { EventResponseDto, WebhookEventReplayResponseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import type { MetWebhookEvent } from '../core/webhooks-verify.js';

/**
 * `met.events` — el feed de eventos del workspace (scope `events:read`).
 *
 * `stream()` es la fuente de `met listen`: una suscripción SSE efímera que emite
 * cada evento en vivo (mismos tipos del catálogo de webhooks salientes), filtrada
 * por los scopes de la key. Para entrega garantizada cross-instancia usa un
 * webhook persistente (`met.webhooks.subscriptions`); esto es para el dev-loop y
 * tiempo real sin montar un endpoint.
 */
export class EventsResource {
  constructor(private readonly client: MetClient) {}

  /**
   * Escucha los eventos del workspace en vivo (SSE). `types` opcional para
   * filtrar. Corta con `AbortSignal` o rompiendo el `for await`.
   *
   * ```ts
   * for await (const ev of met.events.stream({ types: ['run.completed', 'contact.message.received'] })) {
   *   console.log(ev.type, ev.data);
   * }
   * ```
   */
  async *stream(params: { types?: string[]; signal?: AbortSignal } = {}): AsyncGenerator<MetWebhookEvent> {
    const query = params.types?.length ? { types: params.types.join(',') } : undefined;
    for await (const frame of this.client.stream('GET', '/events/stream', { query, signal: params.signal })) {
      // El endpoint emite `ready` al abrir y luego `message` por cada evento.
      if (frame.event === 'message') yield frame.data as MetWebhookEvent;
    }
  }

  /**
   * El registro de eventos: los últimos 30 días de eventos del workspace, se
   * hayan entregado a un webhook o no.
   *
   * Es lo que responde «¿y si mi servidor estaba caído el sábado?». Devuelve los
   * MISMOS sobres que emite `stream()` y que se firman en una entrega saliente,
   * con el mismo `id`.
   *
   * Pagina por cursor: `starting_after` con el `id` del último evento visto, y
   * `has_more` para saber si quedan más viejos.
   *
   * ```ts
   * const pagina = await met.events.list({ types: ['run.completed'], limit: 50 });
   * for (const ev of pagina.data) console.log(ev.id, ev.type);
   * ```
   *
   * Solo trae los eventos cuyo scope de lectura porta la key, y una key de
   * prueba solo ve eventos de prueba.
   *
   * Filtros: `contactId` (solo los eventos de ese contacto), `since` (inclusivo)
   * y `until` (exclusivo), en ISO 8601 **con zona** —p. ej.
   * `2026-10-01T00:00:00-05:00`—. Una fecha sin zona o un rango invertido
   * responden 400.
   */
  list(
    params: {
      limit?: number;
      starting_after?: string;
      types?: string[];
      contactId?: number;
      since?: string;
      until?: string;
    } = {},
  ): Promise<{ object: 'list'; data: MetWebhookEvent[]; has_more: boolean }> {
    return this.client.request('GET', '/events', {
      query: {
        limit: params.limit,
        starting_after: params.starting_after,
        types: params.types?.length ? params.types.join(',') : undefined,
        contact_id: params.contactId,
        since: params.since,
        until: params.until,
      },
    });
  }

  /**
   * Un evento del registro por su `id` — el mismo que viajó en la entrega
   * firmada, así que sirve para volver a leer lo que recibiste.
   */
  retrieve(id: string): Promise<MetWebhookEvent> {
    return this.client.request('GET', `/events/${encodeURIComponent(id)}`);
  }

  /**
   * Vuelve a entregar un evento guardado a tus endpoints suscritos.
   *
   * Sirve cuando tu servidor estuvo caído, o cuando arreglaste un error y
   * quieres reprocesar. Crea entregas NUEVAS —no reescribe las viejas— marcadas
   * como reenvío, así que la pantalla de entregas las distingue de las
   * originales. Pide scope `webhooks:manage`, no `events:read`.
   *
   * Con `webhook_endpoint_id` reenvía a un solo endpoint en vez de a todos los que
   * escuchan ese tipo.
   */
  replay(
    id: string,
    params: { webhook_endpoint_id?: string } = {},
  ): Promise<WebhookEventReplayResponseDto> {
    return this.client.request<WebhookEventReplayResponseDto>(
      'POST',
      `/events/${encodeURIComponent(id)}/replay`,
      { body: params, noIdempotency: true },
    );
  }

  /**
   * Historial de CAMBIOS del workspace: qué entidad se tocó, quién y con qué
   * quedó antes y después. Es otra cosa que `list()` —que devuelve los eventos
   * públicos del catálogo— y por eso no se llaman igual.
   */
  changes(params: { limit?: number; workspaceId?: number } = {}): Promise<EventResponseDto[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<EventResponseDto[]>('GET', `/workspaces/${ws}/events`, { query: { limit: params.limit } });
  }

  /**
   * Actividad del workspace (default 50).
   *
   * @deprecated Deja de responder el 2027-04-08. Usa `changes` (`GET /workspaces/{workspaceId}/events`): devuelve lo mismo.
   */
  activity(params: { limit?: number; workspaceId?: number } = {}): Promise<EventResponseDto[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<EventResponseDto[]>('GET', `/workspaces/${ws}/activity`, { query: { limit: params.limit } });
  }

  /** Registro de actividad de un item puntual. */
  itemActivity(itemId: number): Promise<EventResponseDto[]> {
    return this.client.request('GET', `/items/${itemId}/activity`);
  }

  /** Itera TODO el registro de actividad del item, del más nuevo al más viejo (auto-paginado). */
  iterateItemActivity(itemId: number, params: { limit?: number } = {}): AsyncGenerator<EventResponseDto> {
    return this.client.paginateList(`/items/${itemId}/activity`, { limit: params.limit });
  }
}
