import type { MetClient } from '../core/client.js';
import type { Conversation, ConversationMessage } from './types.js';
import type { ClosingReasonsResponseDto, CreateQuickReplyDto, ImportQuickRepliesDto, QuickRepliesImportResponseDto, QuickReplyDeletedResponseDto, QuickReplyResponseDto, SetClosingReasonsDto, UpdateQuickReplyDto } from '../core/schema.gen.js';

/**
 * `met.conversations` — LECTURA de las conversaciones del workspace (scope
 * `conversations:read`). Su caso de uso principal es leer la conversación que un
 * Run referencia por `conversation_id`.
 *
 * Enviar mensajes y crear conversaciones NO es público: el camino de ejecución
 * es `met.runs` (§3.10).
 *
 * Acá viven también los **atajos** (`quickReplies`): las respuestas guardadas que
 * una persona del equipo inserta de un golpe en el chat. Son contenido del
 * workspace, no salen a ningún tercero, y por eso alcanzan con
 * `conversations:read` para leerlos y `conversations:write` para editarlos.
 */
export class ConversationsResource {
  constructor(private readonly client: MetClient) {}

  /** Lista las conversaciones del workspace. */
  list(workspaceId?: number): Promise<Conversation[]> {
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<Conversation[]>('GET', `/workspaces/${ws}/conversations`);
  }

  /**
   * Itera TODAS las conversaciones (auto-paginado), de la más nueva a la más vieja
   * por creación. `list()` las ordena por la última actividad y se corta en 50.
   */
  iterate(params: { workspaceId?: number; limit?: number } = {}): AsyncGenerator<Conversation> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.paginateList<Conversation>(`/workspaces/${ws}/conversations`, { limit: params.limit });
  }

  /** Obtiene (o crea) la conversación principal del workspace. */
  main(workspaceId?: number): Promise<Conversation> {
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<Conversation>('GET', `/workspaces/${ws}/conversations/main`);
  }

  /** Mensajes de una conversación. */
  messages(conversationId: number, workspaceId?: number): Promise<ConversationMessage[]> {
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<ConversationMessage[]>(
      'GET',
      `/workspaces/${ws}/conversations/${conversationId}/messages`,
    );
  }

  /**
   * Itera TODOS los mensajes del hilo principal (auto-paginado). Va hacia atrás:
   * la primera página son los más recientes y cada página siguiente, los
   * anteriores; dentro de cada página el orden es cronológico.
   */
  iterateMessages(
    conversationId: number,
    params: { workspaceId?: number; limit?: number } = {},
  ): AsyncGenerator<ConversationMessage> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.paginateList<ConversationMessage>(
      `/workspaces/${ws}/conversations/${conversationId}/messages`,
      { limit: params.limit },
    );
  }

  /**
   * Mensajes de un hilo (thread) del orquestador dentro de una conversación.
   * Los hilos se crean por el camino de ejecución; esto es solo la lectura.
   */
  threadMessages(threadId: number, workspaceId?: number): Promise<ConversationMessage[]> {
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<ConversationMessage[]>('GET', `/workspaces/${ws}/threads/${threadId}/messages`);
  }

  // ── Atajos (respuestas rápidas) ──

  /** Los atajos del workspace. Scope `conversations:read`. */
  quickReplies(): Promise<QuickReplyResponseDto[]> {
    return this.client.request<QuickReplyResponseDto[]>('GET', '/quick-replies');
  }

  /** Crea un atajo. Scope `conversations:write`. */
  createQuickReply(body: CreateQuickReplyDto): Promise<QuickReplyResponseDto> {
    return this.client.request<QuickReplyResponseDto>('POST', '/quick-replies', { body });
  }

  /** Edita un atajo. Solo viajan los campos que mandes. Scope `conversations:write`. */
  updateQuickReply(id: string, body: UpdateQuickReplyDto): Promise<QuickReplyResponseDto> {
    return this.client.request<QuickReplyResponseDto>('PATCH', `/quick-replies/${encodeURIComponent(id)}`, { body });
  }

  /**
   * Crea o actualiza atajos en lote (por ejemplo, desde un CSV), emparejados por
   * `shortcut` sin distinguir mayúsculas. Nunca borra; un atajo que se actualiza
   * conserva sus archivos. Con `dry_run: true` solo dice qué pasaría con cada
   * fila. Scope `conversations:write`.
   */
  importQuickReplies(body: ImportQuickRepliesDto): Promise<QuickRepliesImportResponseDto> {
    return this.client.request<QuickRepliesImportResponseDto>('POST', '/quick-replies/import', { body });
  }

  /** Borra un atajo. Scope `conversations:write`. */
  deleteQuickReply(id: string): Promise<QuickReplyDeletedResponseDto> {
    return this.client.request<QuickReplyDeletedResponseDto>(
      'DELETE',
      `/quick-replies/${encodeURIComponent(id)}`,
    );
  }

  // ── Motivos de cierre ──

  /**
   * Los motivos que el equipo elige al finalizar un chat (Venta exitosa, PQRS…),
   * el modo (`no` / `opcional` / `obligatorio`) y una lista sugerida para arrancar.
   * Scope `conversations:read`.
   */
  closingReasons(): Promise<ClosingReasonsResponseDto> {
    return this.client.request<ClosingReasonsResponseDto>('GET', '/closing-reasons');
  }

  /**
   * Reemplaza la lista completa, en orden. Para renombrar, mover o archivar un
   * motivo, mándalo con su `id`; uno que no viene queda archivado, nunca se borra.
   * Scope `conversations:write`.
   */
  setClosingReasons(body: SetClosingReasonsDto): Promise<ClosingReasonsResponseDto> {
    return this.client.request<ClosingReasonsResponseDto>('PUT', '/closing-reasons', { body });
  }
}
