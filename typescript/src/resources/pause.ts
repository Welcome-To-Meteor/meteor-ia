import type { SetWorkspacePauseDto, WorkspacePauseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

/**
 * `met.pause` — la pausa de TODA la cuenta (scope `pause:manage`): el Met deja de
 * responder (`agent`) o no salen los envíos automáticos (`outbound`). Lo que
 * escribe una persona a mano nunca se frena. Para pausar a un solo contacto usa
 * `met.contacts.pauseAutopilot()` (`handoff:manage`). Una key de test no la ejerce.
 */
export class PauseResource {
  constructor(private readonly client: MetClient) {}

  /** Las pausas vigentes: la del Met, la de los envíos y la del Tech Partner, si la hay. */
  retrieve(params: { workspaceId?: number } = {}): Promise<WorkspacePauseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<WorkspacePauseDto>('GET', `/workspaces/${ws}/pause`);
  }

  /** Pone (o reemplaza) una pausa. Sin `until`, no vence. `met_ids` solo en `agent`. */
  set(kind: 'agent' | 'outbound', params: SetWorkspacePauseDto & { workspaceId?: number } = {}): Promise<WorkspacePauseDto> {
    const { workspaceId, ...body } = params;
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<WorkspacePauseDto>('POST', `/workspaces/${ws}/pause/${kind}`, { body });
  }

  /** Levanta la pausa. Si no había una vigente responde igual. */
  clear(kind: 'agent' | 'outbound', params: { workspaceId?: number } = {}): Promise<WorkspacePauseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<WorkspacePauseDto>('DELETE', `/workspaces/${ws}/pause/${kind}`);
  }
}
