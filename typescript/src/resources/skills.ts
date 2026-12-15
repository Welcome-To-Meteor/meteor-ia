import type { AgentSkillBatchDto, LinkAgentSkillResponseDto, RemoveWorkspaceSkillResponseDto, SetSkillMcpsResponseDto, SkillMcpRefDto, SkillMcpsResponseDto, SkillOkResponseDto, SkillTestResultDto, UpdateSkillCredentialsDto, WorkspaceSkillConfigDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import type { Skill, SkillStatus } from './types.js';

/**
 * `met.skills` — Skills del workspace (scopes `skills:read` / `skills:manage`).
 *
 * Una Skill es una capacidad empaquetada (un set de tools/MCPs + credenciales +
 * configuración) que se activa en el workspace y se vincula a un Met para
 * ampliar lo que puede hacer. Este recurso cubre el ciclo de vida: descubrir
 * (catálogo/sistema/marketplace), activar/desactivar, credenciales, sus MCPs y
 * el vínculo con cada Met.
 */
export class SkillsResource {
  constructor(private readonly client: MetClient) {}

  // ── Descubrir ──

  /** Todas las Skills visibles para la key (ruta plana). */
  all(): Promise<Skill[]> {
    return this.client.request<Skill[]>('GET', '/skills/all');
  }

  /** Skills activas en el workspace. */
  active(params: { workspaceId?: number } = {}): Promise<Skill[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Skill[]>('GET', `/workspaces/${ws}/skills/active`);
  }

  /** Skills de sistema (provistas por Meteor). */
  system(params: { workspaceId?: number } = {}): Promise<Skill[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Skill[]>('GET', `/workspaces/${ws}/system-skills`);
  }

  /** Catálogo de Skills del marketplace instalables en el workspace. */
  marketplace(params: { workspaceId?: number } = {}): Promise<Skill[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Skill[]>('GET', `/workspaces/${ws}/marketplace/skills`);
  }

  /** Estado (activa/credenciales/salud) de TODAS las Skills del workspace. */
  status(params: { workspaceId?: number } = {}): Promise<SkillStatus[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<SkillStatus[]>('GET', `/workspaces/${ws}/skills/status`);
  }

  /** Estado de UNA Skill. */
  skillStatus(skillId: string, params: { workspaceId?: number } = {}): Promise<SkillStatus> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<SkillStatus>('GET', `/workspaces/${ws}/skills/${skillId}/status`);
  }

  // ── Ciclo de vida ──

  /** Activa una Skill en el workspace. */
  activate(skillId: string, params: { workspaceId?: number } = {}): Promise<WorkspaceSkillConfigDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/skills/${skillId}/activate`, {
      noIdempotency: true,
      retrySafe: true,
    });
  }

  /** Desactiva una Skill del workspace. */
  deactivate(skillId: string, params: { workspaceId?: number } = {}): Promise<WorkspaceSkillConfigDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/skills/${skillId}/deactivate`, {
      noIdempotency: true,
      retrySafe: true,
    });
  }

  /** Actualiza las credenciales de una Skill. Cuerpo: `UpdateSkillCredentialsDto`. */
  setCredentials(skillId: string, credentials: Record<string, unknown>, params: { workspaceId?: number } = {}): Promise<WorkspaceSkillConfigDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('PUT', `/workspaces/${ws}/skills/${skillId}/credentials`, { body: credentials });
  }

  /**
   * Prueba una Skill con un input de ejemplo (no la ejecuta en producción).
   *
   * @deprecated Deja de responder el 2027-04-08. No ejecutaba la habilidad. Usa `met.runs.create` con un Met que la tenga.
   */
  test(skillId: string, body: Record<string, unknown> = {}, params: { workspaceId?: number } = {}): Promise<SkillTestResultDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/skills/${skillId}/test`, { body });
  }

  /** Elimina (desinstala) una Skill del workspace. */
  remove(skillId: string, params: { workspaceId?: number } = {}): Promise<RemoveWorkspaceSkillResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('DELETE', `/workspaces/${ws}/skills/${skillId}`);
  }

  // ── MCPs de la Skill ──

  /** MCPs configurados en una Skill. */
  mcps(skillId: string, params: { workspaceId?: number } = {}): Promise<SkillMcpsResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<SkillMcpsResponseDto>('GET', `/workspaces/${ws}/skills/${skillId}/mcps`);
  }

  /** Reemplaza el set de MCPs de la Skill. */
  setMcps(skillId: string, body: Record<string, unknown>, params: { workspaceId?: number } = {}): Promise<SetSkillMcpsResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('PUT', `/workspaces/${ws}/skills/${skillId}/mcps`, { body });
  }

  /** Actualiza un MCP puntual de la Skill. */
  updateMcp(skillId: string, mcpId: string, body: Record<string, unknown>, params: { workspaceId?: number } = {}): Promise<SkillMcpRefDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('PUT', `/workspaces/${ws}/skills/${skillId}/mcps/${mcpId}`, { body });
  }

  /** Quita un MCP de la Skill. */
  removeMcp(skillId: string, mcpId: string, params: { workspaceId?: number } = {}): Promise<SkillOkResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('DELETE', `/workspaces/${ws}/skills/${skillId}/mcps/${mcpId}`);
  }

  // ── Vínculo Met ↔ Skill (workspace-scoped) ──

  /** Skills vinculadas a un Met. */
  forAgent(agentId: number, params: { workspaceId?: number } = {}): Promise<Skill[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Skill[]>('GET', `/workspaces/${ws}/agents/${agentId}/skills`);
  }

  /** Vincula una Skill a un Met (idempotente). */
  linkToAgent(agentId: number, skillId: string, params: { workspaceId?: number } = {}): Promise<LinkAgentSkillResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/agents/${agentId}/skills/${skillId}/link`, {
      noIdempotency: true,
      retrySafe: true,
    });
  }

  /** Desvincula una Skill de un Met. */
  unlinkFromAgent(agentId: number, skillId: string, params: { workspaceId?: number } = {}): Promise<SkillOkResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('DELETE', `/workspaces/${ws}/agents/${agentId}/skills/${skillId}`);
  }

  /** Aplica en lote el estado final de varias Skills vinculadas a un Met. */
  batchForAgent(agentId: number, body: AgentSkillBatchDto, params: { workspaceId?: number } = {}): Promise<unknown> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('PUT', `/workspaces/${ws}/agents/${agentId}/skills/batch`, { body });
  }
}
