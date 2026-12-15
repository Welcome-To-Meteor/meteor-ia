import type { MetClient } from '../../core/client.js';
import { PartnerThreadResource } from './thread.js';

/** Etapas del pipeline comercial de una oportunidad. */
export type PartnerLeadStage =
  | 'NUEVO'
  | 'CONTACTADO'
  | 'CALIFICADO'
  | 'PROPUESTA'
  | 'NEGOCIACION'
  | 'GANADO'
  | 'PERDIDO';

/** Campos de negocio de una oportunidad al crearla. */
export interface PartnerLeadCreateParams {
  /** Nombre de la empresa prospecto. Requerido. */
  company_name: string;
  contact_name?: string;
  contact_email?: string;
  contact_phone?: string;
  /** Industria o sector. */
  vertical?: string;
  /** Zona o región. */
  zone?: string;
  target_size?: string;
  plan_target?: string;
  notes?: string;
  /** Etapa inicial. Default: `NUEVO`. */
  stage?: PartnerLeadStage;
  /** Máximo 20. */
  tags?: string[];
}

/** Campos editables de una oportunidad. */
export type PartnerLeadUpdateParams = Partial<Omit<PartnerLeadCreateParams, 'stage'>>;

/**
 * `met.partner.leads` — oportunidades (leads) del partner de la key (scopes
 * `partner:leads:read` y `partner:leads:write`). Campos de negocio del lead
 * (contacto, empresa, industria, estado), sin internals de asignación ni
 * atribución.
 *
 * Las oportunidades que creas por API nacen **aceptadas y a tu nombre** — no
 * pasan por el pool de Meteor. Convertir una oportunidad en cliente no es parte
 * de esta superficie: mueve atribución y comisiones, así que va por el portal.
 *
 * Requiere una key de partner (`owner_type='partner'`). Una key de workspace no
 * puede portar scopes `partner:*` (D4).
 */
export class PartnerLeadsResource {
  /**
   * `met.partner.leads.comments` — el hilo de la oportunidad: mensajes con
   * adjuntos. Es la misma conversación que la del proyecto, así que sobrevive a
   * la conversión en cliente.
   */
  readonly comments: PartnerThreadResource;

  constructor(private readonly client: MetClient) {
    this.comments = new PartnerThreadResource(client, 'leads');
  }

  /**
   * Lista las oportunidades del partner. Excluye las convertidas por defecto;
   * `status` filtra por etapa (`NEW` · `ASSIGNED` · `ACCEPTED` · `REJECTED` ·
   * `CONVERTED`).
   */
  list(params: { status?: string; limit?: number } = {}): Promise<unknown> {
    return this.client.request('GET', '/partner/leads', {
      query: { status: params.status, limit: params.limit },
    });
  }

  /** Detalle de una oportunidad propia. */
  get(id: number): Promise<unknown> {
    return this.client.request('GET', `/partner/leads/${id}`);
  }

  /** Registra una oportunidad a nombre del partner. */
  create(params: PartnerLeadCreateParams): Promise<unknown> {
    return this.client.request('POST', '/partner/leads', { body: params });
  }

  /** Edita los datos de una oportunidad propia. `tags` reemplaza la lista. */
  update(id: number, params: PartnerLeadUpdateParams): Promise<unknown> {
    return this.client.request('PATCH', `/partner/leads/${id}`, { body: params });
  }

  /** Mueve la oportunidad de etapa en el pipeline. */
  move(id: number, stage: PartnerLeadStage): Promise<unknown> {
    return this.client.request('POST', `/partner/leads/${id}/move`, { body: { stage } });
  }

  /** Elimina una oportunidad propia. */
  delete(id: number): Promise<unknown> {
    return this.client.request('DELETE', `/partner/leads/${id}`);
  }
}
