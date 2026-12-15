import type { ReminderCancelResponseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import type { CreateReminderParams, Reminder, UpdateReminderParams } from './types.js';

/**
 * `met.reminders` — recordatorios: envíos de plantilla WhatsApp agendados a un
 * contacto (scopes `reminders:read`/`reminders:write`). Rutas planas: operan sobre
 * el workspace de la API key.
 */
export class RemindersResource {
  constructor(private readonly client: MetClient) {}

  /** Lista los recordatorios; filtrable por contacto y estado. */
  list(params: { contactId?: number; status?: string } = {}): Promise<Reminder[]> {
    return this.client.request<Reminder[]>('GET', '/reminders', {
      query: { contact_id: params.contactId, status: params.status },
    });
  }

  /**
   * Itera TODOS los recordatorios, por `scheduled_for` ascendente (auto-paginado).
   * `list()` se corta en 100; esto sigue hasta el último.
   */
  iterate(params: { contactId?: number; status?: string; limit?: number } = {}): AsyncGenerator<Reminder> {
    return this.client.paginateList<Reminder>('/reminders', {
      contact_id: params.contactId,
      status: params.status,
      limit: params.limit,
    });
  }

  create(params: CreateReminderParams): Promise<Reminder> {
    return this.client.request<Reminder>('POST', '/reminders', { body: params });
  }

  /** Edita un recordatorio pendiente (fecha/hora, texto, nota). */
  update(id: number, params: UpdateReminderParams): Promise<Reminder> {
    return this.client.request<Reminder>('PATCH', `/reminders/${id}`, { body: params });
  }

  /** Cancela un recordatorio pendiente. */
  cancel(id: number): Promise<ReminderCancelResponseDto> {
    return this.client.request('DELETE', `/reminders/${id}`);
  }
}
