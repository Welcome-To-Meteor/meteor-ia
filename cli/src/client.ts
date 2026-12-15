import type MetType from '@meteor.ia/sdk';
import { fail } from './term.js';
import { resolveApiKey, resolveWorkspaceId, resolveBaseUrl, resolvePartnerBaseUrl } from './config.js';

/**
 * Construcción del cliente y flags compartidas por todos los comandos.
 *
 * Precedencia, en un solo lugar: **flags > env > config**. Está acá y no en cada
 * comando para que no exista un comando que resuelva la key distinto que el resto.
 */

export interface CommonFlags {
  met?: string;
  workspace?: number;
  key?: string;
  baseUrl?: string;
  partnerBaseUrl?: string;
  json: boolean;
  stream: boolean;
}

export const COMMON_OPTIONS = {
  met: { type: 'string' },
  workspace: { type: 'string' },
  key: { type: 'string' },
  'base-url': { type: 'string' },
  'partner-base-url': { type: 'string' },
  json: { type: 'boolean' },
  'no-stream': { type: 'boolean' },
} as const;

export function commonFlags(values: Record<string, unknown>): CommonFlags {
  const ws = values.workspace ? Number(values.workspace) : undefined;
  return {
    met: values.met as string | undefined,
    workspace: ws,
    key: values.key as string | undefined,
    baseUrl: values['base-url'] as string | undefined,
    partnerBaseUrl: values['partner-base-url'] as string | undefined,
    json: Boolean(values.json),
    stream: !values['no-stream'],
  };
}

export interface ResolvedConfig {
  apiKey: string;
  workspaceId?: number;
  baseUrl?: string;
  partnerBaseUrl?: string;
}

/**
 * Aplica la precedencia flags > env > config y devuelve lo que va a usar el cliente.
 *
 * Está separado de `buildClient` porque `met whoami` necesita **reportar** estos
 * valores además de usarlos, y derivarlos por su cuenta sería tener dos lugares donde
 * se decide de dónde sale la key.
 */
export function resolveConfig(flags: {
  key?: string;
  workspace?: number;
  baseUrl?: string;
  partnerBaseUrl?: string;
}): ResolvedConfig {
  const apiKey = resolveApiKey(flags.key);
  if (!apiKey) {
    fail('no hay API key. Usa `met config set --key met_...` o exporta MET_API_KEY.', 2);
  }
  return {
    apiKey: apiKey!,
    // El workspace queda `undefined` si no está configurado, y eso está bien: una
    // key de partner no tiene workspace y `met partner *` no lo necesita. Los
    // comandos que sí lo usan reciben el error del SDK al resolverlo — de ahí sale
    // el mensaje que dice qué falta, y no antes.
    workspaceId: resolveWorkspaceId(flags.workspace),
    baseUrl: resolveBaseUrl(flags.baseUrl),
    partnerBaseUrl: resolvePartnerBaseUrl(flags.partnerBaseUrl),
  };
}

export async function buildClient(flags: {
  key?: string;
  workspace?: number;
  baseUrl?: string;
  partnerBaseUrl?: string;
}): Promise<MetType> {
  const { apiKey, workspaceId, baseUrl, partnerBaseUrl } = resolveConfig(flags);
  // Import dinámico: los comandos que no tocan la API (config/help/version)
  // no cargan el SDK — así el CLI arranca aunque el SDK no esté aún resuelto.
  const { default: Met } = await import('@meteor.ia/sdk');
  return new Met(apiKey, { workspaceId, baseUrl, partnerBaseUrl });
}
