import type { SnapshotSubmittedDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

export interface SnapshotCatalogItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  vertical: string | null;
  locale: string;
  published_at: string | null;
  counts: Record<string, number> | null;
  requirements: {
    channels: string[];
    native_mcps: Array<{ handler: string; name: string; credentials_required: boolean }>;
  } | null;
}

export interface SnapshotCatalogDetail extends SnapshotCatalogItem {
  variables: Array<{ key: string; label: string; required: boolean }>;
  guide_preview: Array<{ title: string }>;
  listing: {
    billing_type: 'free' | 'one_time' | 'subscription';
    price_usd: number | null;
    price_monthly_usd: number | null;
  } | null;
}

export interface SnapshotInstall {
  id: string;
  status: string;
}

/**
 * `met.snapshots` — Marketplace de Plantillas (Snapshots): descubrir e instalar
 * implementaciones completas de un vertical en el workspace de la key.
 *
 * Rutas workspace-scoped: pasá `workspaceId` en el método o en el cliente
 * (`new Met(key, { workspaceId })`). Scopes: `snapshots:read` para navegar,
 * `snapshots:install` para reclamar/instalar.
 */
export class SnapshotsResource {
  constructor(private readonly client: MetClient) {}

  /** Lista las plantillas publicadas en el marketplace. */
  list(params: { vertical?: string; workspaceId?: number } = {}): Promise<SnapshotCatalogItem[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<SnapshotCatalogItem[]>('GET', `/workspaces/${ws}/snapshot-catalog`, {
      query: { vertical: params.vertical },
    });
  }

  /** Ficha de una plantilla por su slug (qué incluye, qué conectar, guía, precio). */
  retrieve(slug: string, params: { workspaceId?: number } = {}): Promise<SnapshotCatalogDetail> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<SnapshotCatalogDetail>(
      'GET',
      `/workspaces/${ws}/snapshot-catalog/${encodeURIComponent(slug)}`,
    );
  }

  /** Reclama acceso gratuito a una plantilla (solo plantillas gratuitas). */
  claim(snapshotId: string, params: { workspaceId?: number } = {}): Promise<{ id: string; source: string }> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/snapshot-catalog/${snapshotId}/claim`, { body: {} });
  }

  /**
   * Envía un snapshot propio a revisión editorial para publicarlo en el
   * marketplace. Requiere el scope `snapshots:publish`. Lo aprueba —o no— el
   * equipo de Meteor; enviarlo no lo publica.
   */
  submit(snapshotId: string, params: { workspaceId?: number } = {}): Promise<SnapshotSubmittedDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/snapshots/${snapshotId}/submit`, {
      body: {},
    });
  }

  /**
   * Instala la última versión lista de una plantilla en el workspace (aditivo,
   * idempotente). Requiere acceso previo (reclamado o comprado). Devuelve el id
   * de la instalación para seguir su progreso.
   */
  install(
    snapshotId: string,
    params: { variables?: Record<string, unknown>; workspaceId?: number } = {},
  ): Promise<SnapshotInstall> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<SnapshotInstall>('POST', `/workspaces/${ws}/snapshots/${snapshotId}/install`, {
      body: { variables: params.variables ?? {} },
    });
  }
}
