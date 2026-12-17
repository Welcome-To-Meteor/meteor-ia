"""Recursos de la API de un workspace (espejo de ``src/resources/*.ts``).

Cada recurso es una fina capa sobre ``MetClient.request`` — mismas rutas, mismos
verbos y el mismo curado que el SDK de TypeScript.
"""
from __future__ import annotations

from typing import Any, Dict, Iterator, List, Optional, Tuple, Union
from urllib.parse import quote

try:  # TypedDict entró a ``typing`` en 3.8; el paquete soporta desde ahí.
    from typing import TypedDict
except ImportError:  # pragma: no cover - solo en runtimes viejos
    TypedDict = None  # type: ignore[assignment]

from ._client import MetClient
from ._wait import (
    DEFAULT_WAIT_INTERVAL,
    DEFAULT_WAIT_MAX_INTERVAL,
    DEFAULT_WAIT_TIMEOUT,
    poll_until_terminal,
)

#: Estados de un Run que ya no cambian (``RunResponseDto.status`` del backend).
RUN_TERMINAL_STATUSES = frozenset({"completed", "failed", "cancelled"})

#: Estados de una ejecución de flujo que ya no cambian (CHECK ``flow_runs_status_check``
#: y ``FlowRunResponseDto.status``). ``running`` y ``waiting`` (suspendida por un nodo
#: interactivo que espera la respuesta del contacto) todavía pueden cambiar.
FLOW_RUN_TERMINAL_STATUSES = frozenset({"success", "failed", "cancelled"})


if TypedDict is not None:

    class IdentityApiKey(TypedDict):
        """La key con la que llega el request, tal como la ve el servidor.

        Nunca trae el secreto ni nada con que reconstruirlo: ``id`` es el
        identificador que muestra el panel, no una credencial. En keys ``staff``
        (credenciales internas del CLI de Meteor) los ``scopes`` son permisos del
        panel, no scopes de la API pública.
        """

        id: str
        object: str
        owner_type: str
        env: str
        scopes: List[str]
        rate_limit_rpm: Optional[int]
        monthly_quota: Optional[int]

    class Identity(TypedDict):
        """Respuesta de ``met.me.retrieve()`` — con qué identidad entra tu key."""

        object: str
        livemode: bool
        api_key: IdentityApiKey
        workspace: Optional[Dict[str, Any]]
        partner: Optional[Dict[str, Any]]

    class PlanLimitAddon(TypedDict):
        """Un complemento del catálogo que amplía un límite del plan."""

        id: int
        """Lo que pide ``POST /billing/checkout/addon`` como ``addon_id``."""
        slug: str
        name: str
        grants: float
        """Cuánto suma cada unidad al límite del recurso."""
        price_usd: float
        """Precio por unidad, en USD (mensual si el complemento es recurrente)."""
        owned_quantity: int
        """Unidades activas que ya tiene el workspace. ``0`` = no lo tiene."""

    class PlanLimitResource(TypedDict):
        """Un límite del plan: lo usado contra lo que se aplica hoy.

        ``key`` es uno de ``members``, ``contacts``, ``automation_tasks_daily``,
        ``api_requests_daily``, ``wa_numbers``, ``meta_accounts``,
        ``call_minutes_monthly`` o ``social_accounts``. ``enforcement`` dice qué pasa
        al llegar: ``hard`` bloquea, ``soft`` avisa y frena a 3 veces el tope,
        ``none`` solo mide. ``period`` es ``day``, ``month`` o ``None`` (no se
        reinicia); ``day`` y ``month`` se reinician a las 00:00 UTC.
        """

        key: str
        label: str
        period: Optional[str]
        used: float
        included: Optional[float]
        extra: float
        limit: Optional[float]
        unlimited: bool
        enforcement: str
        resets_at: Optional[str]
        addons: List[PlanLimitAddon]

    class PlanLimitsPlan(TypedDict):
        slug: str
        name: str
        price_monthly_usd: float

    class PlanLimits(TypedDict):
        """Respuesta de ``met.billing.limits()``."""

        object: str
        plan: Optional[PlanLimitsPlan]
        """``None`` si el workspace no tiene suscripción asignada."""
        resources: List[PlanLimitResource]

else:  # pragma: no cover
    IdentityApiKey = Dict[str, Any]  # type: ignore[misc,assignment]
    Identity = Dict[str, Any]  # type: ignore[misc,assignment]
    PlanLimitAddon = Dict[str, Any]  # type: ignore[misc,assignment]
    PlanLimitResource = Dict[str, Any]  # type: ignore[misc,assignment]
    PlanLimitsPlan = Dict[str, Any]  # type: ignore[misc,assignment]
    PlanLimits = Dict[str, Any]  # type: ignore[misc,assignment]


class MeResource:
    """``met.me`` — introspección: con qué identidad entra tu key (``GET /me``).

    Es la respuesta a "¿por qué esto no funciona?" sin adivinar. Antes de que el
    endpoint existiera, la única forma de averiguarlo era llamar a algo real y
    deducir por el código HTTP: 401 = key mala, 403 = falta scope, 2xx = anda. Eso
    dice si sirve, no **quién** eres — el workspace y los scopes salían de lo que
    hubieras configurado localmente, no de lo que el servidor cree.

    ::

        yo = met.me.retrieve()
        print(yo["workspace"]["id"], yo["api_key"]["scopes"], yo["livemode"])

    Pide el scope ``identity:read``, que toda key tiene sin marcarlo: cualquier key
    válida puede preguntar quién es. Hasta el contrato 3.27.0 pedía ``runs:read``.
    """

    def __init__(self, client: MetClient):
        self._client = client

    def retrieve(self) -> "Identity":
        """La identidad de la key: dueño, workspace, scopes, entorno y límites."""
        return self._client.request("GET", "/me")


# Timeout de ``runs.create()`` (15 min). El ``POST /runs`` sin streaming responde
# cuando el Met termina, y un trabajo largo pasa de sobra los 60 s del cliente: con
# ese corte el SDK daba por perdido un run que seguía corriendo. Son los mismos 15 min
# tras los que el servidor da por muerto un run que no terminó
# (``API_RUNS_REAP_AFTER_MIN``), así que esperar más no trae nada. Solo aplica si no
# construiste el cliente con ``timeout``: ese manda.
RUN_CREATE_TIMEOUT = 15 * 60.0


class RunsResource:
    """``met.runs`` — ejecutar Mets (§3.10)."""

    def __init__(self, client: MetClient):
        self._client = client

    def capabilities(self, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Políticas soportadas, sin ejecutar un Met ni consumir Energía."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/runs/capabilities")

    def create(
        self,
        input: str,
        *,
        met: Optional[str] = None,
        tool_policy: Optional[str] = None,
        attachments: Optional[List[Dict[str, Any]]] = None,
        conversation_id: Optional[int] = None,
        workspace_id: Optional[int] = None,
        timeout: Optional[float] = None,
    ) -> Dict[str, Any]:
        """Ejecuta un Met y espera el resultado completo.

        El timeout (segundos) sale, en orden, de ``timeout``, del ``timeout`` que pasaste
        al construir el cliente y, si no pasaste ninguno, de ``RUN_CREATE_TIMEOUT``
        (15 min), no de los 60 s por defecto. El reintento ante una caída de red lleva
        la misma ``Idempotency-Key``: el servidor no corre el Met otra vez.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/runs",
            body={"input": input, "met": met, "conversation_id": conversation_id,
                  **({"attachments": attachments} if attachments is not None else {}),
                  **({"tool_policy": tool_policy} if tool_policy is not None else {})},
            # Con ``None``, el cliente usa su propio timeout: el explícito del integrador manda.
            timeout=timeout if timeout is not None else (None if self._client._timeout_explicito else RUN_CREATE_TIMEOUT),
        )

    def stream(
        self,
        input: str,
        *,
        met: Optional[str] = None,
        tool_policy: Optional[str] = None,
        attachments: Optional[List[Dict[str, Any]]] = None,
        conversation_id: Optional[int] = None,
        workspace_id: Optional[int] = None,
    ) -> Iterator[Tuple[str, Any]]:
        """Ejecuta un Met en streaming: ``for event, data in met.runs.stream(...)``."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.stream(
            "POST",
            f"/workspaces/{ws}/runs",
            body={"input": input, "met": met, "conversation_id": conversation_id, "stream": True,
                  **({"attachments": attachments} if attachments is not None else {}),
                  **({"tool_policy": tool_policy} if tool_policy is not None else {})},
        )

    def retrieve(self, run_id: str) -> Dict[str, Any]:
        """Estado + salida (+ timeline de eventos + breakdown de Energía) de un run."""
        return self._client.request("GET", f"/runs/{run_id}")

    def cancel(self, run_id: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Cancela un run en curso (contrato 3.156.0).

        No empieza ninguna etapa nueva; lo que ya ejecutó se cobró y queda en su costo.
        Cancelar un run ya terminado no lanza: devuelve el run tal como quedó, y
        ``status`` dice si llegaste a tiempo.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/runs/{run_id}/cancel")

    def wait(
        self,
        run_id: str,
        *,
        timeout: float = DEFAULT_WAIT_TIMEOUT,
        interval: float = DEFAULT_WAIT_INTERVAL,
        max_interval: float = DEFAULT_WAIT_MAX_INTERVAL,
    ) -> Dict[str, Any]:
        """Espera a que el run termine (``completed``, ``failed`` o ``cancelled``) y lo devuelve.

        No lanza si el run falló: mira ``run["status"]`` y ``run["error"]``. Consulta
        ``GET /runs/{id}`` con una pausa (en segundos) que arranca en ``interval`` y
        crece hasta ``max_interval``; ante un 429 espera lo que pida ``Retry-After``.
        Al pasar ``timeout`` (default 5 min) lanza ``MetWaitTimeoutError`` — el run
        sigue en el servidor. Si prefieres que te avisen, suscríbete al webhook
        ``run.completed`` / ``run.failed``.
        """
        return poll_until_terminal(
            run_id,
            # Al cliente directo y no por ``retrieve()``: cada consulta lleva el
            # timeout que le queda a la espera y sin reintentos internos.
            lambda remaining: self._client.request(
                "GET", f"/runs/{run_id}", timeout=remaining, max_retries=0
            ),
            lambda run: run.get("status") if isinstance(run, dict) else None,
            RUN_TERMINAL_STATUSES,
            timeout=timeout,
            interval=interval,
            max_interval=max_interval,
        )

    def list(
        self,
        *,
        limit: Optional[int] = None,
        starting_after: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Una página del historial."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "GET", f"/workspaces/{ws}/runs", query={"limit": limit, "starting_after": starting_after}
        )

    def iterate(
        self, *, limit: Optional[int] = None, workspace_id: Optional[int] = None
    ) -> Iterator[Dict[str, Any]]:
        """Itera TODO el historial transparentemente (auto-paginado)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.paginate(f"/workspaces/{ws}/runs", query={"limit": limit})

    def steps(self, run_id: str) -> List[Dict[str, Any]]:
        """Pasos del trace de un run (proyección read-only): extrae los eventos
        ``run.step`` del run. Devuelve ``[]`` si el run no expone trace."""
        run = self.retrieve(run_id)
        events = run.get("events", []) if isinstance(run, dict) else []
        return [e.get("data") for e in events if isinstance(e, dict) and e.get("type") == "run.step"]


class ConversionsResource:
    """``met.conversions`` — reportar conversiones a Meta mediante la compuerta."""

    def __init__(self, client: MetClient):
        self._client = client

    def report(
        self,
        *,
        contact_id: int,
        event_name: str,
        value: Optional[float] = None,
        currency: Optional[str] = None,
        evidence: Optional[str] = None,
        bucket: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Reporta una conversión de contacto; la API devuelve su decisión real."""
        return self._client.request(
            "POST",
            "/conversions",
            body={
                "contact_id": contact_id,
                "event_name": event_name,
                "value": value,
                "currency": currency,
                "evidence": evidence,
                "bucket": bucket,
            },
        )

    def report_web(
        self,
        *,
        event_name: str,
        event_id: str,
        fbp: Optional[str] = None,
        fbc: Optional[str] = None,
        email: Optional[str] = None,
        phone: Optional[str] = None,
        external_id: Optional[str] = None,
        event_source_url: Optional[str] = None,
        client_ip_address: Optional[str] = None,
        client_user_agent: Optional[str] = None,
        value: Optional[float] = None,
        currency: Optional[str] = None,
        gclid: Optional[str] = None,
        gbraid: Optional[str] = None,
        wbraid: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Reporta una conversión web y conserva el ``event_id`` para deduplicar Pixel↔CAPI.

        ``gclid``, ``gbraid`` y ``wbraid`` son los identificadores de clic de Google Ads
        (van sin cifrar a Google Ads); los que no pases no se mandan."""
        google = _sin_nulos({"gclid": gclid, "gbraid": gbraid, "wbraid": wbraid})
        return self._client.request(
            "POST",
            "/conversions/web",
            body={
                **google,
                "event_name": event_name,
                "event_id": event_id,
                "fbp": fbp,
                "fbc": fbc,
                "email": email,
                "phone": phone,
                "external_id": external_id,
                "event_source_url": event_source_url,
                "client_ip_address": client_ip_address,
                "client_user_agent": client_user_agent,
                "value": value,
                "currency": currency,
            },
        )


class SitesResource:
    """``met.sites`` — publica un sitio ya construido (HTML, CSS, JS e imágenes) y
    Meteor lo aloja en ``https://<slug>.metsite.co``. Cada subida es una versión
    inmutable; volver atrás es activar una anterior (scopes ``sites:write`` y
    ``sites:read``). Y el texto de las páginas de Meteor Web: ``get_text``
    (``pages:read``) y ``update_text`` (``pages:write``), sin tocar el diseño ni
    publicar."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(self, *, limit: Optional[int] = None, starting_after: Optional[str] = None) -> Dict[str, Any]:
        """Una página de los sitios estáticos del workspace, del más nuevo al más viejo
        (scope ``sites:read``): ``{data, has_more, next_cursor}``. Sigue ``next_cursor``
        en ``starting_after``, o usa :meth:`iterate`. Sirve para pasar de un ``slug`` al
        ``site_id`` de los deploys."""
        return self._client.request("GET", "/sites/static", query={"limit": limit, "starting_after": starting_after})

    def iterate(self, *, limit: Optional[int] = None) -> Iterator[Dict[str, Any]]:
        """Itera TODOS los sitios estáticos (auto-paginado)."""
        return self._client.paginate("/sites/static", query={"limit": limit})

    def create_static(self, *, name: str, slug: str) -> Dict[str, Any]:
        """Crea un sitio estático. Nace sin publicar: queda en línea con el primer deploy activado."""
        return self._client.request("POST", "/sites/static", body={"name": name, "slug": slug})

    def deploy_zip(
        self, site_id: int, content: Any, *, activate: Optional[bool] = None, filename: str = "sitio.zip"
    ) -> Dict[str, Any]:
        """Publica una versión desde un zip (máx. 50 MB). ``content``: ``bytes``.
        Con ``activate=False`` se sube sin ponerla en línea."""
        return self._client.request_multipart(
            "POST",
            f"/sites/{site_id}/deploys",
            field_name="file",
            filename=filename,
            content=content,
            content_type="application/zip",
            fields=None if activate is None else {"activate": "true" if activate else "false"},
        )

    def deploy_files(
        self, site_id: int, *, files: List[Dict[str, Any]], activate: Optional[bool] = None
    ) -> Dict[str, Any]:
        """Publica una versión desde archivos ``{path, content, encoding}`` (``utf8`` o
        ``base64``). El cuerpo tiene un tope de 10 MB; un sitio más grande va por ``deploy_zip``."""
        return self._client.request(
            "POST", f"/sites/{site_id}/deploys/files", body={"files": files, "activate": activate}
        )

    def update_files(
        self,
        site_id: int,
        *,
        files: Optional[List[Dict[str, Any]]] = None,
        delete: Optional[List[str]] = None,
        base_deploy_id: Optional[str] = None,
        activate: Optional[bool] = None,
    ) -> Dict[str, Any]:
        """Publica una versión que cambia SOLO algunos archivos (scope ``sites:write``):
        parte de la versión en línea (o de ``base_deploy_id``), reemplaza o agrega los de
        ``files`` y quita las rutas de ``delete``. Lo demás se conserva sin volver a subirlo."""
        body = {"files": files, "delete": delete, "base_deploy_id": base_deploy_id, "activate": activate}
        return self._client.request(
            "POST", f"/sites/{site_id}/deploys/patch", body={k: v for k, v in body.items() if v is not None}
        )

    def list_files(self, site_id: int, *, deploy_id: Optional[str] = None) -> Dict[str, Any]:
        """Los archivos de una versión, sin contenido (scope ``sites:read``). Sin ``deploy_id``, la que está en línea."""
        return self._client.request("GET", f"/sites/{site_id}/deploys/{deploy_id or 'active'}/files")

    def get_file(self, site_id: int, path: str, *, deploy_id: Optional[str] = None) -> Dict[str, Any]:
        """El contenido de un archivo (scope ``sites:read``): texto en ``utf8``, lo demás en ``base64``.
        Hasta 2 MB. Sin ``deploy_id``, la versión en línea."""
        return self._client.request(
            "GET", f"/sites/{site_id}/deploys/{deploy_id or 'active'}/files/content", query={"path": path}
        )

    def list_deploys(self, site_id: int, *, limit: Optional[int] = None) -> List[Dict[str, Any]]:
        """Lista las versiones, de la más reciente a la más vieja, con ``is_active`` en la que está en línea."""
        return self._client.request("GET", f"/sites/{site_id}/deploys", query={"limit": limit})

    def activate(self, site_id: int, deploy_id: str) -> Dict[str, Any]:
        """Pone en línea una versión ya subida (para publicar una con ``activate=False`` o volver atrás)."""
        return self._client.request("POST", f"/sites/{site_id}/deploys/{deploy_id}/activate")

    def get_text(
        self, site: Union[int, str], *, path: Optional[str] = None, role: Optional[str] = None
    ) -> Dict[str, Any]:
        """Los textos de una página de bloques de Meteor Web (scope ``pages:read``), en
        orden: cada uno con su ``node_id``, el texto de hoy, si está vacío, el
        ``placeholder`` de la casilla y ``context`` (la pregunta o el título más cercano).
        ``site`` es el id o el slug; sin ``path``, la portada. Con ``role="answer"``,
        solo las casillas."""
        sid = quote(str(site), safe="")
        return self._client.request("GET", f"/sites/{sid}/text", query={"path": path, "role": role})

    def update_text(
        self, site: Union[int, str], *, changes: List[Dict[str, str]], path: Optional[str] = None
    ) -> Dict[str, Any]:
        """Cambia el texto de hasta 200 nodos ``{node_id, text}`` y nada más (scope
        ``pages:write``). Todo o nada y sin publicar: una página publicada responde 409
        ``page_published``. La versión anterior queda en el historial de la página."""
        sid = quote(str(site), safe="")
        body: Dict[str, Any] = {"changes": changes}
        if path is not None:
            body["path"] = path
        return self._client.request("PATCH", f"/sites/{sid}/text", body=body)

    def list_blocks(self, *, q: Optional[str] = None, limit: Optional[int] = None) -> Dict[str, Any]:
        """Los sitios hechos con bloques (scope ``pages:read``), los más recientes primero,
        con su título y sus enlaces (``editor_url``, ``public_url``). Para encontrar una
        plantilla antes de copiarla; ``q`` busca sin tildes ni mayúsculas."""
        return self._client.request("GET", "/sites/blocks", query={"q": q, "limit": limit})

    def copy(self, site: Union[int, str], *, name: str) -> Dict[str, Any]:
        """Copia un sitio con todas sus páginas como uno NUEVO en borrador (scope
        ``pages:write``): así nace un brief desde su plantilla. No publica."""
        sid = quote(str(site), safe="")
        return self._client.request("POST", f"/sites/{sid}/copy", body={"name": name})


class CustomConnectorsResource:
    """``met.custom_connectors`` — los conectores propios del workspace: el servidor
    MCP de tu negocio, registrado por su URL, con sus acciones encendidas o
    apagadas (scopes ``integrations:read`` e ``integrations:manage``).

    Son los mismos de la pantalla de Conexiones: lo que crees aquí aparece allá, y
    al revés. La credencial se escribe y no se lee (va cifrada). Un conector
    ``oauth`` se crea por API pero se autoriza en Met, porque el consentimiento
    necesita un navegador. Pide una key de un administrador del workspace.
    """

    def __init__(self, client: MetClient):
        self._client = client

    def list(self, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        """Todos los conectores propios, con su estado y sus acciones."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/custom-connectors")

    def templates(self, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        """Las plantillas (conectores listos): se crean con su ``id`` como ``template``."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/custom-connectors/templates")

    def retrieve(self, connector_id: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Un conector propio. 404 si no es de este workspace."""
        ws = self._client.resolve_workspace(workspace_id)
        cid = quote(str(connector_id), safe='')
        return self._client.request("GET", f"/workspaces/{ws}/custom-connectors/{cid}")

    def create(
        self,
        *,
        name: Optional[str] = None,
        url: Optional[str] = None,
        auth_mode: Optional[str] = None,
        secret: Optional[str] = None,
        header: Optional[str] = None,
        template: Optional[str] = None,
        subdomain: Optional[str] = None,
        scopes: Optional[str] = None,
        client_id: Optional[str] = None,
        client_secret: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Registra un servidor MCP por su ``url`` (con ``auth_mode`` ``none``,
        ``api_key``, ``bearer`` u ``oauth``) o desde una ``template``. Meteor lista
        sus acciones con la credencial antes de guardarlo: si el servidor no
        responde o rechaza la clave, responde 400 y no se crea nada."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/custom-connectors",
            body=_sin_nulos(
                {
                    "name": name,
                    "url": url,
                    "auth_mode": auth_mode,
                    "secret": secret,
                    "header": header,
                    "template": template,
                    "subdomain": subdomain,
                    "scopes": scopes,
                    "client_id": client_id,
                    "client_secret": client_secret,
                }
            ),
        )

    def test(self, connector_id: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Vuelve a listar las acciones con la credencial guardada y actualiza el estado."""
        ws = self._client.resolve_workspace(workspace_id)
        cid = quote(str(connector_id), safe='')
        return self._client.request("POST", f"/workspaces/{ws}/custom-connectors/{cid}/test")

    def set_disabled_actions(
        self, connector_id: str, disabled: List[str], *, workspace_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """Recibe la lista COMPLETA de las acciones apagadas (``actions[].name``); el resto queda encendido."""
        ws = self._client.resolve_workspace(workspace_id)
        cid = quote(str(connector_id), safe='')
        return self._client.request(
            "PUT", f"/workspaces/{ws}/custom-connectors/{cid}/actions", body={"disabled": list(disabled)}
        )

    def update_credentials(
        self,
        connector_id: str,
        *,
        auth_mode: str,
        secret: Optional[str] = None,
        header: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Cambia la clave o el token (solo escritura). Si el servidor la rechaza, queda la anterior."""
        ws = self._client.resolve_workspace(workspace_id)
        cid = quote(str(connector_id), safe='')
        return self._client.request(
            "PUT",
            f"/workspaces/{ws}/custom-connectors/{cid}/credentials",
            body=_sin_nulos({"auth_mode": auth_mode, "secret": secret, "header": header}),
        )

    def delete(self, connector_id: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Borra el conector y su credencial. No se deshace."""
        ws = self._client.resolve_workspace(workspace_id)
        cid = quote(str(connector_id), safe='')
        return self._client.request("DELETE", f"/workspaces/{ws}/custom-connectors/{cid}")


class WorkspacesResource:
    """``met.workspaces`` — el ciclo entero de una cuenta que aprovisionas desde
    tu producto: crearla, cargarle energía, subirla a un plan comercial que pagas
    tú y soltarla cuando el cliente se hace cargo.

    Cuelgan acá también :meth:`payment_method` y :meth:`setup_payment_method`,
    que son ``partner:billing:manage`` y no llevan ``workspace_id``: viven en
    este namespace y no en ``met.partner`` porque las sirve **este** backend (el
    de meteorus, donde vive toda la escritura de Stripe), y ``met.partner``
    enruta a otro host.

    Exclusivo de llaves de partner con el permiso ``workspaces:provision``. No
    funciona con una llave de prueba (``met_test_``): las cuentas que crea son
    reales.
    """

    def __init__(self, client: MetClient):
        self._client = client

    def create(
        self,
        *,
        business_name: str,
        owner_email: str,
        owner_name: str,
        owner_phone: Optional[str] = None,
        country: Optional[str] = None,
        external_ref: Optional[str] = None,
        case: Optional[str] = None,
        connectors: Optional[List[Dict[str, str]]] = None,
        idempotency_key: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Crea una cuenta con su dueño y la devuelve lista para cargarle energía.

        Tres cosas a tener presentes:

        - **Nace sin energía**: la respuesta trae ``operational=False`` y
          ``balance_usd=0``. La energía la paga siempre la cuenta que la
          consume, así que cárgale saldo antes de que tu cliente la use.
        - **No defines la contraseña**: Met le manda al dueño un enlace para que
          defina la suya; ``owner.invitation_sent`` dice si ese correo salió.
        - **Es idempotente**: reintentar con la misma ``idempotency_key``
          devuelve la misma cuenta, no una nueva.

        Cada nivel de partner tiene un cupo mensual; al agotarse la llamada
        falla con ``403``.

        ``owner_phone`` es opcional: el WhatsApp del dueño del negocio, con
        indicativo. Si ya lo tiene otro usuario de Meteor responde ``409``
        ``PHONE_TAKEN``.

        ``external_ref`` (opcional, 3.122.0) es el id del comercio en tu
        plataforma, único entre tus cuentas (``409 external_ref_taken``).

        Con ``case`` y ``connectors`` (``[{"template": ..., "secret": ...}]``)
        la cuenta nace lista: tu conector con su credencial y el case aplicado.
        Solo lo que Meteor te habilitó; lo demás responde ``403`` y no crea la
        cuenta. ``setup`` en la respuesta dice cómo quedó.
        """
        body: Dict[str, Any] = {
            "business_name": business_name,
            "owner_email": owner_email,
            "owner_name": owner_name,
            "owner_phone": owner_phone,
            "country": country,
        }
        if external_ref is not None:
            body["external_ref"] = external_ref
        if case is not None:
            body["case"] = case
        if connectors is not None:
            body["connectors"] = connectors
        return self._client.request(
            "POST",
            "/workspaces",
            body=body,
            idempotency_key=idempotency_key,
        )

    def set_partner_connector_secret(
        self, workspace_id: int, template: str, *, secret: str
    ) -> Dict[str, Any]:
        """Entrega o cambia la credencial de tu conector de plantilla en una cuenta que
        gestionas (scope ``connectors:credentials:write``).

        Si la cuenta no lo tenía, lo crea y reaplica sus cases; si lo tenía,
        reemplaza la credencial. La prueba contra el servidor del conector antes
        de guardarla (``400`` si la rechaza) y nunca la devuelve. Solo para tus
        propios conectores.
        """
        return self._client.request(
            "PUT",
            f"/workspaces/{workspace_id}/partner-connectors/{quote(template, safe='')}/secret",
            body={"secret": secret},
        )

    def whatsapp_connect_session(
        self,
        workspace_id: int,
        *,
        connection_type: Optional[str] = None,
        return_origin: Optional[str] = None,
        redirect_url: Optional[str] = None,
        idempotency_key: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Crea una sesión para que el comercio conecte su WhatsApp sin salir de tu
        producto (scope ``channels:connect``, solo Tech Partners con key de partner).

        Devuelve un ``connect_url`` de un solo uso. Ábrelo en una ventana emergente
        (avisa con ``postMessage`` a ``return_origin``) o como enlace con
        ``redirect_url``, que vuelve con ``status``, ``line_id`` y ``session_id``.
        Por defecto conecta por coexistencia. Solo sobre cuentas que creaste:
        otra responde ``403``.
        """
        body: Dict[str, Any] = {}
        if connection_type is not None:
            body["connection_type"] = connection_type
        if return_origin is not None:
            body["return_origin"] = return_origin
        if redirect_url is not None:
            body["redirect_url"] = redirect_url
        return self._client.request(
            "POST",
            f"/workspaces/{workspace_id}/whatsapp/connect-sessions",
            body=body,
            idempotency_key=idempotency_key,
        )

    def account_pause(self, workspace_id: int) -> Dict[str, Any]:
        """Si una de tus cuentas está pausada (scope ``partner:clients:read``, solo Tech Partners)."""
        return self._client.request("GET", f"/partner/accounts/{workspace_id}/pause")

    def pause_account(self, workspace_id: int, *, reason: Optional[str] = None) -> Dict[str, Any]:
        """Pausa una de tus cuentas (scope ``partner:clients:pause``, solo Tech Partners): sus Mets
        no responden ni ejecutan y no salen envíos automáticos. Siguen los mensajes manuales y la
        transcripción de audios, así que no significa cero Energía; las imágenes no se leen hasta que vuelva a atender. Su dueño recibe un aviso y, si te revoca
        el acceso, la pausa se levanta.
        """
        return self._client.request(
            "POST",
            f"/partner/accounts/{workspace_id}/pause",
            body={"reason": reason} if reason is not None else {},
        )

    def resume_account(self, workspace_id: int) -> Dict[str, Any]:
        """Levanta la pausa de una de tus cuentas (scope ``partner:clients:pause``, solo Tech Partners)."""
        return self._client.request("DELETE", f"/partner/accounts/{workspace_id}/pause")

    def accounts_health(
        self,
        *,
        limit: Optional[int] = None,
        starting_after: Optional[str] = None,
    ) -> Dict[str, Any]:
        """La salud de las cuentas que puedes operar (scope ``partner:clients:read``,
        solo Tech Partners), hasta 50 por página. Una página puede salir corta con
        ``has_more`` verdadero: pasa ``next_cursor`` en ``starting_after`` hasta que sea falso.
        """
        return self._client.request(
            "GET",
            "/partner/accounts/health",
            query={"limit": limit, "starting_after": starting_after},
        )

    def health(self, workspace_id: int) -> Dict[str, Any]:
        """La salud de una cuenta: sus canales y si puede operar (scope ``channels:read``)."""
        return self._client.request("GET", f"/workspaces/{workspace_id}/health")

    def whatsapp_disconnect(
        self,
        workspace_id: int,
        *,
        waba_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Desconecta el WhatsApp de un comercio desde tu producto (scope
        ``channels:manage``, solo Tech Partners con key de partner).

        Hace lo mismo que el botón «Desconectar» del panel de Meteor. No borra la
        cuenta ni sus conversaciones y no toca el número en Meta: para volver a
        conectarlo, crea otra sesión con ``whatsapp_connect_session``. Con varias
        cuentas de WhatsApp conectadas, indica cuál en ``waba_id``. Si ya estaba
        desconectado responde ``disconnected: False`` sin error. Solo sobre cuentas
        atribuidas a ti: otra responde ``403``.
        """
        body: Dict[str, Any] = {}
        if waba_id is not None:
            body["waba_id"] = waba_id
        return self._client.request(
            "POST",
            f"/workspaces/{workspace_id}/whatsapp/disconnect",
            body=body,
        )

    def whatsapp_business_profile(self, workspace_id: int, line_id: str) -> Dict[str, Any]:
        """Lee el perfil de negocio de una línea de WhatsApp (scope
        ``channels:read``): foto, «about», descripción, dirección, correo, sitios
        web y sector, leídos de Meta en el momento. ``line_id`` es el de
        ``channel.line.connected`` o de ``channels/status``. Con la key de tu
        workspace, tus líneas (otro ``workspace_id`` responde
        ``403 workspace_mismatch``, desde la 3.72.0); con una key de partner con
        Tech activa, las de cuentas atribuidas a ti.
        """
        return self._client.request(
            "GET",
            f"/workspaces/{workspace_id}/whatsapp/lines/{quote(str(line_id), safe='')}/business-profile",
        )

    def update_whatsapp_business_profile(
        self,
        workspace_id: int,
        line_id: str,
        **fields: Any,
    ) -> Dict[str, Any]:
        """Cambia en Meta el perfil de negocio de una línea de WhatsApp (scope
        ``channels:manage``, con la key de tu workspace sobre tus líneas o con una
        de partner sobre cuentas atribuidas; una key de prueba no puede). Acepta ``about`` (1–139), ``description`` (≤512),
        ``address`` (≤256), ``email`` (≤128), ``websites`` (hasta 2),
        ``vertical`` y la foto en ``profile_picture_url`` (https) o
        ``profile_picture_data`` (base64). Solo viajan los que pasas; devuelve el
        perfil como quedó. El nombre visible no se cambia aquí: lo aprueba Meta.
        """
        return self._client.request(
            "PATCH",
            f"/workspaces/{workspace_id}/whatsapp/lines/{quote(str(line_id), safe='')}/business-profile",
            body=fields,
        )

    def inbox_session(
        self,
        workspace_id: int,
        *,
        parent_origin: str,
        line_id: Optional[str] = None,
        language: Optional[str] = None,
        theme: Optional[str] = None,
        brand_color: Optional[str] = None,
        hide: Optional[List[str]] = None,
        operator: Optional[Dict[str, str]] = None,
    ) -> Dict[str, Any]:
        """Crea una sesión para mostrar la bandeja de WhatsApp del comercio dentro
        de tu producto (scope ``inbox:embed``, solo Tech Partners con key de partner).

        Devuelve un ``inbox_url`` de un solo uso para el ``src`` de un iframe en
        ``parent_origin`` (origen https exacto, sin comodines). Solo sobre cuentas
        atribuidas a ti: otra responde ``403``.
        """
        body: Dict[str, Any] = {"parent_origin": parent_origin}
        if line_id is not None:
            body["line_id"] = line_id
        if language is not None:
            body["language"] = language
        if theme is not None:
            body["theme"] = theme
        if brand_color is not None:
            body["brand_color"] = brand_color
        if hide is not None:
            body["hide"] = hide
        if operator is not None:
            body["operator"] = operator
        return self._client.request(
            "POST",
            f"/workspaces/{workspace_id}/inbox-sessions",
            body=body,
        )

    def revoke_inbox_session(self, workspace_id: int, session_id: str) -> Dict[str, Any]:
        """Revoca una sesión de bandeja: la bandeja abierta deja de responder en segundos."""
        return self._client.request(
            "DELETE",
            f"/workspaces/{workspace_id}/inbox-sessions/{quote(session_id, safe='')}",
        )

    def recharge(
        self,
        workspace_id: int,
        *,
        amount_usd: float,
    ) -> Dict[str, Any]:
        """Carga energía a una cuenta que aprovisionaste. Mínimo USD 5.

        No acredita el saldo al instante: devuelve un ``checkout_url`` de Stripe
        y la energía entra cuando el pago se completa. Solo funciona sobre
        cuentas que creaste: otra responde ``403``.
        """
        return self._client.request(
            "POST",
            f"/workspaces/{workspace_id}/recharge",
            body={"amount_usd": amount_usd},
        )

    def upgrade(
        self,
        workspace_id: int,
        *,
        plan_slug: str,
        billing_cycle: str,
    ) -> Dict[str, Any]:
        """Pasa una cuenta que aprovisionaste a un plan comercial, cobrado a **tu**
        medio de pago (scope ``workspaces:provision``).

        En el modelo gestionado el comprador eres tú: el cliente no ve un cobro.
        Por eso el plan lleva tu descuento de partner —espejo exacto de la
        comisión que reemplaza— y la respuesta trae ``comisiona=False``.

        Requiere una tarjeta guardada: sin medio de pago la llamada falla.
        Guárdala antes con :meth:`setup_payment_method` y verifica con
        :meth:`payment_method`. ``plan_slug`` tiene que ser un plan comercial:
        ``tech_partner`` no vale, es el plan de origen. Una cuenta ya gestionada
        responde ``409``.

        ``billing_cycle``: ``"monthly"`` o ``"yearly"``.
        """
        return self._client.request(
            "POST",
            f"/workspaces/{workspace_id}/subscription",
            body={"plan_slug": plan_slug, "billing_cycle": billing_cycle},
        )

    def change_plan(self, workspace_id: int, *, plan_slug: str) -> Dict[str, Any]:
        """Cambia entre planes comerciales una cuenta cuya licencia ya pagas
        (``PUT /workspaces/{id}/subscription``, scope ``workspaces:provision``).

        Subir cobra ya la diferencia prorrateada (primero tu saldo, después tu
        tarjeta; sin tarjeta tu saldo tiene que cubrirla o responde ``402
        insufficient_balance``). Bajar rige desde la próxima renovación. Tu
        descuento de partner se queda como quedó al subir la cuenta. Se habilita
        por acuerdo: si el tuyo todavía no la tiene, ``403 plan_change_not_enabled``.
        """
        return self._client.request(
            "PUT",
            f"/workspaces/{workspace_id}/subscription",
            body={"plan_slug": plan_slug},
        )

    def partner_balance(self) -> Dict[str, Any]:
        """Tu saldo de partner: lo disponible, la deuda, tu tarjeta de respaldo y
        los últimos movimientos (``GET /partner/balance``, scope
        ``partner:billing:manage``). Solo lectura. Si tu acuerdo no tiene saldo,
        responde ``403``.
        """
        return self._client.request("GET", "/partner/balance")

    def handover(self, workspace_id: int) -> Dict[str, Any]:
        """Suelta una cuenta que gestionas: deja de pagarla tu tarjeta y pasa a
        pagarla el cliente con la suya (scope ``workspaces:provision``, el mismo
        que la puso bajo tu ala).

        **Son dos llaves y ninguna sola alcanza**: el traspaso exige que el
        cliente ya tenga tarjeta propia guardada, y esa la guarda él. Si no la
        tiene, la llamada responde ``409`` y no cancela nada — no puedes dejarlo
        sin servicio.

        La energía cargada no se devuelve ni se congela: es servicio ya entregado
        y se queda con el cliente (``balance_usd`` en la respuesta). Cerrar la
        gestión es también lo que reenciende tu comisión (``comisiona=True``).
        """
        return self._client.request("POST", f"/workspaces/{workspace_id}/handover")

    def create_entry_link(
        self,
        workspace_id: int,
        *,
        redirect_path: Optional[str] = None,
        partner_user_ref: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Enlace de entrada de un solo uso para el **dueño** de una cuenta que
        aprovisionaste (scope ``workspaces:signin``): entra a Met sin
        contraseña desde tu plataforma.

        Vence a los 5 minutos: pídelo cuando la persona toque el botón y ábrelo
        enseguida en su navegador. No lo guardes ni lo reenvíes.
        ``partner_user_ref`` solo queda en la auditoría; la sesión siempre es
        del dueño. Devuelve ``{"url", "expires_at"}``.
        """
        body: Dict[str, Any] = {}
        if redirect_path is not None:
            body["redirect_path"] = redirect_path
        if partner_user_ref is not None:
            body["partner_user_ref"] = partner_user_ref
        return self._client.request("POST", f"/workspaces/{workspace_id}/entry-links", body=body)

    def request_closure(
        self, workspace_id: int, *, authorization_ref: Optional[str] = None
    ) -> Dict[str, Any]:
        """Pide la baja de una cuenta atribuida a ti (scope ``workspaces:close``).

        Llamarlo es garantizar que tienes la autorización del usuario. La cuenta
        deja de operar y se puede revertir durante 30 días; el borrado solo ocurre
        con la aprobación de una persona de Meteor.
        """
        body: Dict[str, Any] = {"authorization_confirmed": True}
        if authorization_ref is not None:
            body["authorization_ref"] = authorization_ref
        return self._client.request("POST", f"/workspaces/{workspace_id}/closure", body=body)

    def get_closure(self, workspace_id: int) -> Dict[str, Any]:
        """En qué va la baja de una cuenta atribuida a ti."""
        return self._client.request("GET", f"/workspaces/{workspace_id}/closure")

    def revert_closure(self, workspace_id: int) -> Dict[str, Any]:
        """Revierte la baja dentro de los 30 días."""
        return self._client.request("POST", f"/workspaces/{workspace_id}/closure/revert")

    def addons(self, workspace_id: int) -> Dict[str, Any]:
        """Los complementos que tu acuerdo te deja activar en una cuenta que
        aprovisionaste, con su precio por unidad al mes y las unidades de hoy
        (scope ``workspaces:provision``). Para un Tech Partner, aquí están las
        líneas de WhatsApp de la cuenta (``wa_line_extra_tech``).
        """
        return self._client.request("GET", f"/workspaces/{workspace_id}/addons")

    def set_addon(self, workspace_id: int, slug: str, *, quantity: int) -> Dict[str, Any]:
        """Fija la cantidad TOTAL de un complemento en una cuenta que aprovisionaste,
        cobrada a ti (scope ``workspaces:provision``). Subir se cobra ya (primero
        tu saldo, después tu tarjeta); bajar aplica al cerrar el período pagado;
        ``0`` lo da de baja. Sin saldo ni tarjeta responde ``402 insufficient_balance``.
        """
        return self._client.request(
            "POST",
            f"/workspaces/{workspace_id}/addons/{slug}",
            body={"quantity": quantity},
        )

    def payment_method(self) -> Dict[str, Any]:
        """El medio de pago con el que pagas las cuentas que gestionas
        (scope **``partner:billing:manage``**, no ``workspaces:provision``).

        Van bajo scopes distintos a propósito: entregarle una key a un integrador
        para que te cree cuentas no es autorizarlo, con el mismo gesto, a cambiar
        la tarjeta con la que pagas todo.

        Se lee en vivo de Stripe, así que refleja al instante un cambio hecho
        desde el portal. ``configurado=False`` = todavía no hay ninguna.

        Cuelga de ``met.workspaces`` y no de ``met.partner`` porque la sirve
        **este** backend (el de meteorus, donde vive toda la escritura de
        Stripe); ``met.partner.*`` enruta a otro host.
        """
        return self._client.request("GET", "/partner/payment-method")

    def setup_payment_method(self, *, success_url: str, cancel_url: str) -> Dict[str, Any]:
        """Abre un Checkout de Stripe en modo ``setup`` para guardar tu tarjeta
        (scope ``partner:billing:manage``). No cobra: solo deja el medio de pago
        en archivo, y ningún dato de tarjeta pasa por Meteor ni por el SDK.

        La sesión es efímera: si vence, pide otra. No la caches ni la reintentes
        con una clave de idempotencia propia — te devolvería un enlace ya muerto.
        """
        return self._client.request(
            "POST",
            "/partner/payment-method/setup",
            body={"success_url": success_url, "cancel_url": cancel_url},
        )


class AgentsResource:
    """``met.agents`` — gestión curada de Mets."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(self, *, external_key: Optional[str] = None, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        """Los Mets del workspace. Con ``external_key``, solo el que tiene esa llave."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/agents", query={"external_key": external_key})

    def retrieve(self, agent_id: int) -> Dict[str, Any]:
        return self._client.request("GET", f"/agents/{agent_id}")

    def create(
        self,
        *,
        name: str,
        title: Optional[str] = None,
        mission: Optional[str] = None,
        instructions: Optional[str] = None,
        model: Optional[str] = None,
        external_key: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Crea un Met. `model` acepta un tier (`agil`/`brillante`/`genio`) o un model id.
        `external_key` es una llave única en el workspace para reconocerlo desde tu código."""
        ws = self._client.resolve_workspace(workspace_id)
        body: Dict[str, Any] = {"name": name, "title": title, "mission": mission, "instructions": instructions, "model": model}
        if external_key is not None:
            body["external_key"] = external_key
        return self._client.request("POST", f"/workspaces/{ws}/agents", body=body)

    def update(self, agent_id: int, **fields: Any) -> Dict[str, Any]:
        return self._client.request("PATCH", f"/agents/{agent_id}", body=fields)

    def link_skill(self, agent_id: int, skill_id: int) -> Any:
        return self._client.request(
            "POST", f"/agents/{agent_id}/skills/{skill_id}", no_idempotency=True, retry_safe=True
        )

    def unlink_skill(self, agent_id: int, skill_id: int) -> Any:
        return self._client.request("DELETE", f"/agents/{agent_id}/skills/{skill_id}")

    def tools(self, agent_id: int, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        """Herramientas disponibles para un Met (con origen y si están deshabilitadas).
        Usalo para descubrir qué nombres pasar a ``set_disabled_tools``."""
        ws = self._client.resolve_workspace(workspace_id)
        res = self._client.request("GET", f"/workspaces/{ws}/agents/{agent_id}/tools")
        return (res or {}).get("tools", []) if isinstance(res, dict) else []

    def list_skills(self, agent_id: int) -> Any:
        """Skills vinculadas a un Met (ruta plana)."""
        return self._client.request("GET", f"/agents/{agent_id}/skills")

    def mcps(self, agent_id: int, *, workspace_id: Optional[int] = None) -> Any:
        """MCPs activos para un Met."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/agents/{agent_id}/mcps")

    def set_disabled_tools(self, agent_id: int, disabled_tools: List[str], *, workspace_id: Optional[int] = None) -> Any:
        """Fija la lista completa de tools deshabilitadas del Met (endpoint dedicado)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "PUT", f"/workspaces/{ws}/agents/{agent_id}/disabled-tools", body={"disabled_tools": disabled_tools}
        )

    def handoff_rules(self, agent_id: int, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Reglas de traspaso del Met: las que cita en ``crm_transfer_to_human``. Sin una regla
        que lo autorice, Meteor rechaza el traspaso y el Met sigue atendiendo."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/agents/{agent_id}/handoff-rules")

    def set_handoff_rules(
        self, agent_id: int, rules: List[Dict[str, Any]], *, workspace_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """Reemplaza la lista completa de reglas de traspaso (``code``, ``evidence``,
        ``description``, ``keywords``); el resto del contrato de calidad no cambia."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "PUT", f"/workspaces/{ws}/agents/{agent_id}/handoff-rules", body={"rules": rules}
        )

    def list_prompt_versions(
        self, agent_id: int, *, limit: Optional[int] = None, workspace_id: Optional[int] = None
    ) -> List[Dict[str, Any]]:
        """Historial del prompt de un Met: cada cambio de ``instructions`` guarda la
        versión que se reemplaza. De la más nueva a la más vieja, con un adelanto de
        160 caracteres (``limit`` 50 por defecto, máximo 200)."""
        ws = self._client.resolve_workspace(workspace_id)
        res = self._client.request(
            "GET", f"/workspaces/{ws}/agents/{agent_id}/prompt-versions", query={"limit": limit}
        )
        return (res or {}).get("data", []) if isinstance(res, dict) else []

    def retrieve_prompt_version(
        self, agent_id: int, version_id: int, *, workspace_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """Una versión del historial del prompt, con el texto completo (``content``)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/agents/{agent_id}/prompt-versions/{version_id}")

    def restore_prompt_version(
        self, agent_id: int, version_id: int, *, workspace_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """Vuelve a poner el prompt de esa versión como el actual. El que estaba queda
        guardado como versión nueva (``source: restore``): restaurar no pierde nada."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST", f"/workspaces/{ws}/agents/{agent_id}/prompt-versions/{version_id}/restore"
        )

    def list_config_versions(
        self, agent_id: int, *, limit: Optional[int] = None, workspace_id: Optional[int] = None
    ) -> List[Dict[str, Any]]:
        """Historial de la configuración de un Met: cada cambio de herramientas apagadas,
        reglas, nivel, habilidades, Funciones o prompt deja una versión con el estado
        completo, quién y por dónde. De la más nueva a la más vieja (``limit`` 50 por
        defecto, máximo 200)."""
        ws = self._client.resolve_workspace(workspace_id)
        res = self._client.request(
            "GET", f"/workspaces/{ws}/agents/{agent_id}/config-versions", query={"limit": limit}
        )
        return (res or {}).get("data", []) if isinstance(res, dict) else []

    def retrieve_config_version(
        self, agent_id: int, version_id: int, *, workspace_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """Una versión de la configuración: nivel, herramientas apagadas, reglas,
        habilidades, Funciones y su prompt."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/agents/{agent_id}/config-versions/{version_id}")

    def restore_config_version(
        self,
        agent_id: int,
        version_id: int,
        *,
        include_prompt: Optional[bool] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Deja el Met con exactamente la configuración de esa versión; con
        ``include_prompt=True`` vuelve también a su prompt. No borra nada: queda una
        versión nueva (``source: restore``). Además de ``agents:write``, la llave necesita
        ``skills:manage`` si cambian habilidades o herramientas apagadas, y
        ``functions:write`` si cambian Funciones."""
        ws = self._client.resolve_workspace(workspace_id)
        body: Dict[str, Any] = {} if include_prompt is None else {"include_prompt": include_prompt}
        return self._client.request(
            "POST", f"/workspaces/{ws}/agents/{agent_id}/config-versions/{version_id}/restore", body=body
        )


# Claves sueltas que la API espera dentro de ``data``, con su ``$`` de sistema.
_CAMPOS_DE_SISTEMA = {
    "name": "$name",
    "first_name": "$first_name",
    "last_name": "$last_name",
    "email": "$email",
    "phone": "$phone",
}


def _cuerpo_de_update(params: Dict[str, Any]) -> Dict[str, Any]:
    """``PATCH /contacts/{id}`` solo acepta ``{"data": ...}``: con ``first_name``
    suelto respondía «first_name no es un campo válido». Pasa lo suelto a ``data``.
    Un ``None`` explícito se manda como ``null`` y limpia el campo, igual que en el
    SDK de TypeScript."""
    data = dict(params.pop("data", None) or {})
    sueltos = {_CAMPOS_DE_SISTEMA.get(k, k): v for k, v in params.items()}
    return {"data": {**sueltos, **data}}


class ContactsResource:
    """``met.contacts`` — CRM del workspace de la key. Rutas planas (``/contacts/...``)."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(self, **params: Any) -> Dict[str, Any]:
        return self._client.request("GET", "/contacts", query=params)

    def iterate(self, *, limit: Optional[int] = None) -> Iterator[Dict[str, Any]]:
        return self._client.paginate("/contacts", query={"limit": limit})

    def retrieve(self, contact_id: int) -> Dict[str, Any]:
        return self._client.request("GET", f"/contacts/{contact_id}")

    def create(self, **params: Any) -> Dict[str, Any]:
        """Crea un contacto (requiere ``phone`` o ``email``).

        Si ya existe uno con esa identidad en el canal lo devuelve sin cambiarlo,
        con ``created: False`` y ``matched_by``. Si esa identidad es de otra
        persona (otro teléfono) responde 409 ``contact_identity_conflict``.
        """
        return self._client.request("POST", "/contacts", body=params)

    def update(self, contact_id: int, **params: Any) -> Dict[str, Any]:
        """Actualiza campos del contacto.

        La forma de la API es ``data={"$first_name": "Ana"}``. Por compatibilidad,
        ``name``, ``first_name``, ``last_name``, ``email`` y ``phone`` sueltos se
        pasan a ``data`` con su ``$``, y cualquier otra clave va a ``data`` tal cual.
        Si la misma clave viene en los dos lados, gana la de ``data``.
        """
        return self._client.request("PATCH", f"/contacts/{contact_id}", body=_cuerpo_de_update(params))

    def delete(self, contact_id: int) -> Any:
        return self._client.request("DELETE", f"/contacts/{contact_id}")

    def messages(
        self, contact_id: int, *, limit: Optional[int] = None, before: Optional[int] = None,
        line_id: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """Historial de mensajes de un contacto, del más viejo al más nuevo.

        Devuelve una LISTA, no un objeto paginado: este endpoint no trae ``has_more``.
        Para retroceder en el hilo, pasa ``before`` con el id del mensaje más viejo
        que ya tienes; requiere ``limit``.
        """
        return self._client.request(
            "GET", f"/contacts/{contact_id}/messages",
            query={"limit": limit, "before": before, "line_id": line_id}
        )

    def lines(self, contact_id: int) -> List[Dict[str, Any]]:
        """Líneas con mensajes de este contacto, ordenadas por actividad reciente."""
        return self._client.request("GET", f"/contacts/{contact_id}/lines")

    def send_message(
        self, contact_id: int, content: str, *, attachments: Optional[list] = None,
        line_id: Optional[str] = None
    ) -> Dict[str, Any]:
        return self._client.request(
            "POST", f"/contacts/{contact_id}/messages",
            body={"content": content, "attachments": attachments, "line_id": line_id}
        )

    def send_template(self, contact_id: int, body: Dict[str, Any]) -> Any:
        return self._client.request("POST", f"/contacts/{contact_id}/messages/template", body=body)

    def mark_read(self, contact_id: int) -> Any:
        return self._client.request("POST", f"/contacts/{contact_id}/mark-read", no_idempotency=True, retry_safe=True)

    def notes(self, contact_id: int) -> List[Dict[str, Any]]:
        return self._client.request("GET", f"/contacts/{contact_id}/notes")

    def iterate_notes(self, contact_id: int, *, limit: Optional[int] = None) -> Iterator[Dict[str, Any]]:
        """Itera TODAS las notas del contacto, de la más reciente a la más vieja (auto-paginado)."""
        return self._client.paginate_list(f"/contacts/{contact_id}/notes", query={"limit": limit})

    def create_note(self, contact_id: int, content: str) -> Dict[str, Any]:
        return self._client.request("POST", f"/contacts/{contact_id}/notes", body={"content": content})

    def tags(self, contact_id: int) -> List[str]:
        return self._client.request("GET", f"/contacts/{contact_id}/tags")

    def add_tag(self, contact_id: int, tag: str) -> Any:
        return self._client.request("POST", f"/contacts/{contact_id}/tags", body={"tag": tag})

    def remove_tag(self, contact_id: int, tag: str) -> Any:
        return self._client.request("DELETE", f"/contacts/{contact_id}/tags/{quote(tag, safe='')}")

    # ── Operaciones masivas ──

    def counts(self) -> Dict[str, Any]:
        """Conteos del CRM (totales por estado/etapa) sin traer los contactos."""
        return self._client.request("GET", "/contacts/counts")

    def tags_distinct(self) -> List[str]:
        """Todos los valores de tag distintos usados en el workspace."""
        return self._client.request("GET", "/contacts/tags/distinct")

    def import_contacts(self, body: Dict[str, Any]) -> Any:
        """Importa contactos en lote (POST /contacts/import; cuerpo ImportContactsDto)."""
        return self._client.request("POST", "/contacts/import", body=body)

    def report_import_rejections(self, body: Dict[str, Any]) -> Any:
        """Reporta entradas retenidas; no importa fichas ni envía mensajes."""
        return self._client.request("POST", "/contacts/import-rejections", body=body)

    def create_web_lead(
        self,
        *,
        name: str,
        phone: str,
        email: Optional[str] = None,
        tags: Optional[List[str]] = None,
        summary: Optional[str] = None,
        lead_source: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Crea o completa un lead de formulario web directamente en el CRM.

        Deduplica **por teléfono**: si el contacto ya existe lo completa
        conservando lo que tenía y devuelve ``created=False``.

        .. warning::
           Mandá ``tags``, ``summary`` y ``lead_source`` si el lead no es del
           sitio de Meteor. Sus defaults son los del formulario de demostración
           de Meteor (``['s.a.p', 'website-demo']`` y «Solicitud de demostración
           recibida desde meteor.com.co/demo.»), así que omitirlos deja tus
           contactos con etiquetas y un resumen que no son tuyos.
        """
        body: Dict[str, Any] = {"name": name, "phone": phone, "email": email}
        # Los tres opcionales se omiten del cuerpo cuando no vienen. Hoy mandarlos
        # en `null` daría igual —el service resuelve con `??`, que trata `null`
        # como ausente—, pero eso es un detalle de implementación del servidor y
        # no algo que el SDK deba dar por sentado.
        if tags is not None:
            body["tags"] = tags
        if summary is not None:
            body["summary"] = summary
        if lead_source is not None:
            body["lead_source"] = lead_source
        return self._client.request("POST", "/contacts/web-leads", body=body)

    def bulk_delete(self, body: Dict[str, Any]) -> Any:
        """Borra contactos en lote (DELETE /contacts/bulk con cuerpo)."""
        return self._client.request("DELETE", "/contacts/bulk", body=body)

    def bulk_add_tags(self, body: Dict[str, Any]) -> Any:
        """Agrega UNA etiqueta a un lote: ``{"contact_ids": [...], "tag": "..."}`` (hasta 500 contactos)."""
        return self._client.request("POST", "/contacts/bulk/tags", body=body)

    def bulk_remove_tags(self, body: Dict[str, Any]) -> Any:
        """Quita UNA etiqueta de un lote (``DELETE /contacts/bulk/tags``, mismo cuerpo que ``bulk_add_tags``)."""
        return self._client.request("DELETE", "/contacts/bulk/tags", body=body)

    # ── IA sobre el contacto (debita energía) ──

    def enrich(self, contact_id: int) -> Any:
        """Enriquece el contacto con datos inferidos por IA."""
        return self._client.request("POST", f"/contacts/{contact_id}/enrich")

    def extract(self, contact_id: int) -> Any:
        """Extrae campos estructurados de la conversación vía IA."""
        return self._client.request("POST", f"/contacts/{contact_id}/extract")

    def duplicates(self, contact_id: int) -> Any:
        """Posibles duplicados del contacto (por teléfono/email/nombre)."""
        return self._client.request("GET", f"/contacts/{contact_id}/duplicates")

    def iterate_duplicates(self, contact_id: int, *, limit: Optional[int] = None) -> Iterator[Dict[str, Any]]:
        """Itera TODOS los posibles duplicados, por id (auto-paginado). ``duplicates()``
        trae hasta 50 por criterio; esto no tiene ese tope."""
        return self._client.paginate_list(f"/contacts/{contact_id}/duplicates", query={"limit": limit})

    def linked_items(self, contact_id: int) -> Any:
        """Items de colección vinculados al contacto."""
        return self._client.request("GET", f"/contacts/{contact_id}/linked-items")

    def timeline(self, contact_id: int, *, limit: Optional[int] = None, before: Optional[str] = None) -> Dict[str, Any]:
        """Historia del contacto: cambios de campo, eventos, notas y tareas."""
        return self._client.request(
            "GET", f"/contacts/{contact_id}/timeline", query={"limit": limit, "before": before}
        )

    def pipeline_summary(
        self, *, stage_field: Optional[str] = None, amount_field: Optional[str] = None
    ) -> Dict[str, Any]:
        """Totales del embudo por etapa (conteo + suma de montos)."""
        return self._client.request(
            "GET", "/contacts/pipeline-summary", query={"stage_field": stage_field, "amount_field": amount_field}
        )

    def search_messages(self, contact_id: int, query: str, *, limit: Optional[int] = None) -> List[Dict[str, Any]]:
        """Busca en los mensajes de un contacto por texto."""
        return self._client.request(
            "GET", f"/contacts/{contact_id}/messages/search", query={"q": query, "limit": limit}
        )

    def iterate_search_messages(
        self, contact_id: int, query: str, *, limit: Optional[int] = None
    ) -> Iterator[Dict[str, Any]]:
        """Itera TODAS las coincidencias de la búsqueda, de la más vieja a la más nueva (auto-paginado)."""
        return self._client.paginate_list(
            f"/contacts/{contact_id}/messages/search", query={"q": query, "limit": limit}
        )

    def followups(
        self,
        contact_id: int,
        *,
        status: Optional[str] = None,
        limit: Optional[int] = None,
        starting_after: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Seguimientos automáticos del contacto: lo que Met le va a escribir si no
        responde, y cuándo (scope ``conversations:read``).

        Sin ``status`` trae los pendientes; ``status="all"`` (o ``sent``,
        ``cancelled``, ``failed``) trae el historial. Devuelve
        ``{data, has_more, next_cursor}``: sigue con ``starting_after``.
        """
        return self._client.request(
            "GET",
            f"/contacts/{contact_id}/followups",
            query={"status": status, "limit": limit, "starting_after": starting_after},
        )

    def cancel_followup(self, contact_id: int, followup_id: str) -> Dict[str, Any]:
        """Cancela un seguimiento pendiente del contacto (scope ``conversations:write``).

        Cancela solo ese paso; los demás de la secuencia siguen pendientes. Devuelve
        el seguimiento con ``status`` ``cancelled``. Si ya no estaba pendiente, el
        API responde 409 ``followup_not_pending``.
        """
        return self._client.request("DELETE", f"/contacts/{contact_id}/followups/{quote(str(followup_id), safe='')}")

    def tool_calls(self, contact_id: int, *, limit: Optional[int] = None) -> Any:
        """Tool-calls (llamadas a herramientas del Met) registradas para el contacto."""
        return self._client.request("GET", f"/contacts/{contact_id}/tool-calls", query={"limit": limit})

    def set_autopilot(self, contact_id: int, enabled: Optional[bool] = None) -> Any:
        """Prende/apaga el autopiloto del contacto (sin ``enabled`` alterna)."""
        body: Dict[str, Any] = {} if enabled is None else {"enabled": enabled}
        return self._client.request("POST", f"/contacts/{contact_id}/autopilot", body=body, no_idempotency=True)

    def pause_autopilot(self, contact_id: int, minutes: int) -> Any:
        """Pausa el autopiloto por ``minutes`` (0 = reanuda ya; máx 525600)."""
        return self._client.request(
            "POST", f"/contacts/{contact_id}/autopilot/pause", body={"minutes": minutes}, no_idempotency=True,
            retry_safe=True,
        )

    def budget(self, contact_id: int) -> Any:
        """Estado del tope de gasto de esta conversación.

        Devuelve si está encendido, el monto, lo gastado, cuántas respuestas lo
        componen, desde cuándo se cuenta y ``stopped``: si el Met **ya dejó de
        responder**. ``stopped`` es la misma decisión que toma la compuerta
        antes de cada turno, no una comparación aparte.

        Con el tope apagado en el workspace, ``enabled`` viene en ``False`` y
        ``spent_usd`` en ``0`` — no se consulta el gasto.
        """
        return self._client.request("GET", f"/contacts/{contact_id}/budget")

    def reset_budget(self, contact_id: int) -> Any:
        """Vuelve el contador a cero y deja que el Met retome la conversación.

        Es la única salida cuando el tope ya lo detuvo: la compuerta no se
        destraba sola dentro de las 24 horas de silencio. Devuelve ``reset_at``,
        el corte contra el que se cuenta de acá en adelante.
        """
        return self._client.request("POST", f"/contacts/{contact_id}/budget/reset", no_idempotency=True)

    def delete_all(self) -> Any:
        """⚠️ Borra TODOS los contactos del workspace (irreversible). Para un subconjunto, ``bulk_delete``.

        Deprecado: deja de responder el 2027-04-08. Usa ``bulk_delete`` con la lista de ids.
        """
        return self._client.request("DELETE", "/contacts")


class _TaskCommentsResource:
    """``met.tasks.comments`` — comentarios de una tarea."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(self, task_id: str) -> Any:
        return self._client.request("GET", f"/tasks/{task_id}/comments")

    def iterate(self, task_id: str, *, limit: Optional[int] = None) -> Iterator[Dict[str, Any]]:
        """Itera TODOS los comentarios de la tarea, del más antiguo al más nuevo (auto-paginado)."""
        return self._client.paginate_list(f"/tasks/{task_id}/comments", query={"limit": limit})

    def create(self, task_id: str, body: Dict[str, Any]) -> Any:
        return self._client.request("POST", f"/tasks/{task_id}/comments", body=body)

    def delete(self, task_id: str, comment_id: str) -> Any:
        return self._client.request("DELETE", f"/tasks/{task_id}/comments/{comment_id}")

    def upload(self, task_id: str, content: Any, *, filename: str, content_type: Optional[str] = None) -> Any:
        return self._client.request_multipart(
            "POST", f"/tasks/{task_id}/comments/upload",
            field_name="file", filename=filename, content=content, content_type=content_type,
        )


class _TaskStepsResource:
    """``met.tasks.steps`` — pasos de una tarea."""

    def __init__(self, client: MetClient):
        self._client = client

    def create(self, task_id: str, body: Dict[str, Any]) -> Any:
        return self._client.request("POST", f"/tasks/{task_id}/steps", body=body)

    def update(self, task_id: str, step_id: str, body: Dict[str, Any]) -> Any:
        return self._client.request("PUT", f"/tasks/{task_id}/steps/{step_id}", body=body)

    def delete(self, task_id: str, step_id: str) -> Any:
        return self._client.request("DELETE", f"/tasks/{task_id}/steps/{step_id}")

    def reorder(self, task_id: str, order: List[str]) -> Any:
        return self._client.request("POST", f"/tasks/{task_id}/steps/reorder", body={"order": order})

    def update_result(self, task_id: str, step_id: str, body: Dict[str, Any]) -> Any:
        return self._client.request("PUT", f"/tasks/{task_id}/steps/{step_id}/result", body=body)


class _TaskViewsResource:
    """``met.tasks.views`` — vistas guardadas de tareas (a nivel workspace)."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(self, *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/task-views")

    def create(self, body: Dict[str, Any], *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/task-views", body=body)

    def update(self, view_id: str, body: Dict[str, Any]) -> Any:
        return self._client.request("PATCH", f"/task-views/{view_id}", body=body)

    def delete(self, view_id: str) -> Any:
        return self._client.request("DELETE", f"/task-views/{view_id}")

    def reorder(self, order: List[str], *, workspace_id: Optional[int] = None) -> Any:
        """Deprecado: deja de responder el 2027-04-08. Sin reemplazo: es el orden del menú del panel, no un dato del workspace."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("PATCH", f"/workspaces/{ws}/task-views/reorder", body={"order": order})


class TasksResource:
    """``met.tasks`` — checklists que reparten trabajo entre personas.

    Sub-recursos: ``comments``/``steps``/``views``.

    RETIRADO en 2026-09 (P-0122): ``execute()``, el historial de ejecuciones,
    las aprobaciones de paso y ``triggers``. Sus endpoints ya no existen en la
    API; lo que corre solo se arma en Flujos.
    """

    def __init__(self, client: MetClient):
        self._client = client
        self.comments = _TaskCommentsResource(client)
        self.steps = _TaskStepsResource(client)
        self.views = _TaskViewsResource(client)

    def list(self, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/tasks")

    def iterate(
        self, *, contact_id: Optional[int] = None, limit: Optional[int] = None,
        workspace_id: Optional[int] = None,
    ) -> Iterator[Dict[str, Any]]:
        """Itera TODAS las tareas del workspace (auto-paginado). ``list()`` se corta en
        100; esto sigue hasta la última. ``contact_id`` filtra las de un contacto."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.paginate_list(
            f"/workspaces/{ws}/tasks", query={"contact_id": contact_id, "limit": limit}
        )

    def create(self, *, workspace_id: Optional[int] = None, **body: Any) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/tasks", body=body)

    def retrieve(self, task_id: str) -> Dict[str, Any]:
        return self._client.request("GET", f"/tasks/{task_id}")

    def update(self, task_id: str, **body: Any) -> Dict[str, Any]:
        return self._client.request("PUT", f"/tasks/{task_id}", body=body)

    def set_status(self, task_id: str, status: str) -> Dict[str, Any]:
        return self._client.request("PUT", f"/tasks/{task_id}/status", body={"status": status})

    def delete(self, task_id: str) -> Any:
        return self._client.request("DELETE", f"/tasks/{task_id}")

    def activity(self, task_id: str) -> List[Dict[str, Any]]:
        """Registro de actividad de la tarea (eventos, cambios, aprobaciones)."""
        return self._client.request("GET", f"/tasks/{task_id}/activity")

    def iterate_activity(self, task_id: str, *, limit: Optional[int] = None) -> Iterator[Dict[str, Any]]:
        """Itera TODO el registro de actividad de la tarea, del más nuevo al más viejo (auto-paginado)."""
        return self._client.paginate_list(f"/tasks/{task_id}/activity", query={"limit": limit})

    def linked_items(self, task_id: str) -> List[Dict[str, Any]]:
        """Items de colección vinculados a la tarea."""
        return self._client.request("GET", f"/tasks/{task_id}/linked-items")

    def iterate_linked_items(self, task_id: str, *, limit: Optional[int] = None) -> Iterator[Dict[str, Any]]:
        """Itera TODOS los items vinculados a la tarea (auto-paginado)."""
        return self._client.paginate_list(f"/tasks/{task_id}/linked-items", query={"limit": limit})

    def workspace_activity(self, *, limit: Optional[int] = None, workspace_id: Optional[int] = None) -> Any:
        """Actividad de tareas a nivel workspace (todos los tasks)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/tasks-activity", query={"limit": limit})

    def iterate_workspace_activity(
        self, *, limit: Optional[int] = None, workspace_id: Optional[int] = None
    ) -> Iterator[Dict[str, Any]]:
        """Itera TODA la actividad de tareas del workspace, de la más nueva a la más vieja (auto-paginado)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.paginate_list(f"/workspaces/{ws}/tasks-activity", query={"limit": limit})


class CollectionsResource:
    """``met.collections`` — colecciones de datos estructurados."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(self, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/collections")

    def retrieve(self, collection_id: int) -> Dict[str, Any]:
        return self._client.request("GET", f"/collections/{collection_id}")

    def create(self, **params: Any) -> Dict[str, Any]:
        return self._client.request("POST", "/collections", body=params)

    def update(self, collection_id: int, **body: Any) -> Dict[str, Any]:
        return self._client.request("PUT", f"/collections/{collection_id}", body=body)

    def delete(self, collection_id: int) -> Any:
        return self._client.request("DELETE", f"/collections/{collection_id}")

    def pin(self, collection_id: int, pinned: bool) -> Any:
        """Ancla o desancla la colección del menú lateral.

        Deprecado: deja de responder el 2027-04-08. Sin reemplazo: es el orden del menú del panel, no un dato del workspace.
        """
        return self._client.request("PUT", f"/collections/{collection_id}/pin", body={"pinned": pinned})

    # ── Campos (columnas) ──

    def add_field(self, collection_id: int, body: Dict[str, Any]) -> Any:
        return self._client.request("POST", f"/collections/{collection_id}/fields", body=body)

    def update_field(self, field_id: int, body: Dict[str, Any]) -> Any:
        return self._client.request("PATCH", f"/fields/{field_id}", body=body)

    def remove_field(self, field_id: int) -> Any:
        return self._client.request("DELETE", f"/fields/{field_id}")

    # ── Vistas guardadas ──

    def list_views(self, collection_id: int) -> Any:
        return self._client.request("GET", f"/collections/{collection_id}/views")

    def create_view(self, collection_id: int, body: Dict[str, Any]) -> Any:
        return self._client.request("POST", f"/collections/{collection_id}/views", body=body)

    def update_view(self, view_id: int, body: Dict[str, Any]) -> Any:
        return self._client.request("PATCH", f"/collection-views/{view_id}", body=body)

    def remove_view(self, view_id: int) -> Any:
        return self._client.request("DELETE", f"/collection-views/{view_id}")

    def reorder_views(self, collection_id: int, order: List[int]) -> Any:
        """Deprecado: deja de responder el 2027-04-08. Sin reemplazo: es el orden del menú del panel, no un dato del workspace."""
        return self._client.request("PATCH", f"/collections/{collection_id}/views/reorder", body={"order": order})


class _ItemCommentsResource:
    """``met.items.comments`` — comentarios de un item."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(self, item_id: int) -> Any:
        return self._client.request("GET", f"/items/{item_id}/comments")

    def iterate(
        self, item_id: int, *, field: Optional[str] = None, limit: Optional[int] = None
    ) -> Iterator[Dict[str, Any]]:
        """Itera TODOS los comentarios del item, del más antiguo al más nuevo (auto-paginado).
        Con ``field`` recorre el hilo de esa celda."""
        return self._client.paginate_list(f"/items/{item_id}/comments", query={"field": field, "limit": limit})

    def create(self, item_id: int, body: Dict[str, Any]) -> Any:
        return self._client.request("POST", f"/items/{item_id}/comments", body=body)

    def delete(self, item_id: int, comment_id: int) -> Any:
        return self._client.request("DELETE", f"/items/{item_id}/comments/{comment_id}")

    def upload(self, item_id: int, content: Any, *, filename: str, content_type: Optional[str] = None) -> Any:
        return self._client.request_multipart(
            "POST", f"/items/{item_id}/comments/upload",
            field_name="file", filename=filename, content=content, content_type=content_type,
        )


class _ItemContentResource:
    """``met.items.content`` — bloques de contenido (documento) de un item."""

    def __init__(self, client: MetClient):
        self._client = client

    def get(self, item_id: int) -> Any:
        return self._client.request("GET", f"/items/{item_id}/content")

    def replace(self, item_id: int, body: Dict[str, Any]) -> Any:
        return self._client.request("PUT", f"/items/{item_id}/content", body=body)

    def add_block(self, item_id: int, body: Dict[str, Any]) -> Any:
        return self._client.request("POST", f"/items/{item_id}/content/blocks", body=body)

    def update_block(self, item_id: int, block_id: str, body: Dict[str, Any]) -> Any:
        return self._client.request("PATCH", f"/items/{item_id}/content/blocks/{block_id}", body=body)

    def remove_block(self, item_id: int, block_id: str) -> Any:
        return self._client.request("DELETE", f"/items/{item_id}/content/blocks/{block_id}")

    def reorder(self, item_id: int, order: List[str]) -> Any:
        return self._client.request("POST", f"/items/{item_id}/content/reorder", body={"order": order})

    def upload_image(self, item_id: int, content: Any, *, filename: str, content_type: Optional[str] = None) -> Any:
        return self._client.request_multipart(
            "POST", f"/items/{item_id}/content/upload-image",
            field_name="file", filename=filename, content=content, content_type=content_type,
        )


class _ItemLinksResource:
    """``met.items.links`` — vínculos entre items."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(self, item_id: int) -> Any:
        return self._client.request("GET", f"/items/{item_id}/links")

    def iterate(self, item_id: int, *, limit: Optional[int] = None) -> Iterator[Dict[str, Any]]:
        """Itera TODOS los vínculos del item, en los dos sentidos (auto-paginado)."""
        return self._client.paginate_list(f"/items/{item_id}/links", query={"limit": limit})

    def create(self, item_id: int, body: Dict[str, Any]) -> Any:
        return self._client.request("POST", f"/items/{item_id}/links", body=body)

    def delete(self, link_id: int) -> Any:
        return self._client.request("DELETE", f"/item-links/{link_id}")


class ItemsResource:
    """``met.items`` — registros de una colección. Sub-recursos: ``comments``/``content``/``links``."""

    def __init__(self, client: MetClient):
        self._client = client
        self.comments = _ItemCommentsResource(client)
        self.content = _ItemContentResource(client)
        self.links = _ItemLinksResource(client)

    def list(
        self, collection_id: int, *, limit: Optional[int] = None, starting_after: Optional[str] = None
    ) -> Dict[str, Any]:
        return self._client.request(
            "GET", f"/collections/{collection_id}/items", query={"limit": limit, "starting_after": starting_after}
        )

    def iterate(self, collection_id: int, *, limit: Optional[int] = None) -> Iterator[Dict[str, Any]]:
        return self._client.paginate(f"/collections/{collection_id}/items", query={"limit": limit})

    def retrieve(self, item_id: int) -> Dict[str, Any]:
        return self._client.request("GET", f"/items/{item_id}")

    def search(self, query: str, *, limit: Optional[int] = None, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/items/search", query={"q": query, "limit": limit})

    def iterate_search(self, query: str, *, limit: int = 100, workspace_id: Optional[int] = None) -> Iterator[Dict[str, Any]]:
        """Recorre todos los resultados de una búsqueda.

        Este endpoint pagina por ``page`` y no por ``offset`` — de ahí el ``modo``. Es la
        clase de diferencia que no se nota hasta que el bucle devuelve siempre lo mismo.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.paginate_offset(
            f"/workspaces/{ws}/items/search", query={"q": query}, limit=limit, modo="page"
        )

    def create(self, collection_id: int, body: Dict[str, Any]) -> Dict[str, Any]:
        return self._client.request("POST", f"/collections/{collection_id}/items", body=body)

    def create_orphan(self, body: Dict[str, Any], *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Deprecado: deja de responder el 2027-04-08. Usa ``create`` (``POST /collections/{collectionId}/items``)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/items", body=body)

    def update(self, collection_id: int, item_id: int, body: Dict[str, Any]) -> Dict[str, Any]:
        return self._client.request("PUT", f"/collections/{collection_id}/items/{item_id}", body=body)

    def patch_field(self, collection_id: int, item_id: int, field: str, value: Any) -> Dict[str, Any]:
        """Deprecado: deja de responder el 2027-04-08. Usa ``patch_merge`` (``PATCH /collections/{collectionId}/items/{id}`` con ``data``)."""
        return self._client.request(
            "PATCH", f"/collections/{collection_id}/items/{item_id}/field", body={"field": field, "value": value}
        )

    def set_status(self, item_id: int, status: str) -> Dict[str, Any]:
        return self._client.request("PATCH", f"/items/{item_id}/status", body={"status": status})

    def delete(self, item_id: int) -> Any:
        return self._client.request("DELETE", f"/items/{item_id}")

    def find_orphans(self, *, limit: Optional[int] = None) -> List[Dict[str, Any]]:
        """Items huérfanos (sin colección) del workspace."""
        return self._client.request("GET", "/items/orphans", query={"limit": limit})

    def import_items(self, collection_id: int, body: Dict[str, Any]) -> Any:
        """Importa items en lote a una colección (CSV/JSON mapeado)."""
        return self._client.request("POST", f"/collections/{collection_id}/items/import", body=body)

    def patch_merge(self, collection_id: int, item_id: int, body: Dict[str, Any]) -> Dict[str, Any]:
        """Merge parcial del item (PATCH): solo pisa los campos enviados."""
        return self._client.request("PATCH", f"/collections/{collection_id}/items/{item_id}", body=body)

    def set_code(self, item_id: int, code: str) -> Dict[str, Any]:
        return self._client.request("PATCH", f"/items/{item_id}/code", body={"code": code})

    def set_visibility(self, item_id: int, visibility: str) -> Dict[str, Any]:
        """Cambia la visibilidad del item (``private``/``visible``/``listed``)."""
        return self._client.request("PATCH", f"/items/{item_id}/visibility", body={"visibility": visibility})

    def upload_image(self, item_id: int, content: Any, *, filename: str, content_type: Optional[str] = None) -> Any:
        return self._client.request_multipart(
            "POST", f"/items/{item_id}/upload-image",
            field_name="file", filename=filename, content=content, content_type=content_type,
        )

    def upload_thumbnail(self, item_id: int, content: Any, *, filename: str, content_type: Optional[str] = None) -> Any:
        return self._client.request_multipart(
            "POST", f"/items/{item_id}/thumbnail",
            field_name="file", filename=filename, content=content, content_type=content_type,
        )

    def clear_thumbnail(self, item_id: int) -> Any:
        return self._client.request("DELETE", f"/items/{item_id}/thumbnail")


class FilesResource:
    """``met.files`` — archivos adjuntos a los items de una colección
    (scopes ``items:read``/``items:write``)."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(self, item_id: int) -> List[Dict[str, Any]]:
        """Lista los archivos de un item (más recientes primero)."""
        return self._client.request("GET", f"/items/{item_id}/files")

    def iterate(self, item_id: int, *, limit: Optional[int] = None) -> Iterator[Dict[str, Any]]:
        """Itera TODOS los archivos del item, de los más recientes a los más viejos (auto-paginado)."""
        return self._client.paginate_list(f"/items/{item_id}/files", query={"limit": limit})

    def upload(
        self, item_id: int, content: Any, *, filename: str, content_type: Optional[str] = None
    ) -> Dict[str, Any]:
        """Sube bytes como adjunto (multipart, máx. 25MB). ``content``: ``bytes`` o ``str``.
        La respuesta incluye un ``download_url`` firmado."""
        return self._client.request_multipart(
            "POST",
            f"/items/{item_id}/files",
            field_name="file",
            filename=filename,
            content=content,
            content_type=content_type,
        )

    def attach_url(self, item_id: int, url: str, *, filename: Optional[str] = None) -> Dict[str, Any]:
        """Adjunta un archivo desde una URL pública (el backend lo baja, anti-SSRF)."""
        return self._client.request("POST", f"/items/{item_id}/files", body={"url": url, "filename": filename})

    def update(self, file_id: int, *, name: str) -> Dict[str, Any]:
        """Renombra el archivo (su ``original_name`` legible)."""
        return self._client.request("PUT", f"/item-files/{file_id}", body={"name": name})

    def delete(self, file_id: int) -> Any:
        """Elimina el archivo (de Storage y del registro)."""
        return self._client.request("DELETE", f"/item-files/{file_id}")

    def download(self, file_id: int) -> Dict[str, Any]:
        """Descarga los bytes del archivo: ``{"data": bytes, "content_type", "filename"}``."""
        return self._client.request_binary("GET", f"/item-files/{file_id}/download")


class FoldersResource:
    """``met.folders`` — carpetas que organizan colecciones (scopes
    ``collections:read``/``collections:write``). Los ids de carpeta son UUID (str)."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(self, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/folders")

    def hierarchy(self, *, workspace_id: Optional[int] = None) -> Any:
        """Árbol de jerarquía de carpetas + colecciones."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/folders/hierarchy")

    def retrieve(self, folder_id: str) -> Dict[str, Any]:
        return self._client.request("GET", f"/folders/{folder_id}")

    def create(self, *, name: str, workspace_id: Optional[int] = None, **fields: Any) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/folders", body={"name": name, **fields})

    def update(self, folder_id: str, **fields: Any) -> Dict[str, Any]:
        return self._client.request("PUT", f"/folders/{folder_id}", body=fields)

    def delete(self, folder_id: str) -> Any:
        return self._client.request("DELETE", f"/folders/{folder_id}")

    def move(self, folder_id: str, parent_folder_id: Optional[str]) -> Dict[str, Any]:
        """Mueve la carpeta bajo otra (o a la raíz con ``None``)."""
        return self._client.request("POST", f"/folders/{folder_id}/move", body={"parent_folder_id": parent_folder_id})

    def reorder(self, order: List[str], *, workspace_id: Optional[int] = None) -> Any:
        """Deprecado: deja de responder el 2027-04-08. Sin reemplazo: es el orden del menú del panel, no un dato del workspace."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/folders/reorder", body={"order": order})

    def reorder_collections_in_folder(self, folder_id: str, order: List[int]) -> Any:
        """Deprecado: deja de responder el 2027-04-08. Sin reemplazo: es el orden del menú del panel, no un dato del workspace."""
        return self._client.request("POST", f"/folders/{folder_id}/collections/reorder", body={"order": order})

    def reorder_root_collections(self, order: List[int], *, workspace_id: Optional[int] = None) -> Any:
        """Deprecado: deja de responder el 2027-04-08. Sin reemplazo: es el orden del menú del panel, no un dato del workspace."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/collections/reorder", body={"order": order})

    def move_collection(self, collection_id: int, folder_id: Optional[str]) -> Any:
        """Mueve una colección a una carpeta (o a la raíz con ``None``)."""
        return self._client.request("POST", f"/collections/{collection_id}/move", body={"folder_id": folder_id})

    def move_collections_bulk(
        self, collection_ids: List[int], folder_id: Optional[str], *, workspace_id: Optional[int] = None
    ) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/collections/move-bulk",
            body={"collection_ids": collection_ids, "folder_id": folder_id},
        )

    def search_collections(self, query: str, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/collections/search", query={"q": query})

    def search_folders(self, query: str, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/folders/search", query={"q": query})


class RemindersResource:
    """``met.reminders`` — recordatorios (envíos de plantilla WhatsApp agendados a un
    contacto; scopes ``reminders:read``/``reminders:write``). Rutas planas."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(self, *, contact_id: Optional[int] = None, status: Optional[str] = None) -> List[Dict[str, Any]]:
        return self._client.request("GET", "/reminders", query={"contact_id": contact_id, "status": status})

    def iterate(
        self, *, contact_id: Optional[int] = None, status: Optional[str] = None, limit: Optional[int] = None
    ) -> Iterator[Dict[str, Any]]:
        """Itera TODOS los recordatorios, por ``scheduled_for`` ascendente (auto-paginado).
        ``list()`` se corta en 100; esto sigue hasta el último."""
        return self._client.paginate_list(
            "/reminders", query={"contact_id": contact_id, "status": status, "limit": limit}
        )

    def create(self, *, contact_id: int, scheduled_for: str, **fields: Any) -> Dict[str, Any]:
        """Crea un recordatorio. ``scheduled_for``: ISO 8601 (con offset = instante absoluto)."""
        return self._client.request(
            "POST", "/reminders", body={"contact_id": contact_id, "scheduled_for": scheduled_for, **fields}
        )

    def update(self, reminder_id: int, **fields: Any) -> Dict[str, Any]:
        """Edita un recordatorio pendiente (fecha/hora, texto, nota)."""
        return self._client.request("PATCH", f"/reminders/{reminder_id}", body=fields)

    def cancel(self, reminder_id: int) -> Any:
        return self._client.request("DELETE", f"/reminders/{reminder_id}")


class SlugsResource:
    """``met.slugs`` — resuelve slugs/códigos cortos a recursos y edita slugs de
    items/colecciones (scopes ``collections:read``/``collections:write``)."""

    def __init__(self, client: MetClient):
        self._client = client

    def resolve_path(self, path: str, *, workspace_id: Optional[int] = None) -> Any:
        """Resuelve una ruta (``carpeta/coleccion/item``) a su recurso."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/resolve/{path}")

    def resolve_by_code(self, code: str) -> Any:
        """Resuelve un código corto a su recurso (acotado al workspace de la key)."""
        return self._client.request("GET", f"/resolve/code/{quote(code, safe='')}")

    def resolve_collection_by_slug(self, slug: str, *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/collections/by-slug/{quote(slug, safe='')}")

    def resolve_item_by_slug(self, collection_id: int, slug: str) -> Any:
        return self._client.request("GET", f"/collections/{collection_id}/items/by-slug/{quote(slug, safe='')}")

    def resolve_folder_by_slug(self, slug: str) -> Any:
        return self._client.request("GET", f"/resolve/folder-slug/{quote(slug, safe='')}")

    def update_item_slug(self, item_id: int, slug: str) -> Any:
        return self._client.request("PUT", f"/items/{item_id}/slug", body={"slug": slug})

    def update_collection_slug(self, collection_id: int, slug: str) -> Any:
        return self._client.request("PUT", f"/collections/{collection_id}/slug", body={"slug": slug})


class _AssetFoldersResource:
    """``met.assets.folders`` — carpetas de la mediateca (scopes ``files:read``/``files:write``)."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(self, *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/asset-folders")

    def create(self, *, name: str, workspace_id: Optional[int] = None, **fields: Any) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/asset-folders", body={"name": name, **fields})

    def update(self, folder_id: str, *, workspace_id: Optional[int] = None, **fields: Any) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("PATCH", f"/workspaces/{ws}/asset-folders/{folder_id}", body=fields)

    def delete(self, folder_id: str, *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("DELETE", f"/workspaces/{ws}/asset-folders/{folder_id}")


class AssetsResource:
    """``met.assets`` — mediateca del workspace: assets sueltos y sus carpetas
    (scopes ``files:read``/``files:write``). Carpetas en ``met.assets.folders``."""

    def __init__(self, client: MetClient):
        self._client = client
        self.folders = _AssetFoldersResource(client)

    def list(self, *, workspace_id: Optional[int] = None, **filters: Any) -> List[Dict[str, Any]]:
        """Lista assets (filtros: ``folder_id``, ``search``, ``source``, ``mime_prefix``, ``limit``, ``offset``)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/assets", query=filters)

    def iterate(self, *, limit: int = 100, workspace_id: Optional[int] = None, **filters: Any) -> Iterator[Dict[str, Any]]:
        """Recorre TODA la mediateca con los mismos filtros que :meth:`list`.

        ``list`` devuelve una página; auditar qué hay subido —o encontrar los huérfanos
        de un flujo— necesita el barrido completo, y hacerlo a mano con ``offset`` es el
        tipo de bucle que se escribe mal una vez por proyecto.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.paginate_offset(f"/workspaces/{ws}/assets", query=filters, limit=limit)

    def upload(
        self,
        content: Any,
        *,
        filename: str,
        content_type: Optional[str] = None,
        folder_id: Optional[str] = None,
        name: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Sube un asset suelto (multipart, máx. 25MB). ``content``: ``bytes`` o ``str``."""
        ws = self._client.resolve_workspace(workspace_id)
        extra: Dict[str, str] = {}
        if folder_id is not None:
            extra["folder_id"] = folder_id
        if name is not None:
            extra["name"] = name
        return self._client.request_multipart(
            "POST",
            f"/workspaces/{ws}/assets",
            field_name="file",
            filename=filename,
            content=content,
            content_type=content_type,
            fields=extra,
        )

    def cleanup_provisional(self, apply: bool = False, *, workspace_id: Optional[int] = None) -> Any:
        """Ordena provisionales de Webi. ``apply=False`` = dry-run."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/assets/provisional-cleanup", body={"apply": apply})

    def update(self, asset_id: str, *, workspace_id: Optional[int] = None, **fields: Any) -> Dict[str, Any]:
        """Renombra o mueve de carpeta un asset (``name``, ``folder_id``)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("PATCH", f"/workspaces/{ws}/assets/{asset_id}", body=fields)

    def delete(self, asset_id: str, *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("DELETE", f"/workspaces/{ws}/assets/{asset_id}")

    def extracted_text(
        self,
        url: str,
        *,
        offset: Optional[int] = None,
        max_chars: Optional[int] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """El texto que Met ya sacó de un archivo o adjunto (scope ``files:read``).

        Markdown de un PDF o documento, o la transcripción de un audio. Llega por
        tramos: si ``has_more``, pide el siguiente con ``offset=next_offset``. No
        vuelve a extraer ni consume Energía.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "GET",
            f"/workspaces/{ws}/file-extractions",
            query={"url": url, "offset": offset, "max_chars": max_chars},
        )


class BillingResource:
    """``met.billing`` — lectura de plan, consumo y facturación (scope ``billing:read``)."""

    def __init__(self, client: MetClient):
        self._client = client

    def subscription(self) -> Any:
        return self._client.request("GET", "/billing/subscription")

    def access(self) -> Any:
        return self._client.request("GET", "/billing/access")

    def automation_usage(self) -> Dict[str, Any]:
        """Cuántas automatizaciones llevas consumidas contra el techo de tu plan.

        Es el mismo número del panel. Sirve para frenar antes de chocarte con el
        límite, en vez de enterarte cuando una ejecución falla.
        """
        return self._client.request("GET", "/billing/automation-usage")

    def limits(self) -> "PlanLimits":
        """Todos los límites del plan en una llamada (``GET /billing/limits``).

        Miembros, contactos, tareas al día, peticiones de API al día, números de
        WhatsApp, cuentas de Meta y minutos de llamada. Cada recurso trae ``used``,
        ``included``, ``extra`` (lo que suman tus complementos), el ``limit`` que se
        aplica hoy, ``enforcement``, ``resets_at`` y los complementos que lo amplían.

        Consúltalo antes de una carga grande en vez de enterarte por un 429::

            limites = met.billing.limits()
            api = next(r for r in limites["resources"] if r["key"] == "api_requests_daily")
            if api["limit"] is not None and api["used"] + 5000 > api["limit"]:
                ...  # no alcanza: parte el lote o espera a api["resets_at"]
        """
        return self._client.request("GET", "/billing/limits")

    def consumption(self, **params: Any) -> Any:
        """Consumo de Energía agregado (``GET /billing/consumption``).

        ``by`` agrupa por ``met`` (por defecto), ``contact``, ``actor``,
        ``conversation`` o ``line`` (línea de WhatsApp: cada fila trae
        ``whatsapp_line`` con el número enmascarado). Para ``from`` usa
        ``**{"from": "2026-10-01"}``: es palabra reservada de Python.
        """
        return self._client.request("GET", "/billing/consumption", query=params)

    def executions(
        self,
        *,
        limit: Optional[int] = None,
        offset: Optional[int] = None,
        from_: Optional[str] = None,
        to: Optional[str] = None,
        type: Optional[str] = None,
        met_id: Optional[int] = None,
        line_id: Optional[str] = None,
        run_id: Optional[str] = None,
    ) -> Any:
        """Ejecuciones de IA del workspace. Pagina por ``offset``, no por cursor.

        Cada fila dice de dónde vino: ``run_id`` (el Run que la causó), ``channel``
        y ``whatsapp_line`` (``{"id", "number_masked"}``). Filtra con ``met_id``,
        ``line_id`` (el ``phone_number_id`` de Meta) o ``run_id`` para saber cuánto
        costó un Met, una línea o un Run; ``totals`` suma con los mismos filtros::

            pagina = met.billing.executions(run_id="run_01JB...", limit=100)
            print(pagina["totals"]["cost_final_usd"])

        El ``starting_after`` que este método aceptaba antes **no existe en el
        endpoint**: se ignoraba en silencio y quien paginaba con él recibía la primera
        página indefinidamente, sin error y con 200.
        """
        return self._client.request(
            "GET",
            "/billing/executions",
            query=_query_de_ejecuciones(limit, offset, from_, to, type, met_id, line_id, run_id),
        )

    def iterate_executions(
        self,
        *,
        limit: int = 100,
        from_: Optional[str] = None,
        to: Optional[str] = None,
        type: Optional[str] = None,
        met_id: Optional[int] = None,
        line_id: Optional[str] = None,
        run_id: Optional[str] = None,
    ) -> Iterator[Any]:
        """Recorre TODAS las ejecuciones, resolviendo el desplazamiento sola.

        Es el camino para responder "¿por qué la factura no cuadra?": el agregado de
        ``consumption()`` no lo dice, el detalle sí, y el detalle casi nunca cabe en una
        sola página. Acepta los mismos filtros que :meth:`executions`.

        Recorre ``rows`` por su cuenta: la página de este endpoint no trae ``data``, y
        el iterador genérico la leía vacía y terminaba sin devolver nada.
        """
        tope = min(max(int(limit), 1), 100)
        offset = 0
        while True:
            pagina = self.executions(
                limit=tope, offset=offset, from_=from_, to=to, type=type,
                met_id=met_id, line_id=line_id, run_id=run_id,
            ) or {}
            filas = pagina.get("rows") or []
            for fila in filas:
                yield fila
            offset += len(filas)
            if len(filas) < tope or offset >= int(pagina.get("total") or 0):
                return

    def invoices(self, *, limit: Optional[int] = None) -> Any:
        return self._client.request("GET", "/billing/invoices", query={"limit": limit})

    def iterate_invoices(self, *, limit: Optional[int] = None) -> Iterator[Dict[str, Any]]:
        """Itera TODAS las facturas, de la más reciente a la más vieja (auto-paginado).
        ``invoices()`` trae las 50 más recientes; esto sigue hasta la primera."""
        return self._client.paginate_list("/billing/invoices", query={"limit": limit})

    def transactions(self, *, limit: Optional[int] = None, offset: Optional[int] = None) -> Any:
        """Movimientos de saldo (débitos de Energía, recargas). Pagina por ``offset``."""
        return self._client.request("GET", "/billing/transactions", query={"limit": limit, "offset": offset})

    def iterate_transactions(self, *, limit: int = 100) -> Iterator[Any]:
        """Recorre todos los movimientos de saldo."""
        return self._client.paginate_offset("/billing/transactions", limit=limit)

    def auto_recharge(self) -> Any:
        return self._client.request("GET", "/billing/auto-recharge")

    def plans(self) -> Any:
        return self._client.request("GET", "/billing/plans")

    def addons(self) -> Any:
        """Add-ons disponibles para contratar."""
        return self._client.request("GET", "/billing/addons")

    def my_addons(self) -> Any:
        """Add-ons ya contratados por el workspace."""
        return self._client.request("GET", "/billing/addons/mine")


class IntegrationsResource:
    """``met.integrations`` — activar y ejecutar conectores MCP (§3.13)."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(self, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/integrations")

    def register(
        self,
        *,
        name: str,
        endpoint: str,
        auth_header: Optional[str] = None,
        credentials: Optional[Dict[str, Any]] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Registra tu propio servidor MCP HTTP (self-service) y lo deja activo."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/integrations",
            body={"name": name, "endpoint": endpoint, "auth_header": auth_header, "credentials": credentials},
        )

    def active_mcps(self) -> Any:
        """MCPs activos (disponibles como herramientas) en el workspace."""
        return self._client.request("GET", "/mcps/active")

    def tools(self, key: str, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/integrations/{key}/tools")

    def activate(self, key: str, *, credentials: Optional[Dict[str, Any]] = None, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST", f"/workspaces/{ws}/integrations/{key}/activate",
            body={"credentials": credentials} if credentials else {},
        )

    def deactivate(self, key: str, *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("DELETE", f"/workspaces/{ws}/integrations/{key}")

    def execute(self, key: str, tool: str, input: Dict[str, Any], *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/integrations/{key}/tools/{tool}", body=input)


class WebhooksResource:
    """``met.webhooks`` — webhooks ENTRANTES del workspace (scope ``webhooks:manage``).

    Para verificar la firma de webhooks SALIENTES (Meteor → tu servidor) usa
    ``meteor_ia.construct_event`` (no hace red).
    """

    def __init__(self, client: MetClient):
        self._client = client
        #: Suscripciones a eventos SALIENTES (Meteor → tu servidor). Rutas planas.
        self.subscriptions = WebhookSubscriptionsResource(client)

    def list(self, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/webhooks")

    def retrieve(self, webhook_id: int, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/webhooks/{webhook_id}")

    def create(self, *, workspace_id: Optional[int] = None, **body: Any) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/webhooks", body=body)

    def update(self, webhook_id: int, *, workspace_id: Optional[int] = None, **body: Any) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("PUT", f"/workspaces/{ws}/webhooks/{webhook_id}", body=body)

    def delete(self, webhook_id: int, *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("DELETE", f"/workspaces/{ws}/webhooks/{webhook_id}")

    def rotate_secret(self, webhook_id: int, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/webhooks/{webhook_id}/rotate-secret", no_idempotency=True)

    def events(self, webhook_id: int, *, limit: Optional[int] = None, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/webhooks/{webhook_id}/events", query={"limit": limit})

    def sample(self, webhook_id: int, *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/webhooks/{webhook_id}/sample")

    def connect_flow(self, webhook_id: int, flow_id: str, *, workspace_id: Optional[int] = None) -> Any:
        """Conecta el webhook a un flujo (lo ejecuta al recibir)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("PUT", f"/workspaces/{ws}/webhooks/{webhook_id}/flow", body={"flow_id": flow_id})

    def disconnect_flow(self, webhook_id: int, *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("DELETE", f"/workspaces/{ws}/webhooks/{webhook_id}/flow")

    def update_mappings(self, webhook_id: int, body: Dict[str, Any], *, workspace_id: Optional[int] = None) -> Any:
        """Actualiza el mapeo de campos del payload entrante."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("PUT", f"/workspaces/{ws}/webhooks/{webhook_id}/mappings", body=body)


class WebhookSubscriptionsResource:
    """``met.webhooks.subscriptions`` — suscripciones a eventos SALIENTES (§3.11).

    Registra tu endpoint (scope ``webhooks:manage``) para que Meteor le haga POST
    firmado (``X-Met-Signature``) cuando ocurra un evento. Rutas planas: operan
    sobre el workspace de la API key.
    """

    def __init__(self, client: MetClient):
        self._client = client

    def event_types(self) -> Dict[str, Any]:
        """Catálogo de tipos de evento a los que puedes suscribirte."""
        return self._client.request("GET", "/webhook-endpoints/event-types")

    def list(self) -> List[Dict[str, Any]]:
        return self._client.request("GET", "/webhook-endpoints")

    def create(
        self, url: str, enabled_events: List[str], *, description: Optional[str] = None
    ) -> Dict[str, Any]:
        """Registra un endpoint. Devuelve el ``secret`` de firma UNA sola vez."""
        return self._client.request(
            "POST",
            "/webhook-endpoints",
            body={"url": url, "enabled_events": enabled_events, "description": description},
        )

    def update(
        self,
        endpoint_id: str,
        *,
        url: Optional[str] = None,
        enabled_events: Optional[List[str]] = None,
        description: Any = ...,
    ) -> Dict[str, Any]:
        """Cambia los eventos, la URL o la descripción SIN cambiar el secreto de firma.

        ``enabled_events`` reemplaza la lista completa: para sumar un evento, manda
        la actual más el nuevo. ``description=None`` la borra; si no la pasas, no
        se toca. Hay que mandar al menos un campo.
        """
        body: Dict[str, Any] = {}
        if url is not None:
            body["url"] = url
        if enabled_events is not None:
            body["enabled_events"] = enabled_events
        if description is not ...:
            body["description"] = description
        if not body:
            raise ValueError("Pasa al menos uno de: url, enabled_events, description.")
        return self._client.request("PATCH", f"/webhook-endpoints/{endpoint_id}", body=body)

    def delete(self, endpoint_id: str) -> Any:
        return self._client.request("DELETE", f"/webhook-endpoints/{endpoint_id}")

    def send_test(self, endpoint_id: str) -> Any:
        """Envía una entrega de prueba firmada al endpoint."""
        return self._client.request("POST", f"/webhook-endpoints/{endpoint_id}/test", no_idempotency=True)

    def rotate_secret(self, endpoint_id: str, *, overlap_hours: Optional[int] = None) -> Dict[str, Any]:
        """Cambia el secreto de firma sin perder entregas.

        Devuelve el secreto NUEVO una sola vez, igual que al crear. Durante la
        ventana de solapamiento (``overlap_hours``, 24 por defecto) cada entrega
        viaja con DOS firmas ``v1`` en ``X-Met-Signature`` —la del nuevo y la del
        anterior— y ``construct_event`` verifica con cualquiera de los dos, así
        que puedes desplegar el secreto nuevo cuando te quede cómodo.

        Con ``overlap_hours=0`` el anterior deja de valer en el acto: es la
        rotación de emergencia, para cuando el secreto se filtró.
        """
        return self._client.request(
            "POST",
            f"/webhook-endpoints/{endpoint_id}/rotate-secret",
            body={"overlap_hours": overlap_hours},
            no_idempotency=True,
        )

    def deliveries(self, endpoint_id: str, *, limit: Optional[int] = None) -> List[Dict[str, Any]]:
        return self._client.request("GET", f"/webhook-endpoints/{endpoint_id}/deliveries", query={"limit": limit})

    def retry_delivery(self, endpoint_id: str, delivery_id: str) -> Any:
        return self._client.request(
            "POST", f"/webhook-endpoints/{endpoint_id}/deliveries/{delivery_id}/retry", no_idempotency=True
        )


# ── mapeo wire ↔ SDK de Funciones IA (espejo de functions.ts) ──────────────────
#
# El wire usa campos en español (nombre/descripcion/function_prompt/activo/function_id);
# el SDK expone inglés consistente con el resto de la superficie.


def _function_from_wire(w: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": w.get("function_id"),
        "object": "function",
        "name": w.get("nombre"),
        "description": w.get("descripcion") or "",
        "prompt": w.get("function_prompt") or "",
        "parameters": w.get("parameters") or [],
        "flow_id": w.get("flow_id"),
        "http": w.get("http"),
        "active": w.get("activo") is not False,
    }


def _function_to_wire(params: Dict[str, Any]) -> Dict[str, Any]:
    body: Dict[str, Any] = {}
    mapping = {
        "name": "nombre",
        "description": "descripcion",
        "prompt": "function_prompt",
        "parameters": "parameters",
        "flow_id": "flow_id",
        "http": "http",
        "active": "activo",
    }
    for sdk_key, wire_key in mapping.items():
        if sdk_key in params and params[sdk_key] is not None:
            body[wire_key] = params[sdk_key]
    return body


class FunctionsResource:
    """``met.functions`` — Funciones IA: las herramientas que un Met puede llamar
    (scopes ``functions:read``/``functions:write``).

    Una Función es UNA tool del LLM. Dale un handler para hacerla invocable: un
    endpoint HTTP directo (``http={"url","method","auth_workspace_variable"}``) o un
    flujo (``flow_id``, ver ``met.flows``).
    """

    def __init__(self, client: MetClient):
        self._client = client

    def export(self, function_id: int, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Exporta una Función como **manifiesto** declarativo.

        Puedes versionarlo en tu propio repositorio y volver a aplicarlo en otra
        cuenta. Nunca lleva secretos: las variables del workspace viajan **por
        nombre**, como dependencias que la cuenta destino tiene que tener.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/functions/{function_id}/export")

    def import_preview(self, doc: Dict[str, Any], *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Qué pasaría si importaras ese manifiesto, **sin importarlo**.

        Te dice qué dependencias le faltan a la cuenta destino y con qué se
        resolvería cada una. Córrelo antes de :meth:`import_doc` en una cuenta
        que no conoces.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/functions/import/preview", body={"doc": doc})

    def import_doc(
        self,
        doc: Dict[str, Any],
        *,
        workspace_id: Optional[int] = None,
        target_function_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Aplica un manifiesto en el workspace.

        Una Función importada nueva aterriza **desactivada**: revísala y préndela
        cuando estés listo. Pasa ``target_function_id`` para actualizar una que ya
        existe en vez de crear otra — es lo que hace que reimportar el mismo
        manifiesto sea idempotente.

        Se llama ``import_doc`` y no ``import`` porque ``import`` es una palabra
        reservada de Python.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/functions/import",
            body={"doc": doc, "target_function_id": target_function_id},
        )

    def list(self, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        res = self._client.request("GET", f"/workspaces/{ws}/functions")
        return [_function_from_wire(f) for f in (res or {}).get("functions", [])]

    def retrieve(self, function_id: int, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return _function_from_wire(self._client.request("GET", f"/workspaces/{ws}/functions/{function_id}"))

    def create(self, *, workspace_id: Optional[int] = None, **params: Any) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return _function_from_wire(
            self._client.request("POST", f"/workspaces/{ws}/functions", body=_function_to_wire(params))
        )

    def update(self, function_id: int, *, workspace_id: Optional[int] = None, **params: Any) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return _function_from_wire(
            self._client.request("PUT", f"/workspaces/{ws}/functions/{function_id}", body=_function_to_wire(params))
        )

    def delete(self, function_id: int, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("DELETE", f"/workspaces/{ws}/functions/{function_id}")

    def list_for_agent(self, agent_id: int, *, workspace_id: Optional[int] = None) -> List[int]:
        """IDs de las Funciones vinculadas a un Met."""
        ws = self._client.resolve_workspace(workspace_id)
        res = self._client.request("GET", f"/workspaces/{ws}/agents/{agent_id}/functions")
        return (res or {}).get("linked_ids", [])

    def link(self, agent_id: int, function_id: int, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Vincula una Función a un Met (idempotente)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST", f"/workspaces/{ws}/agents/{agent_id}/functions/{function_id}/link", no_idempotency=True,
            retry_safe=True,
        )

    def unlink(self, agent_id: int, function_id: int, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("DELETE", f"/workspaces/{ws}/agents/{agent_id}/functions/{function_id}")


class FlowsResource:
    """``met.flows`` — Meteor Flows: el lienzo que ejecuta la lógica de una Función IA."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(
        self, *, include_archived: Optional[bool] = None, workspace_id: Optional[int] = None
    ) -> List[Dict[str, Any]]:
        """Flujos del workspace. Con ``include_archived=True`` incluye los archivados."""
        ws = self._client.resolve_workspace(workspace_id)
        query = {"include_archived": "true"} if include_archived else None
        return self._client.request("GET", f"/workspaces/{ws}/flows", query=query)

    def retrieve(self, flow_id: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/flows/{flow_id}")

    def create(
        self,
        *,
        name: str,
        description: Optional[str] = None,
        slug: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Crea un flujo (borrador vacío). Agrega el lienzo con ``update()``."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST", f"/workspaces/{ws}/flows", body={"name": name, "description": description, "slug": slug}
        )

    def update(self, flow_id: str, *, workspace_id: Optional[int] = None, **params: Any) -> Dict[str, Any]:
        """Actualiza nombre/descripción/lienzo borrador (``draft_definition``)."""
        ws = self._client.resolve_workspace(workspace_id)
        body = {k: params[k] for k in ("name", "description", "slug", "draft_definition") if k in params}
        return self._client.request("PATCH", f"/workspaces/{ws}/flows/{flow_id}", body=body)

    def publish(self, flow_id: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Snapshot borrador → publicado. El Met solo invoca la versión publicada."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/flows/{flow_id}/publish")

    def list_versions(
        self, flow_id: str, *, limit: Optional[int] = None, workspace_id: Optional[int] = None
    ) -> List[Dict[str, Any]]:
        """Las publicaciones de un flujo: cada ``publish()`` deja una versión inmutable con
        la definición, su huella (``definition_hash``), quién y cuándo. De la más nueva a
        la más vieja (``limit`` 50 por defecto, máximo 200)."""
        ws = self._client.resolve_workspace(workspace_id)
        res = self._client.request("GET", f"/workspaces/{ws}/flows/{flow_id}/versions", query={"limit": limit})
        return (res or {}).get("data", []) if isinstance(res, dict) else []

    def retrieve_version(self, flow_id: str, version_id: int, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Una publicación del flujo, con la definición completa que quedó publicada."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/flows/{flow_id}/versions/{version_id}")

    def restore_version(
        self,
        flow_id: str,
        version_id: int,
        *,
        force: Optional[bool] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Copia esa publicación al borrador SIN publicarla: lo publicado sigue corriendo
        hasta que llames a ``publish()``. Si el borrador tiene cambios sin publicar responde
        409 ``draft_has_unpublished_changes`` y no cambia nada; ``force=True`` los reemplaza."""
        ws = self._client.resolve_workspace(workspace_id)
        body: Dict[str, Any] = {} if force is None else {"force": force}
        return self._client.request(
            "POST", f"/workspaces/{ws}/flows/{flow_id}/versions/{version_id}/restore", body=body
        )

    def duplicate(self, flow_id: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/flows/{flow_id}/duplicate")

    def archive(self, flow_id: str, *, workspace_id: Optional[int] = None) -> Any:
        """Archiva el flujo (borrado lógico). Libera su slug: se renombra a
        ``<slug>--archivado-<id>`` para que puedas crear otro con el mismo."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("DELETE", f"/workspaces/{ws}/flows/{flow_id}")

    def unarchive(self, flow_id: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Saca el flujo del archivo y lo deja en borrador (no lo publica ni
        recrea sus disparadores). Restaura el slug original si está libre; si
        no, la respuesta trae ``slug_conflict: True``."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/flows/{flow_id}/unarchive")

    def export_flow(self, flow_id: str, *, workspace_id: Optional[int] = None) -> Any:
        """Exporta el flujo como documento JSON portable ("Flows as Code")."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/flows/{flow_id}/export")

    def import_preview(self, doc: Any, *, workspace_id: Optional[int] = None) -> Any:
        """Dry-run del import: valida y resuelve dependencias sin crear nada."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST", f"/workspaces/{ws}/flows/import/preview", body={"doc": doc}
        )

    def import_flow(
        self,
        doc: Any,
        *,
        bindings: Optional[List[Any]] = None,
        target_flow_id: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Any:
        """Importa un flujo desde un documento portable (aterriza como borrador).

        `bindings` resuelve las dependencias que no se resuelven solas.
        `target_flow_id` actualiza ese flujo en vez de crear uno nuevo, lo que hace el
        import idempotente — es lo que permite el ciclo pull→push.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/flows/import",
            body={
                "doc": doc,
                "bindings": bindings or [],
                "target_flow_id": target_flow_id,
            },
        )

    def run(
        self,
        flow_id: str,
        *,
        trigger_payload: Any = None,
        use_draft: Optional[bool] = None,
        workspace_id: Optional[int] = None,
    ) -> Any:
        """Ejecuta el flujo manualmente (útil para probar el nodo ``http.request``)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/flows/{flow_id}/run",
            body={"trigger_payload": trigger_payload, "use_draft": use_draft},
        )

    def find_run(self, run_id: str, *, workspace_id: Optional[int] = None) -> Any:
        """Estado de una ejecución (run) puntual de un flujo."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/flow-runs/{run_id}")

    def wait_run(
        self,
        run_id: str,
        *,
        timeout: float = DEFAULT_WAIT_TIMEOUT,
        interval: float = DEFAULT_WAIT_INTERVAL,
        max_interval: float = DEFAULT_WAIT_MAX_INTERVAL,
        workspace_id: Optional[int] = None,
    ) -> Any:
        """Espera a que una ejecución lanzada con :meth:`run` termine y devuelve su detalle.

        Terminal es ``success``, ``failed`` o ``cancelled``; devuelve lo mismo que
        :meth:`find_run` y no lanza si falló (mira ``detail["run"]["status"]``).
        Consulta ``GET /flow-runs/{run_id}`` con una pausa que arranca en ``interval``
        segundos y crece hasta ``max_interval``; ante un 429 espera lo que pida
        ``Retry-After``. Al pasar ``timeout`` (default 5 min) lanza
        ``MetWaitTimeoutError`` — la ejecución sigue en el servidor. Un flujo con un
        nodo interactivo queda en ``waiting`` hasta que el contacto responde: eso no
        es terminal y la espera puede vencer.
        """
        ws = self._client.resolve_workspace(workspace_id)

        def status_of(detail: Any) -> Optional[str]:
            run = detail.get("run") if isinstance(detail, dict) else None
            return run.get("status") if isinstance(run, dict) else None

        return poll_until_terminal(
            run_id,
            # Al cliente directo y no por ``find_run()``: cada consulta lleva el
            # timeout que le queda a la espera y sin reintentos internos.
            lambda remaining: self._client.request(
                "GET", f"/workspaces/{ws}/flow-runs/{run_id}", timeout=remaining, max_retries=0
            ),
            status_of,
            FLOW_RUN_TERMINAL_STATUSES,
            timeout=timeout,
            interval=interval,
            max_interval=max_interval,
        )

    def cancel_run(self, run_id: str, *, workspace_id: Optional[int] = None) -> Any:
        """Detiene el agendado de nodos nuevos y marca la ejecución como cancelada."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/flow-runs/{run_id}/cancel")

    def list_runs(self, flow_id: str, *, limit: Optional[int] = None, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/flows/{flow_id}/runs", query={"limit": limit})

    def last_node_outputs(self, flow_id: str, *, workspace_id: Optional[int] = None) -> Any:
        """Salidas del último nodo de cada rama de la última corrida (depurar)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/flows/{flow_id}/last-node-outputs")

    def mcps(self, *, workspace_id: Optional[int] = None) -> Any:
        """MCPs disponibles como nodos de flujo en el workspace."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/flow-mcps")

    def node_registry(self) -> Any:
        """Catálogo de tipos de nodo del editor de flujos (registro global)."""
        return self._client.request("GET", "/node-registry")

    def test_node(self, flow_id: str, node_id: str, body: Dict[str, Any], *, workspace_id: Optional[int] = None) -> Any:
        """Prueba un nodo puntual del flujo con un payload de entrada."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/flows/{flow_id}/nodes/{node_id}/test", body=body)


class EventsResource:
    """``met.events`` — feed de eventos del workspace (scope ``events:read``)."""

    def __init__(self, client: MetClient):
        self._client = client

    def stream(self, *, types: Optional[List[str]] = None) -> Iterator[Any]:
        """Escucha los eventos del workspace en vivo (SSE).

        ``for ev in met.events.stream(types=['run.completed']): ...`` — emite el
        payload de cada evento (los frames de apertura/``ready`` se descartan).
        """
        query = {"types": ",".join(types)} if types else None
        for event, data in self._client.stream("GET", "/events/stream", query=query):
            if event == "message":
                yield data

    def list(
        self,
        *,
        limit: Optional[int] = None,
        starting_after: Optional[str] = None,
        types: Optional[List[str]] = None,
        contact_id: Optional[int] = None,
        since: Optional[str] = None,
        until: Optional[str] = None,
    ) -> Dict[str, Any]:
        """El registro de eventos: los últimos 30 días, se hayan entregado o no.

        Es lo que responde «¿y si mi servidor estaba caído el sábado?». Devuelve
        los MISMOS sobres que emite ``stream()`` y que se firman en una entrega
        saliente, con el mismo ``id``.

        Pagina por cursor: ``starting_after`` con el ``id`` del último evento
        visto, y ``has_more`` para saber si quedan más viejos. Solo trae los
        eventos cuyo scope de lectura porta la clave, y una clave de prueba solo
        ve eventos de prueba.

        Filtros: ``contact_id`` (solo los eventos de ese contacto), ``since``
        (inclusivo) y ``until`` (exclusivo), en ISO 8601 **con zona** —p. ej.
        ``2026-10-01T00:00:00-05:00``—. Una fecha sin zona o un rango invertido
        responden 400.
        """
        return self._client.request(
            "GET",
            "/events",
            query={
                "limit": limit,
                "starting_after": starting_after,
                "types": ",".join(types) if types else None,
                "contact_id": contact_id,
                "since": since,
                "until": until,
            },
        )

    def retrieve(self, event_id: str) -> Dict[str, Any]:
        """Un evento del registro por su ``id`` — el mismo que viajó en la entrega firmada."""
        return self._client.request("GET", f"/events/{event_id}")

    def replay(self, event_id: str, *, webhook_endpoint_id: Optional[str] = None) -> Dict[str, Any]:
        """Vuelve a entregar un evento guardado a tus endpoints suscritos.

        Sirve cuando tu servidor estuvo caído, o cuando arreglaste un error y
        quieres reprocesar. Crea entregas NUEVAS —no reescribe las viejas—
        marcadas como reenvío, así que la pantalla de entregas las distingue de
        las originales. Pide scope ``webhooks:manage``, no ``events:read``.

        Con ``webhook_endpoint_id`` reenvía a un solo endpoint en vez de a todos
        los que escuchan ese tipo.
        """
        return self._client.request(
            "POST",
            f"/events/{event_id}/replay",
            body={"webhook_endpoint_id": webhook_endpoint_id},
            no_idempotency=True,
        )

    def changes(self, *, limit: Optional[int] = None, workspace_id: Optional[int] = None) -> List[Any]:
        """Historial de CAMBIOS del workspace: qué entidad se tocó y con qué quedó.

        Es otra cosa que :meth:`list`, que devuelve los eventos públicos del
        catálogo; por eso no se llaman igual.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/events", query={"limit": limit})

    def activity(self, *, limit: Optional[int] = None, workspace_id: Optional[int] = None) -> List[Any]:
        """Actividad del workspace (default 50).

        Deprecado: deja de responder el 2027-04-08. Usa ``changes`` (``GET /workspaces/{workspaceId}/events``): devuelve lo mismo.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/activity", query={"limit": limit})

    def item_activity(self, item_id: int) -> Any:
        """Registro de actividad de un item puntual."""
        return self._client.request("GET", f"/items/{item_id}/activity")

    def iterate_item_activity(self, item_id: int, *, limit: Optional[int] = None) -> Iterator[Dict[str, Any]]:
        """Itera TODO el registro de actividad del item, del más nuevo al más viejo (auto-paginado)."""
        return self._client.paginate_list(f"/items/{item_id}/activity", query={"limit": limit})


class BusinessResource:
    """``met.business`` — los ajustes de «Mi negocio» del workspace (scopes
    ``business:read``/``business:write``).

    El prompt del negocio se inyecta en el system prompt de **todos** los Mets del
    workspace. ``update`` lo **reemplaza** entero: para sumarle una sección, léelo,
    edítalo y mándalo completo. El tope viene en ``business_prompt_max``.
    El horario de atención (``business_hours``) y la zona horaria (``timezone``)
    vienen en ``retrieve`` (desde 3.124.0). Los demás campos del negocio (moneda,
    teléfono) son variables (``met.variables``), no van acá.
    """

    def __init__(self, client: MetClient):
        self._client = client

    def retrieve(self, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Nombre, descripción, logo y prompt del negocio, con su largo y su tope, más su horario y su zona horaria."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/business")

    def brand_kit(self, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """El kit de marca (scope ``business:read``): voz, colores, tipografías,
        públicos, temas de contenido, logo e imagen de referencia. Si el negocio no
        lo armó, ``configured`` es ``False``. Solo lectura."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/business/brand-kit")

    def update(
        self,
        *,
        description: Optional[str] = None,
        business_prompt: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Cambia ``description``, ``business_prompt`` o los dos (al menos uno).

        Solo se manda lo que pasas; para vaciar un campo pasa ``""``. Devuelve lo
        mismo que ``retrieve()``, ya actualizado.
        """
        body: Dict[str, Any] = {}
        if description is not None:
            body["description"] = description
        if business_prompt is not None:
            body["business_prompt"] = business_prompt
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("PATCH", f"/workspaces/{ws}/business", body=body)

    def update_brand_kit(
        self,
        *,
        brand_name: Optional[str] = None,
        niche: Optional[str] = None,
        voice: Optional[Dict[str, Any]] = None,
        visual: Optional[Dict[str, Any]] = None,
        hashtags: Optional[List[str]] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Cambia el kit de marca (scope ``business:write``).

        Solo se manda lo que pasas y el resto se conserva; una lista reemplaza la
        guardada. ``voice`` admite ``tone``, ``point_of_view``,
        ``signature_phrases`` y ``banned_phrases``; ``visual``, ``palette``,
        ``typography``, ``image_style`` y ``logo_placement``. Devuelve lo mismo que
        ``brand_kit()``, ya actualizado.
        """
        body: Dict[str, Any] = {}
        if brand_name is not None:
            body["brand_name"] = brand_name
        if niche is not None:
            body["niche"] = niche
        if voice is not None:
            body["voice"] = voice
        if visual is not None:
            body["visual"] = visual
        if hashtags is not None:
            body["hashtags"] = hashtags
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("PATCH", f"/workspaces/{ws}/business/brand-kit", body=body)

    def check_delivery_coverage(
        self,
        neighborhood: str,
        *,
        city: Optional[str] = None,
        address: Optional[str] = None,
        order_mode: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """¿El negocio entrega a domicilio en este barrio? (scope ``delivery:read``).

        Responde con la tarifa y el pedido mínimo de la zona, con la misma
        autoridad que usa el Met. Si ``status`` es ``covered``, usa exactamente
        ``delivery_fee`` y ``minimum_order``. No consume Energía.
        """
        body: Dict[str, Any] = {"neighborhood": neighborhood}
        if city is not None:
            body["city"] = city
        if address is not None:
            body["address"] = address
        if order_mode is not None:
            body["order_mode"] = order_mode
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/delivery-coverage/check", body=body)

    def chat_settings(self, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Ajustes de chat de la cuenta (scope ``business:read``, desde 3.155.0).

        ``chat_autopilot_pause_minutes`` (minutos que el Met se pausa cuando responde
        el equipo; 0 = no pausar), ``chat_send_messages_separately`` y
        ``chat_split_delay_seconds``.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/chat-settings")

    def update_chat_settings(
        self,
        *,
        chat_autopilot_pause_minutes: Optional[int] = None,
        chat_send_messages_separately: Optional[bool] = None,
        chat_split_delay_seconds: Optional[int] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Cambia los ajustes de chat de la cuenta (scope ``business:write``).

        Solo se manda lo que pasas (al menos uno); el resto se conserva. Devuelve lo
        mismo que ``chat_settings()``, ya actualizado.
        """
        body: Dict[str, Any] = {}
        if chat_autopilot_pause_minutes is not None:
            body["chat_autopilot_pause_minutes"] = chat_autopilot_pause_minutes
        if chat_send_messages_separately is not None:
            body["chat_send_messages_separately"] = chat_send_messages_separately
        if chat_split_delay_seconds is not None:
            body["chat_split_delay_seconds"] = chat_split_delay_seconds
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("PATCH", f"/workspaces/{ws}/chat-settings", body=body)


class SupportResource:
    """``met.support`` — tickets de soporte con el equipo de Meteor (scopes
    ``support:read``/``support:write``).

    Abrir y responder le escriben a una persona del equipo: no los uses para
    pruebas. Cerrar o reasignar no existe por API. Una key de test no abre ni
    responde, y una key de partner tampoco (usa ``met.partner``)."""

    def __init__(self, client: MetClient):
        self._client = client

    def reasons(self, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """El catálogo de motivos: usa el ``id`` como ``reason_id`` al abrir un ticket."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/support/reasons")

    def list(
        self,
        *,
        limit: Optional[int] = None,
        starting_after: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Una página de tickets, del más nuevo al más viejo. Devuelve
        ``{data, has_more, next_cursor}``: sigue con ``starting_after``."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "GET", f"/workspaces/{ws}/support/tickets", query={"limit": limit, "starting_after": starting_after}
        )

    def iterate(self, *, limit: Optional[int] = None, workspace_id: Optional[int] = None) -> Iterator[Dict[str, Any]]:
        """Itera TODOS los tickets (auto-paginado)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.paginate(f"/workspaces/{ws}/support/tickets", query={"limit": limit})

    def retrieve(self, ticket_id: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """El ticket (``TKT-…``) con su descripción y su hilo, sin notas internas."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/support/tickets/{ticket_id}")

    def create(
        self,
        subject: str,
        description: str,
        *,
        reason_id: Optional[int] = None,
        reason: Optional[str] = None,
        type: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Abre un ticket. Manda ``reason_id`` (de :meth:`reasons`) o ``reason``."""
        body: Dict[str, Any] = {"subject": subject, "description": description}
        if reason_id is not None:
            body["reason_id"] = reason_id
        if reason is not None:
            body["reason"] = reason
        if type is not None:
            body["type"] = type
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/support/tickets", body=body)

    def reply(self, ticket_id: str, body: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Responde en el hilo. Si el equipo esperaba tu respuesta, vuelve a quedar en curso."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST", f"/workspaces/{ws}/support/tickets/{ticket_id}/messages", body={"body": body}
        )


class PauseResource:
    """``met.pause`` — la pausa de TODA la cuenta (scope ``pause:manage``): el Met
    deja de responder (``agent``) o no salen los envíos automáticos (``outbound``).
    Lo que escribe una persona a mano nunca se frena. Una key de test no la ejerce."""

    def __init__(self, client: MetClient):
        self._client = client

    def retrieve(self, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Las pausas vigentes: la del Met, la de los envíos y la del Tech Partner."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/pause")

    def set(
        self,
        kind: str,
        *,
        until: Optional[str] = None,
        met_ids: Optional[List[int]] = None,
        reason: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Pone (o reemplaza) la pausa ``agent`` u ``outbound``. Sin ``until`` no vence;
        ``met_ids`` solo aplica a ``agent``."""
        body: Dict[str, Any] = {}
        if until is not None:
            body["until"] = until
        if met_ids is not None:
            body["met_ids"] = met_ids
        if reason is not None:
            body["reason"] = reason
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/pause/{kind}", body=body)

    def clear(self, kind: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Levanta la pausa ``agent`` u ``outbound``. Si no había una vigente responde igual."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("DELETE", f"/workspaces/{ws}/pause/{kind}")


class AudioResource:
    """``met.audio`` — notas de voz con la voz de un Met (scope ``audio:generate``).
    **Debita Energía** según el largo del texto y el nivel de calidad de la voz
    (``quality``). Una key de test no la ejerce."""

    def __init__(self, client: MetClient):
        self._client = client

    def generate(self, met_id: int, text: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Locuta ``text`` con la voz asignada al Met y devuelve la URL del audio."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST", f"/workspaces/{ws}/audio/generate", body={"met_id": met_id, "text": text}
        )


class VariablesResource:
    """``met.variables`` — variables del workspace y definiciones de campos de contacto
    (scopes ``variables:read``/``variables:write``)."""

    def __init__(self, client: MetClient):
        self._client = client

    def field_definitions(self) -> List[Dict[str, Any]]:
        """Campos personalizados de contacto del workspace (con sus opciones)."""
        return self._client.request("GET", "/variables/field-definitions")

    def create_field_definition(
        self,
        *,
        field_key: str,
        label: str,
        type: str,
        description: Optional[str] = None,
        options: Optional[List[str]] = None,
    ) -> Dict[str, Any]:
        return self._client.request(
            "POST",
            "/variables/field-definitions",
            body={"field_key": field_key, "label": label, "type": type, "description": description, "options": options},
        )

    def update_field_definition(self, definition_id: int, **params: Any) -> Dict[str, Any]:
        return self._client.request("PATCH", f"/variables/field-definitions/{definition_id}", body=params)

    def delete_field_definition(self, definition_id: int) -> Any:
        return self._client.request("DELETE", f"/variables/field-definitions/{definition_id}")

    def list(self) -> List[Dict[str, Any]]:
        """Variables de negocio del workspace."""
        return self._client.request("GET", "/variables")

    def create(
        self,
        *,
        name: str,
        value: Any,
        type: str = "text",
        description: Optional[str] = None,
        encrypted: Optional[bool] = None,
    ) -> Dict[str, Any]:
        return self._client.request(
            "POST",
            "/variables",
            body={"name": name, "type": type, "value": value, "description": description, "is_encrypted": encrypted},
        )

    def retrieve(self, variable_id: int) -> Dict[str, Any]:
        """Una variable del workspace por su id."""
        return self._client.request("GET", f"/variables/{variable_id}")

    def update(self, variable_id: int, **params: Any) -> Dict[str, Any]:
        body: Dict[str, Any] = {}
        if "value" in params:
            body["value"] = params["value"]
        if "description" in params:
            body["description"] = params["description"]
        if "encrypted" in params:
            body["is_encrypted"] = params["encrypted"]
        return self._client.request("PUT", f"/variables/{variable_id}", body=body)

    def delete(self, variable_id: int) -> Any:
        return self._client.request("DELETE", f"/variables/{variable_id}")

    def set(self, name: str, value: Any, *, type: str = "text", encrypted: Optional[bool] = None) -> Dict[str, Any]:
        """Upsert por nombre: actualiza si existe, si no la crea."""
        existing = next((v for v in self.list() if v.get("name") == name), None)
        if existing:
            return self.update(existing["id"], value=value, encrypted=encrypted)
        return self.create(name=name, value=value, type=type, encrypted=encrypted)

    def available(self) -> Any:
        """Variables disponibles para interpolar (sistema + workspace), sin valores sensibles."""
        return self._client.request("GET", "/variables/available")

    def resolve(self, body: Dict[str, Any]) -> Any:
        """Resuelve plantillas ``{{var}}`` contra las variables del workspace."""
        return self._client.request("POST", "/variables/resolve", body=body)


class ImagesResource:
    """``met.images`` — generación y edición de imágenes/video (scope ``images:generate``,
    key live ``met_live_``). Cada operación DEBITA energía al workspace.

    El ``model`` de la respuesta es el **nivel** con que se generó (``agil``,
    ``brillante`` o ``genio``), nunca el modelo del proveedor (contrato 3.55.0)."""

    def __init__(self, client: MetClient):
        self._client = client

    def generate(
        self,
        prompt: str,
        *,
        model: Optional[str] = None,
        aspect_ratio: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/images/generate",
            body={"prompt": prompt, "model": model, "aspect_ratio": aspect_ratio},
        )

    def edit(
        self,
        prompt: str,
        image_base64: str,
        *,
        model: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/images/edit",
            body={"prompt": prompt, "image_base64": image_base64, "model": model},
        )

    def video(
        self,
        prompt: str,
        *,
        image_base64: Optional[str] = None,
        duration_seconds: Optional[int] = None,
        model: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/images/video",
            body={
                "prompt": prompt,
                "image_base64": image_base64,
                "duration_seconds": duration_seconds,
                "model": model,
            },
        )


class SnapshotsResource:
    """``met.snapshots`` — Marketplace de Plantillas: descubrir e instalar
    implementaciones completas de un vertical (scopes ``snapshots:read``/``snapshots:install``)."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(self, *, vertical: Optional[str] = None, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/snapshot-catalog", query={"vertical": vertical})

    def retrieve(self, slug: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/snapshot-catalog/{quote(slug, safe='')}")

    def claim(self, snapshot_id: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Reclama acceso gratuito a una plantilla (solo plantillas gratuitas)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/snapshot-catalog/{snapshot_id}/claim", body={})

    def submit(self, snapshot_id: str, *, workspace_id: Optional[int] = None) -> Any:
        """Envía un snapshot propio a revisión editorial (scope ``snapshots:publish``).

        Lo aprueba —o no— el equipo de Meteor: enviarlo no lo publica.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/snapshots/{snapshot_id}/submit", body={})

    def install(
        self,
        snapshot_id: str,
        *,
        variables: Optional[Dict[str, Any]] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Instala la última versión lista de una plantilla (aditivo, idempotente)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST", f"/workspaces/{ws}/snapshots/{snapshot_id}/install", body={"variables": variables or {}}
        )


class WhatsAppChannel:
    """``met.channels.whatsapp`` — envío saliente por WhatsApp (scope ``channels:send``).

    Todos los envíos van a un ``contact_id`` del CRM (no a un número crudo).
    """

    def __init__(self, client: MetClient):
        self._client = client

    def list_lines(self, channel_id: str) -> Dict[str, Any]:
        """Líneas del canal (scope ``channels:read``), sin credenciales.

        El ``sender_line_id`` de cada una es lo que acepta ``send_template`` para
        elegir desde qué número sale la plantilla.
        """
        return self._client.request("GET", f"/channels/{channel_id}/whatsapp/lines")

    def alerts(
        self,
        channel_id: str,
        *,
        days: Optional[int] = None,
        limit: Optional[int] = None,
        starting_after: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Avisos de Meta sobre la cuenta, los números y las plantillas del canal,
        del más nuevo al más viejo (scope ``channels:read``). Devuelve
        ``{data, has_more, next_cursor}``."""
        return self._client.request(
            "GET",
            f"/channels/{channel_id}/whatsapp/alerts",
            query={"days": days, "limit": limit, "starting_after": starting_after},
        )

    def line_health(self, channel_id: str, line_id: str) -> Dict[str, Any]:
        """Le pregunta a Meta, en el momento, si la línea puede enviar
        (``can_send_message``), su calidad, su límite y qué la limita (scope
        ``channels:read``). No es para sondear: cada llamada va a Meta."""
        return self._client.request("GET", f"/channels/{channel_id}/whatsapp/lines/{line_id}/health")

    def message_status(self, channel_id: str, wa_message_id: str) -> Dict[str, Any]:
        """Si un mensaje que enviaste llegó (scope ``channels:read``, contrato
        3.141.0): ``status`` (``sent``, ``delivered``, ``read``, ``failed``…) y,
        si falló, ``error_code`` y ``error`` (131026 = el número no tiene WhatsApp
        o no puede recibir). Un envío con ``success`` solo quiere decir que
        WhatsApp lo aceptó; el rechazo llega después. ``wa_message_id`` es el del
        envío."""
        return self._client.request(
            "GET",
            f"/channels/{channel_id}/whatsapp/messages/{quote(str(wa_message_id), safe='')}",
        )

    def update_line(self, channel_id: str, line_id: str, **body: Any) -> Dict[str, Any]:
        """Cambia el ``alias`` y/o el flujo de entrada (``flow_id``) de una línea.

        Lo que no mandes no cambia. ``flow_id=None`` quita el flujo propio y la
        línea hereda el de su cuenta de WhatsApp o, si no tiene, el del canal: la
        respuesta trae ``effective_flow_id`` y ``effective_flow_source``.
        ``line_id`` es el ``sender_line_id`` de :meth:`list_lines`.

        El Met de la línea lo decide el flujo vinculado. Scope ``channels:write``.
        """
        return self._client.request(
            "PATCH", f"/channels/{channel_id}/whatsapp/lines/{line_id}", body=body
        )

    def send_reaction(self, channel_id: str, **params: Any) -> Dict[str, Any]:
        """Reacciona con un emoji a un mensaje (``emoji=''`` quita la reacción)."""
        return self._client.request("POST", f"/channels/{channel_id}/whatsapp/send-reaction", body=params)

    def send_reply(self, channel_id: str, **params: Any) -> Dict[str, Any]:
        """Responde citando un mensaje previo (quote bubble)."""
        return self._client.request("POST", f"/channels/{channel_id}/whatsapp/send-reply", body=params)

    def send_location(self, channel_id: str, **params: Any) -> Dict[str, Any]:
        return self._client.request("POST", f"/channels/{channel_id}/whatsapp/send-location", body=params)

    def send_contact_card(self, channel_id: str, **params: Any) -> Dict[str, Any]:
        return self._client.request("POST", f"/channels/{channel_id}/whatsapp/send-contact", body=params)

    def send_template(self, channel_id: str, *, dry_run: bool = False, **params: Any) -> Dict[str, Any]:
        """Envía una plantilla HSM aprobada. ``dry_run=True`` la resuelve sin enviar.

        ``sender_line_id`` (de ``list_lines``) elige la línea que envía.
        """
        return self._client.request(
            "POST",
            f"/channels/{channel_id}/whatsapp/send-template",
            body=params,
            query={"dry_run": "true"} if dry_run else None,
        )

    def send_buttons(self, channel_id: str, **params: Any) -> Dict[str, Any]:
        """Mensaje interactivo con botones de respuesta rápida (1 a 3)."""
        return self._client.request("POST", f"/channels/{channel_id}/whatsapp/send-buttons", body=params)

    def send_list(self, channel_id: str, **params: Any) -> Dict[str, Any]:
        """Mensaje interactivo tipo lista (menú con secciones y filas)."""
        return self._client.request("POST", f"/channels/{channel_id}/whatsapp/send-list", body=params)


class ChannelsResource:
    """``met.channels`` — canales de mensajería: listarlos y enviar por WhatsApp."""

    def __init__(self, client: MetClient):
        self._client = client
        self.whatsapp = WhatsAppChannel(client)

    def list(self, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        """Los canales del workspace, con su ``id``.

        Empieza por acá: todos los envíos de ``met.channels.whatsapp`` piden un
        ``channel_id``, y este es el único lugar donde averiguarlo.
        Scope ``channels:read``.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/channels")

    def status(self, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Si WhatsApp, Instagram, Messenger y correo están conectados, con qué cuenta
        (número, @usuario, Página o casilla) y su salud: ``ok``, ``attention`` o
        ``disconnected``, con el motivo en ``reason``. Sale de lo último sincronizado.

        Conectar y desconectar siguen en el panel. No trae credenciales.
        Scope ``channels:read``.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/channels/status")

    def get_config(self, channel_id: Any) -> Dict[str, Any]:
        """Configuración operativa de un canal, para auditarlo: estado, flujo
        vinculado, enrutamiento, Mets y la configuración de cada línea (con el
        flujo que de verdad se aplica a lo que entra).

        Solo lectura: no repara ni crea nada, y nunca devuelve tokens ni
        secretos. ``channel_id`` es el id numérico o el tipo (``"whatsapp"``).
        Un canal de otro workspace responde 404, igual que uno inexistente.
        Scope ``channels:read``.
        """
        return self._client.request("GET", f"/channels/{channel_id}/config")

    def create_template(self, channel_id: int, **body: Any) -> Dict[str, Any]:
        """Crea una plantilla de WhatsApp y la manda a revisión de Meta.

        **La plantilla pertenece a la cuenta de WhatsApp (WABA), no al número**:
        una vez aprobada queda disponible para TODOS los números de esa cuenta.
        Si omites ``waba_id`` se crea en la cuenta primaria, que puede no ser la
        del número desde el que piensas enviar; los ``waba_id`` conectados los
        devuelve :meth:`templates`.

        Vuelve de inmediato con ``template_status='PENDING'``: Meta resuelve
        después y lo normal es que tarde. Para enterarte sin estar preguntando,
        suscríbete a ``channel.template.approved`` y ``channel.template.rejected``
        —el de rechazo trae el motivo— y también a
        ``channel.template.status_updated``, donde caen las pausas y las
        inhabilitaciones de plantillas que ya estaban funcionando.

        Un encabezado con imagen, video o documento necesita una muestra: pásala
        como ``sample_url`` dentro del componente ``HEADER``. Tiene que ser
        ``https`` y accesible desde internet.

        Pide scope ``channels:manage``, y una clave de prueba NO alcanza: esto
        crea una plantilla real en la cuenta de tu cliente.
        """
        return self._client.request("POST", f"/channels/{channel_id}/templates", body=body)

    def update_template(self, channel_id: int, template_id: str, **body: Any) -> Dict[str, Any]:
        """Edita los ``components`` y/o la ``category`` de una plantilla sin
        cambiarle el nombre, así los flujos que la usan no se tocan.

        ``name`` y ``language`` no se editan. ``components`` reemplaza los
        bloques completos: parte de los que devuelve :meth:`templates`. Con
        ``waba_id`` la busca solo en esa cuenta de WhatsApp.

        Vuelve a revisión de Meta: mira ``template_status`` en la respuesta. Si
        Meta no permite el cambio, ``400 template_edit_rejected`` con su motivo.
        Comparte el tope por hora con :meth:`create_template`.
        Scope ``channels:manage``.
        """
        return self._client.request("PATCH", f"/channels/{channel_id}/templates/{template_id}", body=body)

    def delete_template(self, channel_id: int, name: str, *, waba_id: Optional[str] = None) -> Dict[str, Any]:
        """Borra una plantilla por nombre.

        Deja de existir para **todos los números** de esa cuenta de WhatsApp.
        Scope ``channels:manage``.
        """
        return self._client.request(
            "DELETE",
            f"/channels/{channel_id}/templates",
            body={"name": name, "waba_id": waba_id},
        )

    def templates(self, channel_id: int, **params: Any) -> Dict[str, Any]:
        """Las plantillas de WhatsApp que este canal puede enviar.

        ``send_template`` exige el ``name`` y el ``language`` exactos de una
        plantilla aprobada por Meta: acá los lees. La lista se le pide a Meta en
        el momento, sin caché, así que una recién aprobada aparece de inmediato.

        Mira siempre ``accounts``: si una de tus cuentas de WhatsApp no
        respondió, la lista llega incompleta y con ``200``, no con error.
        Scope ``channels:read``.
        """
        return self._client.request("GET", f"/channels/{channel_id}/templates", query=params)


class ConversationsResource:
    """``met.conversations`` — LECTURA de las conversaciones del workspace
    (scope ``conversations:read``). Enviar mensajes es vía ``met.runs`` (§3.10).

    Aquí viven también los **atajos**: las respuestas guardadas que una persona
    del equipo inserta de un golpe en el chat. Son contenido del workspace, no
    salen a ningún tercero, y por eso alcanzan con ``conversations:read`` para
    leerlos y ``conversations:write`` para editarlos.
    """

    def __init__(self, client: MetClient):
        self._client = client

    def quick_replies(self) -> List[Dict[str, Any]]:
        """Los atajos del workspace. Scope ``conversations:read``."""
        return self._client.request("GET", "/quick-replies")

    def create_quick_reply(self, **body: Any) -> Dict[str, Any]:
        """Crea un atajo. Scope ``conversations:write``."""
        return self._client.request("POST", "/quick-replies", body=body)

    def update_quick_reply(self, quick_reply_id: str, **body: Any) -> Dict[str, Any]:
        """Edita un atajo. Solo viajan los campos que mandes. Scope ``conversations:write``."""
        return self._client.request("PATCH", f"/quick-replies/{quick_reply_id}", body=body)

    def import_quick_replies(self, *, rows: List[Dict[str, Any]], dry_run: bool = False) -> Dict[str, Any]:
        """Crea o actualiza atajos en lote (por ``shortcut``, sin mayúsculas); nunca borra.

        Con ``dry_run=True`` solo dice qué pasaría con cada fila. Scope ``conversations:write``.
        """
        return self._client.request("POST", "/quick-replies/import", body={"rows": rows, "dry_run": dry_run})

    def delete_quick_reply(self, quick_reply_id: str) -> Dict[str, Any]:
        """Borra un atajo. Scope ``conversations:write``."""
        return self._client.request("DELETE", f"/quick-replies/{quick_reply_id}")

    def closing_reasons(self) -> Dict[str, Any]:
        """Los motivos de cierre de la cuenta, el modo y la lista sugerida. Scope ``conversations:read``."""
        return self._client.request("GET", "/closing-reasons")

    def set_closing_reasons(self, *, mode: str, reasons: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Reemplaza la lista de motivos, en orden; uno que no viene queda archivado, nunca se borra.

        ``mode``: ``no``, ``opcional`` u ``obligatorio``. Scope ``conversations:write``.
        """
        return self._client.request("PUT", "/closing-reasons", body={"mode": mode, "reasons": reasons})

    def list(self, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/conversations")

    def iterate(self, *, limit: Optional[int] = None, workspace_id: Optional[int] = None) -> Iterator[Dict[str, Any]]:
        """Itera TODAS las conversaciones (auto-paginado), de la más nueva a la más vieja
        por creación. ``list()`` las ordena por la última actividad y se corta en 50."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.paginate_list(f"/workspaces/{ws}/conversations", query={"limit": limit})

    def main(self, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Obtiene (o crea) la conversación principal del workspace."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/conversations/main")

    def messages(self, conversation_id: int, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/conversations/{conversation_id}/messages")

    def iterate_messages(
        self, conversation_id: int, *, limit: Optional[int] = None, workspace_id: Optional[int] = None
    ) -> Iterator[Dict[str, Any]]:
        """Itera TODOS los mensajes del hilo principal (auto-paginado). Va hacia atrás: la
        primera página son los más recientes y cada página siguiente, los anteriores;
        dentro de cada página el orden es cronológico."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.paginate_list(
            f"/workspaces/{ws}/conversations/{conversation_id}/messages", query={"limit": limit}
        )

    def thread_messages(self, thread_id: int, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        """Mensajes de un hilo (thread) del orquestador dentro de una conversación."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/threads/{thread_id}/messages")


class BroadcastsResource:
    """``met.broadcasts`` — difusiones: ejecutar un flujo publicado sobre un segmento de
    contactos. Leer requiere ``channels:read``; crear/editar/cancelar, ``channels:send``."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(self, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/broadcasts")

    def iterate(self, *, limit: Optional[int] = None, workspace_id: Optional[int] = None) -> Iterator[Dict[str, Any]]:
        """Itera TODAS las difusiones (auto-paginado). Cada plantilla trae sus corridas en
        ``runs``; ``list()`` se corta en 500 filas."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.paginate_list(f"/workspaces/{ws}/broadcasts", query={"limit": limit})

    def retrieve(self, broadcast_id: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/broadcasts/{broadcast_id}")

    def recipients(
        self,
        broadcast_id: str,
        *,
        limit: Optional[int] = None,
        starting_after: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Una página de destinatarios de una difusión (scope ``channels:read``).

        Cada fila trae el resultado REAL de su mensaje (``outcome``) y el acuse
        de WhatsApp aunque el flujo siga en curso. Sin nombres ni teléfonos.
        Sigue ``next_cursor`` en ``starting_after`` hasta que ``has_more`` sea
        falso, o usa :meth:`iterate_recipients`.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "GET",
            f"/workspaces/{ws}/broadcasts/{broadcast_id}/recipients",
            query={"paginate": "true", "limit": limit, "starting_after": starting_after},
        )

    def iterate_recipients(
        self, broadcast_id: str, *, limit: Optional[int] = None, workspace_id: Optional[int] = None
    ) -> Iterator[Dict[str, Any]]:
        """Itera TODOS los destinatarios de una difusión (auto-paginado)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.paginate_list(
            f"/workspaces/{ws}/broadcasts/{broadcast_id}/recipients", query={"limit": limit}
        )

    def preview_count(
        self, filters: Optional[List[Dict[str, Any]]] = None, *, workspace_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """Cuenta los contactos que cumplen un segmento, sin crear nada.

        Trae ``silenced_count``: cuántos de ellos quedarían silenciados (piloto
        en pausa, apagado o «Hablar con humano») y no recibirían nada.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST", f"/workspaces/{ws}/broadcasts/preview-count", body={"filters": filters or []}
        )

    def create(self, *, workspace_id: Optional[int] = None, **params: Any) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/broadcasts", body=params)

    def preview_lista(self, *, workspace_id: Optional[int] = None, **base: Any) -> Dict[str, Any]:
        """Vista previa de una difusión a una base subida: filas válidas y descartadas,
        sin enviar nada ni crear contactos (scope ``channels:send``)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/broadcasts/lista/preview", body=base)

    def create_lista(self, *, workspace_id: Optional[int] = None, **params: Any) -> Dict[str, Any]:
        """Crea una difusión a una base subida (teléfonos que no son contactos). No crea
        contactos: el contacto nace cuando la persona contesta (scope ``channels:send``)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/broadcasts/lista", body=params)

    def update(self, broadcast_id: str, *, workspace_id: Optional[int] = None, **params: Any) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("PUT", f"/workspaces/{ws}/broadcasts/{broadcast_id}", body=params)

    def cancel(self, broadcast_id: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/broadcasts/{broadcast_id}/cancel")

    def remove(self, broadcast_id: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("DELETE", f"/workspaces/{ws}/broadcasts/{broadcast_id}")


class TeamResource:
    """``met.team`` — las personas del workspace (scope ``members:read``).

    Sirve para traducir los ``user_id`` de eventos, asignaciones y
    conversaciones al nombre del asesor. Incluye a las personas desactivadas
    (``is_active`` falso), porque siguen apareciendo en el historial. Nunca trae
    datos de acceso.
    """

    def __init__(self, client: MetClient):
        self._client = client

    def list(
        self,
        *,
        limit: Optional[int] = None,
        starting_after: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Una página del equipo, ordenada por ``id``.

        Sigue ``next_cursor`` en ``starting_after`` hasta que ``has_more`` sea
        falso, o usa :meth:`iterate`.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "GET", f"/workspaces/{ws}/team", query={"limit": limit, "starting_after": starting_after}
        )

    def iterate(self, *, limit: Optional[int] = None, workspace_id: Optional[int] = None) -> Iterator[Dict[str, Any]]:
        """Itera TODO el equipo (auto-paginado)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.paginate(f"/workspaces/{ws}/team", query={"limit": limit})


class AutomationsResource:
    """``met.automations`` — disparadores del workspace (scopes ``automations:read``/
    ``automations:write``). Conectan un ``trigger_type`` (evento) con una acción
    (ejecutar un flujo o llenar un campo IA), opcionalmente filtrada por
    ``conditions``. Ya no disparan tareas: una tarea es un checklist de personas."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(self, *, task_id: Optional[str] = None, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        """Lista las automatizaciones.

        ``task_id`` está **deprecado** (contrato 3.55.0, se retira el 2027-04-22): una
        automatización ya no dispara tareas, así que con él la lista sale vacía.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/automations", query={"task_id": task_id})

    def retrieve(self, automation_id: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/automations/{automation_id}")

    def create(self, *, name: str, trigger_type: str, workspace_id: Optional[int] = None, **fields: Any) -> Dict[str, Any]:
        """Crea una automatización. Requiere ``name`` y ``trigger_type``."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST", f"/workspaces/{ws}/automations", body={"name": name, "trigger_type": trigger_type, **fields}
        )

    def update(self, automation_id: str, *, workspace_id: Optional[int] = None, **fields: Any) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("PATCH", f"/workspaces/{ws}/automations/{automation_id}", body=fields)

    def set_enabled(self, automation_id: str, enabled: bool, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Atajo para habilitar/deshabilitar sin tocar el resto de la config."""
        return self.update(automation_id, enabled=enabled, workspace_id=workspace_id)

    def remove(self, automation_id: str, *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("DELETE", f"/workspaces/{ws}/automations/{automation_id}")

    # ── Procesos administrados (``is_system_managed``) ──────────────────────
    #
    # Los seis métodos de acá abajo NO sirven para cualquier automatización: son
    # la superficie de los **procesos administrados**, las filas que Meteor
    # instala y versiona en el workspace. Una automatización que creaste tú con
    # ``create()`` responde ``400`` en casi todos ellos, y eso es el contrato, no
    # una falla de la key.

    def runs(
        self,
        automation_id: str,
        *,
        limit: Optional[int] = None,
        workspace_id: Optional[int] = None,
    ) -> List[Dict[str, Any]]:
        """Historial sanitizado de un proceso administrado, de la corrida más
        reciente hacia atrás. ``limit`` va entre 1 y 100 (default del server: 20).

        ⚠️ **Solo procesos administrados.** Si la automatización no es
        ``is_system_managed`` esto responde **``400`` (MetInvalidRequestError)**,
        no una lista vacía: las automatizaciones normales no llevan historial de
        corridas. Para el historial de un flujo, ``met.flows.list_runs(flow_id)``.

        ⚠️ El run sintético que devuelve :meth:`run_now` sobre un proceso de tipo
        ``flow`` **nunca aparece acá** — ese vive en ``met.flows.find_run(run_id)``.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "GET", f"/workspaces/{ws}/automations/{automation_id}/runs", query={"limit": limit}
        )

    def run_now(
        self,
        automation_id: str,
        *,
        input: Optional[Dict[str, Any]] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Dispara ya mismo un proceso administrado que admite ejecución manual
        (scope ``automations:execute``).

        ⚠️ **Dos formas de respuesta, según qué ejecuta el proceso.**

        - ``action_kind="system_job"`` → devuelve la corrida real, la misma fila
          que después vas a ver en :meth:`runs`.
        - ``action_kind="flow"`` → devuelve un run **sintético** con
          ``status="processing"`` y un ``id`` que es el del *flow run*, no el de
          una corrida administrada. Ese ``id`` **nunca** va a aparecer en
          :meth:`runs`; para seguirlo hay que consultar
          ``met.flows.find_run(run["id"])``
          (``GET /workspaces/{ws}/flow-runs/{run_id}``). Buscarlo en :meth:`runs`
          devuelve siempre vacío y no es un error de tu key.

        Responde ``400`` si el proceso está pausado, si no admite ejecución
        manual (``action_config.manual_run is not True``) o si es un flujo no
        programado.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/automations/{automation_id}/run-now",
            body={"input": input or {}},
        )

    def update_schedule(
        self,
        automation_id: str,
        recurrence_pattern: str,
        *,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Cambia el horario de un proceso administrado recurrente.

        ``recurrence_pattern`` es un cron **seguro** de cinco partes: hora fija y
        días de la semana (``"0 12 * * 1-6"``). El día del mes y el mes tienen que
        ir en ``*``; cualquier otra cosa responde ``400``.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "PATCH",
            f"/workspaces/{ws}/automations/{automation_id}/schedule",
            body={"recurrence_pattern": recurrence_pattern},
        )

    def update_configuration(
        self,
        automation_id: str,
        *,
        expected_revision: int,
        workspace_id: Optional[int] = None,
        **fields: Any,
    ) -> Dict[str, Any]:
        """Actualiza los campos editables de un proceso administrado con control
        de versión optimista.

        ``expected_revision`` es la revisión que traía la fila cuando la leíste:
        si alguien la cambió en el medio, la llamada falla en vez de pisar el
        cambio ajeno. Qué se puede tocar lo dice ``capabilities.editable_fields``
        de la propia automatización. Campos aceptados hoy: ``recurrence_pattern``
        y ``flow_id`` (``flow_id=None`` desconecta el flujo — a diferencia del
        resto del SDK, acá ``None`` sí se manda).
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "PATCH",
            f"/workspaces/{ws}/automations/{automation_id}/configuration",
            body={"expected_revision": expected_revision, **fields},
        )

    def restore_configuration(
        self,
        automation_id: str,
        *,
        expected_revision: int,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Vuelve la configuración del proceso a la que publicó Meteor,
        deshaciendo lo que se editó encima. Mismo control de versión que
        :meth:`update_configuration`. Solo aplica si ``capabilities.can_restore``
        es ``True``.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/automations/{automation_id}/configuration/restore",
            body={"expected_revision": expected_revision},
        )

    def configuration_history(
        self,
        automation_id: str,
        *,
        limit: Optional[int] = None,
        workspace_id: Optional[int] = None,
    ) -> List[Dict[str, Any]]:
        """Historial de cambios de configuración administrada (quién tocó qué y
        cuándo), del más reciente hacia atrás. ``limit`` entre 1 y 100 (default
        del server: 20).
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "GET",
            f"/workspaces/{ws}/automations/{automation_id}/configuration/history",
            query={"limit": limit},
        )

    def catalog(self) -> Any:
        """Catálogo de tipos de disparador disponibles (para construir automatizaciones)."""
        return self._client.request("GET", "/trigger-catalog")


class SkillsResource:
    """``met.skills`` — Skills del workspace (scopes ``skills:read``/``skills:manage``).

    Una Skill es una capacidad empaquetada (tools/MCPs + credenciales) que se
    activa en el workspace y se vincula a un Met. Cubre descubrir, activar/
    desactivar, credenciales, MCPs y el vínculo con cada Met.
    """

    def __init__(self, client: MetClient):
        self._client = client

    # ── Descubrir ──

    def all(self) -> List[Dict[str, Any]]:
        """Todas las Skills visibles para la key (ruta plana)."""
        return self._client.request("GET", "/skills/all")

    def active(self, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/skills/active")

    def system(self, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/system-skills")

    def marketplace(self, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/marketplace/skills")

    def status(self, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        """Estado (activa/credenciales/salud) de TODAS las Skills del workspace."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/skills/status")

    def skill_status(self, skill_id: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/skills/{skill_id}/status")

    # ── Ciclo de vida ──

    def activate(self, skill_id: str, *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST", f"/workspaces/{ws}/skills/{skill_id}/activate", no_idempotency=True, retry_safe=True
        )

    def deactivate(self, skill_id: str, *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST", f"/workspaces/{ws}/skills/{skill_id}/deactivate", no_idempotency=True, retry_safe=True
        )

    def set_credentials(self, skill_id: str, credentials: Dict[str, Any], *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("PUT", f"/workspaces/{ws}/skills/{skill_id}/credentials", body=credentials)

    def test(self, skill_id: str, body: Optional[Dict[str, Any]] = None, *, workspace_id: Optional[int] = None) -> Any:
        """Deprecado: deja de responder el 2027-04-08. No ejecutaba la habilidad. Usa ``runs.create`` con un Met que la tenga."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/skills/{skill_id}/test", body=body or {})

    def remove(self, skill_id: str, *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("DELETE", f"/workspaces/{ws}/skills/{skill_id}")

    # ── MCPs de la Skill ──

    def mcps(self, skill_id: str, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/skills/{skill_id}/mcps")

    def set_mcps(self, skill_id: str, body: Dict[str, Any], *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("PUT", f"/workspaces/{ws}/skills/{skill_id}/mcps", body=body)

    def update_mcp(self, skill_id: str, mcp_id: str, body: Dict[str, Any], *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("PUT", f"/workspaces/{ws}/skills/{skill_id}/mcps/{mcp_id}", body=body)

    def remove_mcp(self, skill_id: str, mcp_id: str, *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("DELETE", f"/workspaces/{ws}/skills/{skill_id}/mcps/{mcp_id}")

    # ── Vínculo Met ↔ Skill (workspace-scoped) ──

    def for_agent(self, agent_id: int, *, workspace_id: Optional[int] = None) -> List[Dict[str, Any]]:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/agents/{agent_id}/skills")

    def link_to_agent(self, agent_id: int, skill_id: str, *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST", f"/workspaces/{ws}/agents/{agent_id}/skills/{skill_id}/link", no_idempotency=True,
            retry_safe=True,
        )

    def unlink_from_agent(self, agent_id: int, skill_id: str, *, workspace_id: Optional[int] = None) -> Any:
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("DELETE", f"/workspaces/{ws}/agents/{agent_id}/skills/{skill_id}")

    def batch_for_agent(
        self,
        agent_id: int,
        operations: List[Dict[str, Any]],
        *,
        workspace_id: Optional[int] = None,
    ) -> Any:
        """Aplica en lote el estado final de varias Skills vinculadas a un Met."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "PUT",
            f"/workspaces/{ws}/agents/{agent_id}/skills/batch",
            body={"operations": operations},
        )


class AgentGroupsResource:
    """``met.agent_groups`` — grupos de Mets: agrupan agentes y gestionan las
    membresías de usuarios que los pueden operar."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(self) -> List[Dict[str, Any]]:
        return self._client.request("GET", "/agent-groups")

    def create(self, body: Dict[str, Any]) -> Dict[str, Any]:
        return self._client.request("POST", "/agent-groups", body=body)

    def rename(self, group_id: int, name: str) -> Dict[str, Any]:
        return self._client.request("PATCH", f"/agent-groups/{group_id}", body={"name": name})

    def set_auto_assign(self, group_id: int, enabled: bool) -> Dict[str, Any]:
        """Activa o desactiva el reparto round-robin entre los miembros del grupo."""
        return self._client.request(
            "PATCH", f"/agent-groups/{group_id}/auto-assign", body={"enabled": enabled}
        )

    def set_assignment_rules(self, group_id: int, rules: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Reemplaza las reglas de asignación del grupo (lista ordenada; gana la
        primera que coincide con los datos del contacto). ``[]`` las borra."""
        return self._client.request(
            "PUT", f"/agent-groups/{group_id}/assignment-rules", body={"rules": rules}
        )

    def set_topics(self, group_id: int, topics: List[str]) -> Dict[str, Any]:
        """Reemplaza los temas del grupo (turnos por tema): cada tema lleva su propio
        turno con los mismos miembros. ``[]`` vuelve a una sola fila."""
        return self._client.request(
            "PUT", f"/agent-groups/{group_id}/topics", body={"topics": topics}
        )

    def delete(self, group_id: int) -> Any:
        return self._client.request("DELETE", f"/agent-groups/{group_id}")

    def members(self, group_id: int) -> List[Dict[str, Any]]:
        return self._client.request("GET", f"/agent-groups/{group_id}/members")

    def add_member(self, group_id: int, user_id: int) -> Any:
        return self._client.request("POST", f"/agent-groups/{group_id}/members", body={"user_id": user_id})

    def remove_member(self, group_id: int, user_id: int) -> Any:
        return self._client.request("DELETE", f"/agent-groups/{group_id}/members/{user_id}")


class ContactTagsResource:
    """``met.contact_tags`` — definiciones de etiquetas de contacto del workspace
    (crear/renombrar/borrar). Para las etiquetas de UN contacto, ``met.contacts.add_tag``."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(self) -> List[Dict[str, Any]]:
        return self._client.request("GET", "/contact-tags")

    def create(self, body: Dict[str, Any]) -> Dict[str, Any]:
        return self._client.request("POST", "/contact-tags", body=body)

    def rename(self, tag_id: int, name: str) -> Dict[str, Any]:
        return self._client.request("PATCH", f"/contact-tags/{tag_id}", body={"name": name})

    def delete(self, tag_id: int) -> Any:
        return self._client.request("DELETE", f"/contact-tags/{tag_id}")


# ── Portal B2/B3/B6: agenda, aprobaciones, widget web, Lead Ads y Campo IA ──────


def _sin_nulos(campos: Dict[str, Any]) -> Dict[str, Any]:
    """Quita los ``None``: el SDK de TypeScript no manda lo que no se pasó
    (``undefined`` no se serializa) y ``json.dumps`` lo mandaría como ``null``."""
    return {k: v for k, v in campos.items() if v is not None}


class AgendaBookingsResource:
    """``met.agenda.bookings`` — las citas del workspace. Leer pide ``agenda:read``;
    crear, reprogramar y cancelar piden ``agenda:write`` (no corre con una key de
    test: va al calendario conectado y le escribe al contacto). Para enterarte sin
    consultar, suscríbete a ``booking.created``, ``booking.updated`` y
    ``booking.cancelled``."""

    def __init__(self, client: MetClient):
        self._client = client

    def list(
        self,
        *,
        from_: Optional[str] = None,
        to: Optional[str] = None,
        contact_id: Optional[int] = None,
        resource_id: Optional[int] = None,
        status: Optional[str] = None,
        limit: Optional[int] = None,
        starting_after: Optional[int] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Una página de citas, ordenadas por inicio de la más antigua a la más reciente.

        ``from_`` y ``to`` son instantes ISO 8601 con zona (``from`` es palabra
        reservada en Python). Sin ``from_`` empieza por las ya pasadas: pásalo para
        ver solo las próximas. ``status``: ``confirmed``, ``cancelled``,
        ``rescheduled``, ``no_show`` o ``completed``. ``limit`` va de 1 a 100 (20 por
        defecto); ``starting_after`` es el ``id`` de la última cita de la página anterior.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "GET",
            f"/workspaces/{ws}/agenda/bookings",
            query=_query_de_citas(from_, to, contact_id, resource_id, status, limit, starting_after),
        )

    def iterate(
        self,
        *,
        from_: Optional[str] = None,
        to: Optional[str] = None,
        contact_id: Optional[int] = None,
        resource_id: Optional[int] = None,
        status: Optional[str] = None,
        limit: Optional[int] = None,
        workspace_id: Optional[int] = None,
    ) -> Iterator[Dict[str, Any]]:
        """Todas las citas que cumplen los filtros, página por página."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.paginate(
            f"/workspaces/{ws}/agenda/bookings",
            query=_query_de_citas(from_, to, contact_id, resource_id, status, limit, None),
        )

    def retrieve(self, booking_id: int, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Una cita."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/agenda/bookings/{booking_id}")

    def create(
        self,
        *,
        event_type_id: int,
        contact_id: int,
        starts_at: str,
        resource_id: Optional[int] = None,
        modality: Optional[str] = None,
        notes: Optional[str] = None,
        idempotency_key: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Agenda un hueco para un contacto.

        ``starts_at`` y ``resource_id`` salen tal cual de un hueco de
        :meth:`AgendaResource.slots`; sin ``resource_id``, el primer recurso libre a
        esa hora. ``modality``: ``in_person`` o ``virtual``. Si el horario se tomó
        mientras tanto, el servidor responde 409 ``slot_unavailable`` y no crea nada;
        si el contacto ya tiene esa cita, 409 ``booking_exists`` con su ``booking_id``.
        Si no pasas ``idempotency_key``, el SDK genera una: un reintento de red no
        duplica la cita.

        ::

            huecos = met.agenda.slots(event_type_id=3, from_="2026-11-03", to="2026-11-07")["data"]
            cita = met.agenda.bookings.create(
                event_type_id=3,
                contact_id=4821,
                starts_at=huecos[0]["starts_at"],
                resource_id=huecos[0]["resource_id"],
            )
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/agenda/bookings",
            body=_sin_nulos({
                "event_type_id": event_type_id,
                "contact_id": contact_id,
                "starts_at": starts_at,
                "resource_id": resource_id,
                "modality": modality,
                "notes": notes,
            }),
            idempotency_key=idempotency_key,
        )

    def reschedule(
        self,
        booking_id: int,
        *,
        starts_at: str,
        resource_id: Optional[int] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Mueve una cita confirmada a otro horario (y opcionalmente a otro recurso).

        Errores (``code``): 404 ``booking_not_found`` o ``resource_not_found``; 409
        ``booking_not_confirmed`` (la cita ya no está confirmada) o ``slot_unavailable``
        (el horario se cruza con otra cita); 400 ``slot_in_past`` u ``outside_business_hours``.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/agenda/bookings/{booking_id}/reschedule",
            body=_sin_nulos({"starts_at": starts_at, "resource_id": resource_id}),
        )

    def cancel(
        self, booking_id: int, *, reason: Optional[str] = None, workspace_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """Cancela una cita confirmada. El motivo queda en sus notas. Una no
        confirmada responde 409 ``booking_not_confirmed``."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/agenda/bookings/{booking_id}/cancel",
            body=_sin_nulos({"reason": reason}),
        )


def _query_de_ejecuciones(
    limit: Optional[int],
    offset: Optional[int],
    from_: Optional[str],
    to: Optional[str],
    type_: Optional[str],
    met_id: Optional[int],
    line_id: Optional[str],
    run_id: Optional[str],
) -> Dict[str, Any]:
    return {
        "limit": limit,
        "offset": offset,
        "from": from_,
        "to": to,
        "type": type_,
        "met_id": met_id,
        "line_id": line_id,
        "run_id": run_id,
    }


def _query_de_citas(
    from_: Optional[str],
    to: Optional[str],
    contact_id: Optional[int],
    resource_id: Optional[int],
    status: Optional[str],
    limit: Optional[int],
    starting_after: Optional[int],
) -> Dict[str, Any]:
    return {
        "from": from_,
        "to": to,
        "contact_id": contact_id,
        "resource_id": resource_id,
        "status": status,
        "limit": limit,
        "starting_after": starting_after,
    }


class AgendaResource:
    """``met.agenda`` — la agenda del negocio: qué se puede agendar, los huecos
    libres y las citas (``met.agenda.bookings``). Es la misma agenda del panel y
    del Met."""

    def __init__(self, client: MetClient):
        self._client = client
        self.bookings = AgendaBookingsResource(client)

    def event_types(self, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Los servicios agendables. Su ``id`` es el ``event_type_id`` de :meth:`slots`
        y de ``bookings.create()``."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/agenda/event-types")

    def resources(self, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Las personas, sedes o salas que atienden."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/agenda/resources")

    def slots(
        self,
        *,
        event_type_id: int,
        from_: str,
        to: str,
        resource_id: Optional[int] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Los huecos libres de un servicio entre dos fechas locales (``YYYY-MM-DD``,
        hasta 31 días). ``from_`` lleva guion bajo porque ``from`` es palabra
        reservada en Python; en el wire viaja como ``from``."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "GET",
            f"/workspaces/{ws}/agenda/slots",
            query={
                "event_type_id": event_type_id,
                "from": from_,
                "to": to,
                "resource_id": resource_id,
            },
        )

    # ── Configurar la agenda (contrato 3.161.0): leer pide ``agenda:read``; escribir, ``agenda:write`` ──

    def create_resource(
        self,
        *,
        name: str,
        kind: Optional[str] = None,
        timezone: Optional[str] = None,
        address: Optional[str] = None,
        idempotency_key: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Crea una persona (``staff``, por defecto), sede (``location``) o sala (``asset``) que atiende citas."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/agenda/resources",
            body=_sin_nulos({"name": name, "kind": kind, "timezone": timezone, "address": address}),
            idempotency_key=idempotency_key,
        )

    def update_resource(
        self,
        resource_id: int,
        *,
        name: Optional[str] = None,
        kind: Optional[str] = None,
        timezone: Optional[str] = None,
        address: Optional[str] = None,
        is_active: Optional[bool] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Cambia solo lo que pasas. ``is_active=False`` lo retira sin borrar sus citas."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "PATCH",
            f"/workspaces/{ws}/agenda/resources/{resource_id}",
            body=_sin_nulos({"name": name, "kind": kind, "timezone": timezone, "address": address, "is_active": is_active}),
        )

    def create_event_type(
        self,
        *,
        name: str,
        description: Optional[str] = None,
        duration_min: Optional[int] = None,
        buffer_before_min: Optional[int] = None,
        buffer_after_min: Optional[int] = None,
        modality: Optional[str] = None,
        price: Optional[float] = None,
        resource_ids: Optional[List[int]] = None,
        idempotency_key: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Crea un servicio agendable. ``resource_ids`` dice quién lo atiende (vacío = cualquier recurso activo)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/agenda/event-types",
            body=_sin_nulos({
                "name": name,
                "description": description,
                "duration_min": duration_min,
                "buffer_before_min": buffer_before_min,
                "buffer_after_min": buffer_after_min,
                "modality": modality,
                "price": price,
                "resource_ids": resource_ids,
            }),
            idempotency_key=idempotency_key,
        )

    def update_event_type(
        self,
        event_type_id: int,
        *,
        name: Optional[str] = None,
        description: Optional[str] = None,
        duration_min: Optional[int] = None,
        buffer_before_min: Optional[int] = None,
        buffer_after_min: Optional[int] = None,
        modality: Optional[str] = None,
        price: Optional[float] = None,
        resource_ids: Optional[List[int]] = None,
        is_active: Optional[bool] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Cambia solo lo que pasas; ``resource_ids`` reemplaza la lista. ``is_active=False`` lo retira."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "PATCH",
            f"/workspaces/{ws}/agenda/event-types/{event_type_id}",
            body=_sin_nulos({
                "name": name,
                "description": description,
                "duration_min": duration_min,
                "buffer_before_min": buffer_before_min,
                "buffer_after_min": buffer_after_min,
                "modality": modality,
                "price": price,
                "resource_ids": resource_ids,
                "is_active": is_active,
            }),
        )

    def availability(self, *, resource_id: Optional[int] = None, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """El horario semanal en hora local del workspace. El del negocio sale con ``resource_id: None``."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/agenda/availability", query={"resource_id": resource_id})

    def set_availability(
        self,
        *,
        rules: List[Dict[str, Any]],
        resource_id: Optional[int] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Reemplaza el horario semanal COMPLETO de un recurso (o del negocio, sin ``resource_id``).

        Cada regla: ``{"weekday": 1, "start_time": "08:00", "end_time": "12:00"}`` (0 = domingo).
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "PUT",
            f"/workspaces/{ws}/agenda/availability",
            body=_sin_nulos({"resource_id": resource_id, "rules": rules}),
        )

    def overrides(
        self, *, from_: Optional[str] = None, to: Optional[str] = None, workspace_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """Feriados, cierres y horarios especiales entre dos fechas locales (``YYYY-MM-DD``)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/agenda/overrides", query={"from": from_, "to": to})

    def create_override(
        self,
        *,
        date: str,
        resource_id: Optional[int] = None,
        is_closed: Optional[bool] = None,
        start_time: Optional[str] = None,
        end_time: Optional[str] = None,
        idempotency_key: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Cierra un día (por defecto) o le pone horario especial (``is_closed=False`` con las dos horas)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/agenda/overrides",
            body=_sin_nulos({
                "date": date,
                "resource_id": resource_id,
                "is_closed": is_closed,
                "start_time": start_time,
                "end_time": end_time,
            }),
            idempotency_key=idempotency_key,
        )

    def blocks(
        self, *, from_: Optional[str] = None, to: Optional[str] = None, workspace_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """Los bloqueos de tiempo entre dos instantes ISO 8601."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/agenda/blocks", query={"from": from_, "to": to})

    def create_block(
        self,
        *,
        starts_at: str,
        ends_at: str,
        resource_id: Optional[int] = None,
        title: Optional[str] = None,
        idempotency_key: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Saca un rango de los huecos libres. ISO 8601 con zona; las citas ya tomadas no se cancelan."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/agenda/blocks",
            body=_sin_nulos({"starts_at": starts_at, "ends_at": ends_at, "resource_id": resource_id, "title": title}),
            idempotency_key=idempotency_key,
        )

    def delete_block(self, block_id: int, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Quita un bloqueo. Uno que no existe responde 404 ``block_not_found``."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("DELETE", f"/workspaces/{ws}/agenda/blocks/{block_id}")


class ApprovalsResource:
    """``met.approvals`` — las acciones que un Met dejó esperando la aprobación de una
    persona (scope ``approvals:read``): publicar, cobrar, facturar, gastar pauta,
    enviar una plantilla que Meta cobra o borrar.

    **Solo lectura.** Aprobar o rechazar se hace en Met (la tarjeta del chat, el
    Inicio o WhatsApp), nunca con una key. Un Run que quedó esperando lo dice en
    ``awaiting_approval`` y trae cada ``approval_id`` en ``approvals``; para
    enterarte sin consultar, suscríbete a ``approval.requested`` y ``approval.decided``.
    """

    def __init__(self, client: MetClient):
        self._client = client

    def list(
        self,
        *,
        status: Optional[Any] = None,
        run_id: Optional[str] = None,
        conversation_id: Optional[int] = None,
        since: Optional[str] = None,
        until: Optional[str] = None,
        limit: Optional[int] = None,
        starting_after: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Una página, de la más nueva a la más vieja.

        ``status`` es uno o una lista de: ``pending``, ``approved`` (aprobada y
        ejecutándose), ``rejected``, ``executed``, ``failed``. ``since`` incluye la
        fecha y ``until`` no (ISO 8601 con hora y zona). Sigue ``next_cursor`` en
        ``starting_after`` hasta que ``has_more`` sea ``False``, o usa :meth:`iterate`.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "GET",
            f"/workspaces/{ws}/approvals",
            query={
                **_filtros_de_aprobaciones(status, run_id, conversation_id, since, until),
                "limit": limit,
                "starting_after": starting_after,
            },
        )

    def iterate(
        self,
        *,
        status: Optional[Any] = None,
        run_id: Optional[str] = None,
        conversation_id: Optional[int] = None,
        since: Optional[str] = None,
        until: Optional[str] = None,
        limit: Optional[int] = None,
        workspace_id: Optional[int] = None,
    ) -> Iterator[Dict[str, Any]]:
        """Itera TODAS las que cumplen los filtros (auto-paginado)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.paginate(
            f"/workspaces/{ws}/approvals",
            query={
                **_filtros_de_aprobaciones(status, run_id, conversation_id, since, until),
                "limit": limit,
            },
        )

    def retrieve(self, approval_id: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Una aprobación: qué se pidió, quién decidió y cuándo, y qué salió. 404 si no
        es de este workspace."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "GET", f"/workspaces/{ws}/approvals/{quote(approval_id, safe='')}"
        )


class RoutinesResource:
    """``met.routines`` — las rutinas que el equipo de Mets del negocio se aprende y
    repite, con sus pasos y los caminos de cada paso (scope ``routines:read``).

    Desde 3.115.0 también se corren (scope ``routines:run``): empezar una, ver la
    corrida, elegir el camino del paso que toca, marcar variantes y cancelarla.
    **Aprobar y publicar** lo que la rutina deja listo se
    hace en Met. Los ids de rutina, paso y camino son texto y la lista crece: trata
    uno que no conoces como uno más. Cada corrida deja una tarea con
    ``origin["type"] == "routine"``.
    """

    def __init__(self, client: MetClient):
        self._client = client

    def list(self, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Todas las disponibles (la lista viene completa: ``has_more`` es siempre ``False``)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/routines")

    def retrieve(self, routine_id: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Una rutina con sus pasos y caminos. 404 si no existe o no está disponible en
        el negocio."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/routines/{quote(routine_id, safe='')}")

    def start(
        self, routine_id: str, *, group_id: Optional[int] = None, workspace_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """Empieza una rutina (``routines:run``) en un grupo de la persona o, sin
        ``group_id``, en el grupo de la rutina o un chat nuevo con Met. Si ya hay una
        corrida sin terminar ahí, devuelve esa. No consume Energía."""
        ws = self._client.resolve_workspace(workspace_id)
        body: Dict[str, Any] = {}
        if group_id is not None:
            body["group_id"] = group_id
        return self._client.request("POST", f"/workspaces/{ws}/routines/{quote(routine_id, safe='')}/runs", body=body)

    def retrieve_run(self, run_id: int, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Una corrida: el estado de cada paso, lo elegido y los caminos para elegir."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/routines/runs/{int(run_id)}")

    def choose_path(
        self,
        run_id: int,
        *,
        step: str,
        path: str,
        text: Optional[str] = None,
        format: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Elige el camino del paso que toca. Si lo hace un Met, consume Energía como en Met."""
        ws = self._client.resolve_workspace(workspace_id)
        body: Dict[str, Any] = {"step": step, "path": path}
        if text is not None:
            body["text"] = text
        if format is not None:
            body["format"] = format
        return self._client.request("POST", f"/workspaces/{ws}/routines/runs/{int(run_id)}/choose", body=body)

    def pick_variants(
        self, run_id: int, *, step: str, variants: List[int], workspace_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """Marca qué variantes de un paso hecho pasan al siguiente. No consume Energía."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "POST", f"/workspaces/{ws}/routines/runs/{int(run_id)}/variants", body={"step": step, "variants": list(variants)}
        )

    def cancel_run(self, run_id: int, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Cancela una corrida. No deshace lo ya publicado; ``notice`` dice si algo no se
        pudo cerrar."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("POST", f"/workspaces/{ws}/routines/runs/{int(run_id)}/cancel")


class GroupsResource:
    """``met.groups`` — los grupos donde personas del negocio y sus Mets trabajan
    juntos (en Met, «Conversaciones» → «Grupos»; scope ``groups:read``).

    Solo los grupos de los que es parte la persona de la sesión o la que representa
    la key. Leer los mensajes pide ``groups:read``; escribir, ``groups:write``, y el
    mensaje sale firmado por esa persona. Cada grupo trae sus miembros separados:
    ``members["people"]`` (con su rol) y ``members["mets"]`` (el principal con
    ``main: True``). Crear un grupo o sumar a alguien se hace en Met.
    """

    def __init__(self, client: MetClient):
        self._client = client

    def list(
        self,
        *,
        limit: Optional[int] = None,
        starting_after: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Una página, del más nuevo al más viejo. Sigue ``next_cursor`` en
        ``starting_after`` hasta que ``has_more`` sea ``False``, o usa :meth:`iterate`."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "GET",
            f"/workspaces/{ws}/groups",
            query={"limit": limit, "starting_after": starting_after},
        )

    def iterate(self, *, limit: Optional[int] = None, workspace_id: Optional[int] = None) -> Iterator[Dict[str, Any]]:
        """Itera TODOS los grupos de la persona (auto-paginado)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.paginate(f"/workspaces/{ws}/groups", query={"limit": limit})

    def retrieve(self, group_id: int, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Un grupo con sus miembros. 404 si no existe o la persona no es parte de él."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/groups/{quote(str(group_id), safe='')}")

    def messages(
        self,
        group_id: int,
        *,
        limit: Optional[int] = None,
        starting_after: Optional[str] = None,
        thread_id: Optional[int] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Los mensajes de un grupo, del más nuevo al más viejo (scope ``groups:read``).
        Sigue ``next_cursor`` en ``starting_after`` mientras ``has_more`` sea ``True``.
        Con ``thread_id``, los de ese hilo. 404 si la persona no es parte del grupo."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "GET",
            f"/workspaces/{ws}/groups/{quote(str(group_id), safe='')}/messages",
            query={"limit": limit, "starting_after": starting_after, "thread_id": thread_id},
        )

    def send_message(
        self,
        group_id: int,
        text: str,
        *,
        thread_id: Optional[int] = None,
        mention_met_ids: Optional[List[int]] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Escribe en un grupo como la persona de la sesión (scope ``groups:write``).
        Un Met solo responde si lo mencionas: con «@Nombre» en el texto o por id en
        ``mention_met_ids``. Sin mención, el mensaje se guarda y no gasta Energía."""
        ws = self._client.resolve_workspace(workspace_id)
        body: Dict[str, Any] = {"text": text}
        if thread_id is not None:
            body["thread_id"] = thread_id
        if mention_met_ids:
            body["mention_met_ids"] = mention_met_ids
        return self._client.request(
            "POST",
            f"/workspaces/{ws}/groups/{quote(str(group_id), safe='')}/messages",
            body=body,
        )


def _filtros_de_aprobaciones(
    status: Optional[Any],
    run_id: Optional[str],
    conversation_id: Optional[int],
    since: Optional[str],
    until: Optional[str],
) -> Dict[str, Any]:
    if isinstance(status, (list, tuple)):
        status = ",".join(status)
    return {
        "status": status or None,
        "run_id": run_id,
        "conversation_id": conversation_id,
        "since": since,
        "until": until,
    }


class WebWidgetResource:
    """``met.web_widget`` — el widget de chat web del sitio: la apariencia, la
    bienvenida, el Met que responde y los dominios donde se puede mostrar.
    Scopes ``channels:read`` (leer) y ``channels:write`` (cambiar).

    No trae el token del snippet: el código de instalación se copia del panel.
    Activar el chat web, el horario y el pre-chat siguen en el panel. Sin chat web
    activado, las dos operaciones responden 404 ``web_widget_not_found``.
    """

    def __init__(self, client: MetClient):
        self._client = client

    def retrieve(self, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """La configuración del widget."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("GET", f"/workspaces/{ws}/web-widget")

    def update(self, *, workspace_id: Optional[int] = None, **body: Any) -> Dict[str, Any]:
        """Cambia lo que mandes y deja igual lo demás (dentro de ``appearance`` y
        ``welcome``, campo por campo).

        Campos: ``allowed_domains``, ``appearance``, ``primary_met_id``,
        ``secondary_met_ids`` y ``welcome``. ``allowed_domains`` y
        ``secondary_met_ids`` reemplazan la lista completa; ``primary_met_id=None``
        quita el Met (se manda como ``null``). Un Met de otro workspace da 404
        ``met_not_found``.
        """
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request("PATCH", f"/workspaces/{ws}/web-widget", body=body)


class LeadAdsResource:
    """``met.lead_ads`` — los formularios de clientes potenciales de Meta (Lead Ads)
    conectados al workspace, en lectura. Scope ``contacts:read``.

    Los leads no se piden: llegan solos por el evento saliente ``lead.received``, con
    las respuestas normalizadas y el contacto ya creado o actualizado. Conectar
    Páginas y crear formularios sigue en el panel.
    """

    def __init__(self, client: MetClient):
        self._client = client

    def list_forms(
        self,
        *,
        limit: Optional[int] = None,
        starting_after: Optional[str] = None,
        workspace_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Una página de formularios (``{data, has_more, next_cursor}``), del más nuevo
        al más viejo. Sigue con ``starting_after`` = ``next_cursor``."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "GET",
            f"/workspaces/{ws}/lead-ads/forms",
            query={"limit": limit, "starting_after": starting_after},
        )

    def iterate_forms(
        self, *, limit: Optional[int] = None, workspace_id: Optional[int] = None
    ) -> Iterator[Dict[str, Any]]:
        """Todos los formularios, página por página."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.paginate(f"/workspaces/{ws}/lead-ads/forms", query={"limit": limit})

    def retrieve_form(self, form_id: str, *, workspace_id: Optional[int] = None) -> Dict[str, Any]:
        """Un formulario con sus preguntas y cuántos leads suyos hay guardados
        (``leads_in_met``)."""
        ws = self._client.resolve_workspace(workspace_id)
        return self._client.request(
            "GET", f"/workspaces/{ws}/lead-ads/forms/{quote(str(form_id), safe='')}"
        )


#: Estados de una corrida de Campo IA que ya no cambian.
AI_FIELD_RUN_TERMINAL_STATUSES = frozenset({"completed", "stopped", "failed"})


class AiFieldsResource:
    """``met.ai_fields`` — llenar con IA una celda o una columna de un Campo IA, con el
    prompt que el campo ya tiene configurado. **Consume Energía por cada celda.**
    Scope ``items:generate`` (una key de test no lo ejerce); leer una corrida pide
    ``items:read``."""

    def __init__(self, client: MetClient):
        self._client = client

    def generate(self, collection_id: int, item_id: int, field: str) -> Dict[str, Any]:
        """Llena una celda y devuelve lo que quedó escrito. Síncrono."""
        return self._client.request(
            "POST",
            f"/collections/{collection_id}/items/{item_id}/ai-fields/{quote(field, safe='')}/generate",
        )

    def create_run(
        self,
        collection_id: int,
        field: str,
        *,
        item_ids: Optional[List[int]] = None,
        limit: Optional[int] = None,
        only_empty: Optional[bool] = None,
        starting_after: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Llena hasta 100 filas de la columna en segundo plano y devuelve la corrida
        (``aifr_…``).

        Por defecto solo las celdas vacías (``only_empty=True``); con ``False`` vuelve
        a generar también las que ya tienen valor, y cada una se cobra otra vez.
        ``item_ids`` limita a esos ítems (hasta 100); ``limit`` va de 1 a 100;
        ``starting_after`` es el ``next_starting_after`` de la corrida anterior. Si
        ``has_more`` es ``True``, vuelve a llamar cuando termine. Una corrida del
        mismo campo en curso da 409 ``ai_field_run_in_progress``.
        """
        return self._client.request(
            "POST",
            f"/collections/{collection_id}/ai-fields/{quote(field, safe='')}/runs",
            body=_sin_nulos({
                "item_ids": item_ids,
                "limit": limit,
                "only_empty": only_empty,
                "starting_after": starting_after,
            }),
        )

    def retrieve_run(self, run_id: str) -> Dict[str, Any]:
        """El avance de una corrida."""
        return self._client.request("GET", f"/ai-field-runs/{quote(run_id, safe='')}")

    def wait_for_run(
        self,
        run_id: str,
        *,
        timeout: float = DEFAULT_WAIT_TIMEOUT,
        interval: float = DEFAULT_WAIT_INTERVAL,
        max_interval: float = DEFAULT_WAIT_MAX_INTERVAL,
    ) -> Dict[str, Any]:
        """Espera a que la corrida termine (``completed``, ``stopped`` o ``failed``) y la
        devuelve, con una pausa que arranca en ``interval`` segundos y crece hasta
        ``max_interval``. Al pasar ``timeout`` (default 5 min) lanza
        ``MetWaitTimeoutError``; la corrida sigue en el servidor."""
        return poll_until_terminal(
            run_id,
            lambda remaining: self._client.request(
                "GET", f"/ai-field-runs/{quote(run_id, safe='')}", timeout=remaining, max_retries=0
            ),
            lambda run: run.get("status") if isinstance(run, dict) else None,
            AI_FIELD_RUN_TERMINAL_STATUSES,
            timeout=timeout,
            interval=interval,
            max_interval=max_interval,
        )


#: Estados de un video de plantilla que ya no cambian.
VIDEO_RENDER_TERMINAL_STATUSES = frozenset({"completed", "failed"})


class VideosResource:
    """``met.videos`` — videos animados de plantilla (Reel, Promo, Explicador) con la
    marca del negocio, los mismos que produce Clip. **Consume Energía por segundo de
    video entregado**; un render que falla no se cobra. Scope ``images:generate``
    (una key de test no lo ejerce)."""

    def __init__(self, client: MetClient):
        self._client = client

    def templates(self) -> Dict[str, Any]:
        """Las plantillas, con el JSON Schema de sus ``props`` y un ejemplo."""
        return self._client.request("GET", "/video-templates")

    def create_render(self, template: str, props: Dict[str, Any], *, format: Optional[str] = None) -> Dict[str, Any]:
        """Pide un video y devuelve el render (``vren_…``) en ``processing``; se produce
        en segundo plano."""
        body: Dict[str, Any] = {"template": template, "props": props}
        if format is not None:
            body["format"] = format
        return self._client.request("POST", "/video-renders", body=body)

    def retrieve_render(self, render_id: str) -> Dict[str, Any]:
        """Cómo va un render: al terminar trae ``url`` y ``asset_id``, o ``error``."""
        return self._client.request("GET", f"/video-renders/{quote(render_id, safe='')}")

    def wait_for_render(
        self,
        render_id: str,
        *,
        timeout: float = DEFAULT_WAIT_TIMEOUT,
        interval: float = DEFAULT_WAIT_INTERVAL,
        max_interval: float = DEFAULT_WAIT_MAX_INTERVAL,
    ) -> Dict[str, Any]:
        """Espera a que el render termine (``completed`` o ``failed``) y lo devuelve. Al
        pasar ``timeout`` lanza ``MetWaitTimeoutError``; el render sigue en el servidor."""
        return poll_until_terminal(
            render_id,
            lambda remaining: self._client.request(
                "GET", f"/video-renders/{quote(render_id, safe='')}", timeout=remaining, max_retries=0
            ),
            lambda r: r.get("status") if isinstance(r, dict) else None,
            VIDEO_RENDER_TERMINAL_STATUSES,
            timeout=timeout,
            interval=interval,
            max_interval=max_interval,
        )


class StudioResource:
    """``met.studio`` — Meteor Studio: las **recetas y los estilos de autor**, la
    biblioteca de proyectos que hace Clip, y lo que necesita un video hecho fuera de
    Meteor (la voz con tiempos y la importación). Solo ``generate_voice`` consume Energía.

    Una receta de autor es una receta de video A TU NOMBRE, armada sobre una de
    Meteor (``base``: pone el aspecto del video y cómo se graba). Si tu espacio es la
    cuenta propia de un partner, la ve toda su comunidad; si no, solo tu espacio. Clip
    la sigue cuando se le pide un video «con la receta X». Así se sube un recetario:
    un ``create_recipe`` por receta. La cuenta propia de un partner activo puede
    publicar para todas las cuentas (``visibility="all"``).

    Un estilo de autor es una guía (paleta, letras, movimiento, lo que nunca se hace)
    con sus archivos, que deben estar en tu Mediateca. Scopes ``agents:read`` /
    ``agents:write`` (recetas y estilos), ``files:read`` / ``files:write``
    (proyectos) y ``audio:generate`` (la voz). Producir o cambiar un video es
    pedírselo a Clip (``met.runs``)."""

    def __init__(self, client: MetClient):
        self._client = client

    def list_recipes(self) -> Dict[str, Any]:
        """Las recetas de autor que ve tu espacio (las tuyas y las de tu comunidad), las
        bases posibles y si publicas para una comunidad."""
        return self._client.request("GET", "/studio/recipes")

    def retrieve_recipe(self, key: str) -> Dict[str, Any]:
        """Una receta de autor que ve tu espacio, por su clave."""
        return self._client.request("GET", f"/studio/recipes/{quote(key, safe='')}")

    def create_recipe(self, **params: Any) -> Dict[str, Any]:
        """Crea una receta de autor (a tu nombre). Pide ``base``, ``name`` y ``purpose``;
        opcionales ``key``, ``instructions``, ``ingredients``, ``steps``, ``example_url``,
        ``visibility``, ``status`` y ``author_name``."""
        return self._client.request("POST", "/studio/recipes", body=params)

    def update_recipe(self, key: str, **params: Any) -> Dict[str, Any]:
        """Cambia lo que mandes de una receta tuya; ``ingredients`` y ``steps`` reemplazan
        la lista entera. La clave no cambia."""
        return self._client.request("PATCH", f"/studio/recipes/{quote(key, safe='')}", body=params)

    def delete_recipe(self, key: str) -> Dict[str, Any]:
        """Saca del catálogo una receta tuya: Clip y tu comunidad dejan de verla."""
        return self._client.request("DELETE", f"/studio/recipes/{quote(key, safe='')}")

    def list_styles(self) -> Dict[str, Any]:
        """Los estilos de autor que ve tu espacio (los tuyos, los de tu comunidad y los de
        todas las cuentas) y para quién publicas."""
        return self._client.request("GET", "/studio/styles")

    def retrieve_style(self, key: str) -> Dict[str, Any]:
        """Un estilo de autor que ve tu espacio, por su clave, con su guía y sus archivos."""
        return self._client.request("GET", f"/studio/styles/{quote(key, safe='')}")

    def create_style(self, **params: Any) -> Dict[str, Any]:
        """Crea un estilo de autor (a tu nombre). Pide ``name`` y ``purpose``; opcionales
        ``key``, ``guide``, ``files`` (cada ``url``, de tu Mediateca), ``example_url``,
        ``visibility``, ``status`` y ``author_name``."""
        return self._client.request("POST", "/studio/styles", body=params)

    def update_style(self, key: str, **params: Any) -> Dict[str, Any]:
        """Cambia lo que mandes de un estilo tuyo; ``guide`` y ``files`` reemplazan el valor
        entero. La clave no cambia."""
        return self._client.request("PATCH", f"/studio/styles/{quote(key, safe='')}", body=params)

    def delete_style(self, key: str) -> Dict[str, Any]:
        """Saca del catálogo un estilo tuyo: Clip y quien lo veía dejan de verlo."""
        return self._client.request("DELETE", f"/studio/styles/{quote(key, safe='')}")

    def generate_voice(self, lines: List[Dict[str, Any]], **params: Any) -> Dict[str, Any]:
        """Graba la voz de un video que armas fuera de Meteor: por cada línea (``text``, y
        ``tone`` opcional), un mp3 y el tiempo de cada palabra. Opcionales ``voice`` y
        ``voice_of``. **Debita Energía** por línea grabada; si una falla, ``complete`` es
        ``False`` y ``error.line_index`` dice desde dónde volver a pedir."""
        return self._client.request("POST", "/studio/voice", body={"lines": lines, **params})

    def import_video(self, asset_id: str, title: str, **params: Any) -> Dict[str, Any]:
        """Deja en «Mis videos» un MP4 terminado que ya está en tu Mediateca. Opcionales
        ``recipe_key``, ``style_key``, ``notes``, ``format`` y ``duration_s``."""
        return self._client.request(
            "POST", "/studio/projects/import", body={"asset_id": asset_id, "title": title, **params}
        )

    def list_projects(self) -> List[Dict[str, Any]]:
        """Los proyectos de Meteor Studio, lo más reciente primero, con lo último exportado."""
        return self._client.request("GET", "/studio/projects")

    def list_project_versions(self, project_id: str) -> List[Dict[str, Any]]:
        """Las versiones de un proyecto, la más nueva primero, con el archivo exportado."""
        return self._client.request("GET", f"/studio/projects/{quote(project_id, safe='')}/versions")
