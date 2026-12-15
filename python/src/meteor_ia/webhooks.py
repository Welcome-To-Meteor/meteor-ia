"""Verificación de la firma HMAC de eventos salientes de Meteor (§3.11).

Espejo exacto del firmante del backend. Esquema estilo Stripe::

    X-Met-Signature: t=<unix_ts>,v1=<hex(hmac_sha256(secret, f"{t}.{payload}"))>

El timestamp va DENTRO del MAC → un payload viejo no se puede replayear con un
``t`` nuevo. Nadie debería escribir esto a mano — de ahí ``construct_event``.

Varias firmas: la ventana de rotación
-------------------------------------
Cuando rotas el secreto, el anterior sigue siendo válido un rato y durante ese
lapso la cabecera trae DOS ``v1`` —el vigente y el anterior—, igual que Stripe::

    X-Met-Signature: t=<ts>,v1=<con el vigente>,v1=<con el anterior>

Por eso se prueban TODAS: verifica el que ya guardó el secreto nuevo y también
el que todavía tiene el viejo, y no se pierde una sola entrega mientras dura el
cambio. Una versión que solo mirara una de las dos rompería justo a quien hizo
lo correcto: rotar y actualizar su servidor enseguida.
"""
from __future__ import annotations

import hashlib
import hmac
import json
import time
from typing import Any, Dict, List, Optional, Union


class MetSignatureVerificationError(Exception):
    """Error de verificación — el handler debe responder 400 y NO procesar."""


def _parse_header(header: str) -> Optional[Dict[str, Any]]:
    t: Optional[int] = None
    v1s: List[str] = []
    for part in header.split(","):
        part = part.strip()
        if "=" not in part:
            continue
        key, _, value = part.partition("=")
        if key == "t":
            try:
                t = int(value)
            except ValueError:
                t = None
        elif key == "v1" and value:
            v1s.append(value)
    if t is None or not v1s:
        return None
    return {"t": t, "v1s": v1s}


def verify_webhook_signature(
    payload: str,
    header: str,
    secret: str,
    tolerance_sec: int = 300,
) -> bool:
    """Verifica la firma. ``tolerance_sec`` acota el replay (default 5 min)."""
    parsed = _parse_header(header)
    if not parsed:
        return False
    now = int(time.time())
    if abs(now - parsed["t"]) > tolerance_sec:
        return False
    expected = hmac.new(
        secret.encode("utf-8"),
        f"{parsed['t']}.{payload}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    # Se recorren TODAS las candidatas sin cortar en la primera que coincide: el
    # return anticipado volvería a filtrar por tiempo cuál de las firmas era la
    # buena, que es justo lo que ``compare_digest`` está evitando.
    ok = False
    for candidata in parsed["v1s"]:
        if hmac.compare_digest(expected, candidata):
            ok = True
    return ok


def construct_event(
    payload: Union[str, bytes],
    header: str,
    secret: str,
    tolerance_sec: int = 300,
) -> Dict[str, Any]:
    """Verifica y parsea un evento entrante.

    Lanza ``MetSignatureVerificationError`` si la firma no verifica (el handler
    debe responder 400 sin procesar). Devuelve el evento (dict) si es válido.
    """
    raw = payload.decode("utf-8") if isinstance(payload, (bytes, bytearray)) else payload
    if not header:
        raise MetSignatureVerificationError("Falta el header X-Met-Signature.")
    if not verify_webhook_signature(raw, header, secret, tolerance_sec):
        raise MetSignatureVerificationError("Firma de webhook inválida o expirada.")
    try:
        return json.loads(raw)
    except (ValueError, TypeError):
        raise MetSignatureVerificationError("El payload no es JSON válido.")
