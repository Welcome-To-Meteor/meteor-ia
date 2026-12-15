"""Espera de una ejecución hasta un estado terminal (espejo de ``core/wait.ts``).

Existe porque sondear a mano sin pausa fue la primera causa de 429 en octubre de
2026: 847 de 1.519 rechazos vinieron de una sola key leyendo
``GET /flow-runs/:id`` en bucle. La pausa crece de ``interval`` hasta
``max_interval`` y, si aun así llega un 429 por minuto, se espera lo que diga
``Retry-After`` antes de volver a preguntar. Un 429 de cupo agotado
(``is_quota``) no se resuelve esperando: se lanza tal cual.

``fetch_state`` recibe los segundos que le quedan a la espera y debe usarlos
como timeout del request, sin los reintentos del cliente (que esperan hasta 60 s
cada uno): así ``timeout`` es un tope duro. Los 429/5xx/errores de red los
reintenta el propio sondeo dentro de ese tope.
"""
from __future__ import annotations

import time
from typing import Any, Callable, Iterable, Optional

from .errors import MetError, MetRateLimitError, MetWaitTimeoutError

DEFAULT_WAIT_TIMEOUT = 300.0
DEFAULT_WAIT_INTERVAL = 1.0
DEFAULT_WAIT_MAX_INTERVAL = 10.0
_WAIT_BACKOFF = 1.5


def poll_until_terminal(
    run_id: str,
    fetch_state: Callable[[float], Any],
    status_of: Callable[[Any], Optional[str]],
    terminal: Iterable[str],
    *,
    timeout: float = DEFAULT_WAIT_TIMEOUT,
    interval: float = DEFAULT_WAIT_INTERVAL,
    max_interval: float = DEFAULT_WAIT_MAX_INTERVAL,
) -> Any:
    """Consulta ``fetch_state`` hasta que ``status_of`` devuelva un estado de ``terminal``."""
    terminal = frozenset(terminal)
    interval = min(interval, max_interval)
    deadline = time.monotonic() + timeout
    last_status: Optional[str] = None

    while True:
        pause = interval
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise MetWaitTimeoutError(run_id, timeout, last_status)
        try:
            state = fetch_state(remaining)
            last_status = status_of(state)
            if last_status in terminal:
                return state
            interval = min(interval * _WAIT_BACKOFF, max_interval)
        except MetRateLimitError as err:
            if err.is_quota:
                raise
            # 429 por minuto: el servidor dice cuánto esperar. Sin cabecera, el
            # doble de la pausa actual (nunca menos de lo que ya se esperaba).
            pause = max(err.retry_after, interval) if err.retry_after is not None else interval * 2
            if time.monotonic() + pause > deadline:
                raise
        except MetError as err:
            # 5xx: se vuelve a preguntar en la próxima vuelta. Un 4xx no se arregla esperando.
            if err.status < 500 or time.monotonic() + pause > deadline:
                raise
        except OSError:
            # Error de red (URLError y el timeout del socket son OSError).
            if time.monotonic() >= deadline:
                # El request se cortó porque se acabó el tiempo de la espera.
                raise MetWaitTimeoutError(run_id, timeout, last_status)
            if time.monotonic() + pause > deadline:
                raise
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise MetWaitTimeoutError(run_id, timeout, last_status)
        time.sleep(min(pause, remaining))
        if time.monotonic() >= deadline:
            raise MetWaitTimeoutError(run_id, timeout, last_status)
