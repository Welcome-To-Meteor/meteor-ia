import type { MetClient } from '../core/client.js';
import type { AccountHealthDto, AccountHealthListPageDto, AccountPauseDto } from '../core/schema.gen.js';

/** La cuenta recién creada, tal como la devuelve `met.workspaces.create()`. */
export interface ProvisionedWorkspace {
  object: 'workspace';
  id: number;
  slug: string;
  name: string;
  /** Siempre `tech_partner` en el alta: tu cliente puede subir de plan después. */
  plan: string;
  /** El id del comercio en tu plataforma, si lo mandaste (3.122.0). */
  external_ref?: string | null;
  subscription_status: string;
  balance_usd: number;
  /**
   * `false` mientras el saldo esté en cero. Una cuenta nueva no puede correr un
   * solo turno de Met hasta que tenga energía.
   */
  operational: boolean;
  owner: { email: string; invitation_sent: boolean };
  /** Solo si el alta pidió `case` o `connectors`: cómo quedó cada uno. */
  setup?: WorkspaceSetup;
}

/** Tu conector de plantilla en una cuenta que gestionas. Nunca trae la credencial. */
export interface PartnerConnector {
  object: 'partner_connector';
  /** La plantilla de la que sale: `aveonline`. */
  template: string;
  /** El conector en la cuenta, o `null` si no se pudo crear. */
  connector_id: number | null;
  status: 'connected' | 'needs_reauth' | 'error' | 'disconnected';
  /** `true` si lo creó esta llamada. */
  created: boolean;
  /** `true` si esta llamada le cambió la credencial a uno que ya estaba. */
  replaced: boolean;
  actions_enabled: number;
  error?: { code: string; message: string };
}

/** Cómo quedó una cuenta que pediste con `case` o `connectors`. */
export interface WorkspaceSetup {
  connectors: PartnerConnector[];
  case: {
    key: string;
    /** `in_progress`: se está aplicando en segundo plano; tarda unos minutos. */
    status: 'in_progress' | 'error';
    error?: { code: string; message: string };
  } | null;
}

/**
 * La suscripción gestionada que devuelve `met.workspaces.upgrade()`: la cuenta
 * queda en un plan comercial y la paga el partner.
 */
export interface ManagedSubscription {
  object: 'managed_subscription';
  workspace_id: number;
  plan: string;
  billing_cycle: 'monthly' | 'yearly';
  /** El descuento del partner: espejo exacto de la comisión que reemplaza. */
  discount_pct: number;
  /** Meses de vigencia del descuento. `null` = indefinido. */
  window_months: number | null;
  rate_source: 'CUSTOM' | 'SCHEDULE' | 'CODEVELOPMENT';
  level: string;
  stripe_subscription_id: string;
  /** Siempre `false`: en el modelo gestionado el partner es el comprador, no hay comisión. */
  comisiona: false;
  /** Tech Partner: qué pasó con las líneas de WhatsApp que pagabas. `null` si no se pudieron ajustar. */
  lineas_whatsapp?: LineasTrasCambioDePlan | null;
}

/**
 * Las líneas de WhatsApp que pagabas en la cuenta al pasarla a un plan que trae
 * números: se dan de baja hasta cubrirlos, al cerrar el período ya pagado, y las
 * que sobran las sigues pagando tú.
 */
export interface LineasTrasCambioDePlan {
  pagadas_antes: number;
  /** Números que trae el plan nuevo; `null` = ilimitados. */
  incluidas_en_plan: number | null;
  dadas_de_baja: number;
  sigue_pagando: number;
}

/** Lo que devuelve `met.workspaces.changePlan()`. */
export interface ManagedPlanChange {
  object: 'managed_plan_change';
  workspace_id: number;
  plan_anterior: string | null;
  plan: string;
  billing_cycle: 'monthly' | 'yearly';
  stripe_subscription_id: string;
  /** `always_invoice` = subió y la diferencia ya se cobró; `none` = bajó, rige en la renovación. */
  prorrateo: 'always_invoice' | 'none';
  /** `true` si con el plan nuevo la cuenta quedó por encima de su cupo (corre una gracia de 3 días). */
  sobrecupo: boolean | null;
  lineas_whatsapp?: LineasTrasCambioDePlan | null;
}

/** Tu saldo de partner (`met.workspaces.partnerBalance()`). */
export interface PartnerBalance {
  object: 'partner_balance';
  /** Disponible hoy, en USD. De aquí salen primero Energía, líneas y licencias. */
  saldo_usd: number;
  /** Lo que se sumará a tu próxima factura, en USD. */
  deuda_usd: number;
  /** Tu tarjeta de respaldo: cubre lo que el saldo no alcance. */
  tarjeta: { configurada: boolean; last4: string | null; vencida: boolean };
  /** Últimos movimientos, del más nuevo al más viejo. Positivo = entra a tu saldo. */
  movimientos: Array<{ id: string; fecha: string; monto_usd: number; concepto: string }>;
}

/** La baja de una cuenta: `none` si nunca se pidió. Ninguna de estas llamadas borra datos. */
/** Los complementos de una cuenta gestionada (`met.workspaces.addons()`). */
export interface ManagedAddons {
  [campo: string]: unknown;
}

export interface AccountClosure {
  object: 'account_closure';
  status: 'none' | 'requested' | 'expired' | 'approved' | 'reverted';
  id?: number;
  workspace_id?: number;
  requested_at?: string;
  /** Hasta cuándo se puede revertir y exportar. */
  reversible_until?: string;
  /** Meteor la congeló: no se revierte ni se aprueba hasta que revise el caso. */
  frozen?: boolean;
  approved_at?: string | null;
  reverted_at?: string | null;
}

/** Lo que queda después de `met.workspaces.handover()`: la cuenta la paga su dueño. */
export interface AccountHandover {
  object: 'account_handover';
  workspace_id: number;
  plan: string | null;
  billing_cycle: 'monthly' | 'yearly';
  /** `null` cuando no había ninguna suscripción viva que mover. */
  stripe_subscription_id: string | null;
  /** El customer del CLIENTE: a partir de acá la factura sale a su nombre. */
  stripe_customer_id: string | null;
  ended_reason: string;
  /** Siempre `true`: cerrar la gestión es lo que reenciende la comisión. */
  comisiona: true;
  /**
   * El saldo tal como quedó. La energía que cargó el partner es servicio ya
   * entregado: se queda con el cliente. `null` solo si no se pudo leer — el
   * traspaso igual se hizo.
   */
  balance_usd: number | null;
}

/** El medio de pago del partner, leído en vivo de Stripe. */
export interface PartnerPaymentMethod {
  object: 'partner_payment_method';
  /** `false` = todavía no guardó ninguna tarjeta. */
  configurado: boolean;
  medio: {
    brand: string;
    last4: string;
    exp_month: number;
    exp_year: number;
    /** `true` si la tarjeta ya venció: los cobros van a fallar. */
    vencida: boolean;
  } | null;
}

/** El Checkout en modo `setup` que devuelve `setupPaymentMethod()`. */
export interface PaymentMethodSetupCheckout {
  /** Enlace de Stripe donde el partner guarda la tarjeta. No cobra nada. */
  checkout_url: string;
  session_id: string;
}

/** La sesión que devuelve `met.workspaces.whatsappConnectSession()`. */
export interface WhatsappConnectSession {
  object: 'whatsapp_connect_session';
  session_id: string;
  /** Ábrelo en una ventana emergente o como enlace. Sirve UNA vez: no lo guardes ni lo registres. */
  connect_url: string;
  connection_type: 'coexistence' | 'dedicated';
  /** Tope absoluto (24 h). Desde que el comercio abre el enlace le quedan 15 minutos, sin pasar de este tope. */
  expires_at: string;
}

/** Lo que devuelve `met.workspaces.whatsappDisconnect()`. */
export interface WhatsappDisconnection {
  object: 'whatsapp_disconnection';
  workspace_id: number;
  /** `null` si la cuenta nunca tuvo WhatsApp. */
  channel_id: number | null;
  /** La cuenta de WhatsApp (WABA) que se desconectó; `null` si no había nada conectado. */
  waba_id: string | null;
  /** `false` si ya estaba desconectado: reintentar es seguro. */
  disconnected: boolean;
  /** Solo queda en `true` si el comercio tenía varias cuentas y desconectaste una. */
  channel_connected: boolean;
}

/** El perfil de negocio de una línea de WhatsApp (`met.workspaces.whatsappBusinessProfile()`). */
export interface WhatsappBusinessProfile {
  object: 'whatsapp_business_profile';
  workspace_id: number;
  channel_id: number | null;
  /** La línea: el `line_id` de `channel.line.connected` y de `channels/status`. */
  line_id: string;
  phone_number: string | null;
  /** Solo lectura: el nombre visible lo aprueba Meta, no se cambia por la API. */
  display_name: string | null;
  about: string | null;
  description: string | null;
  address: string | null;
  email: string | null;
  websites: string[];
  vertical: string | null;
  /** La sirve Meta; cambia y vence, no la guardes como permanente. */
  profile_picture_url: string | null;
}

/** Lo que acepta `met.workspaces.updateWhatsappBusinessProfile()`. Lo que no viene no se toca. */
export interface UpdateWhatsappBusinessProfileParams {
  /** De 1 a 139 caracteres. */
  about?: string;
  /** Hasta 512 caracteres; `''` la borra. */
  description?: string;
  /** Hasta 256 caracteres; `''` la borra. */
  address?: string;
  /** Hasta 128 caracteres; `''` lo borra. */
  email?: string;
  /** Hasta 2, con `http://` o `https://`. Reemplaza la lista entera. */
  websites?: string[];
  /** El sector, de la lista de Meta (`RESTAURANT`, `RETAIL`, `GROCERY`…). */
  vertical?: string;
  /** Foto por URL pública `https` (JPG o PNG, hasta 5 MB). */
  profile_picture_url?: string;
  /** Foto en base64, con o sin `data:image/…;base64,` (JPG o PNG, hasta 5 MB). */
  profile_picture_data?: string;
}

/** La sesión que devuelve `met.workspaces.inboxSession()`. */
export interface InboxSession {
  object: 'inbox_session';
  session_id: string;
  /** Ponlo en el `src` de un iframe en `parent_origin`. Sirve UNA vez: no lo guardes ni lo registres. */
  inbox_url: string;
  /** Hasta cuándo se puede abrir (10 min). Abierta, vale mientras se use (30 min sin uso la cierran) y nunca más de 8 h. */
  expires_at: string;
}

/** Lo que devuelve `met.workspaces.revokeInboxSession()`. */
export interface InboxSessionRevoked {
  object: 'inbox_session';
  session_id: string;
  revoked: true;
}

/** El checkout que devuelve `met.workspaces.recharge()`. */
export interface RechargeCheckout {
  object: 'recharge_checkout';
  workspace_id: number;
  amount_usd: number;
  /** Enlace de pago de Stripe. El saldo se acredita al completarse el pago. */
  checkout_url: string;
  session_id: string;
}

/**
 * La recarga cobrada en la misma llamada, sin enlace (`met.workspaces.recharge()`):
 * a tu saldo de partner, a tu tarjeta guardada o a los dos.
 */
export interface EnergyCharge {
  object: 'energy_charge';
  workspace_id: number;
  amount_usd: number;
  /** `paid`/`succeeded` = ya se cobró; `processing` = la tarjeta lo está confirmando. */
  status: string;
  /** La factura a tu nombre cuando la cubrió tu saldo; `null` si se cobró solo a la tarjeta. */
  invoice_id: string | null;
  /** El cobro a tu tarjeta cuando se hizo sin factura; `null` si salió de una factura. */
  payment_intent_id: string | null;
  /** Lo que cubrió tu saldo de partner, en USD. */
  pagado_con_saldo_usd: number;
  /** Lo que se cobró a tu tarjeta, en USD. */
  cobrado_a_tarjeta_usd: number;
  /** Siempre `false`: la Energía entra cuando Stripe confirma el pago, no en esta respuesta. */
  acreditado: false;
}

/** Lo que devuelve `met.workspaces.recharge()`: mira `object` para saber cuál llegó. */
export type RechargeResult = EnergyCharge | RechargeCheckout;

/**
 * `met.workspaces` — el ciclo entero de una cuenta que aprovisionas desde tu
 * producto: crearla, cargarle energía, subirla a un plan comercial que pagas tú
 * y soltarla cuando el cliente se hace cargo (scopes `workspaces:provision` y
 * `workspaces:recharge`).
 *
 * Cuelgan acá también `paymentMethod()` y `setupPaymentMethod()`, que son
 * `partner:billing:manage` y no llevan `workspaceId`: viven en este namespace y
 * no en `met.partner.*` porque las sirve **este** backend (el de meteorus, donde
 * vive toda la escritura de Stripe), y `met.partner.*` enruta a otro host.
 *
 * Exclusivo de llaves de partner: una llave de workspace no puede portar ese
 * permiso. Tampoco funciona con una llave de prueba (`met_test_`), porque las
 * cuentas que crea son reales.
 */
export class WorkspacesResource {
  constructor(private readonly client: MetClient) {}

  /**
   * Crea una cuenta con su dueño y te la devuelve lista para cargarle energía.
   *
   * Tres cosas que conviene tener presentes antes de llamarla:
   *
   * - **Nace sin energía.** La respuesta trae `operational: false` y
   *   `balance_usd: 0`. La energía la paga siempre la cuenta que la consume, así
   *   que cárgale saldo antes de que tu cliente la empiece a usar.
   * - **Tú no defines la contraseña.** Met le manda al dueño un enlace para que
   *   defina la suya; `owner.invitation_sent` te dice si ese correo salió.
   * - **Es idempotente.** El SDK manda un `Idempotency-Key` por ti; si quieres
   *   controlarlo (por ejemplo, usar el id de tu propio registro), pásalo en
   *   `idempotencyKey`. Reintentar con la misma clave devuelve la misma cuenta.
   *
   * Cada nivel de partner tiene un cupo mensual. Al agotarse, la llamada falla
   * con `403` y el detalle del cupo, lo consumido y cuándo se reinicia.
   *
   * Con `case` y `connectors` la cuenta nace lista: tu conector con su
   * credencial y el case aplicado. Solo lo que Meteor te habilitó; lo demás
   * responde `403` y no crea la cuenta. `setup` en la respuesta dice cómo quedó.
   */
  create(
    params: {
      business_name: string;
      owner_email: string;
      owner_name: string;
      /** Opcional: el WhatsApp del dueño del negocio, con indicativo. Si ya lo tiene otro usuario de Meteor, `409 PHONE_TAKEN`. */
      owner_phone?: string;
      country?: string;
      /** Opcional (3.122.0): el id del comercio en tu plataforma, único entre tus cuentas (`409 external_ref_taken`). */
      external_ref?: string;
      case?: string;
      connectors?: Array<{ template: string; secret: string }>;
    },
    opts: { idempotencyKey?: string } = {},
  ): Promise<ProvisionedWorkspace> {
    return this.client.request<ProvisionedWorkspace>('POST', '/workspaces', {
      body: params,
      ...(opts.idempotencyKey ? { idempotencyKey: opts.idempotencyKey } : {}),
    });
  }

  /**
   * Crea una sesión para que el comercio conecte su WhatsApp sin salir de tu
   * producto (scope `channels:connect`, solo Tech Partners con key de partner).
   *
   * Devuelve un `connect_url` de un solo uso. Ábrelo en una ventana emergente
   * —la ventana te avisa con `postMessage` a `return_origin` al terminar— o
   * como enlace con `redirect_url`, que vuelve con `status`, `line_id` y
   * `session_id`. Por defecto conecta por coexistencia: el comercio sigue
   * usando su app de WhatsApp Business. Solo funciona sobre cuentas que creaste
   * tú; otra responde `403`.
   */
  whatsappConnectSession(
    workspaceId: number,
    params: { connection_type?: 'coexistence' | 'dedicated'; return_origin?: string; redirect_url?: string },
    opts: { idempotencyKey?: string } = {},
  ): Promise<WhatsappConnectSession> {
    return this.client.request<WhatsappConnectSession>('POST', `/workspaces/${workspaceId}/whatsapp/connect-sessions`, {
      body: params,
      ...(opts.idempotencyKey ? { idempotencyKey: opts.idempotencyKey } : {}),
    });
  }

  /**
   * Desconecta el WhatsApp de un comercio desde tu producto (scope
   * `channels:manage`, solo Tech Partners con key de partner).
   *
   * Hace lo mismo que el botón «Desconectar» del panel de Meteor. No borra la
   * cuenta ni sus conversaciones y no toca el número en Meta: para volver a
   * conectarlo, crea otra sesión con `whatsappConnectSession()`. Con varias
   * cuentas de WhatsApp conectadas, indica cuál en `waba_id`. Si ya estaba
   * desconectado responde `disconnected: false` sin error. Solo funciona sobre
   * cuentas atribuidas a ti; otra responde `403`.
   */
  whatsappDisconnect(workspaceId: number, params: { waba_id?: string } = {}): Promise<WhatsappDisconnection> {
    return this.client.request<WhatsappDisconnection>('POST', `/workspaces/${workspaceId}/whatsapp/disconnect`, {
      body: params,
    });
  }

  /**
   * La salud de las cuentas que puedes operar (scope `partner:clients:read`, solo
   * Tech Partners), hasta 50 por página. Una página puede salir corta con
   * `has_more: true`: pasa `next_cursor` en `starting_after` hasta que sea `false`.
   */
  accountsHealth(params: { limit?: number; starting_after?: string } = {}): Promise<AccountHealthListPageDto> {
    return this.client.request<AccountHealthListPageDto>('GET', '/partner/accounts/health', { query: params });
  }

  /** Si una de tus cuentas está pausada (Tech Partners, scope `partner:clients:read`). */
  accountPause(workspaceId: number): Promise<AccountPauseDto> {
    return this.client.request<AccountPauseDto>('GET', `/partner/accounts/${workspaceId}/pause`);
  }

  /**
   * Pausa una de tus cuentas (Tech Partners, scope `partner:clients:pause`): sus Mets no
   * responden ni ejecutan y no salen envíos automáticos. Siguen los mensajes manuales y la
   * transcripción de audios, así que no significa cero Energía; las imágenes no se leen hasta que vuelva a atender. Su dueño recibe un aviso y, si te
   * revoca el acceso, la pausa se levanta.
   */
  pauseAccount(workspaceId: number, params: { reason?: string } = {}): Promise<AccountPauseDto> {
    return this.client.request<AccountPauseDto>('POST', `/partner/accounts/${workspaceId}/pause`, { body: params });
  }

  /** Levanta la pausa de una de tus cuentas (Tech Partners, scope `partner:clients:pause`). */
  resumeAccount(workspaceId: number): Promise<AccountPauseDto> {
    return this.client.request<AccountPauseDto>('DELETE', `/partner/accounts/${workspaceId}/pause`);
  }

  /** La salud de una cuenta: sus canales y si puede operar (scope `channels:read`). */
  health(workspaceId: number): Promise<AccountHealthDto> {
    return this.client.request<AccountHealthDto>('GET', `/workspaces/${workspaceId}/health`);
  }

  /**
   * Lee el perfil de negocio de una línea de WhatsApp (scope `channels:read`):
   * foto, «about», descripción, dirección, correo, sitios web y sector, leídos
   * de Meta en el momento. `lineId` es el `line_id` de `channel.line.connected`
   * o de `channels/status`. Con la key de tu workspace, tus líneas (otro
   * `workspaceId` responde `403 workspace_mismatch`, desde la 3.72.0); con una
   * key de partner con Tech activa, las de cuentas atribuidas a ti.
   */
  whatsappBusinessProfile(workspaceId: number, lineId: string): Promise<WhatsappBusinessProfile> {
    return this.client.request<WhatsappBusinessProfile>(
      'GET',
      `/workspaces/${workspaceId}/whatsapp/lines/${encodeURIComponent(lineId)}/business-profile`,
    );
  }

  /**
   * Cambia en Meta el perfil de negocio de una línea de WhatsApp (scope
   * `channels:manage`, con la key de tu workspace sobre tus líneas o con una de
   * partner sobre cuentas atribuidas; una key de prueba no puede). Solo viajan los campos que pasas, y devuelve el perfil como
   * quedó. Los topes de Meta se validan antes (`400 invalid_business_profile`
   * con `param`). El nombre visible no se cambia aquí: lo aprueba Meta.
   */
  updateWhatsappBusinessProfile(
    workspaceId: number,
    lineId: string,
    params: UpdateWhatsappBusinessProfileParams,
  ): Promise<WhatsappBusinessProfile> {
    return this.client.request<WhatsappBusinessProfile>(
      'PATCH',
      `/workspaces/${workspaceId}/whatsapp/lines/${encodeURIComponent(lineId)}/business-profile`,
      { body: params },
    );
  }

  /**
   * Crea una sesión para mostrar la bandeja de WhatsApp del comercio dentro de
   * tu producto (scope `inbox:embed`, solo Tech Partners con key de partner).
   *
   * Devuelve un `inbox_url` de un solo uso para el `src` de un iframe en
   * `parent_origin` (origen https exacto, sin comodines). Desde la bandeja el
   * comercio lee y responde sus chats, toma uno, lo devuelve y pausa la IA.
   * Solo funciona sobre cuentas atribuidas a ti; otra responde `403`.
   */
  inboxSession(
    workspaceId: number,
    params: {
      parent_origin: string;
      line_id?: string;
      language?: 'es' | 'en';
      theme?: 'light' | 'dark' | 'system';
      brand_color?: string;
      time_zone?: string;
      style?: {
        bubble_outgoing_bg?: string;
        bubble_outgoing_text?: string;
        bubble_incoming_bg?: string;
        bubble_incoming_text?: string;
        bubble_radius?: number;
        bubble_padding?: number;
        message_gap?: number;
        list_background?: string;
        button_color?: string;
        button_text_color?: string;
        button_radius?: number;
      };
      hide?: Array<'search' | 'ai_controls' | 'attachments' | 'new_chat' | 'sort'>;
      operator?: { external_id: string; name: string };
    },
  ): Promise<InboxSession> {
    return this.client.request<InboxSession>('POST', `/workspaces/${workspaceId}/inbox-sessions`, {
      body: params,
    });
  }

  /** Revoca una sesión de bandeja: la bandeja abierta deja de responder en segundos. */
  revokeInboxSession(workspaceId: number, sessionId: string): Promise<InboxSessionRevoked> {
    return this.client.request<InboxSessionRevoked>(
      'DELETE',
      `/workspaces/${workspaceId}/inbox-sessions/${encodeURIComponent(sessionId)}`,
    );
  }

  /**
   * Carga Energía a una cuenta que aprovisionaste tú (scope
   * `workspaces:recharge`). Mínimo USD 5. Solo funciona sobre cuentas que
   * creaste tú — otra responde `403`.
   *
   * Mira `object` en la respuesta:
   *
   * - `energy_charge`: se cobró en la llamada. Si tu acuerdo cobra la Energía de
   *   tu saldo de partner, sale primero de él y lo que falte de tu tarjeta
   *   (`pagado_con_saldo_usd`, `cobrado_a_tarjeta_usd`); sin ninguno responde
   *   `409`. Con `off_session: true` se cobra directo a tu tarjeta.
   * - `recharge_checkout`: un `checkout_url` de Stripe; se cobra al completarlo.
   *
   * En los dos casos la Energía entra cuando Stripe confirma el pago
   * (`acreditado: false`).
   *
   * **No cobra dos veces.** El SDK manda un `Idempotency-Key` por llamada y lo
   * reusa en sus propios reintentos. Si tú reintentas la llamada entera (tu
   * proceso se cayó, tu cola la repite), pasa tu propia clave en
   * `idempotencyKey` —el id de tu pedido, por ejemplo— y el reintento devuelve
   * la misma recarga.
   */
  recharge(
    workspaceId: number,
    amountUsd: number,
    opts: { off_session?: boolean; idempotencyKey?: string } = {},
  ): Promise<RechargeResult> {
    return this.client.request<RechargeResult>('POST', `/workspaces/${workspaceId}/recharge`, {
      body: { amount_usd: amountUsd, ...(opts.off_session !== undefined ? { off_session: opts.off_session } : {}) },
      ...(opts.idempotencyKey ? { idempotencyKey: opts.idempotencyKey } : {}),
    });
  }

  /**
   * Pasa una cuenta que aprovisionaste a un plan comercial, cobrado a **tu**
   * medio de pago (scope `workspaces:provision`).
   *
   * En el modelo gestionado el comprador eres tú: el cliente no ve un cobro. Por
   * eso el plan lleva tu descuento de partner —espejo exacto de la comisión que
   * reemplaza— y la respuesta trae `comisiona: false`.
   *
   * Requiere una tarjeta guardada: sin medio de pago la llamada falla. Guárdala
   * antes con `setupPaymentMethod()` y verifica con `paymentMethod()`. Si tu
   * acuerdo cobra de tu saldo de partner, vale sin tarjeta cuando el saldo cubre
   * el primer cobro (`partnerBalance()`); si no, `402 insufficient_balance`.
   * `plan_slug` tiene que ser un plan comercial: `tech_partner` no vale, es el
   * plan de origen. Una cuenta ya gestionada responde `409`.
   */
  upgrade(
    workspaceId: number,
    params: { plan_slug: string; billing_cycle: 'monthly' | 'yearly' },
  ): Promise<ManagedSubscription> {
    return this.client.request<ManagedSubscription>('POST', `/workspaces/${workspaceId}/subscription`, {
      body: params,
    });
  }

  /**
   * Suelta una cuenta que gestionas: deja de pagarla tu tarjeta y pasa a pagarla
   * el cliente con la suya (scope `workspaces:provision`, el mismo que la puso
   * bajo tu ala).
   *
   * **Son dos llaves y ninguna sola alcanza**: el traspaso exige que el cliente
   * ya tenga tarjeta propia guardada, y esa la guarda él. Si no la tiene, la
   * llamada responde `409` y no cancela nada — no puedes dejarlo sin servicio.
   *
   * La energía cargada no se devuelve ni se congela: es servicio ya entregado y
   * se queda con el cliente (`balance_usd` en la respuesta). Cerrar la gestión
   * es también lo que reenciende tu comisión (`comisiona: true`).
   */
  /**
   * Cambia de plan una cuenta cuya licencia ya pagas (scope
   * `workspaces:provision`). Subir cobra ya la diferencia prorrateada —primero
   * tu saldo, después tu tarjeta—; bajar rige desde la próxima renovación. Tu
   * descuento de partner se queda como quedó al subir la cuenta, y el ciclo no
   * cambia. Repetir la llamada con el mismo plan no cobra dos veces.
   *
   * Una cuenta que sigue en `tech_partner` responde `409`: súbela primero con
   * `upgrade()`.
   */
  changePlan(workspaceId: number, params: { plan_slug: string }): Promise<ManagedPlanChange> {
    return this.client.request<ManagedPlanChange>('PUT', `/workspaces/${workspaceId}/subscription`, {
      body: params,
    });
  }

  handover(workspaceId: number): Promise<AccountHandover> {
    return this.client.request<AccountHandover>('POST', `/workspaces/${workspaceId}/handover`);
  }

  /**
   * Pide la baja de una cuenta atribuida a ti (scope `workspaces:close`). Garantizas que
   * tienes la autorización del usuario. La cuenta deja de operar y se puede revertir durante
   * 30 días; el borrado solo ocurre con la aprobación de una persona de Meteor.
   */
  requestClosure(
    workspaceId: number,
    params: { authorization_confirmed: true; authorization_ref?: string },
  ): Promise<AccountClosure> {
    return this.client.request<AccountClosure>('POST', `/workspaces/${workspaceId}/closure`, { body: params });
  }

  /** En qué va la baja de una cuenta atribuida a ti. */
  getClosure(workspaceId: number): Promise<AccountClosure> {
    return this.client.request<AccountClosure>('GET', `/workspaces/${workspaceId}/closure`);
  }

  /** Revierte la baja dentro de los 30 días. */
  revertClosure(workspaceId: number): Promise<AccountClosure> {
    return this.client.request<AccountClosure>('POST', `/workspaces/${workspaceId}/closure/revert`);
  }

  /**
   * Enlace de entrada de un solo uso para el DUEÑO de una cuenta que
   * aprovisionaste (scope `workspaces:signin`): entra a Met sin contraseña
   * desde tu plataforma. Vence a los 5 minutos; pídelo cuando la persona toque
   * el botón y ábrelo enseguida en su navegador. No lo guardes ni lo reenvíes.
   * `partner_user_ref` es solo para auditoría: la sesión siempre es del dueño.
   */
  createEntryLink(
    workspaceId: number,
    params: { redirect_path?: string; partner_user_ref?: string } = {},
  ): Promise<{ url: string; expires_at: string }> {
    return this.client.request<{ url: string; expires_at: string }>('POST', `/workspaces/${workspaceId}/entry-links`, {
      body: params,
    });
  }

  /**
   * Entrega o cambia la credencial de tu conector de plantilla en una cuenta que
   * gestionas (scope `connectors:credentials:write`). Si la cuenta no lo tenía,
   * lo crea y reaplica sus cases; si lo tenía, reemplaza la credencial. La prueba
   * contra el servidor del conector antes de guardarla (`400` si la rechaza) y
   * nunca la devuelve. Solo para tus propios conectores.
   */
  setPartnerConnectorSecret(
    workspaceId: number,
    template: string,
    params: { secret: string },
  ): Promise<PartnerConnector & { cases_reapplied: string[] }> {
    return this.client.request<PartnerConnector & { cases_reapplied: string[] }>(
      'PUT',
      `/workspaces/${workspaceId}/partner-connectors/${encodeURIComponent(template)}/secret`,
      { body: params },
    );
  }

  /**
   * Los complementos que tu acuerdo te deja activar en una cuenta que
   * aprovisionaste, con su precio por unidad al mes y las unidades de hoy
   * (scope `workspaces:provision`). Para un Tech Partner, aquí están las líneas
   * de WhatsApp de la cuenta (`wa_line_extra_tech`).
   */
  addons(workspaceId: number): Promise<ManagedAddons> {
    return this.client.request<ManagedAddons>('GET', `/workspaces/${workspaceId}/addons`);
  }

  /**
   * Fija la cantidad TOTAL de un complemento en una cuenta que aprovisionaste,
   * cobrada a ti (scope `workspaces:provision`). Subir se cobra ya (primero tu
   * saldo, después tu tarjeta); bajar aplica al cerrar el período pagado; `0` lo
   * da de baja. Sin saldo ni tarjeta responde `402 insufficient_balance`.
   */
  setAddon(workspaceId: number, slug: string, quantity: number): Promise<ManagedAddons> {
    return this.client.request<ManagedAddons>(
      'POST',
      `/workspaces/${workspaceId}/addons/${encodeURIComponent(slug)}`,
      { body: { quantity } },
    );
  }

  /**
   * El medio de pago con el que pagas las cuentas que gestionas
   * (scope **`partner:billing:manage`**, no `workspaces:provision`).
   *
   * Van bajo scopes distintos a propósito: entregarle una key a un integrador
   * para que te cree cuentas no es autorizarlo, con el mismo gesto, a cambiar la
   * tarjeta con la que pagas todo.
   *
   * Se lee en vivo de Stripe, así que refleja al instante un cambio hecho desde
   * el portal. `configurado: false` = todavía no hay ninguna.
   */
  paymentMethod(): Promise<PartnerPaymentMethod> {
    return this.client.request<PartnerPaymentMethod>('GET', '/partner/payment-method');
  }

  /**
   * Tu saldo de partner (scope `partner:billing:manage`), solo lectura: lo
   * disponible, la deuda, tu tarjeta de respaldo y los últimos movimientos.
   * Consúltalo antes de `recharge()` o `upgrade()` para saber si alcanza.
   * Si tu acuerdo no tiene saldo, responde `403`.
   */
  partnerBalance(): Promise<PartnerBalance> {
    return this.client.request<PartnerBalance>('GET', '/partner/balance');
  }

  /**
   * Abre un Checkout de Stripe en modo `setup` para guardar tu tarjeta
   * (scope `partner:billing:manage`). No cobra: solo deja el medio de pago en
   * archivo, y ningún dato de tarjeta pasa por Meteor ni por el SDK.
   *
   * La sesión es efímera: si vence, pide otra. No la caches ni la reintentes con
   * una clave de idempotencia propia — te devolvería un enlace ya muerto.
   */
  setupPaymentMethod(params: {
    success_url: string;
    cancel_url: string;
  }): Promise<PaymentMethodSetupCheckout> {
    return this.client.request<PaymentMethodSetupCheckout>('POST', '/partner/payment-method/setup', {
      body: params,
    });
  }
}
