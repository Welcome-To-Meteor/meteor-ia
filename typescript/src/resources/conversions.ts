import type { ConversionResultDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

/**
 * `met.conversions` — reporta conversiones a Meta (Conversions API) que nacen de
 * anuncios (scope `conversions:write`). No emites directo: una compuerta valida
 * atribución, taxonomía y corroboración y decide. Devuelve la decisión real.
 */
export class ConversionsResource {
  constructor(private readonly client: MetClient) {}

  /**
   * Reporta una conversión para un contacto. Devuelve `{ decision, reason?,
   * eventId? }` — `accepted` (encolado), `pending_corroboration`, `discarded`
   * (con razón) o `duplicate`. Para WhatsApp, `event_name` debe ser de business
   * messaging (ej. `Purchase`, `LeadSubmitted`, `InitiateCheckout`).
   */
  report(params: {
    contact_id: number;
    event_name: string;
    value?: number;
    currency?: string;
    evidence?: string;
    bucket?: string;
  }): Promise<ConversionResultDto> {
    return this.client.request('POST', '/conversions', { body: params });
  }

  /**
   * Reporta una conversión **web** (Pixel) como espejo server-side. Pasa el MISMO
   * `event_id` que disparó el Pixel en el navegador (`fbq('track', …, {eventID})`)
   * para que Meta deduplique Pixel↔CAPI (48h). No es por-contacto: la coincidencia
   * va por `fbp`/`fbc` (cookies del navegador) o PII opcional (`email`/`phone`/
   * `external_id`, que se hashean antes de salir). Reenvía la IP y el User-Agent del
   * usuario final (no los de tu servidor) para mejorar el match.
   */
  reportWeb(params: {
    event_name: string;
    event_id: string;
    fbp?: string;
    fbc?: string;
    email?: string;
    phone?: string;
    external_id?: string;
    /** Identificador del clic de Google Ads (sin cifrar; va a Google Ads). */
    gclid?: string;
    /** Identificador de clic de Google Ads para tráfico de app con privacidad. */
    gbraid?: string;
    /** Identificador de clic de Google Ads para tráfico web con privacidad. */
    wbraid?: string;
    event_source_url?: string;
    client_ip_address?: string;
    client_user_agent?: string;
    value?: number;
    currency?: string;
  }): Promise<ConversionResultDto> {
    return this.client.request('POST', '/conversions/web', { body: params });
  }
}
