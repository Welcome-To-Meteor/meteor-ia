import type { CreateStudioRecipeDto, CreateStudioStyleDto, CreateStudioVoiceDto, ImportStudioVideoDto, StudioProjectDto, StudioProjectVersionDto, StudioRecipeDeletedDto, StudioRecipeDto, StudioRecipeListDto, StudioStyleDeletedDto, StudioStyleDto, StudioStyleListDto, StudioVoiceDto, UpdateStudioRecipeDto, UpdateStudioStyleDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

/**
 * `met.studio` — Meteor Studio: las **recetas y los estilos de autor**, la
 * biblioteca de proyectos que hace Clip, y lo que necesita un video hecho fuera
 * de Meteor (la voz con tiempos y la importación). Solo `generateVoice` consume
 * Energía.
 *
 * Una receta de autor es una receta de video A TU NOMBRE, armada sobre una de
 * Meteor (`base`: pone el aspecto del video y cómo se graba). Si tu espacio es la
 * cuenta propia de un partner, la ve toda su comunidad; si no, solo tu espacio.
 * Clip la sigue cuando se le pide un video «con la receta X». Así se sube un
 * recetario: una llamada a `createRecipe` por receta. La cuenta propia de un
 * partner activo puede publicar para todas las cuentas (`visibility: 'all'`).
 *
 * Un estilo de autor es una guía (paleta, letras, movimiento, lo que nunca se
 * hace) con sus archivos, que deben estar en tu Mediateca. Scopes `agents:read` /
 * `agents:write` (recetas y estilos), `files:read` / `files:write` (proyectos) y
 * `audio:generate` (la voz).
 *
 * Producir o cambiar un video es pedírselo a Clip (`met.runs`): la conversación
 * pide los síes antes de gastar Energía.
 */
export class StudioResource {
  constructor(private readonly client: MetClient) {}

  /** Las recetas de autor que ve tu espacio (las tuyas y las de tu comunidad), las bases posibles y si publicas para una comunidad. */
  listRecipes(): Promise<StudioRecipeListDto> {
    return this.client.request<StudioRecipeListDto>('GET', '/studio/recipes');
  }

  /** Una receta de autor que ve tu espacio, por su clave. */
  retrieveRecipe(key: string): Promise<StudioRecipeDto> {
    return this.client.request<StudioRecipeDto>('GET', `/studio/recipes/${encodeURIComponent(key)}`);
  }

  /** Crea una receta de autor (a tu nombre). */
  createRecipe(params: CreateStudioRecipeDto): Promise<StudioRecipeDto> {
    return this.client.request<StudioRecipeDto>('POST', '/studio/recipes', { body: params });
  }

  /** Cambia lo que mandes de una receta tuya; `ingredients` y `steps` reemplazan la lista entera. La clave no cambia. */
  updateRecipe(key: string, params: UpdateStudioRecipeDto): Promise<StudioRecipeDto> {
    return this.client.request<StudioRecipeDto>('PATCH', `/studio/recipes/${encodeURIComponent(key)}`, { body: params });
  }

  /** Saca del catálogo una receta tuya: Clip y tu comunidad dejan de verla; los videos hechos con ella siguen. */
  deleteRecipe(key: string): Promise<StudioRecipeDeletedDto> {
    return this.client.request<StudioRecipeDeletedDto>('DELETE', `/studio/recipes/${encodeURIComponent(key)}`);
  }

  /** Los estilos de autor que ve tu espacio (los tuyos, los de tu comunidad y los de todas las cuentas) y para quién publicas. */
  listStyles(): Promise<StudioStyleListDto> {
    return this.client.request<StudioStyleListDto>('GET', '/studio/styles');
  }

  /** Un estilo de autor que ve tu espacio, por su clave, con su guía y sus archivos. */
  retrieveStyle(key: string): Promise<StudioStyleDto> {
    return this.client.request<StudioStyleDto>('GET', `/studio/styles/${encodeURIComponent(key)}`);
  }

  /** Crea un estilo de autor (a tu nombre). Cada `files[].url` es la URL pública de un archivo de tu Mediateca. */
  createStyle(params: CreateStudioStyleDto): Promise<StudioStyleDto> {
    return this.client.request<StudioStyleDto>('POST', '/studio/styles', { body: params });
  }

  /** Cambia lo que mandes de un estilo tuyo; `guide` y `files` reemplazan el valor entero. La clave no cambia. */
  updateStyle(key: string, params: UpdateStudioStyleDto): Promise<StudioStyleDto> {
    return this.client.request<StudioStyleDto>('PATCH', `/studio/styles/${encodeURIComponent(key)}`, { body: params });
  }

  /** Saca del catálogo un estilo tuyo: Clip y quien lo veía dejan de verlo; los videos hechos con él siguen. */
  deleteStyle(key: string): Promise<StudioStyleDeletedDto> {
    return this.client.request<StudioStyleDeletedDto>('DELETE', `/studio/styles/${encodeURIComponent(key)}`);
  }

  /**
   * Graba la voz de un video que armas fuera de Meteor: por cada línea, un mp3 y el tiempo de cada palabra.
   * **Debita Energía** por línea grabada. Si una línea falla, `complete: false` y `error.line_index` dicen desde dónde
   * volver a pedir (las anteriores ya se cobraron).
   */
  generateVoice(params: CreateStudioVoiceDto): Promise<StudioVoiceDto> {
    return this.client.request<StudioVoiceDto>('POST', '/studio/voice', { body: params });
  }

  /** Deja en «Mis videos» un MP4 terminado que ya está en tu Mediateca (`asset_id`). */
  importVideo(params: ImportStudioVideoDto): Promise<StudioProjectDto> {
    return this.client.request<StudioProjectDto>('POST', '/studio/projects/import', { body: params });
  }

  /** Los proyectos de Meteor Studio, lo más reciente primero, con lo último exportado. */
  listProjects(): Promise<StudioProjectDto[]> {
    return this.client.request<StudioProjectDto[]>('GET', '/studio/projects');
  }

  /** Las versiones de un proyecto, la más nueva primero, con el archivo exportado de cada una. */
  listProjectVersions(projectId: string): Promise<StudioProjectVersionDto[]> {
    return this.client.request<StudioProjectVersionDto[]>('GET', `/studio/projects/${encodeURIComponent(projectId)}/versions`);
  }
}
