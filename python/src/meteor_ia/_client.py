"""Cliente HTTP del SDK (espejo de ``core/client.ts``).

Autentica con la API key ``met_*``, reintenta 429/5xx con backoff, aplica timeout,
des-envuelve el sobre ``{success, data}`` del wire (el usuario recibe el recurso
directo) y mapea los errores a clases tipadas. Sin dependencias de runtime — usa
solo ``urllib`` de la stdlib.
"""
from __future__ import annotations

import datetime
import email.utils
import json
import math
import random
import re
import secrets
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Dict, Iterator, Optional, Tuple

from .errors import MetError, MetInvalidRequestError, is_quota_error_code, to_met_error

VERSION = "0.8.0"
DEFAULT_BASE_URL = "https://api.met.meteor.com.co/api/v1"
DEFAULT_PARTNER_BASE_URL = "https://api.partners.meteor.com.co"
DEFAULT_TIMEOUT = 60.0
# Default de ``timeout`` cuando el integrador no eligió. No es ``None`` porque ``None``
# explícito significa «sin límite» (``urlopen(timeout=None)``), como siempre.
_SIN_ELEGIR: Any = object()
DEFAULT_MAX_RETRIES = 2
_RETRYABLE_STATUS = frozenset({429, 500, 502, 503, 504})
# Tope del Retry-After que honramos (anti-hang). Si un 429 pide esperar más que
# esto, no se reintenta: se lanza el error con su ``retry_after`` y el caller decide.
_MAX_RETRY_AFTER_SEC = 60
_LOOPBACK_HOSTS = frozenset({"localhost", "127.0.0.1", "::1"})

Query = Optional[Dict[str, Any]]


def _assert_secure_base_url(raw: str) -> None:
    """Rechaza bases no-HTTPS (anti-downgrade): con ``http://`` el Bearer ``met_*``
    viaja en claro y un MITM lo captura. Se permite ``http`` solo a loopback."""
    parsed = urllib.parse.urlparse(raw)
    host = (parsed.hostname or "").lower()
    if parsed.scheme != "https" and host not in _LOOPBACK_HOSTS:
        raise ValueError(
            "MetClient: base_url debe ser https:// (la API key viaja en el header "
            f"y no puede ir en claro). Recibe: {parsed.scheme}://{host}"
        )


class MetClient:
    def __init__(
        self,
        api_key: str,
        *,
        base_url: Optional[str] = None,
        max_retries: int = DEFAULT_MAX_RETRIES,
        timeout: Optional[float] = _SIN_ELEGIR,
        workspace_id: Optional[int] = None,
    ):
        if not api_key or not api_key.startswith("met_"):
            raise ValueError('MetClient: la API key debe empezar con "met_".')
        self._api_key = api_key
        if base_url:
            _assert_secure_base_url(base_url)
        self._base_url = (base_url or DEFAULT_BASE_URL).rstrip("/")
        self._max_retries = max_retries
        # Interno: si el integrador pasó ``timeout`` (``None`` incluido, que es «sin
        # límite»). Un recurso con espera propia más larga (``runs.create``) la usa
        # solo cuando nadie eligió.
        self._timeout_explicito = timeout is not _SIN_ELEGIR
        self._timeout = timeout if self._timeout_explicito else DEFAULT_TIMEOUT
        self.workspace_id = workspace_id

    # ── request ────────────────────────────────────────────────────────────

    def request(
        self,
        method: str,
        path: str,
        *,
        query: Query = None,
        body: Any = None,
        idempotency_key: Optional[str] = None,
        no_idempotency: bool = False,
        headers: Optional[Dict[str, str]] = None,
        timeout: Optional[float] = None,
        max_retries: Optional[int] = None,
        retry_safe: bool = False,
    ) -> Any:
        """Ejecuta un request y devuelve el recurso ya des-envuelto.

        ``timeout`` (segundos) y ``max_retries`` pisan los del cliente solo para
        este request. ``retry_safe`` es una marca interna de los recursos, no una
        opción pública: el POST sin ``Idempotency-Key`` se puede repetir sin riesgo
        (vincular, activar, marcar leído) y vuelve a reintentarse ante 5xx y red.
        """
        url = self._build_url(path, query)
        req_headers = {
            "Authorization": f"Bearer {self._api_key}",
            "Accept": "application/json",
            "User-Agent": self._user_agent(),
        }
        if headers:
            req_headers.update(headers)

        data: Optional[bytes] = None
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            req_headers["Content-Type"] = "application/json"

        # Idempotencia automática en POSTs con efectos (evita duplicar en retries).
        if method.upper() == "POST" and not no_idempotency:
            req_headers["Idempotency-Key"] = idempotency_key or _random_key()

        return self._send_via_do(
            method, url, req_headers, data, timeout=timeout, max_retries=max_retries, retry_safe=retry_safe
        )

    def _send_via_do(
        self,
        method: str,
        url: str,
        headers: Dict[str, str],
        data: Optional[bytes],
        *,
        timeout: Optional[float] = None,
        max_retries: Optional[int] = None,
        retry_safe: bool = False,
    ) -> Any:
        """Loop de reintentos (429/5xx + red) sobre ``_do``; devuelve el JSON des-envuelto."""
        retries = self._max_retries if max_retries is None else max_retries
        # El timeout va como keyword solo si se pisó: los tests mockean ``_do`` con 4 args.
        extra = {} if timeout is None else {"timeout": timeout}
        # Un POST sin ``Idempotency-Key`` no se puede repetir a ciegas: si el primer
        # intento venció por timeout, se cortó la red o volvió un 5xx, el servidor
        # pudo haberlo ejecutado igual, y repetirlo ejecuta la operación otra vez
        # (rotar un secreto, mandar una prueba, reintentar una entrega). Ese POST solo
        # se reintenta ante un 429, que garantiza que no se procesó. Con la llave, el
        # servidor reconoce el reintento: devuelve la respuesta guardada o un 409
        # ``idempotency_in_progress`` mientras el primero sigue corriendo. Los recursos
        # marcan con ``retry_safe`` los POST sin llave que dejan el mismo estado si se
        # repiten (vincular, activar, marcar leído).
        reintentable = method.upper() != "POST" or retry_safe or _tiene_llave_de_idempotencia(headers)
        attempt = 0
        while True:
            try:
                status, resp_headers, text = self._do(method, url, headers, data, **extra)
            except (urllib.error.URLError, TimeoutError, OSError):
                # Error de red/timeout → reintentar si quedan intentos y es seguro repetirlo.
                if reintentable and attempt < retries:
                    time.sleep(_backoff(attempt))
                    attempt += 1
                    continue
                raise

            if status in _RETRYABLE_STATUS and (reintentable or status == 429) and attempt < retries:
                wait = _retry_wait(status, resp_headers, text, attempt)
                if wait is not None:
                    time.sleep(wait)
                    attempt += 1
                    continue

            return self._parse(status, resp_headers, text)

    def request_multipart(
        self,
        method: str,
        path: str,
        *,
        field_name: str,
        filename: str,
        content: Any,
        content_type: Optional[str] = None,
        fields: Optional[Dict[str, str]] = None,
        no_idempotency: bool = False,
    ) -> Any:
        """Sube un archivo como ``multipart/form-data`` (adjuntos). ``content``: ``bytes``
        o ``str``; ``fields`` agrega campos de formulario extra. Devuelve el recurso JSON."""
        url = self._build_url(path, None)
        boundary = "----meteoria" + secrets.token_hex(16)
        data = _build_multipart(boundary, field_name, filename, content, content_type, fields)
        req_headers = {
            "Authorization": f"Bearer {self._api_key}",
            "Accept": "application/json",
            "User-Agent": self._user_agent(),
            "Content-Type": f"multipart/form-data; boundary={boundary}",
        }
        if method.upper() == "POST" and not no_idempotency:
            req_headers["Idempotency-Key"] = _random_key()
        return self._send_via_do(method, url, req_headers, data)

    def request_binary(
        self,
        method: str,
        path: str,
        *,
        query: Query = None,
        headers: Optional[Dict[str, str]] = None,
    ) -> Dict[str, Any]:
        """Descarga binaria: ``{"data": bytes, "content_type", "filename"}``. No des-envuelve
        JSON; ante error lanza el ``MetError`` tipado (como ``request``)."""
        url = self._build_url(path, query)
        req_headers = {
            "Authorization": f"Bearer {self._api_key}",
            "Accept": "application/octet-stream",
            "User-Agent": self._user_agent(),
        }
        if headers:
            req_headers.update(headers)

        attempt = 0
        while True:
            try:
                status, resp_headers, raw = self._do_bytes(method, url, req_headers, None)
            except (urllib.error.URLError, TimeoutError, OSError):
                if attempt < self._max_retries:
                    time.sleep(_backoff(attempt))
                    attempt += 1
                    continue
                raise

            if status in _RETRYABLE_STATUS and attempt < self._max_retries:
                wait = _retry_wait(status, resp_headers, raw.decode("utf-8", "replace"), attempt)
                if wait is not None:
                    time.sleep(wait)
                    attempt += 1
                    continue

            if status < 200 or status >= 300:
                self._parse(status, resp_headers, raw.decode("utf-8", "replace"))  # lanza típado
            return {
                "data": raw,
                "content_type": resp_headers.get("content-type"),
                "filename": _parse_content_disposition(resp_headers.get("content-disposition")),
            }

    # ── paginación transparente ──────────────────────────────────────────────

    def paginate(self, path: str, *, query: Query = None) -> Iterator[Any]:
        """Itera todas las páginas de un endpoint de lista (cursor opaco ``starting_after``).

        El cursor de la página siguiente es el ``next_cursor`` de la respuesta si viene
        (las listas que se piden con ``paginate=true``), y si no, el ``id`` del último
        elemento (``/events``, ``/runs``, ``/contacts``). Termina con ``has_more`` falso.
        """
        starting_after: Optional[Any] = None
        base_query = dict(query or {})
        while True:
            q = dict(base_query)
            if starting_after is not None:
                q["starting_after"] = starting_after
            page = self.request("GET", path, query=q)
            items = (page or {}).get("data", []) if isinstance(page, dict) else []
            for item in items:
                yield item
            if not isinstance(page, dict) or not page.get("has_more") or not items:
                return
            last = items[-1]
            starting_after = page.get("next_cursor")
            if starting_after is None:
                starting_after = last.get("id") if isinstance(last, dict) else None
            if starting_after is None:
                return

    def paginate_list(self, path: str, *, query: Query = None) -> Iterator[Any]:
        """Itera una lista que tiene las dos formas (P-0235 · R8).

        Pide la forma nueva con ``paginate=true`` y la recorre con ``starting_after`` =
        ``next_cursor`` hasta ``has_more`` falso. La forma de siempre del endpoint no
        cambia: esto es solo la manera de pedir **todo**.
        """
        q = dict(query or {})
        q["paginate"] = "true"
        return self.paginate(path, query=q)

    def paginate_offset(
        self,
        path: str,
        *,
        query: Query = None,
        limit: int = 100,
        modo: str = "offset",
    ) -> Iterator[Any]:
        """Itera un endpoint que pagina por desplazamiento (``limit`` + ``offset``/``page``).

        Hace falta además de :meth:`paginate` porque de las 12 operaciones paginadas del
        contrato **solo 2 usan cursor**. Sobre las otras diez, ``paginate`` manda un
        ``starting_after`` que el endpoint ignora: devuelve la primera página una y otra
        vez, en un bucle que parece funcionar porque cada request responde 200.

        Termina cuando una página vuelve más corta que ``limit`` — varios de estos
        endpoints devuelven una lista pelada, sin ``has_more`` que consultar.

        Ojo: el desplazamiento no es estable si el conjunto cambia mientras se recorre.
        Es una limitación del endpoint; para un barrido exacto sirve el de cursor.
        """
        base_query = dict(query or {})
        n = 1 if modo == "page" else 0
        while True:
            q = dict(base_query)
            q["limit"] = limit
            q["page" if modo == "page" else "offset"] = n
            res = self.request("GET", path, query=q)
            if isinstance(res, list):
                lote = res
            elif isinstance(res, dict):
                lote = res.get("data") or []
            else:
                lote = []
            for item in lote:
                yield item
            if len(lote) < limit:
                return
            n += 1 if modo == "page" else limit

    # ── streaming SSE ─────────────────────────────────────────────────────────

    def stream(
        self,
        method: str,
        path: str,
        *,
        query: Query = None,
        body: Any = None,
    ) -> Iterator[Tuple[str, Any]]:
        """Abre un stream SSE y emite ``(event, data)`` por cada frame. No reintenta."""
        url = self._build_url(path, query)
        req_headers = {
            "Authorization": f"Bearer {self._api_key}",
            "Accept": "text/event-stream",
            "User-Agent": self._user_agent(),
        }
        data: Optional[bytes] = None
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            req_headers["Content-Type"] = "application/json"

        req = urllib.request.Request(url, data=data, headers=req_headers, method=method.upper())
        try:
            resp = urllib.request.urlopen(req, timeout=self._timeout)
        except urllib.error.HTTPError as e:
            # Error antes del stream → lanza el MetError tipado.
            text = e.read().decode("utf-8", "replace") if e.fp else ""
            self._parse(e.code, {k.lower(): v for k, v in (e.headers or {}).items()}, text)
            return

        buffer = ""
        with resp:
            for chunk in resp:
                buffer += chunk.decode("utf-8", "replace")
                while "\n\n" in buffer:
                    frame, buffer = buffer.split("\n\n", 1)
                    parsed = _parse_sse_frame(frame)
                    if parsed:
                        yield parsed

    # ── helpers ────────────────────────────────────────────────────────────────

    def resolve_workspace(self, explicit: Optional[int] = None) -> int:
        """Resuelve el workspace de una ruta (arg explícito o el default del cliente)."""
        ws = explicit if explicit is not None else self.workspace_id
        if ws is None:
            raise MetInvalidRequestError(
                400,
                {
                    "type": "invalid_request_error",
                    "code": "workspace_required",
                    "message": "Falta el workspace_id: pasalo en el método o en Met(key, workspace_id=...).",
                },
            )
        return ws

    def _do(
        self,
        method: str,
        url: str,
        headers: Dict[str, str],
        data: Optional[bytes],
        timeout: Optional[float] = None,
    ) -> Tuple[int, Dict[str, str], str]:
        req = urllib.request.Request(url, data=data, headers=headers, method=method.upper())
        try:
            resp = urllib.request.urlopen(req, timeout=self._timeout if timeout is None else timeout)
            with resp:
                text = resp.read().decode("utf-8", "replace")
                return resp.status, {k.lower(): v for k, v in resp.headers.items()}, text
        except urllib.error.HTTPError as e:
            text = e.read().decode("utf-8", "replace") if e.fp else ""
            return e.code, {k.lower(): v for k, v in (e.headers or {}).items()}, text

    def _do_bytes(
        self, method: str, url: str, headers: Dict[str, str], data: Optional[bytes]
    ) -> Tuple[int, Dict[str, str], bytes]:
        """Como ``_do`` pero devuelve el body en crudo (bytes) — para descargas binarias."""
        req = urllib.request.Request(url, data=data, headers=headers, method=method.upper())
        try:
            resp = urllib.request.urlopen(req, timeout=self._timeout)
            with resp:
                return resp.status, {k.lower(): v for k, v in resp.headers.items()}, resp.read()
        except urllib.error.HTTPError as e:
            body = e.read() if e.fp else b""
            return e.code, {k.lower(): v for k, v in (e.headers or {}).items()}, body

    def _parse(self, status: int, headers: Dict[str, str], text: str) -> Any:
        request_id = headers.get("x-request-id")
        parsed: Any = None
        if text:
            try:
                parsed = json.loads(text)
            except ValueError:
                parsed = None

        if status < 200 or status >= 300:
            retry_after = _parse_retry_after(headers.get("retry-after"))
            body = (parsed or {}).get("error") if isinstance(parsed, dict) else None
            if body is None:
                body = {"message": text or f"HTTP {status}"}
            raise to_met_error(status, body, request_id, retry_after)

        # Des-envuelto del wire: {success, data} → data. Si no viene envuelto, tal cual.
        if isinstance(parsed, dict) and "success" in parsed and "data" in parsed:
            return parsed["data"]
        return parsed

    def _build_url(self, path: str, query: Query) -> str:
        url = self._base_url + (path if path.startswith("/") else "/" + path)
        if query:
            pairs = [(k, str(v)) for k, v in query.items() if v is not None]
            if pairs:
                url += ("&" if "?" in url else "?") + urllib.parse.urlencode(pairs)
        return url

    def _user_agent(self) -> str:
        py = ".".join(str(x) for x in sys.version_info[:3])
        return f"meteor.ia-sdk-python/{VERSION} (python/{py})"


# ── funciones libres ──────────────────────────────────────────────────────────


def _parse_sse_frame(frame: str) -> Optional[Tuple[str, Any]]:
    event = "message"
    data_lines = []
    for line in frame.split("\n"):
        if line.startswith(":"):
            continue  # heartbeat/comment
        if line.startswith("event:"):
            event = line[6:].strip()
        elif line.startswith("data:"):
            data_lines.append(line[5:].strip())
    if not data_lines:
        return None
    raw = "\n".join(data_lines)
    try:
        data: Any = json.loads(raw)
    except ValueError:
        data = raw
    return event, data


def _random_key() -> str:
    return f"idem_{secrets.token_hex(16)}"


def _tiene_llave_de_idempotencia(headers: Dict[str, str]) -> bool:
    """Si el request lleva ``Idempotency-Key`` (sin importar mayúsculas)."""
    return any(k.lower() == "idempotency-key" and bool(v) for k, v in headers.items())


def _backoff(attempt: int) -> float:
    return 0.25 * (2 ** attempt) + random.random() * 0.1


def _retry_wait(status: int, headers: Dict[str, str], text: str, attempt: int) -> Optional[float]:
    """Segundos a esperar antes de reintentar una respuesta reintentable, o ``None``
    si no vale la pena reintentarla. Un 429 NO se reintenta cuando:

    - su ``code`` es de cupo agotado (``daily_request_limit_exceeded``,
      ``quota_exceeded``, ``test_run_daily_cap``, ``budget_exceeded``): esperar
      segundos no lo resuelve y solo gasta tiempo;
    - su ``Retry-After`` pasa de ``_MAX_RETRY_AFTER_SEC``: antes se esperaba el
      tope y se reintentaba igual, y el server volvía a responder 429.
    """
    retry_after = _parse_retry_after(headers.get("retry-after"))
    if status == 429:
        if is_quota_error_code(_error_code_of(text)):
            return None
        if retry_after is not None and retry_after > _MAX_RETRY_AFTER_SEC:
            return None
    return min(retry_after, _MAX_RETRY_AFTER_SEC) if retry_after is not None else _backoff(attempt)


def _error_code_of(text: str) -> Optional[str]:
    """``error.code`` del body de una respuesta de error; ``None`` si no se puede leer."""
    if not text:
        return None
    try:
        parsed = json.loads(text)
    except ValueError:
        return None
    error = parsed.get("error") if isinstance(parsed, dict) else None
    code = error.get("code") if isinstance(error, dict) else None
    return code if isinstance(code, str) else None


def _parse_retry_after(value: Optional[str]) -> Optional[float]:
    if not value:
        return None
    try:
        return float(value)
    except ValueError:
        pass
    # Formato HTTP-date (RFC 7231): segundos que faltan hasta esa fecha.
    try:
        when = email.utils.parsedate_to_datetime(value)
    except (TypeError, ValueError, IndexError):
        return None
    if when is None:
        return None
    if when.tzinfo is None:  # "-0000" en la fecha: se toma como UTC
        when = when.replace(tzinfo=datetime.timezone.utc)
    secs = math.ceil(when.timestamp() - time.time())
    return float(secs) if secs > 0 else 0.0


def _build_multipart(
    boundary: str,
    field_name: str,
    filename: str,
    content: Any,
    content_type: Optional[str],
    fields: Optional[Dict[str, str]] = None,
) -> bytes:
    """Arma un cuerpo ``multipart/form-data`` con un archivo (+ campos extra opcionales)."""
    if isinstance(content, str):
        content = content.encode("utf-8")
    ct = content_type or "application/octet-stream"
    out = bytearray()
    for key, value in (fields or {}).items():
        if value is None:
            continue
        out += f"--{boundary}\r\n".encode()
        out += f'Content-Disposition: form-data; name="{key}"\r\n\r\n'.encode()
        out += f"{value}\r\n".encode()
    out += f"--{boundary}\r\n".encode()
    out += f'Content-Disposition: form-data; name="{field_name}"; filename="{filename}"\r\n'.encode()
    out += f"Content-Type: {ct}\r\n\r\n".encode()
    out += content
    out += f"\r\n--{boundary}--\r\n".encode()
    return bytes(out)


def _parse_content_disposition(value: Optional[str]) -> Optional[str]:
    """Extrae el filename de un ``Content-Disposition`` (soporta ``filename*=UTF-8''``)."""
    if not value:
        return None
    m = re.search(r"filename\*=(?:UTF-8'')?\"?([^\";]+)\"?", value, re.IGNORECASE)
    if m:
        try:
            return urllib.parse.unquote(m.group(1))
        except Exception:
            pass
    m = re.search(r'filename="?([^";]+)"?', value, re.IGNORECASE)
    return m.group(1) if m else None
