import type { MetClient, BinaryResponse } from '../core/client.js';
import type { MetFile } from './types.js';

/**
 * `met.files` — archivos adjuntos a los items de una colección (scopes
 * `items:read`/`items:write`). Subí bytes con `upload`, adjuntá desde una URL
 * pública con `attachUrl`, y descargá con `download` (bytes + metadata).
 */
export class FilesResource {
  constructor(private readonly client: MetClient) {}

  /** Lista los archivos de un item (más recientes primero). */
  list(itemId: number): Promise<MetFile[]> {
    return this.client.request<MetFile[]>('GET', `/items/${itemId}/files`);
  }

  /** Itera TODOS los archivos del item, de los más recientes a los más viejos (auto-paginado). */
  iterate(itemId: number, params: { limit?: number } = {}): AsyncGenerator<MetFile> {
    return this.client.paginateList<MetFile>(`/items/${itemId}/files`, { limit: params.limit });
  }

  /**
   * Adjunta un archivo a un item subiendo sus bytes (multipart, máx. 25MB).
   * `source` puede ser un `Blob`/`File`, un `Uint8Array`/`ArrayBuffer` o un `Buffer`.
   * La respuesta incluye un `download_url` firmado.
   */
  upload(
    itemId: number,
    source: Blob | ArrayBuffer | ArrayBufferView,
    opts: { filename: string; contentType?: string },
  ): Promise<MetFile> {
    const blob =
      source instanceof Blob
        ? source
        : new Blob([source as BlobPart], opts.contentType ? { type: opts.contentType } : {});
    const form = new FormData();
    form.append('file', blob, opts.filename);
    return this.client.request<MetFile>('POST', `/items/${itemId}/files`, { body: form });
  }

  /**
   * Adjunta a un item un archivo alojado en una URL pública: el backend lo baja
   * (anti-SSRF) y lo guarda. Evita descargar-para-resubir desde el cliente.
   */
  attachUrl(itemId: number, url: string, opts: { filename?: string } = {}): Promise<MetFile> {
    return this.client.request<MetFile>('POST', `/items/${itemId}/files`, {
      body: { url, filename: opts.filename },
    });
  }

  /** Renombra el archivo (su `original_name` legible). */
  update(fileId: number, params: { name: string }): Promise<MetFile> {
    return this.client.request<MetFile>('PUT', `/item-files/${fileId}`, { body: { name: params.name } });
  }

  /** Elimina el archivo (de Storage y del registro). */
  delete(fileId: number): Promise<{ message: string }> {
    return this.client.request<{ message: string }>('DELETE', `/item-files/${fileId}`);
  }

  /** Descarga los bytes del archivo (+ `contentType`/`filename` de los headers). */
  download(fileId: number): Promise<BinaryResponse> {
    return this.client.requestBinary('GET', `/item-files/${fileId}/download`);
  }
}
