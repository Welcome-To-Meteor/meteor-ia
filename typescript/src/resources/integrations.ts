import type { ActiveMcpResponseDto, IntegrationActivatedResponseDto, IntegrationDeactivatedResponseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import type { Integration } from './types.js';

/** `met.integrations` — activar y ejecutar conectores MCP (§3.13). */
export class IntegrationsResource {
  constructor(private readonly client: MetClient) {}

  list(params: { workspaceId?: number } = {}): Promise<Integration[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Integration[]>('GET', `/workspaces/${ws}/integrations`);
  }

  /**
   * Registra tu propio servidor MCP HTTP (self-service) y lo deja activo. Al
   * registrar se le hace `tools/list` para validar y cachear sus tools. Los
   * secretos van en `credentials` (write-only) y se rellenan en la plantilla
   * `auth_header` (ej. `'Authorization: Bearer {token}'`). Devuelve el `id` de la
   * integración — úsalo como `key` en `tools`/`execute`/`deactivate`.
   */
  register(
    params: {
      name: string;
      endpoint: string;
      auth_header?: string;
      credentials?: Record<string, unknown>;
      workspaceId?: number;
    },
  ): Promise<{ id: string; object: 'integration'; connected: true; name: string; endpoint: string; tools_count: number }> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/integrations`, {
      body: {
        name: params.name,
        endpoint: params.endpoint,
        auth_header: params.auth_header,
        credentials: params.credentials,
      },
    });
  }

  tools(key: string, params: { workspaceId?: number } = {}): Promise<Array<{ name: string; description: string | null; input_schema: unknown }>> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/integrations/${key}/tools`);
  }

  activate(key: string, params: { credentials?: Record<string, unknown>; workspaceId?: number } = {}): Promise<IntegrationActivatedResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/integrations/${key}/activate`, {
      body: params.credentials ? { credentials: params.credentials } : {},
    });
  }

  deactivate(key: string, params: { workspaceId?: number } = {}): Promise<IntegrationDeactivatedResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('DELETE', `/workspaces/${ws}/integrations/${key}`);
  }

  /** Ejecuta una tool de la integración con el input de su schema. */
  execute(
    key: string,
    tool: string,
    input: Record<string, unknown>,
    params: { workspaceId?: number } = {},
  ): Promise<{ object: 'tool_execution'; status: 'success'; output: unknown; execution_time_ms: number }> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/integrations/${key}/tools/${tool}`, { body: input });
  }

  /** MCPs activos (disponibles como herramientas) en el workspace. */
  activeMcps(): Promise<ActiveMcpResponseDto[]> {
    return this.client.request('GET', '/mcps/active');
  }
}
