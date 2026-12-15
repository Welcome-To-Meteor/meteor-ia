import type { BrandKitDto, ChatSettingsDto, CheckDeliveryCoverageDto, DeliveryCoverageCheckDto, UpdateBrandKitDto, UpdateChatSettingsDto, UpdateWorkspaceBusinessDto, WorkspaceBusinessDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

/**
 * `met.business` — los ajustes de «Mi negocio» del workspace (scopes
 * `business:read` / `business:write`).
 *
 * El prompt del negocio se inyecta en el system prompt de **todos** los Mets del
 * workspace. `update()` lo **reemplaza** entero: para sumarle una sección, léelo,
 * edítalo y mándalo completo. El tope viene en `business_prompt_max`.
 *
 * ```ts
 * const negocio = await met.business.retrieve();
 * await met.business.update({
 *   business_prompt: `${negocio.business_prompt}\n\n## Domicilios\nSolo en Chapinero.`,
 * });
 * ```
 *
 * El horario de atención (`business_hours`) y la zona horaria (`timezone`) sí vienen
 * en `retrieve()` (desde 3.124.0), tal como se editan en el panel: sirven para saber
 * si el negocio está abierto sin copiarlos a mano. Los demás campos del negocio
 * (moneda, teléfono) son variables del workspace (`met.variables`).
 */
export class BusinessResource {
  constructor(private readonly client: MetClient) {}

  /** Nombre, descripción, logo y prompt del negocio, con su largo y su tope, más su horario y su zona horaria. */
  retrieve(params: { workspaceId?: number } = {}): Promise<WorkspaceBusinessDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<WorkspaceBusinessDto>('GET', `/workspaces/${ws}/business`);
  }

  /**
   * El kit de marca: voz, colores, tipografías, públicos, temas de contenido,
   * logo e imagen de referencia, lo que siguen Diseño, Feed y Clip. Si el negocio
   * no lo armó, `configured` es `false`. Solo lectura. Scope `business:read`.
   */
  brandKit(params: { workspaceId?: number } = {}): Promise<BrandKitDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<BrandKitDto>('GET', `/workspaces/${ws}/business/brand-kit`);
  }

  /**
   * ¿El negocio entrega a domicilio en este barrio? Con la tarifa y el pedido
   * mínimo de la zona, con la misma autoridad que usa el Met. Si `status` es
   * `covered`, usa exactamente `delivery_fee` y `minimum_order`. Scope
   * `delivery:read`; no consume Energía.
   */
  checkDeliveryCoverage(params: CheckDeliveryCoverageDto & { workspaceId?: number }): Promise<DeliveryCoverageCheckDto> {
    const { workspaceId, ...body } = params;
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<DeliveryCoverageCheckDto>('POST', `/workspaces/${ws}/delivery-coverage/check`, { body });
  }

  /**
   * Cambia el kit de marca: nombre, nicho, voz, lo visual o los hashtags. Lo que
   * no mandas se conserva; una lista que mandas reemplaza la guardada. Devuelve
   * lo mismo que `brandKit()`, ya actualizado. Scope `business:write`.
   */
  updateBrandKit(params: UpdateBrandKitDto & { workspaceId?: number }): Promise<BrandKitDto> {
    const { workspaceId, ...body } = params;
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<BrandKitDto>('PATCH', `/workspaces/${ws}/business/brand-kit`, { body });
  }

  /**
   * Cambia `description`, `business_prompt` o los dos (al menos uno). Devuelve lo
   * mismo que `retrieve()`, ya actualizado. Para vaciar un campo manda `''`.
   */
  update(params: UpdateWorkspaceBusinessDto & { workspaceId?: number }): Promise<WorkspaceBusinessDto> {
    const { workspaceId, ...body } = params;
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<WorkspaceBusinessDto>('PATCH', `/workspaces/${ws}/business`, { body });
  }

  /**
   * Ajustes de chat de la cuenta (desde 3.155.0): cuántos minutos se pausa el Met
   * cuando responde el equipo (`chat_autopilot_pause_minutes`, 0 = no pausar),
   * si la respuesta del Met se parte en varios mensajes
   * (`chat_send_messages_separately`) y la espera entre partes
   * (`chat_split_delay_seconds`). Scope `business:read`.
   */
  chatSettings(params: { workspaceId?: number } = {}): Promise<ChatSettingsDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<ChatSettingsDto>('GET', `/workspaces/${ws}/chat-settings`);
  }

  /**
   * Cambia los ajustes de chat de la cuenta; lo que no mandas se conserva (al menos
   * uno). Devuelve lo mismo que `chatSettings()`, ya actualizado. Scope
   * `business:write`.
   */
  updateChatSettings(params: UpdateChatSettingsDto & { workspaceId?: number }): Promise<ChatSettingsDto> {
    const { workspaceId, ...body } = params;
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request<ChatSettingsDto>('PATCH', `/workspaces/${ws}/chat-settings`, { body });
  }
}
