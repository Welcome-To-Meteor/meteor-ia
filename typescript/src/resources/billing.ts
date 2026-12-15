import type { AddonResponseDto, AutoRechargeConfigResponseDto, AutomationUsageResponseDto, BalanceTransactionResponseDto, ClientConsumptionRowDto, ClientExecutionsPageDto, CurrentSubscriptionResponseDto, InvoiceResponseDto, PlanLimitsResponseDto, PlanWithFeaturesDto, WorkspaceAccessResponseDto, WorkspaceAddonWithDetailDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

/**
 * Filtros de `GET /billing/executions`. Los de origen (`met_id`, `line_id`,
 * `run_id`) responden «¿cuánto me costó este Met / esta línea / este Run?»; un
 * valor mal formado es un 400, no un filtro ignorado.
 */
export interface ExecutionsQuery {
  limit?: number;
  offset?: number;
  /** Desde (ISO 8601, inclusivo). */
  from?: string;
  /** Hasta (ISO 8601, inclusivo). */
  to?: string;
  /** Tipo de ejecución (`chat`, `api`, `delegation`…). */
  type?: string;
  /** Solo las de este Met. */
  met_id?: number;
  /** Solo las de esta línea de WhatsApp: su `phone_number_id` de Meta (`whatsapp_line.id`). */
  line_id?: string;
  /** Solo las que causó este Run (`run_…`). */
  run_id?: string;
}

/** Cómo agrupar `GET /billing/consumption`. */
export type ConsumptionBy = 'met' | 'contact' | 'actor' | 'conversation' | 'line';

/**
 * `met.billing` — lectura de plan, consumo y facturación del workspace de la
 * key (scope `billing:read`). Rutas planas `/billing/*`.
 *
 * Solo lectura por diseño: los checkouts y la config de auto-recarga viven en
 * el panel (mueven dinero / tarjetas y no son parte de la superficie pública).
 */
export class BillingResource {
  constructor(private readonly client: MetClient) {}

  /** Suscripción + plan vigente del workspace que llama. */
  subscription(): Promise<CurrentSubscriptionResponseDto> {
    return this.client.request('GET', '/billing/subscription');
  }

  /** Estado de acceso (bloqueado / razón / límites). Útil para chequear cuota. */
  access(): Promise<WorkspaceAccessResponseDto> {
    return this.client.request('GET', '/billing/access');
  }

  /**
   * Consumo de Energía agregado por Met, contacto, miembro del equipo,
   * conversación o línea de WhatsApp (`by: 'line'`: cada fila trae
   * `whatsapp_line` con el número enmascarado).
   */
  consumption(params: { by?: ConsumptionBy; from?: string; to?: string; limit?: number; [key: string]: unknown } = {}): Promise<ClientConsumptionRowDto[]> {
    return this.client.request('GET', '/billing/consumption', { query: params as Record<string, string | number | boolean | undefined> });
  }

  /**
   * Ejecuciones de IA del workspace (incluye las de `execution_type='api'`).
   *
   * Pagina por `offset`, no por cursor: el `starting_after` que este método aceptaba
   * antes **no existe en el endpoint**, así que se ignoraba en silencio y quien
   * paginaba con él recibía la primera página indefinidamente — sin error, con 200.
   */
  executions(params: ExecutionsQuery = {}): Promise<ClientExecutionsPageDto> {
    return this.client.request('GET', '/billing/executions', { query: queryDeEjecuciones(params) });
  }

  /**
   * Recorre TODAS las ejecuciones, resolviendo el desplazamiento sola.
   *
   * Es el camino para responder "¿por qué la factura no cuadra?": el agregado de
   * `consumption()` no lo dice, el detalle sí, y el detalle casi nunca cabe en una
   * página.
   */
  async *iterateExecutions(
    params: Omit<ExecutionsQuery, 'offset'> = {},
  ): AsyncGenerator<ClientExecutionsPageDto['rows'][number]> {
    // Recorrido propio y no `paginateOffset`: la página de este endpoint trae las
    // filas en `rows`, no en `data`, y el genérico las leía vacías — el iterador
    // terminaba en la primera vuelta sin devolver nada y sin error.
    const limit = Math.min(Math.max(params.limit ?? 100, 1), 100);
    let offset = 0;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const pagina = await this.executions({ ...params, limit, offset });
      const filas = pagina?.rows ?? [];
      for (const fila of filas) yield fila;
      offset += filas.length;
      if (filas.length < limit || offset >= (pagina?.total ?? 0)) return;
    }
  }

  /** Facturas de Stripe del workspace. */
  invoices(params: { limit?: number } = {}): Promise<InvoiceResponseDto[]> {
    return this.client.request('GET', '/billing/invoices', { query: { limit: params.limit } });
  }

  /**
   * Itera TODAS las facturas, de la más reciente a la más vieja (auto-paginado).
   * `invoices()` trae las 50 más recientes; esto sigue hasta la primera.
   */
  iterateInvoices(params: { limit?: number } = {}): AsyncGenerator<InvoiceResponseDto> {
    return this.client.paginateList('/billing/invoices', { limit: params.limit });
  }

  /** Movimientos de saldo (débitos de Energía, recargas). Pagina por `offset`. */
  transactions(params: { limit?: number; offset?: number } = {}): Promise<BalanceTransactionResponseDto[]> {
    return this.client.request('GET', '/billing/transactions', {
      query: { limit: params.limit, offset: params.offset },
    });
  }

  /** Recorre todos los movimientos de saldo. */
  iterateTransactions(params: { limit?: number } = {}): AsyncGenerator<unknown> {
    return this.client.paginateOffset('/billing/transactions', { limit: params.limit });
  }

  /** Config de auto-recarga (solo lectura). */
  autoRecharge(): Promise<AutoRechargeConfigResponseDto> {
    return this.client.request('GET', '/billing/auto-recharge');
  }

  /**
   * Cuántas automatizaciones llevas consumidas contra el techo de tu plan.
   * Es el mismo número que ves en el panel; sirve para frenar antes de chocarte
   * con el límite en vez de enterarte cuando una ejecución falla.
   */
  automationUsage(): Promise<AutomationUsageResponseDto> {
    return this.client.request<AutomationUsageResponseDto>('GET', '/billing/automation-usage');
  }

  /**
   * Todos los límites del plan en una llamada: miembros, contactos, tareas al día,
   * peticiones de API al día, números de WhatsApp, cuentas de Meta y minutos de
   * llamada. Cada recurso trae `used`, `included`, `extra` (lo que suman tus
   * complementos), el `limit` que se aplica hoy, `enforcement` (`hard` bloquea,
   * `soft` avisa y frena a 3 veces el tope, `none` solo mide), `resets_at` y los
   * complementos que lo amplían.
   *
   * Consúltalo antes de una carga grande en vez de enterarte por un 429:
   *
   * ```ts
   * const { resources } = await met.billing.limits();
   * const api = resources.find((r) => r.key === 'api_requests_daily');
   * if (api && api.limit !== null && api.used + 5000 > api.limit) {
   *   // no alcanza: parte el lote o espera a api.resets_at
   * }
   * ```
   */
  limits(): Promise<PlanLimitsResponseDto> {
    return this.client.request<PlanLimitsResponseDto>('GET', '/billing/limits');
  }

  /** Planes públicos activos (para una página de precios). */
  plans(): Promise<PlanWithFeaturesDto[]> {
    return this.client.request('GET', '/billing/plans');
  }

  /** Add-ons disponibles para contratar. */
  addons(): Promise<AddonResponseDto[]> {
    return this.client.request('GET', '/billing/addons');
  }

  /** Add-ons ya contratados por el workspace. */
  myAddons(): Promise<WorkspaceAddonWithDetailDto[]> {
    return this.client.request('GET', '/billing/addons/mine');
  }
}

function queryDeEjecuciones(p: ExecutionsQuery): Record<string, string | number | undefined> {
  return {
    limit: p.limit,
    offset: p.offset,
    from: p.from,
    to: p.to,
    type: p.type,
    met_id: p.met_id,
    line_id: p.line_id,
    run_id: p.run_id,
  };
}
