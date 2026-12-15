import type { AutopilotPauseResultDto, BudgetResetResultDto, BulkDeleteContactsDto, BulkDeleteResultDto, BulkTagDto, BulkTagResultDto, ContactBudgetDto, ContactDeletedDto, ContactDuplicatesResponseDto, ContactEnrichResultDto, ContactExtractResultDto, ContactImportResultDto, ContactRecordDto, ContactToolCallDto, ContactsDeletedAllDto, CreateWebLeadDto, CreateWebLeadResultDto, ExtractionCatalogResponseDto, FollowupDto, ImportContactsDto, ImportRejectionsResultDto, LinkedItemDto, OkResultDto, ReportImportRejectionsDto, SendTemplateResponseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import type {
  Contact,
  ContactLine,
  ContactMessage,
  ContactNote,
  CreateContactParams,
  CreateContactResult,
  Paginated,
  PipelineSummary,
  TimelineEntry,
  UpdateContactParams,
} from './types.js';

/**
 * `met.contacts` — CRM del workspace de la key (scopes `contacts:read`/`contacts:write`).
 *
 * Las rutas son planas (`/contacts/...`): operan sobre el workspace al que
 * pertenece la API key, no hace falta pasar `workspaceId`.
 */
export class ContactsResource {
  constructor(private readonly client: MetClient) {}

  /** Una página de contactos. Acepta filtros del CRM (estado, canal, búsqueda…). */
  list(params: { limit?: number; starting_after?: string; [key: string]: unknown } = {}): Promise<Paginated<Contact>> {
    return this.client.request<Paginated<Contact>>('GET', '/contacts', { query: params as Record<string, string | number | boolean | undefined> });
  }

  /**
   * Itera TODOS los contactos transparentemente (auto-paginado por cursor).
   *
   * Pide `order=id` desde la primera página: el orden por defecto de `list()` es
   * por recencia de la conversación y se reordena con cada mensaje entrante, así
   * que un barrido sobre él se saltearía contactos. Por id el orden es estable.
   */
  iterate(params: { limit?: number } = {}): AsyncGenerator<Contact> {
    return this.client.paginate<Contact>('/contacts', { query: { limit: params.limit, order: 'id' } });
  }

  retrieve(contactId: number, params: { line_id?: string } = {}): Promise<Contact> {
    return this.client.request<Contact>('GET', `/contacts/${contactId}`, { query: params });
  }

  /**
   * Historia del contacto: cambios de campo, eventos de sistema, notas y tareas
   * en una sola lista ordenada. NO incluye los mensajes de la conversación
   * (para eso, `messages()`).
   *
   * Cursor: `before` = `created_at` de la última entrada recibida.
   */
  timeline(
    contactId: number,
    params: { limit?: number; before?: string } = {},
  ): Promise<{ data: TimelineEntry[]; has_more: boolean }> {
    return this.client.request<{ data: TimelineEntry[]; has_more: boolean }>(
      'GET', `/contacts/${contactId}/timeline`, { query: params },
    );
  }

  /**
   * Totales del embudo por etapa (conteo + suma de montos), calculados en la
   * base sobre TODOS los contactos — no sobre una página.
   *
   * `stage_field`/`amount_field` son campos personalizados del workspace
   * (default `etapa` y `monto`); descubrilos con `met.variables.fieldDefinitions()`.
   */
  pipelineSummary(params: { stage_field?: string; amount_field?: string } = {}): Promise<PipelineSummary> {
    return this.client.request<PipelineSummary>('GET', '/contacts/pipeline-summary', { query: params });
  }

  /**
   * Crea un contacto (requiere `phone` o `email`). Si ya existe uno con esa
   * identidad en el canal lo devuelve sin cambiarlo, con `created: false`.
   * Si esa identidad es de otra persona (otro teléfono) responde 409
   * `contact_identity_conflict`, y con varias coincidencias
   * `contact_identity_ambiguous`: nunca devuelve a otra persona.
   */
  create(params: CreateContactParams): Promise<CreateContactResult> {
    return this.client.request<CreateContactResult>('POST', '/contacts', { body: params });
  }

  /**
   * Actualiza campos del contacto. Acepta `{ data: { $first_name } }` (la forma
   * de la API) y también `first_name`, `phone`… en la raíz, que se pasan a `data`.
   */
  update(contactId: number, params: UpdateContactParams, conversation: { line_id?: string } = {}): Promise<Contact> {
    return this.client.request<Contact>('PATCH', `/contacts/${contactId}`, { body: cuerpoDeUpdate(params), query: conversation });
  }

  delete(contactId: number): Promise<ContactDeletedDto> {
    return this.client.request('DELETE', `/contacts/${contactId}`);
  }

  // ── Mensajes ──

  /** Líneas en las que este contacto tiene conversación, de la más reciente a la más vieja. */
  lines(contactId: number): Promise<ContactLine[]> {
    return this.client.request<ContactLine[]>('GET', `/contacts/${contactId}/lines`);
  }

  /**
   * Historial de mensajes de un contacto, del más viejo al más nuevo.
   *
   * Devuelve un ARRAY, no un sobre paginado: este endpoint no lleva `has_more`.
   * Para retroceder en el hilo, pasa `before` con el id del mensaje más viejo
   * que ya tienes; requiere `limit`.
   */
  messages(contactId: number, params: { limit?: number; before?: number; line_id?: string } = {}): Promise<ContactMessage[]> {
    return this.client.request<ContactMessage[]>('GET', `/contacts/${contactId}/messages`, {
      query: { limit: params.limit, before: params.before, line_id: params.line_id },
    });
  }

  /** Envía un mensaje de texto (máx 10k) al contacto por su canal. */
  sendMessage(contactId: number, content: string, params: { attachments?: unknown[]; line_id?: string } = {}): Promise<ContactMessage> {
    return this.client.request<ContactMessage>('POST', `/contacts/${contactId}/messages`, {
      body: { content, attachments: params.attachments, line_id: params.line_id },
    });
  }

  /** Envía una plantilla de WhatsApp aprobada. */
  sendTemplate(contactId: number, body: Record<string, unknown>): Promise<SendTemplateResponseDto> {
    return this.client.request('POST', `/contacts/${contactId}/messages/template`, { body });
  }

  markRead(contactId: number): Promise<OkResultDto> {
    return this.client.request('POST', `/contacts/${contactId}/mark-read`, { noIdempotency: true, retrySafe: true });
  }

  // ── Autopiloto / handoff (scope `handoff:manage`) ──

  /**
   * Prende o apaga el autopiloto del contacto. Con el autopiloto apagado, el Met
   * deja de responder automáticamente a ese contacto (lo maneja un humano o tu
   * propio loop). Sin `enabled`, alterna el estado actual.
   */
  setAutopilot(contactId: number, enabled?: boolean, conversation: { line_id?: string } = {}): Promise<ContactRecordDto> {
    return this.client.request('POST', `/contacts/${contactId}/autopilot`, {
      body: enabled === undefined ? {} : { enabled },
      query: conversation,
      noIdempotency: true,
    });
  }

  /**
   * Pausa el autopiloto por `minutes` (0 = reanuda ya, máx 525600). Sirve para un
   * handoff temporal a un humano sin apagarlo del todo.
   */
  pauseAutopilot(contactId: number, minutes: number, conversation: { line_id?: string } = {}): Promise<AutopilotPauseResultDto> {
    return this.client.request('POST', `/contacts/${contactId}/autopilot/pause`, {
      body: { minutes },
      query: conversation,
      noIdempotency: true,
      retrySafe: true,
    });
  }

  // ── Tope de gasto por conversación (scopes `conversations:read` / `handoff:manage`) ──

  /**
   * Estado del tope de gasto de esta conversación: si está encendido, cuánto
   * lleva gastado, con cuántas respuestas, desde cuándo se cuenta y si el Met
   * **ya dejó de responder**.
   *
   * `stopped` es la misma decisión que toma la compuerta antes de cada turno,
   * no una comparación aparte: si mostrás algo distinto, le estarías explicando
   * al operador con un número que no es el que silenció al Met.
   *
   * Con el tope apagado en el workspace, `enabled` viene en `false` y
   * `spent_usd` en `0` — no se consulta el gasto.
   */
  budget(contactId: number, conversation: { line_id?: string } = {}): Promise<ContactBudgetDto> {
    return this.client.request<ContactBudgetDto>('GET', `/contacts/${contactId}/budget`, { query: conversation });
  }

  /**
   * Vuelve el contador a cero y deja que el Met retome la conversación.
   *
   * Es la única salida cuando el tope ya lo detuvo: la compuerta no se destraba
   * sola dentro de las 24 horas de silencio, y el contacto está del otro lado
   * esperando. Devuelve `reset_at` —el corte contra el que se cuenta de acá en
   * adelante— para que puedas mostrarlo sin volver a pedir el contacto entero.
   */
  resetBudget(contactId: number, conversation: { line_id?: string } = {}): Promise<BudgetResetResultDto> {
    return this.client.request<BudgetResetResultDto>('POST', `/contacts/${contactId}/budget/reset`, {
      noIdempotency: true,
      query: conversation,
    });
  }

  // ── Notas ──

  notes(contactId: number): Promise<ContactNote[]> {
    return this.client.request<ContactNote[]>('GET', `/contacts/${contactId}/notes`);
  }

  /** Itera TODAS las notas del contacto, de la más reciente a la más vieja (auto-paginado). */
  iterateNotes(contactId: number, params: { limit?: number } = {}): AsyncGenerator<ContactNote> {
    return this.client.paginateList<ContactNote>(`/contacts/${contactId}/notes`, { limit: params.limit });
  }

  createNote(contactId: number, content: string): Promise<ContactNote> {
    return this.client.request<ContactNote>('POST', `/contacts/${contactId}/notes`, { body: { content } });
  }

  // ── Tags ──

  tags(contactId: number): Promise<string[]> {
    return this.client.request<string[]>('GET', `/contacts/${contactId}/tags`);
  }

  addTag(contactId: number, tag: string): Promise<ContactRecordDto> {
    return this.client.request('POST', `/contacts/${contactId}/tags`, { body: { tag } });
  }

  removeTag(contactId: number, tag: string): Promise<ContactRecordDto> {
    return this.client.request('DELETE', `/contacts/${contactId}/tags/${encodeURIComponent(tag)}`);
  }

  // ── Operaciones masivas ──

  /** Conteos del CRM (totales por estado/etapa) sin traer los contactos. */
  counts(): Promise<Record<string, unknown>> {
    return this.client.request('GET', '/contacts/counts');
  }

  /** Todos los valores de tag distintos usados en el workspace. */
  tagsDistinct(): Promise<string[]> {
    return this.client.request<string[]>('GET', '/contacts/tags/distinct');
  }

  /** Importa contactos en lote (CSV/JSON mapeado). El cuerpo sigue `ImportContactsDto`. */
  import(body: Record<string, unknown>): Promise<ContactImportResultDto> {
    return this.client.request('POST', '/contacts/import', { body });
  }

  /** Reporta entradas retenidas. No importa fichas ni envía mensajes. Revisar cada
   * status: unconfirmed NO acredita persistencia; stored/existing no significa leído. */
  reportImportRejections(body: ReportImportRejectionsDto): Promise<ImportRejectionsResultDto> {
    return this.client.request('POST', '/contacts/import-rejections', { body });
  }

  /** Borra contactos en lote (por ids o por filtro). Cuerpo: `BulkDeleteContactsDto`. */
  bulkDelete(body: Record<string, unknown>): Promise<BulkDeleteResultDto> {
    return this.client.request('DELETE', '/contacts/bulk', { body });
  }

  /** Agrega UNA etiqueta a un lote de contactos. Cuerpo: `BulkTagDto` (`{ contact_ids, tag }`, hasta 500 contactos). */
  bulkAddTags(body: Record<string, unknown>): Promise<BulkTagResultDto> {
    return this.client.request('POST', '/contacts/bulk/tags', { body });
  }

  /** Quita UNA etiqueta de un lote de contactos. Cuerpo: `BulkTagDto` (`{ contact_ids, tag }`). */
  bulkRemoveTags(body: Record<string, unknown>): Promise<BulkTagResultDto> {
    return this.client.request('DELETE', '/contacts/bulk/tags', { body });
  }

  // ── IA sobre el contacto (debita energía) ──

  /** Enriquece el contacto con datos inferidos por IA (scope `contacts:write`). */
  enrich(contactId: number): Promise<ContactEnrichResultDto> {
    return this.client.request('POST', `/contacts/${contactId}/enrich`);
  }

  /** Extrae campos estructurados de la conversación del contacto vía IA. */
  extract(contactId: number): Promise<ContactExtractResultDto> {
    return this.client.request('POST', `/contacts/${contactId}/extract`);
  }

  /**
   * Qué campos puede llenar `extract()` en este workspace y cuáles están activos
   * (scope `contacts:read`). Une los campos de sistema con los personalizados de
   * tipo `text`; `active` son los elegidos (o el default) y `max` el tope por
   * extracción. Los de sistema traen `label: null`: su nombre visible lo pones tú.
   */
  extractionCatalog(): Promise<ExtractionCatalogResponseDto> {
    return this.client.request<ExtractionCatalogResponseDto>('GET', '/contacts/extraction-catalog');
  }

  /** Posibles duplicados del contacto (por teléfono/email/nombre). */
  duplicates(contactId: number): Promise<ContactDuplicatesResponseDto> {
    return this.client.request('GET', `/contacts/${contactId}/duplicates`);
  }

  /**
   * Itera TODOS los posibles duplicados, por id (auto-paginado). `duplicates()`
   * trae hasta 50 por criterio; esto no tiene ese tope.
   */
  iterateDuplicates(
    contactId: number,
    params: { limit?: number } = {},
  ): AsyncGenerator<ContactDuplicatesResponseDto['data'][number]> {
    return this.client.paginateList(`/contacts/${contactId}/duplicates`, { limit: params.limit });
  }

  /** Items de colección vinculados al contacto. */
  linkedItems(contactId: number): Promise<LinkedItemDto[]> {
    return this.client.request('GET', `/contacts/${contactId}/linked-items`);
  }

  /** Busca en los mensajes de un contacto por texto. */
  searchMessages(contactId: number, query: string, params: { limit?: number } = {}): Promise<ContactMessage[]> {
    return this.client.request<ContactMessage[]>('GET', `/contacts/${contactId}/messages/search`, {
      query: { q: query, limit: params.limit },
    });
  }

  /** Itera TODAS las coincidencias de la búsqueda, de la más vieja a la más nueva (auto-paginado). */
  iterateSearchMessages(
    contactId: number,
    query: string,
    params: { limit?: number } = {},
  ): AsyncGenerator<ContactMessage> {
    return this.client.paginateList<ContactMessage>(`/contacts/${contactId}/messages/search`, {
      q: query,
      limit: params.limit,
    });
  }

  /**
   * Los seguimientos automáticos del contacto: lo que Met le va a escribir si no
   * responde, y cuándo. Sin `status` trae los pendientes (del próximo al más
   * lejano); `status: 'all'` trae también el historial. Sigue con
   * `starting_after` = `next_cursor`. Scope `conversations:read`.
   */
  followups(
    contactId: number,
    params: { status?: 'pending' | 'sent' | 'cancelled' | 'failed' | 'all'; limit?: number; starting_after?: string } = {},
  ): Promise<{ data: FollowupDto[]; has_more: boolean; next_cursor: string | null }> {
    return this.client.request('GET', `/contacts/${contactId}/followups`, { query: params });
  }

  /**
   * Cancela un seguimiento pendiente del contacto (solo ese paso; los demás de la
   * secuencia siguen). Devuelve el seguimiento con `status: 'cancelled'`. Si ya
   * no estaba pendiente responde 409 `followup_not_pending`. Scope
   * `conversations:write`.
   */
  cancelFollowup(contactId: number, followupId: string): Promise<FollowupDto> {
    return this.client.request<FollowupDto>('DELETE', `/contacts/${contactId}/followups/${encodeURIComponent(followupId)}`);
  }

  /** Tool-calls (llamadas a herramientas del Met) registradas para el contacto. */
  toolCalls(contactId: number, params: { limit?: number } = {}): Promise<ContactToolCallDto[]> {
    return this.client.request('GET', `/contacts/${contactId}/tool-calls`, { query: { limit: params.limit } });
  }

  /**
   * ⚠️ Borra TODOS los contactos del workspace (irreversible). Rara vez lo querés;
   * para un subconjunto usá `bulkDelete`.
   *
   * @deprecated Deja de responder el 2027-04-08. Usa `bulkDelete` con la lista de ids.
   */
  deleteAll(): Promise<ContactsDeletedAllDto> {
    return this.client.request('DELETE', '/contacts');
  }

  /**
   * Crea o completa un lead de formulario web directamente en el CRM, sin pasar
   * por uChat. Deduplica **por teléfono**: si el contacto ya existe lo completa
   * conservando lo que tenía y devuelve `created: false`.
   *
   * ⚠️ **Mandá `tags`, `summary` y `lead_source` si el lead no es del sitio de
   * Meteor.** Sus defaults son los del formulario de demostración de Meteor
   * (`['s.a.p', 'website-demo']` y «Solicitud de demostración recibida desde
   * meteor.com.co/demo.»), así que omitirlos deja tus contactos con etiquetas y
   * un resumen que no son tuyos.
   */
  createWebLead(params: CreateWebLeadDto): Promise<CreateWebLeadResultDto> {
    return this.client.request<CreateWebLeadResultDto>('POST', '/contacts/web-leads', { body: params });
  }
}

// Claves de la raíz que la API espera dentro de `data`, con su `$` de sistema.
const CAMPOS_DE_SISTEMA: Record<string, string> = {
  name: '$name',
  first_name: '$first_name',
  last_name: '$last_name',
  email: '$email',
  phone: '$phone',
};

/**
 * `PATCH /contacts/:id` solo acepta `{ data }`: con `first_name` en la raíz
 * respondía «first_name no es un campo válido». Pasa lo de la raíz a `data`;
 * si la misma clave viene en los dos lados, gana la de `data`.
 */
export function cuerpoDeUpdate(params: UpdateContactParams): { data: Record<string, unknown> } {
  const { data, ...raiz } = params;
  const desdeRaiz: Record<string, unknown> = {};
  for (const [clave, valor] of Object.entries(raiz)) {
    if (valor === undefined) continue;
    desdeRaiz[CAMPOS_DE_SISTEMA[clave] ?? clave] = valor;
  }
  return { data: { ...desdeRaiz, ...(data ?? {}) } };
}
