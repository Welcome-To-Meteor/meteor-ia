import type { MetClient } from '../core/client.js';
import type { Identity } from './types.js';

/**
 * `met.me` — introspección: con qué identidad entra tu key (`GET /me`).
 *
 * Es la respuesta a "¿por qué esto no funciona?" sin adivinar. Antes de que el
 * endpoint existiera, la única forma de averiguarlo era llamar a algo real y
 * deducir por el código HTTP: 401 = key mala, 403 = falta scope, 2xx = anda. Eso
 * dice si sirve, no **quién** eres — el workspace y los scopes salían de lo que
 * hubieras configurado localmente, no de lo que el servidor cree.
 *
 * ```ts
 * const yo = await met.me.retrieve();
 * console.log(yo.workspace?.id, yo.api_key.scopes, yo.livemode);
 * ```
 *
 * Pide el scope `identity:read`, que toda key tiene sin marcarlo: cualquier key
 * válida puede preguntar quién es. Hasta el contrato 3.27.0 pedía `runs:read`.
 */
export class MeResource {
  constructor(private readonly client: MetClient) {}

  /** La identidad de la key que estás usando: dueño, workspace, scopes, entorno y límites. */
  retrieve(): Promise<Identity> {
    return this.client.request<Identity>('GET', '/me');
  }
}
