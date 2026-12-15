import { MetClient, type MetClientOptions, DEFAULT_PARTNER_BASE_URL } from '../../core/client.js';
import { PartnerClientsResource } from './clients.js';
import { PartnerLeadsResource } from './leads.js';
import { PartnerProjectsResource } from './projects.js';
import { PartnerCommissionsResource } from './commissions.js';
import { PartnerPayoutsResource } from './payouts.js';
import { PartnerSupportResource } from './support.js';
import { PartnerThreadResource } from './thread.js';
import { PartnerEnergyResource } from './energy.js';
import { PartnerWebhookEndpointsResource } from './webhook-endpoints.js';

/**
 * `met.partner` — la API propia de Partners (§3.14), exclusiva de keys de
 * partner: clientes atribuidos, oportunidades, proyectos, tickets de soporte,
 * comisiones y payouts.
 *
 * Escribís oportunidades, proyectos y tickets —con su hilo de conversación y
 * adjuntos—; los dominios financieros
 * (comisiones, payouts) son read-only por diseño — su escritura pasa por
 * reconciliación humana.
 *
 * La sirve otro backend (`apps/partners/backend`, host distinto), así que este
 * namespace usa un cliente propio apuntado a `partnerBaseUrl` — la misma key
 * `met_*` autentica en ambos hosts.
 */
export class PartnerNamespace {
  readonly clients: PartnerClientsResource;
  readonly leads: PartnerLeadsResource;
  readonly projects: PartnerProjectsResource;
  readonly commissions: PartnerCommissionsResource;
  readonly payouts: PartnerPayoutsResource;
  readonly support: PartnerSupportResource;
  /** El saldo global de un Tech Partner de Case o de Distribución (3.122.0). */
  readonly energy: PartnerEnergyResource;
  /** Los webhooks de tu saldo global y de tus cuentas (3.123.0). */
  readonly webhookEndpoints: PartnerWebhookEndpointsResource;

  constructor(apiKey: string, options: MetClientOptions = {}) {
    const client = new MetClient(apiKey, {
      ...options,
      baseUrl: options.partnerBaseUrl ?? DEFAULT_PARTNER_BASE_URL,
    });
    this.clients = new PartnerClientsResource(client);
    this.leads = new PartnerLeadsResource(client);
    this.projects = new PartnerProjectsResource(client);
    this.commissions = new PartnerCommissionsResource(client);
    this.payouts = new PartnerPayoutsResource(client);
    this.support = new PartnerSupportResource(client);
    this.energy = new PartnerEnergyResource(client);
    this.webhookEndpoints = new PartnerWebhookEndpointsResource(client);
  }
}

export {
  PartnerClientsResource,
  PartnerLeadsResource,
  PartnerProjectsResource,
  PartnerCommissionsResource,
  PartnerPayoutsResource,
  PartnerSupportResource,
  PartnerThreadResource,
  PartnerEnergyResource,
  PartnerWebhookEndpointsResource,
};
