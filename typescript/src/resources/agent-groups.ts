import type { AgentGroupMemberResponseDto, AgentGroupOkResponseDto, AgentGroupResponseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

/**
 * `met.agentGroups` — grupos de Mets: agrupan agentes y gestionan las membresías
 * de usuarios que los pueden operar.
 */
export class AgentGroupsResource {
  constructor(private readonly client: MetClient) {}

  list(): Promise<AgentGroupResponseDto[]> {
    return this.client.request<AgentGroupResponseDto[]>('GET', '/agent-groups');
  }

  create(body: Record<string, unknown>): Promise<AgentGroupResponseDto> {
    return this.client.request('POST', '/agent-groups', { body });
  }

  /** Renombra el grupo. */
  rename(id: number, name: string): Promise<AgentGroupResponseDto> {
    return this.client.request('PATCH', `/agent-groups/${id}`, { body: { name } });
  }

  /** Activa o desactiva el reparto round-robin entre los miembros del grupo. */
  setAutoAssign(id: number, enabled: boolean): Promise<AgentGroupResponseDto> {
    return this.client.request('PATCH', `/agent-groups/${id}/auto-assign`, { body: { enabled } });
  }

  /**
   * Reemplaza las reglas de asignación del grupo (lista ordenada; gana la primera
   * que coincide con los datos del contacto). `[]` borra las reglas.
   */
  setAssignmentRules(
    id: number,
    rules: Array<{ field: string; operator: 'in' | 'contains' | 'member'; values: string[]; user_id?: number | null }>,
  ): Promise<AgentGroupResponseDto> {
    return this.client.request('PUT', `/agent-groups/${id}/assignment-rules`, { body: { rules } });
  }

  /**
   * Reemplaza los temas del grupo (turnos por tema): cada tema lleva su propio
   * turno con los mismos miembros. `[]` vuelve a una sola fila.
   */
  setTopics(id: number, topics: string[]): Promise<AgentGroupResponseDto> {
    return this.client.request('PUT', `/agent-groups/${id}/topics`, { body: { topics } });
  }

  delete(id: number): Promise<AgentGroupOkResponseDto> {
    return this.client.request('DELETE', `/agent-groups/${id}`);
  }

  /** Miembros (usuarios) del grupo. */
  members(id: number): Promise<AgentGroupMemberResponseDto[]> {
    return this.client.request<AgentGroupMemberResponseDto[]>('GET', `/agent-groups/${id}/members`);
  }

  addMember(id: number, userId: number): Promise<AgentGroupMemberResponseDto> {
    return this.client.request('POST', `/agent-groups/${id}/members`, { body: { user_id: userId } });
  }

  removeMember(id: number, userId: number): Promise<AgentGroupOkResponseDto> {
    return this.client.request('DELETE', `/agent-groups/${id}/members/${userId}`);
  }
}
