import type { UpdateApiWebWidgetDto, WebWidgetResponseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

/**
 * `met.webWidget` — el widget de chat web del sitio: la apariencia, la
 * bienvenida, el Met que responde y los dominios donde se puede mostrar.
 * Scopes `channels:read` (leer) y `channels:write` (cambiar).
 *
 * No trae el token del snippet: el código de instalación se copia del panel.
 * Activar el chat web, el horario y el pre-chat siguen en el panel. Sin chat
 * web activado, las dos operaciones responden 404 `web_widget_not_found`.
 */
export class WebWidgetResource {
  constructor(private readonly client: MetClient) {}

  /** La configuración del widget. */
  retrieve(params: { workspaceId?: number } = {}): Promise<WebWidgetResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<WebWidgetResponseDto>('GET', `/workspaces/${ws}/web-widget`);
  }

  /**
   * Cambia lo que mandes y deja igual lo demás (dentro de `appearance` y
   * `welcome`, campo por campo). `allowed_domains` y `secondary_met_ids`
   * reemplazan la lista completa. Un Met de otro workspace da 404 `met_not_found`.
   */
  update(body: UpdateApiWebWidgetDto, params: { workspaceId?: number } = {}): Promise<WebWidgetResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<WebWidgetResponseDto>('PATCH', `/workspaces/${ws}/web-widget`, { body });
  }
}
