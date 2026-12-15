import type { ContactTagDeletedResponseDto, ContactTagResponseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

/**
 * `met.contactTags` — definiciones de etiquetas de contacto del workspace
 * (crear/renombrar/borrar los tags disponibles). Para las etiquetas *de un
 * contacto* usá `met.contacts.tags`/`addTag`/`removeTag`.
 */
export class ContactTagsResource {
  constructor(private readonly client: MetClient) {}

  list(): Promise<ContactTagResponseDto[]> {
    return this.client.request<ContactTagResponseDto[]>('GET', '/contact-tags');
  }

  create(body: Record<string, unknown>): Promise<ContactTagResponseDto> {
    return this.client.request('POST', '/contact-tags', { body });
  }

  /** Renombra una etiqueta (propaga a todos los contactos que la tengan). */
  rename(id: number, name: string): Promise<ContactTagResponseDto> {
    return this.client.request('PATCH', `/contact-tags/${id}`, { body: { name } });
  }

  delete(id: number): Promise<ContactTagDeletedResponseDto> {
    return this.client.request('DELETE', `/contact-tags/${id}`);
  }
}
