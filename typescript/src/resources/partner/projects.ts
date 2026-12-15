import type { MetClient } from '../../core/client.js';
import { PartnerThreadResource } from './thread.js';

/** Estados de una tarea de proyecto. */
export type PartnerProjectTaskStatus = 'PENDING' | 'IN_PROGRESS' | 'DONE';

/** Campos de un proyecto de implementación al crearlo. */
export interface PartnerProjectCreateParams {
  /** Título del proyecto. Requerido. */
  title: string;
  /** Workspace del cliente. Debe estar atribuido a tu partner. */
  workspace_id?: number;
  description?: string;
  /** Fecha límite, ISO 8601. */
  deadline_at?: string;
  /** Tamaño estimado (informativo). */
  size?: 'S' | 'M' | 'L';
}

/** Campos editables de un proyecto. */
export interface PartnerProjectUpdateParams {
  title?: string;
  description?: string;
  /** ISO 8601; `null` quita la fecha límite. */
  deadline_at?: string | null;
}

/** Tareas de un proyecto. Sub-recurso de `met.partner.projects`. */
export class PartnerProjectTasksResource {
  constructor(private readonly client: MetClient) {}

  /** Tareas del proyecto. */
  list(projectId: number): Promise<unknown> {
    return this.client.request('GET', `/partner/projects/${projectId}/tasks`);
  }

  /** Crea una tarea en el proyecto. */
  create(
    projectId: number,
    params: { title: string; description?: string; due_at?: string },
  ): Promise<unknown> {
    return this.client.request('POST', `/partner/projects/${projectId}/tasks`, { body: params });
  }

  /** Edita una tarea. Se direcciona por id de tarea, no de proyecto. */
  update(
    taskId: number,
    params: {
      title?: string;
      description?: string;
      status?: PartnerProjectTaskStatus;
      due_at?: string;
    },
  ): Promise<unknown> {
    return this.client.request('PATCH', `/partner/project-tasks/${taskId}`, { body: params });
  }
}

/**
 * `met.partner.projects` — proyectos de implementación del partner de la key
 * (scopes `partner:projects:read` y `partner:projects:write`): fase, estado,
 * precio, título, deadline y nombres de originador/implementador. Sub-recurso:
 * `projects.tasks`.
 *
 * Los proyectos creados por API son siempre **de cliente**. Tres cosas se
 * gestionan solo desde el portal de Meteor porque mueven plata o atribución:
 * proponer y aprobar el precio, asignar implementador, y convertir una
 * oportunidad en cliente. `advancePhase` las respeta: falla si el precio no está
 * aprobado, si quedan hitos pendientes, o si el implementador no aceptó su oferta.
 *
 * Requiere una key de partner (`owner_type='partner'`). Una key de workspace no
 * puede portar scopes `partner:*` (D4).
 */
export class PartnerProjectsResource {
  /** Tareas de un proyecto. */
  readonly tasks: PartnerProjectTasksResource;

  /**
   * `met.partner.projects.comments` — el hilo del proyecto: mensajes con
   * adjuntos. Misma tabla que el de la oportunidad de la que salió.
   */
  readonly comments: PartnerThreadResource;

  constructor(private readonly client: MetClient) {
    this.tasks = new PartnerProjectTasksResource(client);
    this.comments = new PartnerThreadResource(client, 'projects');
  }

  /** Lista los proyectos donde el partner es originador o implementador. */
  list(params: { limit?: number } = {}): Promise<unknown> {
    return this.client.request('GET', '/partner/projects', {
      query: { limit: params.limit },
    });
  }

  /** Detalle de un proyecto propio. */
  get(id: number): Promise<unknown> {
    return this.client.request('GET', `/partner/projects/${id}`);
  }

  /** Crea un proyecto de implementación. */
  create(params: PartnerProjectCreateParams): Promise<unknown> {
    return this.client.request('POST', '/partner/projects', { body: params });
  }

  /** Edita título, descripción o fecha límite. */
  update(id: number, params: PartnerProjectUpdateParams): Promise<unknown> {
    return this.client.request('PATCH', `/partner/projects/${id}`, { body: params });
  }

  /**
   * Avanza el proyecto a la siguiente fase. Exige precio aprobado, sin hitos
   * pendientes y —si hay implementador— su oferta aceptada.
   */
  advancePhase(id: number): Promise<unknown> {
    return this.client.request('POST', `/partner/projects/${id}/advance-phase`);
  }

  /** Agrega un hito al proyecto. */
  addMilestone(id: number, title: string): Promise<unknown> {
    return this.client.request('POST', `/partner/projects/${id}/milestones`, { body: { title } });
  }

  /** Marca un hito como cumplido. */
  completeMilestone(id: number, milestoneId: number): Promise<unknown> {
    return this.client.request(
      'POST',
      `/partner/projects/${id}/milestones/${milestoneId}/complete`,
    );
  }
}
