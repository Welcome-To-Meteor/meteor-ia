import type { AvailableVariableDto, FieldDefinitionDeletedResponseDto, ResolveVariablesResponseDto, VariableDeletedResponseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import type {
  ContactFieldDefinition,
  CreateVariableParams,
  UpdateVariableParams,
  WorkspaceVariable,
} from './types.js';

/**
 * `met.variables` — variables del workspace y definiciones de campos de contacto
 * (scopes `variables:read` / `variables:write`).
 *
 * `fieldDefinitions()` es la forma de descubrir los campos personalizados del
 * CRM y sus valores válidos: los campos de un contacto viven en `data` con su
 * `field_key` PELADO (los de sistema llevan `$`), así que sin este catálogo no
 * hay manera de saber qué claves escribir ni qué opciones acepta un `select`.
 *
 * ```ts
 * const defs = await met.variables.fieldDefinitions();
 * const etapas = defs.find((d) => d.field_key === 'etapa')?.options ?? [];
 * await met.contacts.update(42, { data: { etapa: etapas[0] } });
 * ```
 */
export class VariablesResource {
  constructor(private readonly client: MetClient) {}

  /** Campos personalizados de contacto del workspace (con sus opciones). */
  fieldDefinitions(): Promise<ContactFieldDefinition[]> {
    return this.client.request<ContactFieldDefinition[]>('GET', '/variables/field-definitions');
  }

  /** Crea un campo personalizado de contacto. */
  createFieldDefinition(params: {
    field_key: string;
    label: string;
    type: ContactFieldDefinition['type'];
    description?: string;
    /** `select`: opciones válidas. `currency`: `['COP']` (código ISO). */
    options?: string[];
    /** `select`: campo de lista del que depende este (lista dependiente). */
    parent_field_key?: string | null;
    /** Con `parent_field_key`: `{ opción: opción del padre }`. */
    option_parents?: Record<string, string>;
  }): Promise<ContactFieldDefinition> {
    return this.client.request<ContactFieldDefinition>('POST', '/variables/field-definitions', { body: params });
  }

  /** Edita un campo. `field_key` y `type` no se tocan: romperían los valores ya guardados. */
  updateFieldDefinition(
    id: number,
    params: {
      label?: string;
      description?: string;
      options?: string[];
      parent_field_key?: string | null;
      option_parents?: Record<string, string>;
    },
  ): Promise<ContactFieldDefinition> {
    return this.client.request<ContactFieldDefinition>('PATCH', `/variables/field-definitions/${id}`, { body: params });
  }

  deleteFieldDefinition(id: number): Promise<FieldDefinitionDeletedResponseDto> {
    return this.client.request('DELETE', `/variables/field-definitions/${id}`);
  }

  /** Variables de negocio del workspace. */
  list(): Promise<WorkspaceVariable[]> {
    return this.client.request<WorkspaceVariable[]>('GET', '/variables');
  }

  /**
   * Crea una variable del workspace (scope `variables:write`, admin). Útil para
   * guardar el token que una Función HTTP usa como `auth_workspace_variable`:
   *
   * ```ts
   * await met.variables.create({ name: 'api_token', value: 'sk_...', encrypted: true });
   * await met.functions.create({
   *   name: 'lookup_price',
   *   http: { url: 'https://api.example.com/price', method: 'POST', auth_workspace_variable: 'api_token' },
   * });
   * ```
   */
  create(params: CreateVariableParams): Promise<WorkspaceVariable> {
    return this.client.request<WorkspaceVariable>('POST', '/variables', {
      body: {
        name: params.name,
        type: params.type ?? 'text',
        value: params.value,
        description: params.description,
        is_encrypted: params.encrypted,
      },
    });
  }

  /** Una variable del workspace por su id. */
  retrieve(id: number): Promise<WorkspaceVariable> {
    return this.client.request<WorkspaceVariable>('GET', `/variables/${id}`);
  }

  /** Actualiza el valor (y/o descripción) de una variable existente. */
  update(id: number, params: UpdateVariableParams): Promise<WorkspaceVariable> {
    const body: Record<string, unknown> = {};
    if (params.value !== undefined) body.value = params.value;
    if (params.description !== undefined) body.description = params.description;
    if (params.encrypted !== undefined) body.is_encrypted = params.encrypted;
    return this.client.request<WorkspaceVariable>('PUT', `/variables/${id}`, { body });
  }

  /** Borra una variable del workspace. */
  delete(id: number): Promise<VariableDeletedResponseDto> {
    return this.client.request('DELETE', `/variables/${id}`);
  }

  /**
   * Upsert por nombre: si ya existe una variable con ese `name`, actualiza su
   * valor; si no, la crea. Conveniente para configurar el token de una Función
   * HTTP sin chequear antes si existe:
   *
   * ```ts
   * await met.variables.set('api_token', 'sk_live_...', { encrypted: true });
   * // luego: http: { url, method, auth_workspace_variable: 'api_token' }
   * ```
   */
  async set(
    name: string,
    value: unknown,
    opts: { type?: string; encrypted?: boolean } = {},
  ): Promise<WorkspaceVariable> {
    const existing = (await this.list()).find((v) => v.name === name);
    if (existing) {
      return this.update(existing.id, { value, encrypted: opts.encrypted });
    }
    return this.create({ name, value, type: opts.type, encrypted: opts.encrypted });
  }

  /** Variables disponibles para interpolar (sistema + workspace), sin valores sensibles. */
  available(): Promise<AvailableVariableDto[]> {
    return this.client.request('GET', '/variables/available');
  }

  /** Resuelve plantillas `{{var}}` contra las variables del workspace. */
  resolve(body: Record<string, unknown>): Promise<ResolveVariablesResponseDto> {
    return this.client.request('POST', '/variables/resolve', { body });
  }
}
