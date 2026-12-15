import type { AutomationDeletedResponseDto, TriggerCatalogEntryDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import type { Automation, CreateAutomationParams, UpdateAutomationParams } from './types.js';

/**
 * Una corrida de un **proceso administrado** (`is_system_managed`), tal como la
 * devuelven `runs()` y `runNow()`.
 */
export interface ManagedAutomationRun {
  id: string;
  /** `scheduled` la disparó el cron; `manual`, una llamada a `runNow()`. */
  source: 'scheduled' | 'manual';
  status: 'queued' | 'processing' | 'succeeded' | 'failed';
  /** Llave de la ocurrencia (por ejemplo `2026-08-14`): es lo que hace idempotente al cron. */
  run_key: string;
  result: Record<string, unknown>;
  error_message?: string | null;
  initiated_by_user_id?: string | null;
  scheduled_for?: string | null;
  started_at: string;
  finished_at?: string | null;
}

/** Lo que devuelve `runNow()`. */
export interface RunNowResult {
  ok: boolean;
  /** `true` cuando la ocurrencia ya estaba corrida: el pedido no duplicó nada. */
  already_processed: boolean;
  run: ManagedAutomationRun;
}

/** Una entrada del historial de configuración administrada. */
export interface ManagedConfigurationChange {
  id: string;
  revision: number;
  operation: 'update' | 'restore';
  changed_by_user_id?: string | null;
  before_config: Record<string, unknown>;
  after_config: Record<string, unknown>;
  created_at: string;
}

/**
 * `met.automations` — disparadores del workspace (scopes `automations:read` /
 * `automations:write`). Una automatización conecta un `trigger_type` (un evento:
 * item creado, contacto etiquetado, webhook, cron…) con una acción
 * (`action_kind`): ejecutar un flujo (`flow_id`) o llenar un campo IA
 * (`ai_field`, con `action_config.field`), opcionalmente filtrada por
 * `conditions`. Ya no dispara tareas: una tarea es un checklist de personas.
 *
 * Es el pegamento "cuando pase X, haz Y" del plano agéntico: complementa a
 * `met.flows` (la lógica) con el *cuándo*.
 */
export class AutomationsResource {
  constructor(private readonly client: MetClient) {}

  /**
   * Lista las automatizaciones del workspace.
   *
   * `taskId` está **deprecado** (contrato 3.55.0, se retira el 2027-04-22): una
   * automatización ya no dispara tareas, así que con él la lista sale vacía.
   */
  list(
    params: {
      /** @deprecated Una automatización ya no dispara tareas; la lista sale vacía. Se retira el 2027-04-22. */
      taskId?: string;
      workspaceId?: number;
    } = {},
  ): Promise<Automation[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Automation[]>('GET', `/workspaces/${ws}/automations`, {
      query: { task_id: params.taskId },
    });
  }

  retrieve(id: string, params: { workspaceId?: number } = {}): Promise<Automation> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Automation>('GET', `/workspaces/${ws}/automations/${id}`);
  }

  /** Crea una automatización. Requiere `name` y `trigger_type`. */
  create(params: CreateAutomationParams): Promise<Automation> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    const { workspaceId: _ws, ...body } = params;
    return this.client.request<Automation>('POST', `/workspaces/${ws}/automations`, { body });
  }

  /** Actualiza una automatización (habilitar/deshabilitar, cambiar acción, etc.). */
  update(id: string, params: UpdateAutomationParams & { workspaceId?: number }): Promise<Automation> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    const { workspaceId: _ws, ...body } = params;
    return this.client.request<Automation>('PATCH', `/workspaces/${ws}/automations/${id}`, { body });
  }

  /** Atajo para habilitar/deshabilitar sin tocar el resto de la config. */
  setEnabled(id: string, enabled: boolean, params: { workspaceId?: number } = {}): Promise<Automation> {
    return this.update(id, { enabled, workspaceId: params.workspaceId });
  }

  remove(id: string, params: { workspaceId?: number } = {}): Promise<AutomationDeletedResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('DELETE', `/workspaces/${ws}/automations/${id}`);
  }

  // ── Procesos administrados (`is_system_managed`) ───────────────────────────
  //
  // Los seis métodos de acá abajo NO sirven para cualquier automatización: son la
  // superficie de los **procesos administrados**, las filas que Meteor instala y
  // versiona en el workspace. Una automatización que creaste tú con `create()`
  // responde `400` en casi todos ellos, y eso es el contrato, no una falla de la key.

  /**
   * Historial sanitizado de un proceso administrado, de la corrida más reciente
   * hacia atrás. `limit` va entre 1 y 100 (default del server: 20).
   *
   * ⚠️ **Solo procesos administrados.** Si la automatización no es
   * `is_system_managed` esto responde **`400 invalid_request_error`**, no una
   * lista vacía: las automatizaciones normales no llevan historial de corridas.
   * Para el historial de un flujo, `met.flows.listRuns(flowId)`.
   *
   * ⚠️ El run sintético que devuelve `runNow()` sobre un proceso de tipo `flow`
   * **nunca aparece acá** — ese vive en `met.flows.findRun(runId)`.
   */
  runs(
    id: string,
    params: { limit?: number; workspaceId?: number } = {},
  ): Promise<ManagedAutomationRun[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<ManagedAutomationRun[]>('GET', `/workspaces/${ws}/automations/${id}/runs`, {
      query: { limit: params.limit },
    });
  }

  /**
   * Dispara ya mismo un proceso administrado que admite ejecución manual
   * (scope `automations:execute`).
   *
   * ⚠️ **Dos formas de respuesta, según qué ejecuta el proceso.**
   *
   * - `action_kind: 'system_job'` → devuelve la corrida real, la misma fila que
   *   después vas a ver en `runs()`.
   * - `action_kind: 'flow'` → devuelve un run **sintético** con
   *   `status: 'processing'` y un `id` que es el del *flow run*, no el de una
   *   corrida administrada. Ese `id` **nunca** va a aparecer en `runs()`; para
   *   seguirlo hay que consultar `met.flows.findRun(run.id)`
   *   (`GET /workspaces/{ws}/flow-runs/{runId}`). Buscarlo en `runs()` devuelve
   *   siempre vacío y no es un error de tu key.
   *
   * Responde `400` si el proceso está pausado, si no admite ejecución manual
   * (`action_config.manual_run !== true`) o si es un flujo no programado.
   */
  runNow(
    id: string,
    params: { input?: Record<string, unknown>; workspaceId?: number } = {},
  ): Promise<RunNowResult> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<RunNowResult>('POST', `/workspaces/${ws}/automations/${id}/run-now`, {
      body: { input: params.input ?? {} },
    });
  }

  /**
   * Cambia el horario de un proceso administrado recurrente.
   *
   * `recurrencePattern` es un cron **seguro** de cinco partes: hora fija y días
   * de la semana (`0 12 * * 1-6`). El día del mes y el mes tienen que ir en `*`;
   * cualquier otra cosa responde `400`.
   */
  updateSchedule(
    id: string,
    recurrencePattern: string,
    params: { workspaceId?: number } = {},
  ): Promise<Automation> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Automation>('PATCH', `/workspaces/${ws}/automations/${id}/schedule`, {
      body: { recurrence_pattern: recurrencePattern },
    });
  }

  /**
   * Actualiza los campos editables de un proceso administrado con control de
   * versión optimista.
   *
   * `expected_revision` es la revisión que traía la fila cuando la leíste: si
   * alguien la cambió en el medio, la llamada falla en vez de pisar el cambio
   * ajeno. Qué se puede tocar lo dice `capabilities.editable_fields` de la
   * propia automatización; `flow_id: null` desconecta el flujo.
   */
  updateConfiguration(
    id: string,
    params: {
      expected_revision: number;
      recurrence_pattern?: string;
      flow_id?: string | null;
      workspaceId?: number;
    },
  ): Promise<Automation> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    const { workspaceId: _ws, ...body } = params;
    return this.client.request<Automation>('PATCH', `/workspaces/${ws}/automations/${id}/configuration`, {
      body,
    });
  }

  /**
   * Vuelve la configuración del proceso a la que publicó Meteor, deshaciendo lo
   * que se editó encima. Mismo control de versión que `updateConfiguration()`.
   * Solo aplica si `capabilities.can_restore` es `true`.
   */
  restoreConfiguration(
    id: string,
    params: { expected_revision: number; workspaceId?: number },
  ): Promise<Automation> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Automation>('POST', `/workspaces/${ws}/automations/${id}/configuration/restore`, {
      body: { expected_revision: params.expected_revision },
    });
  }

  /**
   * Historial de cambios de configuración administrada (quién tocó qué y cuándo),
   * del más reciente hacia atrás. `limit` entre 1 y 100 (default del server: 20).
   */
  configurationHistory(
    id: string,
    params: { limit?: number; workspaceId?: number } = {},
  ): Promise<ManagedConfigurationChange[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<ManagedConfigurationChange[]>(
      'GET',
      `/workspaces/${ws}/automations/${id}/configuration/history`,
      { query: { limit: params.limit } },
    );
  }

  /** Catálogo de tipos de disparador disponibles (para construir automatizaciones). */
  catalog(): Promise<TriggerCatalogEntryDto[]> {
    return this.client.request('GET', '/trigger-catalog');
  }
}
