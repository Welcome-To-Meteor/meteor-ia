"""``met.partner`` — la API propia de Partners (§3.14), exclusiva de keys de partner.

Cubre oportunidades, proyectos de implementación, tickets de soporte y el hilo de
la relación (comentarios con adjuntos), además de clientes atribuidos, comisiones
y payouts. Los dominios financieros son read-only por diseño: crearlos o editarlos
desde afuera son procesos con reconciliación humana.

La sirve otro backend (host distinto), así que este namespace usa un cliente propio
apuntado a ``partner_base_url`` — la misma key ``met_*`` autentica en ambos hosts.
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional

from ._client import _SIN_ELEGIR, DEFAULT_PARTNER_BASE_URL, MetClient


def _body(**kwargs: Any) -> Dict[str, Any]:
    """Cuerpo sin los campos que no se mandaron: ``None`` no es "borrá esto"."""
    return {k: v for k, v in kwargs.items() if v is not None}


class _PartnerClients:
    def __init__(self, client: MetClient):
        self._client = client

    def list(self, *, page: Optional[int] = None, limit: Optional[int] = None, search: Optional[str] = None) -> Any:
        return self._client.request("GET", "/partner/clients", query={"page": page, "limit": limit, "search": search})


class _PartnerThread:
    """Hilo de la relación con el cliente: mensajes con adjuntos.

    Es el **mismo** hilo colgado de una oportunidad o de un proyecto: para Meteor
    no son dos objetos sino la misma relación en dos momentos, así que la
    conversación no se pierde cuando la oportunidad se convierte en cliente.

    No lleva scope propio — monta el de su dominio (``partner:leads:*`` o
    ``partner:projects:*``). Quien puede leer el objeto lee su conversación.
    """

    def __init__(self, client: MetClient, owner: str):
        self._client = client
        self._owner = owner  # "leads" | "projects"

    def list(self, owner_id: int) -> Any:
        return self._client.request("GET", f"/partner/{self._owner}/{owner_id}/comments")

    def create(
        self,
        owner_id: int,
        *,
        body: Optional[str] = None,
        attachments: Optional[List[Dict[str, Any]]] = None,
    ) -> Any:
        """Escribe un mensaje. Requiere ``body`` o al menos un adjunto."""
        return self._client.request(
            "POST",
            f"/partner/{self._owner}/{owner_id}/comments",
            body=_body(body=body, attachments=attachments),
        )

    def upload(
        self,
        owner_id: int,
        content: Any,
        *,
        filename: str,
        content_type: Optional[str] = None,
    ) -> Any:
        """Sube un adjunto y devuelve su metadata, para mandarla en ``attachments``.

        Máximo 25 MB. El archivo queda en un bucket **privado** y la ``url`` que
        devuelve caduca: lo que se guarda es ``storage_path``, y para volver a
        tener un enlace está ``signed_url()``.
        """
        return self._client.request_multipart(
            "POST",
            f"/partner/{self._owner}/{owner_id}/comments/upload",
            field_name="file",
            filename=filename,
            content=content,
            content_type=content_type,
        )

    def signed_url(self, owner_id: int, storage_path: str) -> Any:
        """Re-emite el enlace de un adjunto de este hilo.

        El enlace del upload —y el que llega al listar— dura 7 días. Si guardas
        referencias a documentos en tu propio sistema, guarda el ``storage_path``
        (que no caduca) y cámbialo aquí por uno nuevo cuando lo necesites.
        Devuelve 404 si ese ``storage_path`` no pertenece a este hilo.
        """
        return self._client.request(
            "GET",
            f"/partner/{self._owner}/{owner_id}/attachments/signed-url",
            query={"storage_path": storage_path},
        )

    def delete(self, comment_id: int) -> Any:
        """Borra un mensaje. Solo los escritos por esta key."""
        path = "lead-comments" if self._owner == "leads" else "project-comments"
        return self._client.request("DELETE", f"/partner/{path}/{comment_id}")


class _PartnerLeads:
    """Oportunidades del partner. Las que creas por API nacen **aceptadas y a tu
    nombre**: no pasan por el pool de Meteor.

    Convertir una oportunidad en cliente no es parte de esta superficie — mueve
    atribución y comisiones, así que va por el portal.
    """

    def __init__(self, client: MetClient):
        self._client = client
        self.comments = _PartnerThread(client, "leads")

    def list(self, *, status: Optional[str] = None, limit: Optional[int] = None) -> Any:
        return self._client.request("GET", "/partner/leads", query={"status": status, "limit": limit})

    def get(self, lead_id: int) -> Any:
        return self._client.request("GET", f"/partner/leads/{lead_id}")

    def create(
        self,
        *,
        company_name: str,
        contact_name: Optional[str] = None,
        contact_email: Optional[str] = None,
        contact_phone: Optional[str] = None,
        vertical: Optional[str] = None,
        zone: Optional[str] = None,
        target_size: Optional[str] = None,
        plan_target: Optional[str] = None,
        notes: Optional[str] = None,
        stage: Optional[str] = None,
        tags: Optional[List[str]] = None,
    ) -> Any:
        return self._client.request(
            "POST",
            "/partner/leads",
            body=_body(
                company_name=company_name,
                contact_name=contact_name,
                contact_email=contact_email,
                contact_phone=contact_phone,
                vertical=vertical,
                zone=zone,
                target_size=target_size,
                plan_target=plan_target,
                notes=notes,
                stage=stage,
                tags=tags,
            ),
        )

    def update(self, lead_id: int, **fields: Any) -> Any:
        """Edita los datos de una oportunidad propia. ``tags`` reemplaza la lista."""
        return self._client.request("PATCH", f"/partner/leads/{lead_id}", body=_body(**fields))

    def move(self, lead_id: int, stage: str) -> Any:
        """Mueve la oportunidad de etapa: ``NUEVO`` · ``CONTACTADO`` · ``CALIFICADO``
        · ``PROPUESTA`` · ``GANADO`` · ``PERDIDO``."""
        return self._client.request("POST", f"/partner/leads/{lead_id}/move", body={"stage": stage})

    def delete(self, lead_id: int) -> Any:
        return self._client.request("DELETE", f"/partner/leads/{lead_id}")


class _PartnerProjectTasks:
    def __init__(self, client: MetClient):
        self._client = client

    def list(self, project_id: int) -> Any:
        return self._client.request("GET", f"/partner/projects/{project_id}/tasks")

    def create(
        self,
        project_id: int,
        *,
        title: str,
        description: Optional[str] = None,
        milestone_id: Optional[int] = None,
        due_at: Optional[str] = None,
    ) -> Any:
        return self._client.request(
            "POST",
            f"/partner/projects/{project_id}/tasks",
            body=_body(title=title, description=description, milestone_id=milestone_id, due_at=due_at),
        )

    def update(self, task_id: int, **fields: Any) -> Any:
        """Edita una tarea. La ruta cuelga de la tarea, no del proyecto."""
        return self._client.request("PATCH", f"/partner/project-tasks/{task_id}", body=_body(**fields))


class _PartnerProjects:
    """Proyectos de implementación. Un proyecto creado por API es siempre de
    cliente: los internos son trabajo del equipo de Meteor.

    El precio, el implementador y la conversión de oportunidad en cliente se
    gestionan solo desde el portal — mueven dinero o atribución. ``advance_phase``
    los respeta y falla si algo de eso falta.
    """

    def __init__(self, client: MetClient):
        self._client = client
        self.tasks = _PartnerProjectTasks(client)
        self.comments = _PartnerThread(client, "projects")

    def list(self, *, limit: Optional[int] = None) -> Any:
        return self._client.request("GET", "/partner/projects", query={"limit": limit})

    def get(self, project_id: int) -> Any:
        return self._client.request("GET", f"/partner/projects/{project_id}")

    def create(
        self,
        *,
        title: str,
        workspace_id: Optional[int] = None,
        description: Optional[str] = None,
        deadline_at: Optional[str] = None,
    ) -> Any:
        return self._client.request(
            "POST",
            "/partner/projects",
            body=_body(
                title=title, workspace_id=workspace_id, description=description, deadline_at=deadline_at
            ),
        )

    def update(self, project_id: int, **fields: Any) -> Any:
        return self._client.request("PATCH", f"/partner/projects/{project_id}", body=_body(**fields))

    def advance_phase(self, project_id: int) -> Any:
        return self._client.request("POST", f"/partner/projects/{project_id}/advance-phase")

    def add_milestone(self, project_id: int, title: str, *, due_at: Optional[str] = None) -> Any:
        return self._client.request(
            "POST",
            f"/partner/projects/{project_id}/milestones",
            body=_body(title=title, due_at=due_at),
        )

    def complete_milestone(self, project_id: int, milestone_id: int) -> Any:
        return self._client.request(
            "POST", f"/partner/projects/{project_id}/milestones/{milestone_id}/complete"
        )


class _PartnerSupport:
    """Tickets de soporte propios y de los clientes de la cartera.

    Con ``workspace_id`` abres el ticket a nombre de un cliente tuyo y ese cliente
    lo ve en su Met; sin él es un ticket tuyo hacia Meteor. Las notas internas del
    equipo de Meteor nunca salen por acá.
    """

    def __init__(self, client: MetClient):
        self._client = client

    def reasons(self) -> Any:
        return self._client.request("GET", "/partner/tickets/reasons")

    def list(self, *, limit: Optional[int] = None) -> Any:
        return self._client.request("GET", "/partner/tickets", query={"limit": limit})

    def get(self, ticket_id: int) -> Any:
        return self._client.request("GET", f"/partner/tickets/{ticket_id}")

    def create(
        self,
        *,
        subject: str,
        description: str,
        workspace_id: Optional[int] = None,
        reason_id: Optional[int] = None,
        reason_other: Optional[str] = None,
    ) -> Any:
        return self._client.request(
            "POST",
            "/partner/tickets",
            body=_body(
                subject=subject,
                description=description,
                workspace_id=workspace_id,
                reason_id=reason_id,
                reason_other=reason_other,
            ),
        )

    def reply(self, ticket_id: int, body: str) -> Any:
        return self._client.request("POST", f"/partner/tickets/{ticket_id}/messages", body={"body": body})

    def update_status(self, ticket_id: int, status: str) -> Any:
        """``new`` · ``in_progress`` · ``waiting_client`` · ``resolved`` (final: no se reabre)."""
        return self._client.request("PATCH", f"/partner/tickets/{ticket_id}/status", body={"status": status})


class _PartnerCommissions:
    def __init__(self, client: MetClient):
        self._client = client

    def list(self, *, page: Optional[int] = None, limit: Optional[int] = None, status: Optional[str] = None) -> Any:
        return self._client.request("GET", "/partner/commissions", query={"page": page, "limit": limit, "status": status})


class _PartnerPayouts:
    def __init__(self, client: MetClient):
        self._client = client

    def list(self, *, page: Optional[int] = None, limit: Optional[int] = None, period_id: Optional[int] = None) -> Any:
        return self._client.request("GET", "/partner/payouts", query={"page": page, "limit": limit, "period_id": period_id})

    def summary(self) -> Any:
        return self._client.request("GET", "/partner/payouts/summary")


class _PartnerEnergyAccounts:
    def __init__(self, client: MetClient):
        self._client = client

    def list(
        self,
        *,
        periodo: Optional[str] = None,
        desde: Optional[str] = None,
        hasta: Optional[str] = None,
        workspace_id: Optional[int] = None,
        external_ref: Optional[str] = None,
        limit: Optional[int] = None,
        cursor: Optional[str] = None,
    ) -> Any:
        """Tus cuentas con su Energía y lo consumido en el periodo, al costo que Meteor te cobra."""
        return self._client.request(
            "GET",
            "/partner/energy/accounts",
            query={
                "periodo": periodo,
                "desde": desde,
                "hasta": hasta,
                "workspace_id": workspace_id,
                "external_ref": external_ref,
                "limit": limit,
                "cursor": cursor,
            },
        )

    def get(self, workspace_id: int, *, periodo: Optional[str] = None, desde: Optional[str] = None, hasta: Optional[str] = None) -> Any:
        """Una cuenta con lo consumido en el periodo, día por día (hora Colombia)."""
        return self._client.request(
            "GET", f"/partner/energy/accounts/{workspace_id}", query={"periodo": periodo, "desde": desde, "hasta": hasta}
        )

    def update(self, workspace_id: int, **fields: Any) -> Any:
        """Fija ``external_ref`` (``None`` explícito lo quita) o ``asignacion_automatica``."""
        return self._client.request("PATCH", f"/partner/energy/accounts/{workspace_id}", body=fields)


class _PartnerEnergy:
    """El saldo global de un Tech Partner de Case o de Distribución (``partner:billing:manage``).

    Nunca cobra sin pedirlo: solo ``recharge()`` y ``assign(recargar_faltante=True)`` cobran a tu
    tarjeta, dentro de tu tope del mes. Las operaciones que mueven plata llevan ``Idempotency-Key``
    (el cliente la genera; pasa la tuya en ``idempotency_key`` para reintentar entre procesos).
    """

    def __init__(self, client: MetClient):
        self._client = client
        self.accounts = _PartnerEnergyAccounts(client)

    def balance(self) -> Any:
        return self._client.request("GET", "/partner/energy/balance")

    def recharge(self, amount_usd: float, *, idempotency_key: Optional[str] = None) -> Any:
        return self._client.request(
            "POST", "/partner/energy/balance/recharges", body={"amount_usd": amount_usd}, idempotency_key=idempotency_key
        )

    def assign(
        self,
        amount_usd: float,
        *,
        workspace_id: Optional[int] = None,
        external_ref: Optional[str] = None,
        recargar_faltante: Optional[bool] = None,
        idempotency_key: Optional[str] = None,
    ) -> Any:
        """Asigna Energía de tu saldo a una cuenta. Sin saldo libre: 402 y no cobra, salvo ``recargar_faltante=True``."""
        return self._client.request(
            "POST",
            "/partner/energy/assignments",
            body=_body(workspace_id=workspace_id, external_ref=external_ref, amount_usd=amount_usd, recargar_faltante=recargar_faltante),
            idempotency_key=idempotency_key,
        )

    def return_energy(
        self,
        amount_usd: float,
        *,
        workspace_id: Optional[int] = None,
        external_ref: Optional[str] = None,
        idempotency_key: Optional[str] = None,
    ) -> Any:
        """Devuelve a tu saldo la Energía no consumida de una cuenta. Nunca va a la tarjeta."""
        return self._client.request(
            "POST",
            "/partner/energy/returns",
            body=_body(workspace_id=workspace_id, external_ref=external_ref, amount_usd=amount_usd),
            idempotency_key=idempotency_key,
        )

    def movements(
        self,
        *,
        desde: Optional[str] = None,
        hasta: Optional[str] = None,
        tipo: Optional[str] = None,
        workspace_id: Optional[int] = None,
        external_ref: Optional[str] = None,
        limit: Optional[int] = None,
        cursor: Optional[str] = None,
    ) -> Any:
        return self._client.request(
            "GET",
            "/partner/energy/movements",
            query={
                "desde": desde,
                "hasta": hasta,
                "tipo": tipo,
                "workspace_id": workspace_id,
                "external_ref": external_ref,
                "limit": limit,
                "cursor": cursor,
            },
        )

    def executions(
        self,
        *,
        desde: Optional[str] = None,
        hasta: Optional[str] = None,
        workspace_id: Optional[int] = None,
        external_ref: Optional[str] = None,
        limit: Optional[int] = None,
        cursor: Optional[str] = None,
    ) -> Any:
        """Lo cobrado por cada ejecución en tus cuentas, al precio del usuario, con quién la pidió y de qué bolsa
        salió (contrato 3.165.0). Es la misma fila del webhook ``partner.account.execution_charged``."""
        return self._client.request(
            "GET",
            "/partner/energy/executions",
            query={
                "desde": desde,
                "hasta": hasta,
                "workspace_id": workspace_id,
                "external_ref": external_ref,
                "limit": limit,
                "cursor": cursor,
            },
        )

    def settings(self, *, umbral_aviso_usd: Optional[float] = None, recarga_minima_usd: Optional[float] = None) -> Any:
        return self._client.request(
            "PATCH",
            "/partner/energy/settings",
            body=_body(umbral_aviso_usd=umbral_aviso_usd, recarga_minima_usd=recarga_minima_usd),
        )


class _PartnerWebhookEndpoints:
    """Webhooks a nivel de partner (``partner:webhooks:manage``, contrato 3.123.0).

    Los avisos de tu saldo global y de tus cuentas (``partner.balance.*``, ``partner.account.*``)
    llegan a tu URL, firmados en ``X-Met-Signature`` con HMAC-SHA256 igual que los webhooks de
    cuenta. ``create()`` devuelve el ``secret`` una sola vez; verifica cada entrega con
    ``construct_event()`` sobre el cuerpo crudo.
    """

    def __init__(self, client: MetClient):
        self._client = client

    def event_types(self) -> Any:
        return self._client.request("GET", "/partner/webhook-endpoints/event-types")

    def list(self) -> Any:
        return self._client.request("GET", "/partner/webhook-endpoints")

    def create(self, url: str, enabled_events: List[str], *, description: Optional[str] = None) -> Any:
        return self._client.request(
            "POST",
            "/partner/webhook-endpoints",
            body=_body(url=url, enabled_events=enabled_events, description=description),
        )

    def update(self, endpoint_id: str, **fields: Any) -> Any:
        """Cambia ``url``, ``enabled_events`` (reemplaza la lista) o ``description``. El secreto no cambia."""
        return self._client.request("PATCH", f"/partner/webhook-endpoints/{endpoint_id}", body=fields)

    def delete(self, endpoint_id: str) -> Any:
        return self._client.request("DELETE", f"/partner/webhook-endpoints/{endpoint_id}")

    def deliveries(self, endpoint_id: str, *, limit: Optional[int] = None) -> Any:
        return self._client.request("GET", f"/partner/webhook-endpoints/{endpoint_id}/deliveries", query={"limit": limit})

    def construct_event(self, payload: Any, header: str, secret: str, tolerance_sec: int = 300) -> Dict[str, Any]:
        """Verifica la firma de una entrega y devuelve el evento. Lanza ``MetSignatureVerificationError`` si no verifica."""
        from .webhooks import construct_event

        return construct_event(payload, header, secret, tolerance_sec)


class PartnerNamespace:
    def __init__(
        self,
        api_key: str,
        *,
        partner_base_url: Optional[str] = None,
        max_retries: int = 2,
        timeout: Optional[float] = _SIN_ELEGIR,
        workspace_id: Optional[int] = None,
    ):
        client = MetClient(
            api_key,
            base_url=partner_base_url or DEFAULT_PARTNER_BASE_URL,
            max_retries=max_retries,
            timeout=timeout,
            workspace_id=workspace_id,
        )
        self.clients = _PartnerClients(client)
        self.leads = _PartnerLeads(client)
        self.projects = _PartnerProjects(client)
        self.support = _PartnerSupport(client)
        self.commissions = _PartnerCommissions(client)
        self.payouts = _PartnerPayouts(client)
        self.energy = _PartnerEnergy(client)
        self.webhook_endpoints = _PartnerWebhookEndpoints(client)
