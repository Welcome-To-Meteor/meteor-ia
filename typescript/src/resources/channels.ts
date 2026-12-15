import type { ChannelConfigDto, ChannelStatusListResponseDto, ChannelTemplatesResponseDto, CreateTemplateDto, CreateTemplateResponseDto, DeleteTemplateDto, DeleteTemplateResponseDto, EditTemplateDto, EditTemplateResponseDto, UpdateWhatsappLineBindingDto, WhatsappAlertDto, WhatsappLineBindingResponseDto, WhatsappLineHealthDto, WhatsappMessageStatusDto, WorkspaceChannelDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import type {
  WhatsAppButtonsParams,
  WhatsAppContactCardParams,
  WhatsAppListParams,
  WhatsAppLocationParams,
  WhatsAppReactionParams,
  WhatsAppReplyParams,
  WhatsAppSendResult,
  WhatsAppSenderLine,
  WhatsAppTemplateParams,
} from './types.js';

/**
 * `met.channels.whatsapp` — envío saliente por WhatsApp (scope `channels:send`).
 *
 * `channelId` es el canal WhatsApp del workspace de la key. Todos los envíos van
 * a un `contact_id` del CRM (no a un número crudo): el canal ya conoce el teléfono
 * del contacto. Devuelven el mensaje despachado (con su `wa_message_id`).
 */
export class WhatsAppChannel {
  constructor(private readonly client: MetClient) {}

  /**
   * Las líneas del canal, para elegir por cuál sale una plantilla
   * (`sender_line_id` de `sendTemplate`). Scope `channels:read`; sin credenciales.
   */
  listLines(channelId: string): Promise<{ data: WhatsAppSenderLine[] }> {
    return this.client.request<{ data: WhatsAppSenderLine[] }>('GET', `/channels/${channelId}/whatsapp/lines`);
  }

  /**
   * Cambia el `alias` y/o el flujo de entrada (`flow_id`) de una línea; lo que no
   * mandes no cambia. `flow_id: null` quita el flujo propio y la línea hereda el
   * de su cuenta de WhatsApp o, si no tiene, el del canal: la respuesta trae
   * `effective_flow_id` y `effective_flow_source`. `lineId` es el
   * `sender_line_id` de `listLines()`.
   *
   * El Met de la línea lo decide el flujo vinculado. Scope `channels:write`.
   */
  updateLine(channelId: string, lineId: string, params: UpdateWhatsappLineBindingDto): Promise<WhatsappLineBindingResponseDto> {
    return this.client.request<WhatsappLineBindingResponseDto>(
      'PATCH',
      `/channels/${channelId}/whatsapp/lines/${encodeURIComponent(lineId)}`,
      { body: params },
    );
  }

  /**
   * Los avisos de Meta sobre la cuenta, los números y las plantillas del canal
   * (calidad, límite, plantilla rechazada, restricción), del más nuevo al más
   * viejo y en español. Sigue con `starting_after` = `next_cursor`.
   * Scope `channels:read`.
   */
  alerts(
    channelId: string,
    params: { days?: number; limit?: number; starting_after?: string } = {},
  ): Promise<{ data: WhatsappAlertDto[]; has_more: boolean; next_cursor: string | null }> {
    return this.client.request('GET', `/channels/${channelId}/whatsapp/alerts`, { query: params });
  }

  /**
   * Le pregunta a Meta, en el momento, si la línea puede enviar
   * (`can_send_message`), su calidad, su límite y qué la limita. No es para
   * sondear: cada llamada va a Meta. `lineId` es el `sender_line_id` de
   * `listLines()`. Scope `channels:read`.
   */
  lineHealth(channelId: string, lineId: string): Promise<WhatsappLineHealthDto> {
    return this.client.request<WhatsappLineHealthDto>(
      'GET',
      `/channels/${channelId}/whatsapp/lines/${encodeURIComponent(lineId)}/health`,
    );
  }

  /**
   * Si un mensaje que enviaste llegó: `status` (`sent`, `delivered`, `read`,
   * `failed`…) y, si falló, `error_code` y `error` (131026 = el número no tiene
   * WhatsApp o no puede recibir). Un envío que respondió `success` solo quiere
   * decir que WhatsApp lo aceptó; el rechazo llega después. `waMessageId` es el
   * `wa_message_id` del envío. Scope `channels:read`. Desde el contrato 3.141.0.
   */
  messageStatus(channelId: string, waMessageId: string): Promise<WhatsappMessageStatusDto> {
    return this.client.request<WhatsappMessageStatusDto>(
      'GET',
      `/channels/${channelId}/whatsapp/messages/${encodeURIComponent(waMessageId)}`,
    );
  }

  /** Reacciona con un emoji a un mensaje recibido (`emoji: ''` quita la reacción). */
  sendReaction(channelId: string, params: WhatsAppReactionParams): Promise<WhatsAppSendResult> {
    return this.client.request<WhatsAppSendResult>('POST', `/channels/${channelId}/whatsapp/send-reaction`, { body: params });
  }

  /** Responde citando un mensaje previo (quote bubble). */
  sendReply(channelId: string, params: WhatsAppReplyParams): Promise<WhatsAppSendResult> {
    return this.client.request<WhatsAppSendResult>('POST', `/channels/${channelId}/whatsapp/send-reply`, { body: params });
  }

  /** Envía una ubicación por coordenadas. */
  sendLocation(channelId: string, params: WhatsAppLocationParams): Promise<WhatsAppSendResult> {
    return this.client.request<WhatsAppSendResult>('POST', `/channels/${channelId}/whatsapp/send-location`, { body: params });
  }

  /** Comparte una tarjeta de contacto (vCard). */
  sendContactCard(channelId: string, params: WhatsAppContactCardParams): Promise<WhatsAppSendResult> {
    return this.client.request<WhatsAppSendResult>('POST', `/channels/${channelId}/whatsapp/send-contact`, { body: params });
  }

  /**
   * Envía una plantilla HSM aprobada. Con `dry_run: true` valida la plantilla y
   * devuelve el mensaje resuelto **sin enviarlo** (útil para previsualizar).
   * `purpose: 'authentication'`: excepción OTP, habilitada por cuenta,
   * con categoría/aprobación verificadas en servidor; no cambia el autopilot.
   */
  sendTemplate(channelId: string, params: WhatsAppTemplateParams): Promise<WhatsAppSendResult> {
    const { dry_run, ...body } = params;
    return this.client.request<WhatsAppSendResult>('POST', `/channels/${channelId}/whatsapp/send-template`, {
      body,
      query: dry_run ? { dry_run: 'true' } : undefined,
    });
  }

  /** Mensaje interactivo con botones de respuesta rápida (1 a 3). */
  sendButtons(channelId: string, params: WhatsAppButtonsParams): Promise<WhatsAppSendResult> {
    return this.client.request<WhatsAppSendResult>('POST', `/channels/${channelId}/whatsapp/send-buttons`, { body: params });
  }

  /** Mensaje interactivo tipo lista (menú con secciones y filas). */
  sendList(channelId: string, params: WhatsAppListParams): Promise<WhatsAppSendResult> {
    return this.client.request<WhatsAppSendResult>('POST', `/channels/${channelId}/whatsapp/send-list`, { body: params });
  }
}

/**
 * `met.channels` — canales de mensajería del workspace: listarlos, leer su
 * configuración (`getConfig`), sus plantillas y el envío saliente por WhatsApp.
 * Conectar y desconectar canales sigue siendo interno.
 */
export class ChannelsResource {
  /** Envío saliente por WhatsApp. */
  readonly whatsapp: WhatsAppChannel;

  constructor(private readonly client: MetClient) {
    this.whatsapp = new WhatsAppChannel(client);
  }

  /**
   * Los canales del workspace, con su `id`.
   *
   * Empieza por acá: todos los envíos de `met.channels.whatsapp` piden un
   * `channelId`, y este es el único lugar donde averiguarlo. Scope `channels:read`.
   */
  list(params: { workspaceId?: number } = {}): Promise<WorkspaceChannelDto[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<WorkspaceChannelDto[]>('GET', `/workspaces/${ws}/channels`);
  }

  /**
   * Si WhatsApp, Instagram, Messenger y correo están conectados, con qué cuenta
   * (número, @usuario, Página o casilla) y su salud: `ok`, `attention` o
   * `disconnected`, con el motivo en `reason`. Sale de lo último sincronizado.
   * Conectar y desconectar siguen en el panel. No trae credenciales.
   * Scope `channels:read`.
   */
  status(params: { workspaceId?: number } = {}): Promise<ChannelStatusListResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<ChannelStatusListResponseDto>('GET', `/workspaces/${ws}/channels/status`);
  }

  /**
   * La configuración operativa de un canal, para diagnosticarlo sin el panel:
   * si está conectado, qué flujo lo atiende, el enrutamiento, los Mets
   * asignados y cada línea (número de WhatsApp, Page, cuenta de Instagram o
   * casilla de correo) con su alias, si está activa y qué flujo la atiende de
   * verdad (`effective_flow_id`: línea → cuenta → canal).
   *
   * Es solo lectura: no crea ni repara nada. No trae credenciales. Un flujo o
   * un Met que ya no existe aparece como `status: 'not_found'` o
   * `found: false`. Un canal de otro workspace da `404`. Scope `channels:read`.
   */
  getConfig(channelId: number | string): Promise<ChannelConfigDto> {
    return this.client.request<ChannelConfigDto>('GET', `/channels/${encodeURIComponent(String(channelId))}/config`);
  }

  /**
   * Crea una plantilla de WhatsApp y la manda a revisión de Meta.
   *
   * **La plantilla pertenece a la cuenta de WhatsApp (WABA), no al número**: una
   * vez aprobada queda disponible para TODOS los números de esa cuenta. Si
   * omites `waba_id` se crea en la cuenta primaria, que puede no ser la del
   * número desde el que piensas enviar — los `waba_id` conectados los devuelve
   * `templates()`.
   *
   * Vuelve de inmediato con `template_status: 'PENDING'`: Meta resuelve después,
   * y lo normal es que tarde. Para enterarte sin estar preguntando, suscríbete a
   * `channel.template.approved` y `channel.template.rejected` — el de rechazo
   * trae el motivo. Escucha también `channel.template.status_updated`: ahí caen
   * las pausas y las inhabilitaciones, que le pasan a plantillas que ya estaban
   * funcionando.
   *
   * Un encabezado con imagen, video o documento necesita una muestra: pásala
   * como `sample_url` dentro del componente `HEADER`. Tiene que ser `https` y
   * accesible desde internet.
   *
   * Pide scope `channels:manage`, y una clave de prueba NO alcanza: esto crea
   * una plantilla real en la cuenta de tu cliente.
   */
  createTemplate(channelId: number, body: CreateTemplateDto): Promise<CreateTemplateResponseDto> {
    return this.client.request<CreateTemplateResponseDto>('POST', `/channels/${channelId}/templates`, { body });
  }

  /**
   * Edita los `components` y/o la `category` de una plantilla sin cambiarle el
   * nombre, así los flujos que la usan no se tocan. `name` y `language` no se
   * editan. `components` reemplaza los bloques completos: parte de los que
   * devuelve `templates()`.
   *
   * Vuelve a revisión de Meta: mira `template_status` en la respuesta. Si Meta
   * no permite el cambio, `400 template_edit_rejected` con su motivo. Comparte
   * el tope por hora con `createTemplate`. Scope `channels:manage`.
   */
  updateTemplate(channelId: number, templateId: string, body: EditTemplateDto): Promise<EditTemplateResponseDto> {
    return this.client.request<EditTemplateResponseDto>(
      'PATCH',
      `/channels/${channelId}/templates/${encodeURIComponent(templateId)}`,
      { body },
    );
  }

  /**
   * Borra una plantilla por nombre. Deja de existir para **todos los números**
   * de esa cuenta de WhatsApp. Scope `channels:manage`.
   */
  deleteTemplate(channelId: number, body: DeleteTemplateDto): Promise<DeleteTemplateResponseDto> {
    return this.client.request<DeleteTemplateResponseDto>('DELETE', `/channels/${channelId}/templates`, { body });
  }

  /**
   * Las plantillas de WhatsApp que este canal puede enviar.
   *
   * `sendTemplate` exige el `name` y el `language` exactos de una plantilla
   * aprobada por Meta: aquí los lees. La lista se le pide a Meta en el momento,
   * sin caché, así que una plantilla recién aprobada aparece de inmediato. Con
   * `page` la lista se pagina en orden estable y trae `has_more`; sin `page`
   * llega completa.
   *
   * Mira siempre `accounts`: si una de tus cuentas de WhatsApp no respondió, la
   * lista llega incompleta y con `200`, no con error. Scope `channels:read`.
   */
  templates(
    channelId: number,
    params: { limit?: number; page?: number; name?: string; waba_id?: string } = {},
  ): Promise<ChannelTemplatesResponseDto> {
    return this.client.request<ChannelTemplatesResponseDto>('GET', `/channels/${channelId}/templates`, {
      query: params as Record<string, string | number | boolean | undefined>,
    });
  }
}
