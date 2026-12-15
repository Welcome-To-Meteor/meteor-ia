import type { ChooseRoutinePathDto, PickRoutineVariantsDto, RoutineDto, RoutineListDto, RoutineRunDto, StartRoutineRunDto, StartedRoutineRunDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

export type Routine = RoutineDto;
export type RoutineRun = RoutineRunDto;

/**
 * `met.routines` — las rutinas que el equipo de Mets del negocio se aprende y
 * repite, con sus pasos y los caminos de cada paso (scope `routines:read`).
 *
 * Desde 3.115.0 también se corren (scope `routines:run`): empezar una, ver la
 * corrida, elegir el camino del paso que toca, marcar variantes y cancelarla.
 * **Aprobar y publicar** lo que la rutina deja listo se
 * hace en Met. Los ids de rutina, paso y camino son `string`: la lista crece, así
 * que trata uno que no conoces como uno más. Cada corrida deja una tarea con
 * `origin.type === 'routine'`.
 */
export class RoutinesResource {
  constructor(private readonly client: MetClient) {}

  /** Todas las disponibles (la lista viene completa: `has_more` es siempre `false`). */
  list(params: { workspaceId?: number } = {}): Promise<RoutineListDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<RoutineListDto>('GET', `/workspaces/${ws}/routines`);
  }

  /** Una rutina con sus pasos y caminos. 404 si no existe o no está disponible en el negocio. */
  retrieve(routineId: string, params: { workspaceId?: number } = {}): Promise<Routine> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Routine>('GET', `/workspaces/${ws}/routines/${encodeURIComponent(routineId)}`);
  }

  /**
   * Empieza una rutina (`routines:run`) en un grupo de la persona o, sin
   * `group_id`, en el grupo de la rutina o un chat nuevo con Met. Si ya hay una
   * corrida sin terminar ahí, devuelve esa. No consume Energía.
   */
  start(routineId: string, body: StartRoutineRunDto = {}, params: { workspaceId?: number } = {}): Promise<StartedRoutineRunDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<StartedRoutineRunDto>('POST', `/workspaces/${ws}/routines/${encodeURIComponent(routineId)}/runs`, { body });
  }

  /** Una corrida: el estado de cada paso, lo elegido y los caminos para elegir. */
  retrieveRun(runId: number, params: { workspaceId?: number } = {}): Promise<RoutineRun> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<RoutineRun>('GET', `/workspaces/${ws}/routines/runs/${encodeURIComponent(String(runId))}`);
  }

  /** Elige el camino del paso que toca. Si lo hace un Met, consume Energía como en Met. */
  choosePath(runId: number, body: ChooseRoutinePathDto, params: { workspaceId?: number } = {}): Promise<RoutineRun> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<RoutineRun>('POST', `/workspaces/${ws}/routines/runs/${encodeURIComponent(String(runId))}/choose`, { body });
  }

  /** Marca qué variantes de un paso hecho pasan al siguiente. No consume Energía. */
  pickVariants(runId: number, body: PickRoutineVariantsDto, params: { workspaceId?: number } = {}): Promise<RoutineRun> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<RoutineRun>('POST', `/workspaces/${ws}/routines/runs/${encodeURIComponent(String(runId))}/variants`, { body });
  }

  /** Cancela una corrida. No deshace lo ya publicado; `notice` dice si algo no se pudo cerrar. */
  cancelRun(runId: number, params: { workspaceId?: number } = {}): Promise<RoutineRun> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<RoutineRun>('POST', `/workspaces/${ws}/routines/runs/${encodeURIComponent(String(runId))}/cancel`);
  }
}
