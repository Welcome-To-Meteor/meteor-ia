import type { AiFieldRunResponseDto, AiFieldValueResponseDto, CreateAiFieldRunDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import { pollUntilTerminal, type WaitOptions } from '../core/wait.js';

/** Estados de una corrida de Campo IA que ya no cambian. */
export const AI_FIELD_RUN_TERMINAL_STATUSES: readonly string[] = Object.freeze(['completed', 'stopped', 'failed']);

/**
 * `met.aiFields` — llenar con IA una celda o una columna de un Campo IA, con el
 * prompt que el campo ya tiene configurado. **Consume Energía por cada celda.**
 * Scope `items:generate` (una key de test no lo ejerce); leer una corrida pide
 * `items:read`.
 */
export class AiFieldsResource {
  constructor(private readonly client: MetClient) {}

  /** Llena una celda y devuelve lo que quedó escrito. Síncrono. */
  generate(collectionId: number, itemId: number, field: string): Promise<AiFieldValueResponseDto> {
    return this.client.request<AiFieldValueResponseDto>(
      'POST',
      `/collections/${collectionId}/items/${itemId}/ai-fields/${encodeURIComponent(field)}/generate`,
    );
  }

  /**
   * Llena hasta 100 filas de la columna en segundo plano (por defecto, solo las
   * vacías) y devuelve la corrida (`aifr_…`). Si `has_more` es `true`, vuelve a
   * llamar cuando termine. Una corrida del mismo campo en curso da 409
   * `ai_field_run_in_progress`.
   */
  createRun(collectionId: number, field: string, params: CreateAiFieldRunDto = {}): Promise<AiFieldRunResponseDto> {
    return this.client.request<AiFieldRunResponseDto>(
      'POST',
      `/collections/${collectionId}/ai-fields/${encodeURIComponent(field)}/runs`,
      { body: params },
    );
  }

  /** El avance de una corrida. */
  retrieveRun(runId: string): Promise<AiFieldRunResponseDto> {
    return this.client.request<AiFieldRunResponseDto>('GET', `/ai-field-runs/${encodeURIComponent(runId)}`);
  }

  /** Espera a que la corrida termine (`completed`, `stopped` o `failed`), con pausa creciente. */
  waitForRun(runId: string, opts: WaitOptions = {}): Promise<AiFieldRunResponseDto> {
    return pollUntilTerminal(
      runId,
      (req) => this.client.request<AiFieldRunResponseDto>('GET', `/ai-field-runs/${encodeURIComponent(runId)}`, req),
      (run) => run?.status,
      AI_FIELD_RUN_TERMINAL_STATUSES,
      opts,
    );
  }
}
