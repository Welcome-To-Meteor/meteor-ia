import type { FlowArchivedResponseDto, FlowImportPreviewResponseDto, FlowLastNodeOutputsResponseDto, FlowMcpsResponseDto, FlowPortableDocDto, FlowRunDetailResponseDto, FlowRunResponseDto, FlowRunStartedResponseDto, FlowTestNodeResponseDto, FlowUnarchivedResponseDto, FlowVersionResponseDto, FlowVersionSummaryDto, NodeRegistryResponseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import { pollUntilTerminal, type WaitOptions } from '../core/wait.js';
import type { CreateFlowParams, Flow, UpdateFlowParams } from './types.js';

/**
 * Estados de una ejecución de flujo que ya no cambian (CHECK `flow_runs_status_check`
 * y `FlowRunResponseDto.status` del backend). `running` y `waiting` (suspendida por
 * un nodo interactivo que espera la respuesta del contacto) todavía pueden cambiar.
 */
export const FLOW_RUN_TERMINAL_STATUSES: readonly string[] = Object.freeze(['success', 'failed', 'cancelled']);

/**
 * `met.flows` — Meteor Flows: el lienzo que ejecuta la lógica de una Función IA
 * (scopes `flows:write` / `automations:read` / `automations:execute`).
 *
 * El flujo típico para exponer tu propio endpoint como herramienta del Met:
 * `create()` un borrador → `update()` con el lienzo (incluye un nodo
 * `http.request` que pega a tu URL) → `publish()`. Luego una Función lo referencia
 * por `flow_id`. El nodo `http.request` puede firmar la petición con
 * `X-Met-Signature` (verificable con `met.tools.createHandler`).
 */
export class FlowsResource {
  constructor(private readonly client: MetClient) {}

  /** Flujos del workspace. Con `includeArchived: true` incluye los archivados. */
  list(params: { includeArchived?: boolean; workspaceId?: number } = {}): Promise<Flow[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Flow[]>('GET', `/workspaces/${ws}/flows`, {
      query: params.includeArchived ? { include_archived: true } : undefined,
    });
  }

  retrieve(flowId: string, params: { workspaceId?: number } = {}): Promise<Flow> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Flow>('GET', `/workspaces/${ws}/flows/${flowId}`);
  }

  /** Crea un flujo (borrador vacío). Agrega el lienzo con `update()`. */
  create(params: CreateFlowParams): Promise<Flow> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Flow>('POST', `/workspaces/${ws}/flows`, {
      body: { name: params.name, description: params.description, slug: params.slug },
    });
  }

  /** Actualiza nombre/descripción/lienzo borrador (`draft_definition`). */
  update(flowId: string, params: UpdateFlowParams): Promise<Flow> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Flow>('PATCH', `/workspaces/${ws}/flows/${flowId}`, {
      body: {
        name: params.name,
        description: params.description,
        slug: params.slug,
        draft_definition: params.draft_definition,
      },
    });
  }

  /** Snapshot borrador → publicado. El Met solo invoca la versión publicada. */
  publish(flowId: string, params: { workspaceId?: number } = {}): Promise<Flow> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Flow>('POST', `/workspaces/${ws}/flows/${flowId}/publish`);
  }

  /**
   * Las publicaciones de un flujo: cada `publish()` deja una versión inmutable con la
   * definición publicada, su huella (`definition_hash`), quién y cuándo. De la más
   * nueva a la más vieja (`limit` 50 por defecto, máximo 200).
   */
  async listVersions(flowId: string, params: { limit?: number; workspaceId?: number } = {}): Promise<FlowVersionSummaryDto[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    const res = await this.client.request<{ data: FlowVersionSummaryDto[] }>('GET', `/workspaces/${ws}/flows/${flowId}/versions`, {
      query: { limit: params.limit },
    });
    return res.data ?? [];
  }

  /** Una publicación del flujo, con la definición completa que quedó publicada. */
  retrieveVersion(flowId: string, versionId: number, params: { workspaceId?: number } = {}): Promise<FlowVersionResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/flows/${flowId}/versions/${versionId}`);
  }

  /**
   * Copia esa publicación al borrador SIN publicarla: lo publicado sigue corriendo
   * hasta que llames a `publish()`. Si el borrador tiene cambios sin publicar responde
   * 409 `draft_has_unpublished_changes` y no cambia nada; `force: true` los reemplaza.
   */
  restoreVersion(flowId: string, versionId: number, params: { force?: boolean; workspaceId?: number } = {}): Promise<Flow> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Flow>('POST', `/workspaces/${ws}/flows/${flowId}/versions/${versionId}/restore`, {
      body: params.force === undefined ? {} : { force: params.force },
    });
  }


  duplicate(flowId: string, params: { workspaceId?: number } = {}): Promise<Flow> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Flow>('POST', `/workspaces/${ws}/flows/${flowId}/duplicate`);
  }

  /** Exporta el flujo como documento JSON portable ("Flows as Code"). */
  exportFlow(flowId: string, params: { workspaceId?: number } = {}): Promise<FlowPortableDocDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/flows/${flowId}/export`);
  }

  /** Dry-run de import: valida y resuelve dependencias sin crear nada. */
  importPreview(doc: unknown, params: { workspaceId?: number } = {}): Promise<FlowImportPreviewResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/flows/import/preview`, { body: { doc } });
  }

  /**
   * Importa un flujo desde un documento portable (aterriza como borrador).
   * `bindings` resuelve dependencias no automáticas; `targetFlowId` actualiza
   * ese flujo en vez de crear uno nuevo (idempotente — para el ciclo pull→push).
   */
  importFlow(
    doc: unknown,
    params: { bindings?: unknown[]; targetFlowId?: string; workspaceId?: number } = {},
  ): Promise<{ flow: Flow; warnings: unknown[]; mode: 'created' | 'updated' }> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/flows/import`, {
      body: { doc, bindings: params.bindings ?? [], target_flow_id: params.targetFlowId },
    });
  }

  /**
   * Archiva el flujo (borrado lógico). Libera su slug: se renombra a
   * `<slug>--archivado-<id>` para que puedas crear otro con el mismo.
   */
  archive(flowId: string, params: { workspaceId?: number } = {}): Promise<FlowArchivedResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('DELETE', `/workspaces/${ws}/flows/${flowId}`);
  }

  /**
   * Saca el flujo del archivo y lo deja en borrador: no lo publica ni recrea
   * sus disparadores. Restaura el slug original si está libre; si no, la
   * respuesta trae `slug_conflict: true`.
   */
  unarchive(flowId: string, params: { workspaceId?: number } = {}): Promise<FlowUnarchivedResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/flows/${flowId}/unarchive`);
  }

  /**
   * Ejecuta el flujo manualmente. Para correrlo sobre un contacto basta
   * `trigger_payload: { contact_id: 123 }`; la forma completa
   * `{ kind: 'contact', payload: { contact_id: 123 } }` sigue igual. Si el
   * contacto no es de tu workspace responde 404 `contact_not_found` y no
   * crea la ejecución.
   */
  run(
    flowId: string,
    params: { trigger_payload?: unknown; use_draft?: boolean; workspaceId?: number } = {},
  ): Promise<FlowRunStartedResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/flows/${flowId}/run`, {
      body: { trigger_payload: params.trigger_payload, use_draft: params.use_draft },
    });
  }

  /** Estado de una ejecución (run) puntual de un flujo. */
  findRun(runId: string, params: { workspaceId?: number; signal?: AbortSignal } = {}): Promise<FlowRunDetailResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    // Ruta en línea en las dos llamadas: así la reconoce el reporte de cobertura.
    return params.signal
      ? this.client.request('GET', `/workspaces/${ws}/flow-runs/${runId}`, { signal: params.signal })
      : this.client.request('GET', `/workspaces/${ws}/flow-runs/${runId}`);
  }

  /**
   * Espera a que una ejecución lanzada con `run()` termine (`success`, `failed`
   * o `cancelled`) y devuelve su detalle, el mismo de `findRun()`. No lanza si
   * falló: mira `detail.run.status` y `detail.run.error`.
   *
   * Consulta `GET /flow-runs/{runId}` con una pausa que arranca en 1 s y crece
   * hasta 10 s; ante un 429 espera lo que pida `Retry-After`. Al pasar
   * `timeoutMs` (default 5 min) lanza `MetWaitTimeoutError` — la ejecución sigue
   * en el servidor. Un flujo con un nodo interactivo queda en `waiting` hasta
   * que el contacto responde: eso no es terminal y la espera puede vencer.
   */
  waitRun(
    runId: string,
    params: WaitOptions & { workspaceId?: number } = {},
  ): Promise<FlowRunDetailResponseDto> {
    const { workspaceId, ...opts } = params;
    const ws = this.client.resolveWorkspace(workspaceId);
    return pollUntilTerminal(
      runId,
      // Al cliente directo y no por `findRun()`: cada consulta lleva el timeout
      // de lo que queda de la espera y sin reintentos internos (ver `pollUntilTerminal`).
      (req) => this.client.request<FlowRunDetailResponseDto>('GET', `/workspaces/${ws}/flow-runs/${runId}`, req),
      (detail) => detail?.run?.status,
      FLOW_RUN_TERMINAL_STATUSES,
      opts,
    );
  }

  /** Detiene el agendado de nodos nuevos y marca la ejecución como cancelada. */
  cancelRun(runId: string, params: { workspaceId?: number } = {}): Promise<FlowRunResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/flow-runs/${runId}/cancel`);
  }

  /** Historial de ejecuciones de un flujo. */
  listRuns(flowId: string, params: { limit?: number; workspaceId?: number } = {}): Promise<FlowRunResponseDto[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/flows/${flowId}/runs`, { query: { limit: params.limit } });
  }

  /** Salidas del último nodo de cada rama de la última corrida (útil para depurar). */
  lastNodeOutputs(flowId: string, params: { workspaceId?: number } = {}): Promise<FlowLastNodeOutputsResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/flows/${flowId}/last-node-outputs`);
  }

  /** MCPs disponibles para usar como nodos de flujo en el workspace. */
  mcps(params: { workspaceId?: number } = {}): Promise<FlowMcpsResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/flow-mcps`);
  }

  /** Catálogo de tipos de nodo del editor de flujos (registro global). */
  nodeRegistry(): Promise<NodeRegistryResponseDto> {
    return this.client.request('GET', '/node-registry');
  }

  /** Prueba un nodo puntual del flujo con un payload de entrada. */
  testNode(
    flowId: string,
    nodeId: string,
    body: Record<string, unknown>,
    params: { workspaceId?: number } = {},
  ): Promise<FlowTestNodeResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/flows/${flowId}/nodes/${nodeId}/test`, { body });
  }
}
