import type { FunctionImportPreviewResponseDto, FunctionImportResultResponseDto, FunctionPortableDocDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import type {
  AgentFunction,
  CreateFunctionParams,
  FunctionParameter,
  UpdateFunctionParams,
} from './types.js';

/**
 * `met.functions` — Funciones IA: las herramientas que un Met puede llamar
 * (scopes `functions:read`/`functions:write`).
 *
 * Una Función es UNA tool del LLM. Tiene DOS caminos de handler, cualquiera de
 * los dos la hace invocable:
 *
 * 1. **HTTP directo** (`http`): el Met llama a tu endpoint sin armar un flujo.
 *    Los argumentos recolectados viajan como body JSON; el token de auth y el
 *    secreto de firma se referencian por nombre de variable del workspace
 *    (créalas con `met.variables`). Es el camino más corto para conectar tu API.
 *
 *    ```ts
 *    await met.variables.set('api_token', 'sk_live_...', { encrypted: true });
 *    const fn = await met.functions.create({
 *      name: 'lookup_price',
 *      description: 'Consulta un precio en el backend del cliente',
 *      parameters: [{ name: 'sku', description: 'Código de producto', required: true }],
 *      http: { url: 'https://api.example.com/price', method: 'POST', auth_workspace_variable: 'api_token' },
 *    });
 *    await met.functions.link(agentId, fn.id);
 *    ```
 *
 * 2. **Flujo** (`flow_id`): apunta la Función a un Meteor Flow (ver `met.flows`)
 *    cuando necesites lógica multi-paso, ramas o varios nodos.
 *
 *    ```ts
 *    const flow = await met.flows.create({ name: 'llamar-mi-api' });
 *    await met.flows.update(flow.id, { draft_definition: { nodes: [], edges: [] } });
 *    await met.flows.publish(flow.id);
 *    const fn = await met.functions.create({ name: 'lookup_price', flow_id: flow.id });
 *    await met.functions.link(agentId, fn.id);
 *    ```
 */
export class FunctionsResource {
  constructor(private readonly client: MetClient) {}

  /**
   * Exporta una Función como **manifiesto**: una descripción declarativa que
   * puedes versionar en tu propio repositorio y volver a aplicar en otra cuenta.
   *
   * Nunca lleva secretos. Las variables del workspace viajan **por nombre**,
   * como dependencias que la cuenta destino tiene que tener; los valores se
   * quedan donde estaban.
   */
  export(functionId: number, params: { workspaceId?: number } = {}): Promise<FunctionPortableDocDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<FunctionPortableDocDto>('GET', `/workspaces/${ws}/functions/${functionId}/export`);
  }

  /**
   * Qué pasaría si importaras ese manifiesto, **sin importarlo**: qué
   * dependencias le faltan a la cuenta destino y con qué se resolvería cada una.
   * Córrelo antes de `import()` en una cuenta que no conoces.
   */
  importPreview(
    doc: FunctionPortableDocDto,
    params: { workspaceId?: number } = {},
  ): Promise<FunctionImportPreviewResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<FunctionImportPreviewResponseDto>(
      'POST',
      `/workspaces/${ws}/functions/import/preview`,
      { body: { doc } },
    );
  }

  /**
   * Aplica un manifiesto en el workspace. Una Función importada nueva aterriza
   * **desactivada**: revísala y préndela cuando estés listo.
   *
   * Pasa `target_function_id` para actualizar una que ya existe en vez de crear
   * otra — es lo que hace que reimportar el mismo manifiesto sea idempotente.
   */
  import(
    doc: FunctionPortableDocDto,
    params: { workspaceId?: number; target_function_id?: number } = {},
  ): Promise<FunctionImportResultResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<FunctionImportResultResponseDto>('POST', `/workspaces/${ws}/functions/import`, {
      body: { doc, target_function_id: params.target_function_id },
    });
  }

  /** Lista las Funciones IA del workspace. */
  async list(params: { workspaceId?: number } = {}): Promise<AgentFunction[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    const res = await this.client.request<{ functions: FunctionWire[] }>('GET', `/workspaces/${ws}/functions`);
    return (res.functions ?? []).map(fromWire);
  }

  retrieve(functionId: number, params: { workspaceId?: number } = {}): Promise<AgentFunction> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<FunctionWire>('GET', `/workspaces/${ws}/functions/${functionId}`).then(fromWire);
  }

  /**
   * Crea una Función IA. Requiere `name`. Para que sea invocable dale un handler:
   * un endpoint HTTP directo (`http: { url, method, auth_workspace_variable }`) o
   * un flujo (`flow_id`). Sin ningún handler queda inerte (no invocable).
   */
  create(params: CreateFunctionParams): Promise<AgentFunction> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client
      .request<FunctionWire>('POST', `/workspaces/${ws}/functions`, { body: toWire(params) })
      .then(fromWire);
  }

  update(functionId: number, params: UpdateFunctionParams): Promise<AgentFunction> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client
      .request<FunctionWire>('PUT', `/workspaces/${ws}/functions/${functionId}`, { body: toWire(params) })
      .then(fromWire);
  }

  /** Borra la Función y la desvincula de todos los Mets. */
  delete(functionId: number, params: { workspaceId?: number } = {}): Promise<{ ok: true; unlinked_mets_count: number }> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('DELETE', `/workspaces/${ws}/functions/${functionId}`);
  }

  // ── Vínculo Met ↔ Función ──

  /** IDs de las Funciones vinculadas a un Met. */
  async listForAgent(agentId: number, params: { workspaceId?: number } = {}): Promise<number[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    const res = await this.client.request<{ linked_ids: number[] }>('GET', `/workspaces/${ws}/agents/${agentId}/functions`);
    return res.linked_ids ?? [];
  }

  /** Vincula una Función a un Met (idempotente). */
  link(agentId: number, functionId: number, params: { workspaceId?: number } = {}): Promise<{ id: number; already: boolean }> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/agents/${agentId}/functions/${functionId}/link`, {
      noIdempotency: true,
      retrySafe: true,
    });
  }

  /** Desvincula una Función de un Met. */
  unlink(agentId: number, functionId: number, params: { workspaceId?: number } = {}): Promise<{ ok: true }> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('DELETE', `/workspaces/${ws}/agents/${agentId}/functions/${functionId}`);
  }
}

// ─────────────────────────── mapeo wire ↔ SDK ───────────────────────────
//
// El contrato del wire usa campos en español (`nombre`, `descripcion`,
// `function_prompt`, `activo`, `function_id`). El SDK expone inglés consistente
// con el resto de la superficie. Los `parameters` ya usan nombres neutros en el
// wire, así que se pasan tal cual.

interface FunctionWire {
  function_id: number;
  nombre: string;
  descripcion: string;
  function_prompt: string;
  parameters: FunctionParameter[];
  required_tools: string[];
  flow_id: string | null;
  http: AgentFunction['http'];
  activo: boolean;
}

function fromWire(w: FunctionWire): AgentFunction {
  return {
    id: w.function_id,
    object: 'function',
    name: w.nombre,
    description: w.descripcion ?? '',
    prompt: w.function_prompt ?? '',
    parameters: w.parameters ?? [],
    required_tools: w.required_tools ?? [],
    flow_id: w.flow_id ?? null,
    http: w.http ?? null,
    active: w.activo !== false,
  };
}

function toWire(params: CreateFunctionParams | UpdateFunctionParams): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  if (params.name !== undefined) body.nombre = params.name;
  if (params.description !== undefined) body.descripcion = params.description;
  if (params.prompt !== undefined) body.function_prompt = params.prompt;
  if (params.parameters !== undefined) body.parameters = params.parameters;
  if (params.required_tools !== undefined) body.required_tools = params.required_tools;
  if (params.flow_id !== undefined) body.flow_id = params.flow_id;
  if (params.http !== undefined) body.http = params.http;
  if (params.active !== undefined) body.activo = params.active;
  return body;
}
