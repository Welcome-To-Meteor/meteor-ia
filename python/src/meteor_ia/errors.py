"""Errores del SDK — mapean 1:1 la taxonomía cerrada del contrato (§3.9).

El ``type`` del cuerpo del error decide la clase; los ``code`` crecen con el
tiempo pero los ``type`` (y por ende las clases) no. Espejo de ``core/errors.ts``.
"""
from __future__ import annotations

from typing import Any, Dict, Optional


class MetError(Exception):
    """Base de todos los errores de la API. No se instancia directamente."""

    def __init__(self, status: int, body: Dict[str, Any], request_id: Optional[str] = None):
        message = body.get("message") or f"Meteor API error ({status})"
        super().__init__(message)
        self.message = message
        self.status = status
        self.type = body.get("type") or "api_error"
        self.code = body.get("code") or "unknown"
        self.param = body.get("param")
        self.request_id = body.get("request_id") or request_id
        #: Solo en ``energy_depleted`` (402): la página del panel donde se recarga Energía.
        self.recharge_url: Optional[str] = body.get("recharge_url")


class MetAuthError(MetError):
    """401 — key inválida/revocada/expirada o killswitch."""


class MetInvalidRequestError(MetError):
    """400/402/403/404/409 — request inválido, scope faltante, no encontrado, etc.

    ``energy_depleted`` (402) trae en ``recharge_url`` la página donde se recarga Energía.
    """


#: Códigos de 429 que son un **cupo agotado**, no un pico de tráfico: el tope
#: diario de peticiones del workspace, la cuota mensual de la key, el tope diario
#: de runs de prueba y el presupuesto de Energía de la key. Reintentar en segundos
#: no los resuelve (el ``Retry-After`` puede ser de horas), así que el cliente no
#: los reintenta: lanza el error de una. ``rate_limited`` (por minuto) sí se reintenta.
QUOTA_ERROR_CODES = frozenset(
    {
        "daily_request_limit_exceeded",
        "quota_exceeded",
        "test_run_daily_cap",
        "budget_exceeded",
    }
)


def is_quota_error_code(code: Optional[str]) -> bool:
    """``True`` si el ``code`` de un 429 es de cupo agotado (ver ``QUOTA_ERROR_CODES``)."""
    return bool(code) and code in QUOTA_ERROR_CODES


class MetRateLimitError(MetError):
    """429 — límite por minuto (``rate_limited``) o cupo agotado (``is_quota``).

    ``retry_after`` trae los segundos que pidió el server, si los indicó.
    ``is_quota`` es ``True`` si es un cupo agotado (tope diario, cuota mensual,
    runs de prueba, presupuesto): no se resuelve reintentando.
    """

    def __init__(
        self,
        status: int,
        body: Dict[str, Any],
        request_id: Optional[str] = None,
        retry_after: Optional[float] = None,
    ):
        super().__init__(status, body, request_id)
        self.retry_after = retry_after
        self.is_quota = is_quota_error_code(self.code)


class MetAgentError(MetError):
    """El Met falló durante un Run (§3.9 ``agent_error``)."""


class MetApiError(MetError):
    """5xx u otros errores del servidor."""


def to_met_error(
    status: int,
    body: Dict[str, Any],
    request_id: Optional[str] = None,
    retry_after: Optional[float] = None,
) -> MetError:
    """Construye la subclase correcta a partir del cuerpo tipado del error."""
    kind = body.get("type")
    if kind == "authentication_error":
        return MetAuthError(status, body, request_id)
    if kind == "invalid_request_error":
        return MetInvalidRequestError(status, body, request_id)
    if kind == "rate_limit_error":
        return MetRateLimitError(status, body, request_id, retry_after)
    if kind == "agent_error":
        return MetAgentError(status, body, request_id)
    return MetApiError(status, body, request_id)


class MetWaitTimeoutError(MetError):
    """``wait()`` venció sin que la ejecución llegara a un estado terminal.

    La ejecución **sigue corriendo** en el servidor: esto solo dice que dejaste de
    esperarla. ``last_status`` es el último estado que se vio (``None`` si nunca se
    pudo leer). Espejo de ``MetWaitTimeoutError`` en ``core/wait.ts``.
    """

    def __init__(self, run_id: str, timeout: float, last_status: Optional[str] = None):
        message = f"La ejecución {run_id} no terminó en {round(timeout)} s"
        if last_status:
            message += f" (último estado: {last_status})"
        message += (
            ". Sigue corriendo en el servidor; vuelve a esperarla o suscríbete al webhook"
            " de fin de ejecución."
        )
        super().__init__(408, {"type": "api_error", "code": "wait_timeout", "message": message})
        self.run_id = run_id
        self.last_status = last_status
