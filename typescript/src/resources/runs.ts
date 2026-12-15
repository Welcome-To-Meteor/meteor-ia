import type { MetClient } from '../core/client.js';
import { pollUntilTerminal, type WaitOptions } from '../core/wait.js';
import type { CreateRunParams, Paginated, Run, RunCapabilities, RunEvent, RunEventType, RunListParams, RunStatus, RunStep } from './types.js';
import type { RunResponseDto } from '../core/schema.gen.js';

/** Estados de un Run que ya no cambian (`RunResponseDto.status` del backend). */
export const RUN_TERMINAL_STATUSES: readonly RunStatus[] = Object.freeze(['completed', 'failed', 'cancelled']);

/** El evento final que corresponde a un run devuelto como JSON por una repetición idempotente. */
function eventoFinalDeLaRepeticion(run: Run): RunEvent {
  const type: RunEventType =
    run?.status === 'completed' ? 'run.completed'
    : run?.status === 'failed' ? 'run.failed'
    : run?.status === 'cancelled' ? 'run.cancelled'
    : 'run.started';
  return { type, data: run, replayed: true };
}

/**
 * Timeout de `runs.create()` (15 min). El `POST /runs` sin streaming responde
 * cuando el Met termina, y un trabajo largo pasa de sobra los 60 s del cliente:
 * con ese corte el SDK daba por perdido un run que seguía corriendo. Son los
 * mismos 15 min tras los que el servidor da por muerto un run que no terminó
 * (`API_RUNS_REAP_AFTER_MIN`), así que esperar más no trae nada. Solo aplica si
 * no construiste el cliente con `timeout`: ese manda.
 */
export const RUN_CREATE_TIMEOUT_MS = 15 * 60_000;

/** `met.runs` — ejecutar Mets (§3.10). */
export class RunsResource {
  constructor(private readonly client: MetClient) {}

  /**
   * Preflight sin ejecutar un Met ni consumir Energía. Exige scope runs:execute.
   * `effective` dice lo que tu cuenta y tu llave pueden usar ahora: scopes, modo de
   * prueba, presupuesto, políticas disponibles, niveles y límites.
   */
  capabilities(params: { workspaceId?: number } = {}): Promise<RunCapabilities> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<RunCapabilities>('GET', `/workspaces/${ws}/runs/capabilities`);
  }

  /**
   * Ejecuta un Met y espera el resultado completo. El timeout sale, en orden, de
   * `opts.timeout`, del `timeout` que pasaste al construir el cliente y, si no
   * pasaste ninguno, de `RUN_CREATE_TIMEOUT_MS` (15 min), no de los 60 s por
   * defecto. El reintento ante una caída de red lleva la misma `Idempotency-Key`:
   * el servidor no corre el Met otra vez.
   */
  create(params: CreateRunParams, opts: { timeout?: number; signal?: AbortSignal } = {}): Promise<Run> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Run>('POST', `/workspaces/${ws}/runs`, {
      // Sin `timeout` aquí, `send()` usa el del cliente: el explícito del integrador manda.
      timeout: opts.timeout ?? (this.client.timeoutExplicito ? undefined : RUN_CREATE_TIMEOUT_MS),
      ...(opts.signal ? { signal: opts.signal } : {}),
      body: {
        input: params.input,
        met: params.met,
        tool_policy: params.tool_policy,
        attachments: params.attachments,
        conversation_id: params.conversation_id,
      },
    });
  }

  /**
   * Ejecuta un Met en streaming: `for await (const ev of met.runs.stream({...}))`.
   * Emite los eventos públicos (`run.started`, `run.step`, `run.output`, ...).
   * Si repites la petición con la misma `Idempotency-Key` y ese run ya terminó, el
   * API no vuelve a ejecutarlo: el stream emite un solo evento final
   * (`run.completed`, `run.failed` o `run.cancelled`) con `replayed: true` y el run
   * completo en `data`.
   */
  async *stream(params: CreateRunParams): AsyncGenerator<RunEvent> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    for await (const ev of this.client.stream('POST', `/workspaces/${ws}/runs`, {
      body: {
        input: params.input,
        met: params.met,
        tool_policy: params.tool_policy,
        attachments: params.attachments,
        conversation_id: params.conversation_id,
        stream: true,
      },
    })) {
      if (ev.event === 'json') {
        // Reintento con la misma Idempotency-Key de un stream que ya terminó: el API
        // devuelve el run guardado. Se entrega como su evento final, marcado.
        yield eventoFinalDeLaRepeticion(ev.data as Run);
        continue;
      }
      yield { type: ev.event as RunEventType, data: ev.data };
    }
  }

  /** Estado + salida de un run. */
  retrieve(id: string, opts: { signal?: AbortSignal } = {}): Promise<Run> {
    // La ruta va escrita en cada llamada y no en una variable: el reporte de
    // cobertura SDK ↔ API (scripts/coverage-report.mjs) solo la reconoce así.
    return opts.signal
      ? this.client.request<Run>('GET', `/runs/${id}`, { signal: opts.signal })
      : this.client.request<Run>('GET', `/runs/${id}`);
  }

  /**
   * Cancela un run en curso (contrato 3.156.0). No empieza ninguna etapa nueva;
   * lo que ya ejecutó se cobró y queda en su costo. Cancelar un run ya terminado
   * no lanza: devuelve el run tal como quedó, y `status` dice si llegaste a tiempo.
   */
  cancel(id: string, params: { workspaceId?: number } = {}): Promise<Run> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Run>('POST', `/workspaces/${ws}/runs/${id}/cancel`);
  }

  /**
   * Espera a que el run termine (`completed`, `failed` o `cancelled`) y lo devuelve. No lanza
   * si el run falló: mira `run.status` y `run.error`.
   *
   * Consulta `GET /runs/{id}` con una pausa que arranca en 1 s y crece hasta
   * 10 s; ante un 429 espera lo que pida `Retry-After`. Al pasar `timeoutMs`
   * (default 5 min) lanza `MetWaitTimeoutError` — el run sigue en el servidor.
   * Si en vez de esperar prefieres que te avisen, suscríbete al webhook
   * `run.completed` / `run.failed`.
   */
  wait(id: string, opts: WaitOptions = {}): Promise<Run> {
    return pollUntilTerminal(
      id,
      // Al cliente directo y no por `retrieve()`: cada consulta lleva el timeout
      // de lo que queda de la espera y sin reintentos internos (ver `pollUntilTerminal`).
      (req) => this.client.request<Run>('GET', `/runs/${id}`, req),
      (run) => run.status,
      RUN_TERMINAL_STATUSES,
      opts,
    );
  }

  /**
   * Pasos del trace de un run (proyección read-only): trae el run y extrae sus
   * eventos `run.step` ya tipados como `RunStep` — la misma curación whitelist que
   * emite el stream en vivo, pero para un run pasado. `[]` si el run no expone trace.
   */
  async steps(id: string): Promise<RunStep[]> {
    const run = await this.retrieve(id);
    return (run.events ?? []).filter((e) => e.type === 'run.step').map((e) => e.data as RunStep);
  }

  /**
   * Una página del historial. Filtra por `status` (`queued`/`running`/`completed`/
   * `failed`) y/o `conversation_id` (los runs de una conversación de memoria).
   */
  list(params: RunListParams = {}): Promise<Paginated<Run>> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Paginated<Run>>('GET', `/workspaces/${ws}/runs`, {
      query: {
        limit: params.limit,
        starting_after: params.starting_after,
        status: params.status,
        conversation_id: params.conversation_id,
      },
    });
  }

  /** Itera TODO el historial transparentemente (auto-paginado). Acepta los mismos filtros que `list`. */
  iterate(params: Omit<RunListParams, 'starting_after'> = {}): AsyncGenerator<Run> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.paginate<Run>(`/workspaces/${ws}/runs`, {
      query: { limit: params.limit, status: params.status, conversation_id: params.conversation_id },
    });
  }
}
