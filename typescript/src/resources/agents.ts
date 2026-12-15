import type { AgentConfigRestoreResponseDto, AgentConfigVersionResponseDto, AgentConfigVersionSummaryDto, AgentDisabledToolsResponseDto, AgentMcpsResponseDto, AgentSkillLinkResponseDto, AgentSkillResponseDto, PromptVersionResponseDto, PromptVersionSummaryDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import type { Agent, AgentHandoffRule, AgentHandoffRules, AgentTool, CreateAgentParams, UpdateAgentParams } from './types.js';

/** `met.agents` — gestión curada de Mets (§F1.7b). */
export class AgentsResource {
  constructor(private readonly client: MetClient) {}

  /** Los Mets del workspace. Con `external_key`, solo el que tiene esa llave (lista vacía si ninguno). */
  list(params: { workspaceId?: number; external_key?: string } = {}): Promise<Agent[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Agent[]>('GET', `/workspaces/${ws}/agents`, {
      query: params.external_key ? { external_key: params.external_key } : undefined,
    });
  }

  retrieve(id: number): Promise<Agent> {
    return this.client.request<Agent>('GET', `/agents/${id}`);
  }

  create(params: CreateAgentParams): Promise<Agent> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Agent>('POST', `/workspaces/${ws}/agents`, {
      body: {
        name: params.name,
        title: params.title,
        mission: params.mission,
        instructions: params.instructions,
        model: params.model,
        whatsapp_typing: params.whatsapp_typing,
        external_key: params.external_key,
      },
    });
  }

  update(id: number, params: UpdateAgentParams): Promise<Agent> {
    return this.client.request<Agent>('PATCH', `/agents/${id}`, { body: params });
  }

  /**
   * Herramientas disponibles para un Met, con su origen (`collection` | `skill` |
   * `function` | `internal`) y si están deshabilitadas. Usalo para descubrir qué
   * nombres pasar a `disabled_tools`:
   *
   * ```ts
   * const tools = await met.agents.tools(agentId);
   * const desactivar = tools.filter((t) => t.source === 'internal').map((t) => t.name);
   * await met.agents.update(agentId, { disabled_tools: desactivar });
   * ```
   */
  async tools(agentId: number, params: { workspaceId?: number } = {}): Promise<AgentTool[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    const res = await this.client.request<{ tools: AgentTool[] }>('GET', `/workspaces/${ws}/agents/${agentId}/tools`);
    return res.tools ?? [];
  }

  /** Vincula una skill al Met. */
  linkSkill(agentId: number, skillId: number): Promise<AgentSkillLinkResponseDto> {
    return this.client.request('POST', `/agents/${agentId}/skills/${skillId}`, { noIdempotency: true, retrySafe: true });
  }

  /** Desvincula una skill del Met. */
  unlinkSkill(agentId: number, skillId: number): Promise<AgentSkillLinkResponseDto> {
    return this.client.request('DELETE', `/agents/${agentId}/skills/${skillId}`);
  }

  /** Skills vinculadas a un Met (ruta plana). */
  listSkills(agentId: number): Promise<AgentSkillResponseDto[]> {
    return this.client.request('GET', `/agents/${agentId}/skills`);
  }

  /** MCPs activos para un Met (los que habilitan sus skills/integraciones). */
  mcps(agentId: number, params: { workspaceId?: number } = {}): Promise<AgentMcpsResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/agents/${agentId}/mcps`);
  }

  /** Fija la lista completa de tools deshabilitadas del Met (endpoint dedicado). */
  setDisabledTools(agentId: number, disabledTools: string[], params: { workspaceId?: number } = {}): Promise<AgentDisabledToolsResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('PUT', `/workspaces/${ws}/agents/${agentId}/disabled-tools`, {
      body: { disabled_tools: disabledTools },
    });
  }

  /**
   * Reglas de traspaso del Met: las que cita en `crm_transfer_to_human` (`reason: "TH-1 …"`).
   * Sin una regla que lo autorice, Meteor rechaza el traspaso y el Met sigue atendiendo.
   */
  handoffRules(agentId: number, params: { workspaceId?: number } = {}): Promise<AgentHandoffRules> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<AgentHandoffRules>('GET', `/workspaces/${ws}/agents/${agentId}/handoff-rules`);
  }

  /**
   * Reemplaza la lista completa de reglas de traspaso; el resto del contrato de calidad no
   * cambia y su versión sube. Para sumar una, lee las actuales y manda todas:
   *
   * ```ts
   * const { rules } = await met.agents.handoffRules(agentId);
   * await met.agents.setHandoffRules(agentId, [...rules, { code: 'TH-8', evidence: 'judgment' }]);
   * ```
   */
  setHandoffRules(agentId: number, rules: AgentHandoffRule[], params: { workspaceId?: number } = {}): Promise<AgentHandoffRules> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<AgentHandoffRules>('PUT', `/workspaces/${ws}/agents/${agentId}/handoff-rules`, {
      body: { rules },
    });
  }

  /**
   * Historial del prompt de un Met: cada vez que cambian sus `instructions`, la
   * versión que se reemplaza queda guardada. De la más nueva a la más vieja, con un
   * adelanto de 160 caracteres (`limit` 50 por defecto, máximo 200).
   *
   * ```ts
   * const versiones = await met.agents.listPromptVersions(agentId);
   * const completa = await met.agents.retrievePromptVersion(agentId, versiones[0].id);
   * ```
   */
  async listPromptVersions(
    agentId: number,
    params: { limit?: number; workspaceId?: number } = {},
  ): Promise<PromptVersionSummaryDto[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    const res = await this.client.request<{ data: PromptVersionSummaryDto[] }>(
      'GET',
      `/workspaces/${ws}/agents/${agentId}/prompt-versions`,
      { query: { limit: params.limit } },
    );
    return res.data ?? [];
  }

  /** Una versión del historial del prompt, con el texto completo (`content`). */
  retrievePromptVersion(
    agentId: number,
    versionId: number,
    params: { workspaceId?: number } = {},
  ): Promise<PromptVersionResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/agents/${agentId}/prompt-versions/${versionId}`);
  }

  /**
   * Vuelve a poner el prompt de esa versión como el actual. El que estaba queda a su
   * vez guardado como versión nueva (`source: 'restore'`): restaurar no pierde nada.
   */
  restorePromptVersion(agentId: number, versionId: number, params: { workspaceId?: number } = {}): Promise<Agent> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Agent>('POST', `/workspaces/${ws}/agents/${agentId}/prompt-versions/${versionId}/restore`);
  }

  /**
   * Historial de la configuración de un Met: cada cambio de sus herramientas apagadas,
   * reglas de herramientas, nivel, habilidades, Funciones o prompt deja una versión con
   * el estado completo, quién lo hizo y por dónde. De la más nueva a la más vieja
   * (`limit` 50 por defecto, máximo 200).
   *
   * ```ts
   * const versiones = await met.agents.listConfigVersions(agentId);
   * const v = await met.agents.retrieveConfigVersion(agentId, versiones[1].id);
   * await met.agents.restoreConfigVersion(agentId, v.id);
   * ```
   */
  async listConfigVersions(
    agentId: number,
    params: { limit?: number; workspaceId?: number } = {},
  ): Promise<AgentConfigVersionSummaryDto[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    const res = await this.client.request<{ data: AgentConfigVersionSummaryDto[] }>(
      'GET',
      `/workspaces/${ws}/agents/${agentId}/config-versions`,
      { query: { limit: params.limit } },
    );
    return res.data ?? [];
  }

  /** Una versión de la configuración: nivel, herramientas apagadas, reglas, habilidades, Funciones y su prompt. */
  retrieveConfigVersion(
    agentId: number,
    versionId: number,
    params: { workspaceId?: number } = {},
  ): Promise<AgentConfigVersionResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/agents/${agentId}/config-versions/${versionId}`);
  }

  /**
   * Deja el Met con exactamente la configuración de esa versión, en un solo paso; con
   * `includePrompt: true` vuelve también a su prompt. No borra nada: queda una versión
   * nueva con `source: 'restore'`. Además de `agents:write`, la llave necesita
   * `skills:manage` si cambian las habilidades o las herramientas apagadas, y
   * `functions:write` si cambian las Funciones.
   */
  restoreConfigVersion(
    agentId: number,
    versionId: number,
    params: { includePrompt?: boolean; workspaceId?: number } = {},
  ): Promise<AgentConfigRestoreResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/agents/${agentId}/config-versions/${versionId}/restore`, {
      body: params.includePrompt === undefined ? {} : { include_prompt: params.includePrompt },
    });
  }
}
