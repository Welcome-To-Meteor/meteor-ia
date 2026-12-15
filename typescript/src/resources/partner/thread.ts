import type { MetClient } from '../../core/client.js';

function toBlob(source: Blob | ArrayBuffer | ArrayBufferView, contentType?: string): Blob {
  return source instanceof Blob
    ? source
    : new Blob([source as BlobPart], contentType ? { type: contentType } : {});
}

/**
 * Adjunto del hilo, tal como lo devuelve `upload()`. Se manda de vuelta sin
 * modificar en `attachments` al escribir el mensaje.
 */
export interface PartnerThreadAttachment {
  /** Siempre `'file'`. */
  type?: string;
  url: string;
  storage_path: string;
  /** Bucket donde quedó el objeto (los archivos del hilo son privados). */
  bucket?: string;
  original_name?: string;
  mime_type?: string;
  size?: number;
}

/** Lo que devuelve `signedUrl()`: el mismo adjunto con un enlace recién emitido. */
export interface PartnerSignedAttachment {
  url: string;
  storage_path: string;
  original_name: string | null;
  mime_type: string | null;
  size: number | null;
  /** Segundos que dura el enlace desde que se emitió. */
  expires_in: number;
}

export interface PartnerThreadMessageParams {
  /** Texto del mensaje. Requerido si no mandas adjuntos. */
  body?: string;
  /** Metadata devuelta por `upload()`. Máximo 10 por mensaje. */
  attachments?: PartnerThreadAttachment[];
}

/**
 * Hilo de la relación con el cliente: comentarios con adjuntos sobre una
 * oportunidad o sobre un proyecto.
 *
 * Es **el mismo hilo** en los dos casos: para Meteor, oportunidad y proyecto no
 * son dos objetos sino la misma relación en dos momentos, así que la
 * conversación no se pierde cuando la oportunidad se convierte en cliente.
 *
 * No lleva scope propio: monta el de su dominio (`partner:leads:*` para el hilo
 * de la oportunidad, `partner:projects:*` para el del proyecto). Quien puede
 * leer el objeto lee su conversación, y no antes.
 *
 * Los adjuntos van en dos pasos: `upload()` sube el archivo y devuelve su
 * metadata, que mandas tal cual en `attachments` al crear el mensaje.
 */
export class PartnerThreadResource {
  constructor(
    private readonly client: MetClient,
    /** `leads` o `projects` — de qué objeto cuelga este hilo. */
    private readonly owner: 'leads' | 'projects',
  ) {}

  /** Mensajes del hilo, del más viejo al más nuevo. */
  list(ownerId: number): Promise<unknown> {
    return this.client.request('GET', `/partner/${this.owner}/${ownerId}/comments`);
  }

  /** Escribe un mensaje. Requiere `body` o al menos un adjunto. */
  create(ownerId: number, params: PartnerThreadMessageParams): Promise<unknown> {
    return this.client.request('POST', `/partner/${this.owner}/${ownerId}/comments`, {
      body: params,
    });
  }

  /**
   * Sube un adjunto (multipart) y devuelve su metadata. Máximo 25 MB.
   *
   * El archivo queda en un bucket **privado** y la `url` que devuelve caduca.
   * Lo que se guarda es `storage_path`; para volver a tener un enlace, usa
   * `signedUrl()`.
   */
  upload(
    ownerId: number,
    source: Blob | ArrayBuffer | ArrayBufferView,
    opts: { filename: string; contentType?: string },
  ): Promise<PartnerThreadAttachment> {
    const form = new FormData();
    form.append('file', toBlob(source, opts.contentType), opts.filename);
    return this.client.request(
      'POST',
      `/partner/${this.owner}/${ownerId}/comments/upload`,
      { body: form },
    ) as Promise<PartnerThreadAttachment>;
  }

  /**
   * Re-emite el enlace de un adjunto de este hilo.
   *
   * El `url` del upload y el que viene al listar duran 7 días. Si guardas
   * referencias a documentos en tu propio sistema, guarda el `storage_path`
   * —que no caduca— y cámbialo por un enlace nuevo cuando lo necesites. Lanza
   * 404 si ese `storage_path` no pertenece a este hilo.
   */
  signedUrl(ownerId: number, storagePath: string): Promise<PartnerSignedAttachment> {
    return this.client.request(
      'GET',
      `/partner/${this.owner}/${ownerId}/attachments/signed-url`,
      { query: { storage_path: storagePath } },
    ) as Promise<PartnerSignedAttachment>;
  }

  /** Borra un mensaje. Solo los escritos por esta key. */
  delete(commentId: number): Promise<unknown> {
    const path = this.owner === 'leads' ? 'lead-comments' : 'project-comments';
    return this.client.request('DELETE', `/partner/${path}/${commentId}`);
  }
}
