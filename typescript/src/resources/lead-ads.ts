import type { LeadFormDetailResponseDto, LeadFormResponseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

/** Una página de formularios: `{ data, has_more, next_cursor }`. */
export interface LeadFormPage {
  data: LeadFormResponseDto[];
  has_more: boolean;
  next_cursor: string | null;
}

/**
 * `met.leadAds` — los formularios de clientes potenciales de Meta (Lead Ads)
 * conectados al workspace, en lectura. Scope `contacts:read`.
 *
 * Los leads no se piden: llegan solos por el evento saliente `lead.received`,
 * con las respuestas normalizadas y el contacto ya creado o actualizado.
 * Conectar Páginas y crear formularios sigue en el panel.
 */
export class LeadAdsResource {
  constructor(private readonly client: MetClient) {}

  /** Una página de formularios, del más nuevo al más viejo. Sigue con `starting_after` = `next_cursor`. */
  listForms(params: { workspaceId?: number; limit?: number; starting_after?: string } = {}): Promise<LeadFormPage> {
    const { workspaceId, ...query } = params;
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<LeadFormPage>('GET', `/workspaces/${ws}/lead-ads/forms`, { query });
  }

  /** Todos los formularios, página por página. */
  iterateForms(params: { workspaceId?: number; limit?: number } = {}): AsyncGenerator<LeadFormResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.paginate<LeadFormResponseDto>(`/workspaces/${ws}/lead-ads/forms`, {
      query: { limit: params.limit },
    });
  }

  /** Un formulario con sus preguntas y cuántos leads suyos hay guardados (`leads_in_met`). */
  retrieveForm(formId: string, params: { workspaceId?: number } = {}): Promise<LeadFormDetailResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<LeadFormDetailResponseDto>(
      'GET',
      `/workspaces/${ws}/lead-ads/forms/${encodeURIComponent(formId)}`,
    );
  }
}
