import type { GroupDto, GroupListPageDto, GroupMessageDto, GroupMessageListPageDto, SendGroupMessageDto, SentGroupMessageDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

export type Group = GroupDto;
export type GroupMessage = GroupMessageDto;

export interface GroupMessageListParams {
  limit?: number;
  starting_after?: string;
  /** Para leer un hilo: el `reply_thread_id` de un mensaje. */
  thread_id?: number;
  workspaceId?: number;
}

export interface GroupListParams {
  limit?: number;
  starting_after?: string;
  workspaceId?: number;
}

/**
 * `met.groups` — los grupos donde personas del negocio y sus Mets trabajan
 * juntos (en Met, «Conversaciones» → «Grupos»; scopes `groups:read` y
 * `groups:write`).
 *
 * Solo los grupos de los que es parte la persona de la sesión o la que
 * representa la key. Cada grupo trae sus miembros separados: `members.people`
 * (con su rol) y `members.mets` (el principal con `main: true`). Se leen sus
 * mensajes y se escribe en ellos como esa persona; un Met responde solo si lo
 * mencionas con @. Crear un grupo o sumar a alguien se hace en Met.
 */
export class GroupsResource {
  constructor(private readonly client: MetClient) {}

  /** Una página, del más nuevo al más viejo. Sigue `next_cursor` en `starting_after`, o usa `iterate()`. */
  list(params: GroupListParams = {}): Promise<GroupListPageDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<GroupListPageDto>('GET', `/workspaces/${ws}/groups`, {
      query: { limit: params.limit, starting_after: params.starting_after },
    });
  }

  /** Itera TODOS los grupos de la persona (auto-paginado). */
  iterate(params: Omit<GroupListParams, 'starting_after'> = {}): AsyncGenerator<Group> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.paginate<Group>(`/workspaces/${ws}/groups`, { query: { limit: params.limit } });
  }

  /** Un grupo con sus miembros. 404 si no existe o la persona no es parte de él. */
  retrieve(groupId: number, params: { workspaceId?: number } = {}): Promise<Group> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Group>('GET', `/workspaces/${ws}/groups/${encodeURIComponent(String(groupId))}`);
  }

  /**
   * Los mensajes de un grupo (`groups:read`): la primera página son los más
   * recientes, en orden cronológico; sigue `next_cursor` en `starting_after`
   * para los anteriores.
   */
  messages(groupId: number, params: GroupMessageListParams = {}): Promise<GroupMessageListPageDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<GroupMessageListPageDto>(
      'GET',
      `/workspaces/${ws}/groups/${encodeURIComponent(String(groupId))}/messages`,
      { query: { limit: params.limit, starting_after: params.starting_after, thread_id: params.thread_id } },
    );
  }

  /**
   * Escribe en un grupo como la persona de la key (`groups:write`). Un Met
   * responde solo si lo mencionas: con @ y su nombre en `text`, o con su id en
   * `mention_met_ids`. Sin mención no responde nadie y no se consume Energía.
   */
  sendMessage(groupId: number, body: SendGroupMessageDto, params: { workspaceId?: number } = {}): Promise<SentGroupMessageDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<SentGroupMessageDto>(
      'POST',
      `/workspaces/${ws}/groups/${encodeURIComponent(String(groupId))}/messages`,
      { body },
    );
  }
}
