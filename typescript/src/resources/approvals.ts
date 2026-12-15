import type { ApprovalDto, ApprovalListPageDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

export type Approval = ApprovalDto;
export type ApprovalStatus = ApprovalDto['status'];

export interface ApprovalListParams {
  /** Uno o varios: `pending`, `approved` (aprobada y ejecutándose), `rejected`, `executed`, `failed`. */
  status?: ApprovalStatus | ApprovalStatus[];
  /** Solo las que dejó esperando este Run (`run_…`). */
  run_id?: string;
  /** Solo las que se pidieron en esta conversación. */
  conversation_id?: number;
  /** Pedidas desde esta fecha, incluida (ISO 8601 con hora y zona). */
  since?: string;
  /** Pedidas antes de esta fecha, sin incluirla (ISO 8601 con hora y zona). */
  until?: string;
  limit?: number;
  starting_after?: string;
  workspaceId?: number;
}

/**
 * `met.approvals` — las acciones que un Met dejó esperando la aprobación de una
 * persona (scope `approvals:read`): publicar, cobrar, facturar, gastar pauta,
 * enviar una plantilla que Meta cobra o borrar.
 *
 * **Solo lectura.** Aprobar o rechazar se hace en Met (la tarjeta del chat, el
 * Inicio o WhatsApp), nunca con una key. Un Run que quedó esperando lo dice en
 * `awaiting_approval` y trae cada `approval_id` en `approvals`; para enterarte
 * sin consultar, suscríbete a `approval.requested` y `approval.decided`.
 */
export class ApprovalsResource {
  constructor(private readonly client: MetClient) {}

  /**
   * Una página, de la más nueva a la más vieja. Sigue `next_cursor` en
   * `starting_after` hasta que `has_more` sea `false`, o usa `iterate()`.
   */
  list(params: ApprovalListParams = {}): Promise<ApprovalListPageDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<ApprovalListPageDto>('GET', `/workspaces/${ws}/approvals`, {
      query: { ...filtros(params), limit: params.limit, starting_after: params.starting_after },
    });
  }

  /** Itera TODAS las que cumplen los filtros (auto-paginado). */
  iterate(params: Omit<ApprovalListParams, 'starting_after'> = {}): AsyncGenerator<Approval> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.paginate<Approval>(`/workspaces/${ws}/approvals`, {
      query: { ...filtros(params), limit: params.limit },
    });
  }

  /** Una aprobación: qué se pidió, quién decidió y cuándo, y qué salió. 404 si no es de este workspace. */
  retrieve(approvalId: string, params: { workspaceId?: number } = {}): Promise<Approval> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Approval>('GET', `/workspaces/${ws}/approvals/${encodeURIComponent(approvalId)}`);
  }
}

function filtros(params: ApprovalListParams) {
  const status = Array.isArray(params.status) ? params.status.join(',') : params.status;
  return {
    status: status || undefined,
    run_id: params.run_id,
    conversation_id: params.conversation_id,
    since: params.since,
    until: params.until,
  };
}
