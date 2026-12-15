import type { MetClient } from '../../core/client.js';

/** Una cuenta por su id en Meteor o por el id del comercio en tu plataforma (uno de los dos). */
export type PartnerAccountRef = { workspace_id: number; external_ref?: never } | { external_ref: string; workspace_id?: never };

/** Periodo en hora Colombia: un mes (`AAAA-MM`) o un rango de días inclusive. Sin nada, el mes en curso. */
export interface PartnerEnergyPeriod {
  periodo?: string;
  desde?: string;
  hasta?: string;
}

export interface PartnerEnergyBalance {
  object: 'partner_energy_balance';
  tipologia: 'case' | 'distribucion';
  saldo_usd: number;
  /** Lo que puedes asignar hoy. `null` si no se pudo leer (nunca un cero inventado). */
  libre_usd: number | null;
  /** Reservado para licencias (Distribución). En Case, 0. */
  reservado_usd: number | null;
  deuda_usd: number;
  umbral_aviso_usd: number;
  bajo_umbral: boolean;
  recarga_minima_usd: number;
  tope_mensual_usd: number | null;
  cobrado_mes_usd: number | null;
  disponible_tope_usd: number | null;
  mes: string | null;
  tarjeta: { configurada: boolean; last4: string | null; vencida: boolean };
  recarga_automatica: { estado: 'activa' | 'en_espera' | 'pausada'; rechazos_seguidos: number; proximo_intento_at: string | null } | null;
}

export interface PartnerBalanceRecharge {
  object: 'partner_balance_recharge';
  amount_usd: number;
  /** `succeeded` = cobrado. `requires_action` (3-D Secure): no se cobró. */
  status: string;
  payment_intent_id: string;
  acreditado: boolean;
  saldo_usd: number | null;
  cobrado_mes_usd: number | null;
  disponible_tope_usd: number | null;
  repetida: boolean;
}

export interface PartnerEnergyAssignment {
  object: 'partner_energy_assignment';
  workspace_id: number;
  external_ref: string | null;
  amount_usd: number;
  /** `paid` = salió de tu saldo. */
  status: string;
  pagado_con_saldo_usd: number;
  cobrado_a_tarjeta_usd: number;
  recarga_saldo: { payment_intent_id: string; amount_usd: number; status: string } | null;
  /** Siempre `false`: la Energía aparece en la cuenta segundos después. */
  acreditado: false;
}

export interface PartnerEnergyReturn {
  object: 'energy_return';
  workspace_id: number;
  external_ref: string | null;
  mov_id: number;
  estado: 'pendiente' | 'aplicando' | 'aplicado';
  aplicado: boolean;
  monto_usd: number | null;
  saldo_despues_usd: number | null;
  pausada: boolean | null;
  repetida: boolean;
}

export interface PartnerEnergyMovement {
  id: string;
  tipo: 'recarga' | 'asignacion' | 'devolucion' | 'abono_base' | 'vencimiento';
  /** Con signo desde tu saldo global: positivo entra, negativo sale. */
  monto_usd: number;
  estado: 'aplicado' | 'pendiente';
  fecha: string;
  /** Día de negocio (America/Bogota). */
  dia: string;
  workspace_id: number | null;
  external_ref: string | null;
  referencia: string | null;
}

export interface PartnerEnergyAccount {
  object: 'partner_energy_account';
  workspace_id: number;
  external_ref: string | null;
  nombre: string | null;
  plan: string | null;
  estado: string | null;
  saldo_usd: number | null;
  devolvible_usd: number | null;
  asignacion_automatica: boolean;
  periodo_asignado_usd: number;
  periodo_devuelto_usd: number;
  /** Lo consumido en el periodo, al costo que Meteor te cobra: la base de tu cobro al comercio. */
  periodo_consumido_usd: number;
}

export interface PartnerEnergyAccountDetail extends PartnerEnergyAccount {
  periodo: { desde: string; hasta: string; zona: 'America/Bogota' };
  por_dia: Array<{ dia: string; consumido_usd: number; asignado_usd: number; devuelto_usd: number }>;
}

/** Una ejecución cobrada en una cuenta tuya (contrato 3.165.0). La misma fila del evento `partner.account.execution_charged`. */
export interface PartnerExecutionCharge {
  object: 'execution_charge';
  execution_id: string;
  /** Cuándo se cobró (UTC, ISO 8601). */
  occurred_at: string;
  workspace_id: number;
  external_ref: string | null;
  met: { id: number; name: string | null } | null;
  channel: string | null;
  execution_type: string | null;
  status: string | null;
  /** Lo que se descontó de la Energía de la cuenta, en USD, al precio del usuario. */
  amount_usd: number;
  amount_status: 'final' | 'provisional';
  requested_by: { kind: 'person' | 'agent' | 'flow' | 'api'; user_id: string | null };
  funding: { status: 'tracked' | 'not_tracked'; paid_usd: number | null; gift_usd: number | null; unassigned_usd: number | null };
  debit_reference: string | null;
}

export interface PartnerEnergyPage<T> {
  object: 'list';
  data: T[];
  has_more: boolean;
  next_cursor: string | null;
}

type Idem = { idempotencyKey?: string };

/**
 * `met.partner.energy` — el saldo global de un Tech Partner de Case o de
 * Distribución (scope `partner:billing:manage`, contrato 3.122.0): verlo,
 * recargarlo, asignar y devolver Energía a tus cuentas, sus movimientos y lo
 * consumido por cada cuenta al costo que Meteor te cobra.
 *
 * **Nunca cobra sin pedirlo.** Solo `recharge()` y `assign()` con
 * `recargar_faltante: true` cobran a tu tarjeta, y siempre dentro de tu tope
 * del mes. El SDK manda un `Idempotency-Key` por llamada; si reintentas la
 * llamada entera desde otro proceso, pasa tu propia clave en `idempotencyKey`.
 */
export class PartnerEnergyResource {
  readonly accounts: {
    /** Tus cuentas con su Energía y lo consumido en el periodo. Filtra por `workspace_id` o `external_ref`. */
    list: (
      params?: PartnerEnergyPeriod & { workspace_id?: number; external_ref?: string; limit?: number; cursor?: string },
    ) => Promise<PartnerEnergyPage<PartnerEnergyAccount> & { periodo: PartnerEnergyAccountDetail['periodo'] }>;
    /** Una cuenta con lo consumido en el periodo, día por día. */
    get: (workspaceId: number, params?: PartnerEnergyPeriod) => Promise<PartnerEnergyAccountDetail>;
    /** Fija el `external_ref` (`null` lo quita) o enciende/apaga la asignación automática. */
    update: (
      workspaceId: number,
      params: { external_ref?: string | null; asignacion_automatica?: boolean },
    ) => Promise<PartnerEnergyAccount>;
  };

  constructor(private readonly client: MetClient) {
    this.accounts = {
      list: (params = {}) =>
        this.client.request('GET', '/partner/energy/accounts', {
          query: {
            periodo: params.periodo,
            desde: params.desde,
            hasta: params.hasta,
            workspace_id: params.workspace_id,
            external_ref: params.external_ref,
            limit: params.limit,
            cursor: params.cursor,
          },
        }),
      get: (workspaceId, params = {}) =>
        this.client.request('GET', `/partner/energy/accounts/${workspaceId}`, {
          query: { periodo: params.periodo, desde: params.desde, hasta: params.hasta },
        }),
      update: (workspaceId, params) => this.client.request('PATCH', `/partner/energy/accounts/${workspaceId}`, { body: params }),
    };
  }

  /** Tu saldo global: total, lo libre, umbral, recarga mínima, tope del mes y lo cobrado. Solo lectura. */
  balance(): Promise<PartnerEnergyBalance> {
    return this.client.request<PartnerEnergyBalance>('GET', '/partner/energy/balance');
  }

  /** Recarga tu saldo con tu tarjeta guardada, dentro del tope del mes (`409 monthly_cap_reached` si no cabe). */
  recharge(params: { amount_usd: number }, opts: Idem = {}): Promise<PartnerBalanceRecharge> {
    return this.client.request<PartnerBalanceRecharge>('POST', '/partner/energy/balance/recharges', {
      body: params,
      ...(opts.idempotencyKey ? { idempotencyKey: opts.idempotencyKey } : {}),
    });
  }

  /**
   * Asigna Energía de tu saldo a una cuenta. Sin saldo libre: `402 insufficient_balance`
   * con `faltante_usd` y no cobra nada, salvo que mandes `recargar_faltante: true`.
   */
  assign(params: PartnerAccountRef & { amount_usd: number; recargar_faltante?: boolean }, opts: Idem = {}): Promise<PartnerEnergyAssignment> {
    return this.client.request<PartnerEnergyAssignment>('POST', '/partner/energy/assignments', {
      body: params,
      ...(opts.idempotencyKey ? { idempotencyKey: opts.idempotencyKey } : {}),
    });
  }

  /** Devuelve a tu saldo la Energía no consumida de una cuenta. Nunca va a la tarjeta. */
  return(params: PartnerAccountRef & { amount_usd: number }, opts: Idem = {}): Promise<PartnerEnergyReturn> {
    return this.client.request<PartnerEnergyReturn>('POST', '/partner/energy/returns', {
      body: params,
      ...(opts.idempotencyKey ? { idempotencyKey: opts.idempotencyKey } : {}),
    });
  }

  /** Movimientos del saldo (recargas, asignaciones, devoluciones), del más nuevo al más viejo. */
  movements(
    params: {
      desde?: string;
      hasta?: string;
      tipo?: PartnerEnergyMovement['tipo'] | Array<PartnerEnergyMovement['tipo']>;
      workspace_id?: number;
      external_ref?: string;
      limit?: number;
      cursor?: string;
    } = {},
  ): Promise<PartnerEnergyPage<PartnerEnergyMovement>> {
    return this.client.request('GET', '/partner/energy/movements', {
      query: {
        desde: params.desde,
        hasta: params.hasta,
        tipo: Array.isArray(params.tipo) ? params.tipo.join(',') : params.tipo,
        workspace_id: params.workspace_id,
        external_ref: params.external_ref,
        limit: params.limit,
        cursor: params.cursor,
      },
    });
  }

  /**
   * Cada ejecución cobrada en tus cuentas, al precio del usuario, de la más nueva a la más vieja (contrato 3.165.0).
   * Todas tus cuentas o una (`workspace_id` o `external_ref`). Sirve para conciliar el evento
   * `partner.account.execution_charged`: cruza por `execution_id`.
   */
  executions(
    params: { desde?: string; hasta?: string; workspace_id?: number; external_ref?: string; limit?: number; cursor?: string } = {},
  ): Promise<PartnerEnergyPage<PartnerExecutionCharge>> {
    return this.client.request('GET', '/partner/energy/executions', {
      query: {
        desde: params.desde,
        hasta: params.hasta,
        workspace_id: params.workspace_id,
        external_ref: params.external_ref,
        limit: params.limit,
        cursor: params.cursor,
      },
    });
  }

  /** Cambia el umbral de aviso y la recarga mínima de tu saldo. Devuelve el saldo actualizado. */
  settings(params: { umbral_aviso_usd?: number; recarga_minima_usd?: number }): Promise<PartnerEnergyBalance> {
    return this.client.request<PartnerEnergyBalance>('PATCH', '/partner/energy/settings', { body: params });
  }
}
