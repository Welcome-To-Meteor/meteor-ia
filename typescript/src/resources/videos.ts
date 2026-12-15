import type { CreateVideoRenderDto, VideoRenderDto, VideoTemplateListResponseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import { pollUntilTerminal, type WaitOptions } from '../core/wait.js';

/** Estados de un video de plantilla que ya no cambian. */
export const VIDEO_RENDER_TERMINAL_STATUSES: readonly string[] = Object.freeze(['completed', 'failed']);

/**
 * `met.videos` — videos animados de plantilla (Reel, Promo, Explicador) con la
 * marca del negocio, los mismos que produce Clip. **Consume Energía por segundo
 * de video entregado**; un render que falla no se cobra. Scope
 * `images:generate` (una key de test no lo ejerce).
 */
export class VideosResource {
  constructor(private readonly client: MetClient) {}

  /** Las plantillas, con el JSON Schema de sus `props` y un ejemplo. */
  templates(): Promise<VideoTemplateListResponseDto> {
    return this.client.request<VideoTemplateListResponseDto>('GET', '/video-templates');
  }

  /** Pide un video y devuelve el render (`vren_…`) en `processing`; se produce en segundo plano. */
  createRender(params: CreateVideoRenderDto): Promise<VideoRenderDto> {
    return this.client.request<VideoRenderDto>('POST', '/video-renders', { body: params });
  }

  /** Cómo va un render: al terminar trae `url` y `asset_id`, o `error` si falló. */
  retrieveRender(renderId: string): Promise<VideoRenderDto> {
    return this.client.request<VideoRenderDto>('GET', `/video-renders/${encodeURIComponent(renderId)}`);
  }

  /** Espera a que el render termine (`completed` o `failed`), con pausa creciente. */
  waitForRender(renderId: string, opts: WaitOptions = {}): Promise<VideoRenderDto> {
    return pollUntilTerminal(
      renderId,
      (req) => this.client.request<VideoRenderDto>('GET', `/video-renders/${encodeURIComponent(renderId)}`, req),
      (render) => render?.status,
      VIDEO_RENDER_TERMINAL_STATUSES,
      opts,
    );
  }
}
