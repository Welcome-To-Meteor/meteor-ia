import type { AgendaAvailabilityListResponseDto, AgendaBlockDeletedResponseDto, AgendaBlockListResponseDto, AgendaBlockResponseDto, AgendaBookingListResponseDto, AgendaBookingResponseDto, AgendaEventTypeListResponseDto, AgendaEventTypeResponseDto, AgendaOverrideListResponseDto, AgendaOverrideResponseDto, AgendaResourceListResponseDto, AgendaResourceResponseDto, AgendaSlotListResponseDto } from '../core/schema.gen.js';
import type { MetClient } from '../core/client.js';

type Workspace = { workspaceId?: number };

export type AgendaBookingStatus = 'confirmed' | 'cancelled' | 'rescheduled' | 'no_show' | 'completed';

export interface ListAgendaBookingsParams extends Workspace {
  /** Citas que empiezan desde este instante (ISO 8601 con zona). */
  from?: string;
  /** Citas que empiezan hasta este instante (ISO 8601 con zona). */
  to?: string;
  contactId?: number;
  resourceId?: number;
  status?: AgendaBookingStatus;
  /** 1–100, por defecto 20. */
  limit?: number;
  /** El `id` de la última cita de la página anterior. */
  startingAfter?: number;
}

export interface CreateAgendaBookingParams extends Workspace {
  eventTypeId: number;
  contactId: number;
  /** El `starts_at` de un hueco de `met.agenda.slots()`, tal cual. */
  startsAt: string;
  /** El `resource_id` del mismo hueco. Sin él, el primer recurso libre a esa hora. */
  resourceId?: number;
  modality?: 'in_person' | 'virtual';
  notes?: string;
  /** Si no lo pasas, el SDK genera uno: un reintento de red no duplica la cita. */
  idempotencyKey?: string;
}

export type AgendaResourceKind = 'staff' | 'location' | 'asset';
export type AgendaModality = 'in_person' | 'virtual' | 'both';

export interface AgendaResourceFields {
  name?: string;
  /** `staff` = una persona (por defecto), `location` = una sede, `asset` = una sala o equipo. */
  kind?: AgendaResourceKind;
  /** Zona horaria IANA propia. Sin ella usa la del workspace. */
  timezone?: string;
  address?: string;
}

export interface AgendaEventTypeFields {
  name?: string;
  description?: string;
  /** Minutos de cada cita (5 a 720). Por defecto 30. */
  durationMin?: number;
  bufferBeforeMin?: number;
  bufferAfterMin?: number;
  modality?: AgendaModality;
  price?: number;
  /** Quién lo atiende. Vacío = cualquier recurso activo. En `updateEventType`, reemplaza la lista. */
  resourceIds?: number[];
}

export interface AgendaAvailabilityRule {
  /** 0 = domingo … 6 = sábado. */
  weekday: number;
  /** Hora local del workspace, `HH:MM`. */
  startTime: string;
  endTime: string;
}

export interface CreateAgendaOverrideParams extends Workspace {
  /** Fecha local `YYYY-MM-DD`. */
  date: string;
  /** Sin él, aplica a todo el negocio. */
  resourceId?: number;
  /** `true` (por defecto) cierra el día; `false` pide `startTime` y `endTime`. */
  isClosed?: boolean;
  startTime?: string;
  endTime?: string;
  idempotencyKey?: string;
}

export interface CreateAgendaBlockParams extends Workspace {
  /** ISO 8601 con zona. */
  startsAt: string;
  endsAt: string;
  /** Sin él, bloquea a todo el negocio. */
  resourceId?: number;
  title?: string;
  idempotencyKey?: string;
}

/**
 * `met.agenda.bookings` — las citas del workspace. Leer pide `agenda:read`;
 * crear, reprogramar y cancelar piden `agenda:write` (no corre con una key de test:
 * va al calendario conectado y le escribe al contacto). Para enterarte sin
 * consultar, suscríbete a `booking.created`, `booking.updated` y `booking.cancelled`.
 */
export class AgendaBookingsResource {
  constructor(private readonly client: MetClient) {}

  /**
   * Una página de citas, ordenadas por inicio de la más antigua a la más reciente. Sin
   * `from` empieza por las ya pasadas: pasa `from` (p. ej. `new Date().toISOString()`)
   * para ver solo las próximas.
   */
  list(params: ListAgendaBookingsParams = {}): Promise<AgendaBookingListResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/agenda/bookings`, { query: queryDeCitas(params) });
  }

  /** Todas las citas que cumplen los filtros, página por página. */
  iterate(params: Omit<ListAgendaBookingsParams, 'startingAfter'> = {}): AsyncGenerator<AgendaBookingResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.paginate<AgendaBookingResponseDto>(`/workspaces/${ws}/agenda/bookings`, {
      query: queryDeCitas(params),
    });
  }

  retrieve(bookingId: number, params: Workspace = {}): Promise<AgendaBookingResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/agenda/bookings/${bookingId}`);
  }

  /**
   * Agenda un hueco para un contacto. Si el horario se tomó mientras tanto, el
   * servidor responde 409 `slot_unavailable` y no crea nada; si el contacto ya
   * tiene esa cita, 409 `booking_exists` con su `booking_id`.
   *
   * ```ts
   * const { data: huecos } = await met.agenda.slots({ eventTypeId: 3, from: '2026-11-03', to: '2026-11-07' });
   * const cita = await met.agenda.bookings.create({
   *   eventTypeId: 3,
   *   contactId: 4821,
   *   startsAt: huecos[0].starts_at,
   *   resourceId: huecos[0].resource_id,
   * });
   * ```
   */
  create(params: CreateAgendaBookingParams): Promise<AgendaBookingResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/agenda/bookings`, {
      body: {
        event_type_id: params.eventTypeId,
        contact_id: params.contactId,
        starts_at: params.startsAt,
        resource_id: params.resourceId,
        modality: params.modality,
        notes: params.notes,
      },
      idempotencyKey: params.idempotencyKey,
    });
  }

  /**
   * Mueve una cita confirmada a otro horario (y opcionalmente a otro recurso).
   *
   * Errores (`MetError.code`): 404 `booking_not_found` o `resource_not_found`; 409
   * `booking_not_confirmed` (la cita ya no está confirmada) o `slot_unavailable` (el
   * horario se cruza con otra cita); 400 `slot_in_past` u `outside_business_hours`.
   */
  reschedule(
    bookingId: number,
    params: Workspace & { startsAt: string; resourceId?: number },
  ): Promise<AgendaBookingResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/agenda/bookings/${bookingId}/reschedule`, {
      body: { starts_at: params.startsAt, resource_id: params.resourceId },
    });
  }

  /** Cancela una cita confirmada. El motivo queda en sus notas. Una no confirmada responde 409 `booking_not_confirmed`. */
  cancel(bookingId: number, params: Workspace & { reason?: string } = {}): Promise<AgendaBookingResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/agenda/bookings/${bookingId}/cancel`, {
      body: { reason: params.reason },
    });
  }
}

/**
 * `met.agenda` — la agenda del negocio: qué se puede agendar, los huecos libres
 * y las citas (`met.agenda.bookings`). Es la misma agenda del panel y del Met.
 */
export class AgendaResource {
  readonly bookings: AgendaBookingsResource;

  constructor(private readonly client: MetClient) {
    this.bookings = new AgendaBookingsResource(client);
  }

  /** Los servicios agendables. Su `id` es el `eventTypeId` de `slots()` y de `bookings.create()`. */
  eventTypes(params: Workspace = {}): Promise<AgendaEventTypeListResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/agenda/event-types`);
  }

  /** Las personas, sedes o salas que atienden. */
  resources(params: Workspace = {}): Promise<AgendaResourceListResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/agenda/resources`);
  }

  // ── Configurar la agenda (contrato 3.161.0): piden `agenda:write`, salvo las lecturas ──

  /** Crea una persona, sede o sala que atiende citas. */
  createResource(params: Workspace & AgendaResourceFields & { name: string; idempotencyKey?: string }): Promise<AgendaResourceResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/agenda/resources`, {
      body: cuerpoDeRecurso(params),
      idempotencyKey: params.idempotencyKey,
    });
  }

  /** Cambia solo lo que mandas. `isActive: false` lo retira sin borrar sus citas. */
  updateResource(resourceId: number, params: Workspace & AgendaResourceFields & { isActive?: boolean }): Promise<AgendaResourceResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('PATCH', `/workspaces/${ws}/agenda/resources/${resourceId}`, {
      body: { ...cuerpoDeRecurso(params), is_active: params.isActive },
    });
  }

  /** Crea un servicio agendable. El calendario conectado del servicio se configura en el panel. */
  createEventType(params: Workspace & AgendaEventTypeFields & { name: string; idempotencyKey?: string }): Promise<AgendaEventTypeResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/agenda/event-types`, {
      body: cuerpoDeServicio(params),
      idempotencyKey: params.idempotencyKey,
    });
  }

  /** Cambia solo lo que mandas; `resourceIds`, si viene, reemplaza la lista. `isActive: false` lo retira. */
  updateEventType(eventTypeId: number, params: Workspace & AgendaEventTypeFields & { isActive?: boolean }): Promise<AgendaEventTypeResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('PATCH', `/workspaces/${ws}/agenda/event-types/${eventTypeId}`, {
      body: { ...cuerpoDeServicio(params), is_active: params.isActive },
    });
  }

  /** El horario semanal (hora local del workspace). El del negocio sale con `resource_id: null`. */
  availability(params: Workspace & { resourceId?: number } = {}): Promise<AgendaAvailabilityListResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/agenda/availability`, {
      query: { resource_id: params.resourceId },
    });
  }

  /**
   * Reemplaza el horario semanal COMPLETO de un recurso (o del negocio, sin `resourceId`).
   *
   * ```ts
   * await met.agenda.setAvailability({
   *   resourceId: 5,
   *   rules: [1, 2, 3, 4, 5].flatMap((weekday) => [
   *     { weekday, startTime: '08:00', endTime: '12:00' },
   *     { weekday, startTime: '14:00', endTime: '18:00' },
   *   ]),
   * });
   * ```
   */
  setAvailability(params: Workspace & { resourceId?: number | null; rules: AgendaAvailabilityRule[] }): Promise<AgendaAvailabilityListResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('PUT', `/workspaces/${ws}/agenda/availability`, {
      body: {
        resource_id: params.resourceId,
        rules: params.rules.map((r) => ({ weekday: r.weekday, start_time: r.startTime, end_time: r.endTime })),
      },
    });
  }

  /** Feriados, cierres y horarios especiales por fecha local. */
  overrides(params: Workspace & { from?: string; to?: string } = {}): Promise<AgendaOverrideListResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/agenda/overrides`, {
      query: { from: params.from, to: params.to },
    });
  }

  /** Cierra un día o le pone un horario especial. Las citas ya tomadas no se cancelan. */
  createOverride(params: CreateAgendaOverrideParams): Promise<AgendaOverrideResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/agenda/overrides`, {
      body: {
        date: params.date,
        resource_id: params.resourceId,
        is_closed: params.isClosed,
        start_time: params.startTime,
        end_time: params.endTime,
      },
      idempotencyKey: params.idempotencyKey,
    });
  }

  /** Los bloqueos de tiempo (ISO 8601). */
  blocks(params: Workspace & { from?: string; to?: string } = {}): Promise<AgendaBlockListResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/agenda/blocks`, {
      query: { from: params.from, to: params.to },
    });
  }

  /** Saca un rango de los huecos libres. Las citas ya tomadas no se cancelan. */
  createBlock(params: CreateAgendaBlockParams): Promise<AgendaBlockResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('POST', `/workspaces/${ws}/agenda/blocks`, {
      body: { starts_at: params.startsAt, ends_at: params.endsAt, resource_id: params.resourceId, title: params.title },
      idempotencyKey: params.idempotencyKey,
    });
  }

  /** Quita un bloqueo. Uno que no existe responde 404 `block_not_found`. */
  deleteBlock(blockId: number, params: Workspace = {}): Promise<AgendaBlockDeletedResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('DELETE', `/workspaces/${ws}/agenda/blocks/${blockId}`);
  }

  /** Los huecos libres de un servicio entre dos fechas locales (`YYYY-MM-DD`, hasta 31 días). */
  slots(
    params: Workspace & { eventTypeId: number; from: string; to: string; resourceId?: number },
  ): Promise<AgendaSlotListResponseDto> {
    const ws = this.client.resolveWorkspace(params.workspaceId);
    return this.client.request('GET', `/workspaces/${ws}/agenda/slots`, {
      query: {
        event_type_id: params.eventTypeId,
        from: params.from,
        to: params.to,
        resource_id: params.resourceId,
      },
    });
  }
}

function queryDeCitas(params: Omit<ListAgendaBookingsParams, 'workspaceId'>) {
  return {
    from: params.from,
    to: params.to,
    contact_id: params.contactId,
    resource_id: params.resourceId,
    status: params.status,
    limit: params.limit,
    starting_after: params.startingAfter,
  };
}

function cuerpoDeRecurso(p: AgendaResourceFields) {
  return { name: p.name, kind: p.kind, timezone: p.timezone, address: p.address };
}

function cuerpoDeServicio(p: AgendaEventTypeFields) {
  return {
    name: p.name,
    description: p.description,
    duration_min: p.durationMin,
    buffer_before_min: p.bufferBeforeMin,
    buffer_after_min: p.bufferAfterMin,
    modality: p.modality,
    price: p.price,
    resource_ids: p.resourceIds,
  };
}
