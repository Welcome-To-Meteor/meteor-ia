import type { AudioResultDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

/**
 * `met.audio` — notas de voz con la voz de un Met (scope `audio:generate`).
 * **Debita Energía** según el largo del texto y el nivel de calidad de la voz.
 * Una key de test no la ejerce.
 */
export class AudioResource {
  constructor(private readonly client: MetClient) {}

  /** Locuta `text` con la voz asignada al Met `met_id` y devuelve la URL del audio. */
  generate(params: { met_id: number; text: string; workspaceId?: number }): Promise<AudioResultDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<AudioResultDto>('POST', `/workspaces/${ws}/audio/generate`, {
      body: { met_id: params.met_id, text: params.text },
    });
  }
}
