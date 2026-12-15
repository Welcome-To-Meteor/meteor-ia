import type { MetClient } from '../core/client.js';
import type {
  EditImageParams,
  GenerateImageParams,
  GenerateVideoParams,
  GeneratedImage,
  GeneratedVideo,
} from './types.js';

/**
 * `met.images` — generación y edición de imágenes y video como recurso de
 * primera clase (scope `integrations:execute`, key live `met_live_`).
 *
 * Cada operación **debita energía al workspace** y devuelve una URL alojada por
 * Meteor (no bytes crudos). Usa la misma key `met_live_` que el resto de la
 * superficie con efectos.
 *
 * ```ts
 * const img = await met.images.generate({ prompt: 'un gato astronauta', aspect_ratio: '1:1' });
 * console.log(img.url, img.energy_debited);
 *
 * const edited = await met.images.edit({ prompt: 'ponle sombrero', image_base64: '...' });
 * const clip = await met.images.video({ prompt: 'que camine', image_base64: img.url });
 * ```
 */
export class ImagesResource {
  constructor(private readonly client: MetClient) {}

  /** Genera una imagen desde un prompt de texto. */
  async generate(params: GenerateImageParams): Promise<GeneratedImage> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<GeneratedImage>('POST', `/workspaces/${ws}/images/generate`, {
      body: { prompt: params.prompt, model: params.model, aspect_ratio: params.aspect_ratio },
    });
  }

  /** Edita una imagen existente (base64) según un prompt. */
  async edit(params: EditImageParams): Promise<GeneratedImage> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<GeneratedImage>('POST', `/workspaces/${ws}/images/edit`, {
      body: { prompt: params.prompt, image_base64: params.image_base64, model: params.model },
    });
  }

  /** Genera un video (opcionalmente animando una imagen inicial). */
  async video(params: GenerateVideoParams): Promise<GeneratedVideo> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<GeneratedVideo>('POST', `/workspaces/${ws}/images/video`, {
      body: {
        prompt: params.prompt,
        image_base64: params.image_base64,
        duration_seconds: params.duration_seconds,
        model: params.model,
      },
    });
  }
}
