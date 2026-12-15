import type { CreateCustomConnectorDto, CustomConnectorCreatedResponseDto, CustomConnectorDeletedResponseDto, CustomConnectorResponseDto, CustomConnectorTemplateDto, UpdateCustomConnectorCredentialsDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

export type CustomConnector = CustomConnectorResponseDto;
export type CustomConnectorTemplate = CustomConnectorTemplateDto;

/**
 * `met.customConnectors` — los conectores propios del workspace: el servidor MCP
 * de tu negocio, registrado por su URL, con sus acciones encendidas o apagadas
 * (scopes `integrations:read` y `integrations:manage`, contrato 3.56.0).
 *
 * Son los mismos de la pantalla de Conexiones: lo que crees aquí aparece allá,
 * y al revés. La credencial se escribe y no se lee (va cifrada); un conector
 * `oauth` se crea por API pero se autoriza en Met, porque el consentimiento
 * necesita un navegador. Pide una key de un administrador del workspace.
 */
export class CustomConnectorsResource {
  constructor(private readonly client: MetClient) {}

  /** Todos los conectores propios, con su estado y sus acciones. */
  list(params: { workspaceId?: number } = {}): Promise<CustomConnector[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/custom-connectors`);
  }

  /** Las plantillas (conectores listos): se crean con su `id` como `template`. */
  templates(params: { workspaceId?: number } = {}): Promise<CustomConnectorTemplate[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/custom-connectors/templates`);
  }

  /** Un conector propio. 404 si no es de este workspace. */
  retrieve(connectorId: string, params: { workspaceId?: number } = {}): Promise<CustomConnector> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/custom-connectors/${encodeURIComponent(connectorId)}`);
  }

  /**
   * Registra un servidor MCP por su URL (o desde una plantilla). Meteor lista sus
   * acciones con la credencial antes de guardarlo: si el servidor no responde o
   * rechaza la clave, responde 400 y no se crea nada.
   */
  create(params: CreateCustomConnectorDto & { workspaceId?: number }): Promise<CustomConnectorCreatedResponseDto> {
    const { workspaceId, ...body } = params;
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/custom-connectors`, { body });
  }

  /** Vuelve a listar las acciones con la credencial guardada y actualiza el estado. */
  test(connectorId: string, params: { workspaceId?: number } = {}): Promise<CustomConnector> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/custom-connectors/${encodeURIComponent(connectorId)}/test`);
  }

  /** Recibe la lista COMPLETA de las acciones apagadas (`actions[].name`); el resto queda encendido. */
  setDisabledActions(connectorId: string, disabled: string[], params: { workspaceId?: number } = {}): Promise<CustomConnector> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('PUT', `/workspaces/${ws}/custom-connectors/${encodeURIComponent(connectorId)}/actions`, {
      body: { disabled },
    });
  }

  /** Cambia la clave o el token (solo escritura). Si el servidor la rechaza, queda la anterior. */
  updateCredentials(
    connectorId: string,
    params: UpdateCustomConnectorCredentialsDto & { workspaceId?: number },
  ): Promise<CustomConnector> {
    const { workspaceId, ...body } = params;
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request('PUT', `/workspaces/${ws}/custom-connectors/${encodeURIComponent(connectorId)}/credentials`, {
      body,
    });
  }

  /** Borra el conector y su credencial. No se deshace. */
  delete(connectorId: string, params: { workspaceId?: number } = {}): Promise<CustomConnectorDeletedResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('DELETE', `/workspaces/${ws}/custom-connectors/${encodeURIComponent(connectorId)}`);
  }
}
