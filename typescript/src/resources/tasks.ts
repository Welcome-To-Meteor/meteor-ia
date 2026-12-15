import type { FileAttachmentDto, TaskActivityResponseDto, TaskCommentCreatedResponseDto, TaskCommentResponseDto, TaskLinkedItemResponseDto, TaskMessageResponseDto, TaskStepResponseDto, TaskStepResultBlockDto, TaskViewResponseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';
import type { CreateTaskParams, Task } from './types.js';

function toBlob(source: Blob | ArrayBuffer | ArrayBufferView, contentType?: string): Blob {
  return source instanceof Blob ? source : new Blob([source as BlobPart], contentType ? { type: contentType } : {});
}

/** `met.tasks.comments` — comentarios de una tarea. */
class TaskCommentsResource {
  constructor(private readonly client: MetClient) {}

  list(taskId: string): Promise<TaskCommentResponseDto[]> {
    return this.client.request('GET', `/tasks/${taskId}/comments`);
  }

  /** Itera TODOS los comentarios de la tarea, del más antiguo al más nuevo (auto-paginado). */
  iterate(taskId: string, params: { limit?: number } = {}): AsyncGenerator<TaskCommentResponseDto> {
    return this.client.paginateList(`/tasks/${taskId}/comments`, { limit: params.limit });
  }

  create(taskId: string, body: Record<string, unknown>): Promise<TaskCommentCreatedResponseDto> {
    return this.client.request('POST', `/tasks/${taskId}/comments`, { body });
  }

  delete(taskId: string, commentId: string): Promise<TaskMessageResponseDto> {
    return this.client.request('DELETE', `/tasks/${taskId}/comments/${commentId}`);
  }

  /** Adjunta un archivo a un comentario (multipart). */
  upload(
    taskId: string,
    source: Blob | ArrayBuffer | ArrayBufferView,
    opts: { filename: string; contentType?: string },
  ): Promise<FileAttachmentDto> {
    const form = new FormData();
    form.append('file', toBlob(source, opts.contentType), opts.filename);
    return this.client.request('POST', `/tasks/${taskId}/comments/upload`, { body: form });
  }
}

/** `met.tasks.steps` — pasos de una tarea. */
class TaskStepsResource {
  constructor(private readonly client: MetClient) {}

  create(taskId: string, body: Record<string, unknown>): Promise<TaskStepResponseDto> {
    return this.client.request('POST', `/tasks/${taskId}/steps`, { body });
  }

  update(taskId: string, stepId: string, body: Record<string, unknown>): Promise<TaskStepResponseDto> {
    return this.client.request('PUT', `/tasks/${taskId}/steps/${stepId}`, { body });
  }

  delete(taskId: string, stepId: string): Promise<TaskMessageResponseDto> {
    return this.client.request('DELETE', `/tasks/${taskId}/steps/${stepId}`);
  }

  reorder(taskId: string, order: string[]): Promise<TaskMessageResponseDto> {
    return this.client.request('POST', `/tasks/${taskId}/steps/reorder`, { body: { order } });
  }

  /** Registra el resultado de un paso. */
  updateResult(taskId: string, stepId: string, body: Record<string, unknown>): Promise<TaskStepResultBlockDto[]> {
    return this.client.request('PUT', `/tasks/${taskId}/steps/${stepId}/result`, { body });
  }
}

/** `met.tasks.views` — vistas guardadas de tareas (a nivel workspace). */
class TaskViewsResource {
  constructor(private readonly client: MetClient) {}

  list(workspaceId?: number): Promise<TaskViewResponseDto[]> {
    const ws = this.client.resolveWorkspace(workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/task-views`);
  }

  create(body: Record<string, unknown>, opts: { workspaceId?: number } = {}): Promise<TaskViewResponseDto> {
    const ws = this.client.resolveWorkspace(opts.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/task-views`, { body });
  }

  update(viewId: string, body: Record<string, unknown>): Promise<TaskViewResponseDto> {
    return this.client.request('PATCH', `/task-views/${viewId}`, { body });
  }

  delete(viewId: string): Promise<TaskMessageResponseDto> {
    return this.client.request('DELETE', `/task-views/${viewId}`);
  }

  /** @deprecated Deja de responder el 2027-04-08. Sin reemplazo: es el orden del menú del panel, no un dato del workspace. */
  reorder(order: string[], opts: { workspaceId?: number } = {}): Promise<TaskViewResponseDto[]> {
    const ws = this.client.resolveWorkspace(opts.workspaceId);
    return this.client.request('PATCH', `/workspaces/${ws}/task-views/reorder`, { body: { order } });
  }
}

/**
 * `met.tasks` — tareas agénticas repetibles (scopes `tasks:read`/`tasks:write`).
 *
 * Una tarea es un checklist que reparte trabajo entre personas del equipo.
 * Sub-recursos: `tasks.comments`, `tasks.steps`, `tasks.views`.
 *
 * RETIRADO en 2026-09 (P-0122): `execute()`, el historial de ejecuciones, las
 * aprobaciones de paso y `tasks.triggers`. Sus endpoints ya no existen en la
 * API — dejarlos acá era ofrecer métodos que devuelven 404. Lo que corría solo
 * se arma hoy en Flujos, no en una tarea.
 */
export class TasksResource {
  /** Comentarios de una tarea. */
  readonly comments: TaskCommentsResource;
  /** Pasos de una tarea. */
  readonly steps: TaskStepsResource;
  /** Vistas guardadas de tareas (workspace). */
  readonly views: TaskViewsResource;

  constructor(private readonly client: MetClient) {
    this.comments = new TaskCommentsResource(client);
    this.steps = new TaskStepsResource(client);
    this.views = new TaskViewsResource(client);
  }

  list(params: { workspaceId?: number } = {}): Promise<Task[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request<Task[]>('GET', `/workspaces/${ws}/tasks`);
  }

  /**
   * Itera TODAS las tareas del workspace (auto-paginado). `list()` se corta en
   * 100; esto sigue hasta la última. `contactId` filtra las de un contacto.
   */
  iterate(params: { workspaceId?: number; contactId?: number; limit?: number } = {}): AsyncGenerator<Task> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.paginateList<Task>(`/workspaces/${ws}/tasks`, {
      contact_id: params.contactId,
      limit: params.limit,
    });
  }

  create(params: CreateTaskParams): Promise<Task> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    const { workspaceId: _ws, ...body } = params;
    return this.client.request<Task>('POST', `/workspaces/${ws}/tasks`, { body });
  }

  retrieve(taskId: string): Promise<Task> {
    return this.client.request<Task>('GET', `/tasks/${taskId}`);
  }

  update(taskId: string, body: Record<string, unknown>): Promise<Task> {
    return this.client.request<Task>('PUT', `/tasks/${taskId}`, { body });
  }

  setStatus(taskId: string, status: string): Promise<Task> {
    return this.client.request<Task>('PUT', `/tasks/${taskId}/status`, { body: { status } });
  }

  delete(taskId: string): Promise<TaskMessageResponseDto> {
    return this.client.request('DELETE', `/tasks/${taskId}`);
  }


  /** Registro de actividad de la tarea (eventos, cambios, aprobaciones). */
  activity(taskId: string): Promise<TaskActivityResponseDto[]> {
    return this.client.request<TaskActivityResponseDto[]>('GET', `/tasks/${taskId}/activity`);
  }

  /** Itera TODO el registro de actividad de la tarea, del más nuevo al más viejo (auto-paginado). */
  iterateActivity(taskId: string, params: { limit?: number } = {}): AsyncGenerator<TaskActivityResponseDto> {
    return this.client.paginateList(`/tasks/${taskId}/activity`, { limit: params.limit });
  }

  /** Items de colección vinculados a la tarea. */
  linkedItems(taskId: string): Promise<TaskLinkedItemResponseDto[]> {
    return this.client.request<TaskLinkedItemResponseDto[]>('GET', `/tasks/${taskId}/linked-items`);
  }

  /** Itera TODOS los items vinculados a la tarea (auto-paginado). */
  iterateLinkedItems(taskId: string, params: { limit?: number } = {}): AsyncGenerator<TaskLinkedItemResponseDto> {
    return this.client.paginateList(`/tasks/${taskId}/linked-items`, { limit: params.limit });
  }

  /** Actividad de tareas a nivel workspace (todos los tasks). */
  workspaceActivity(params: { limit?: number; workspaceId?: number } = {}): Promise<TaskActivityResponseDto[]> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/tasks-activity`, { query: { limit: params.limit } });
  }

  /** Itera TODA la actividad de tareas del workspace, de la más nueva a la más vieja (auto-paginado). */
  iterateWorkspaceActivity(
    params: { limit?: number; workspaceId?: number } = {},
  ): AsyncGenerator<TaskActivityResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.paginateList(`/workspaces/${ws}/tasks-activity`, { limit: params.limit });
  }
}
