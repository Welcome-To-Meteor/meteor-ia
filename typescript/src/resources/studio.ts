import type { CreateStudioRecipeDto, StudioProjectDto, StudioProjectVersionDto, StudioRecipeDeletedDto, StudioRecipeDto, StudioRecipeListDto, UpdateStudioRecipeDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

/**
 * `met.studio` — Meteor Studio: las **recetas de autor** y la biblioteca de
 * proyectos que hace Clip. No consume Energía.
 *
 * Una receta de autor es una receta de video A TU NOMBRE, armada sobre una de
 * Meteor (`base`: pone el aspecto del video y cómo se graba). Si tu espacio es la
 * cuenta propia de un partner, la ve toda su comunidad; si no, solo tu espacio.
 * Clip la sigue cuando se le pide un video «con la receta X». Así se sube un
 * recetario: una llamada a `createRecipe` por receta. Scopes `agents:read` /
 * `agents:write` (recetas) y `files:read` (proyectos).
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

  /** Los proyectos de Meteor Studio, lo más reciente primero, con lo último exportado. */
  listProjects(): Promise<StudioProjectDto[]> {
    return this.client.request<StudioProjectDto[]>('GET', '/studio/projects');
  }

  /** Las versiones de un proyecto, la más nueva primero, con el archivo exportado de cada una. */
  listProjectVersions(projectId: string): Promise<StudioProjectVersionDto[]> {
    return this.client.request<StudioProjectVersionDto[]>('GET', `/studio/projects/${encodeURIComponent(projectId)}/versions`);
  }
}
