"""Tests del SDK Python — contrato del cliente, errores y verificación de webhooks.

Stdlib-only (unittest). No pega a la red: ``MetClient._do`` se mockea.
"""
import hashlib
import hmac
import json
import time
import unittest
from unittest import mock

from meteor_ia import (
    Met,
    MetAuthError,
    MetClient,
    MetInvalidRequestError,
    MetRateLimitError,
    MetSignatureVerificationError,
    construct_event,
    verify_webhook_signature,
)
from meteor_ia.resources import RUN_TERMINAL_STATUSES
from meteor_ia.errors import QUOTA_ERROR_CODES, MetApiError, is_quota_error_code, to_met_error


def _ok(data, headers=None):
    """Canned response del wire: {success, data}."""
    return 200, headers or {}, json.dumps({"success": True, "data": data})


class TestErrors(unittest.TestCase):
    def test_maps_type_to_class(self):
        self.assertIsInstance(to_met_error(401, {"type": "authentication_error"}), MetAuthError)
        self.assertIsInstance(to_met_error(400, {"type": "invalid_request_error"}), MetInvalidRequestError)
        self.assertIsInstance(to_met_error(429, {"type": "rate_limit_error"}, retry_after=12), MetRateLimitError)
        self.assertIsInstance(to_met_error(500, {"type": "api_error"}), MetApiError)

    def test_energy_depleted_carries_recharge_url(self):
        err = to_met_error(
            402,
            {
                "type": "invalid_request_error",
                "code": "energy_depleted",
                "recharge_url": "https://met.meteor.com.co/facturacion",
            },
        )
        self.assertIsInstance(err, MetInvalidRequestError)
        self.assertEqual(err.recharge_url, "https://met.meteor.com.co/facturacion")
        self.assertIsNone(to_met_error(403, {"type": "invalid_request_error"}).recharge_url)

    def test_rate_limit_carries_retry_after(self):
        err = to_met_error(429, {"type": "rate_limit_error", "code": "quota_exceeded"}, retry_after=30)
        self.assertEqual(err.retry_after, 30)
        self.assertEqual(err.code, "quota_exceeded")
        self.assertTrue(err.is_quota)

    def test_quota_codes(self):
        self.assertEqual(
            sorted(QUOTA_ERROR_CODES),
            ["budget_exceeded", "daily_request_limit_exceeded", "quota_exceeded", "test_run_daily_cap"],
        )
        self.assertFalse(to_met_error(429, {"type": "rate_limit_error", "code": "rate_limited"}).is_quota)
        self.assertFalse(is_quota_error_code(None))


class TestWebhooks(unittest.TestCase):
    def _sign(self, payload, secret, t=None):
        t = t if t is not None else int(time.time())
        mac = hmac.new(secret.encode(), f"{t}.{payload}".encode(), hashlib.sha256).hexdigest()
        return f"t={t},v1={mac}"

    def test_verify_roundtrip(self):
        payload = json.dumps({"id": "evt_1", "type": "run.completed"})
        secret = "whsec_test"
        header = self._sign(payload, secret)
        self.assertTrue(verify_webhook_signature(payload, header, secret))
        event = construct_event(payload, header, secret)
        self.assertEqual(event["type"], "run.completed")

    def test_bad_signature_raises(self):
        payload = '{"x":1}'
        header = self._sign(payload, "whsec_test")
        with self.assertRaises(MetSignatureVerificationError):
            construct_event(payload, header, "whsec_OTRO")

    def test_expired_timestamp_fails(self):
        payload = '{"x":1}'
        secret = "whsec_test"
        old = int(time.time()) - 10_000
        self.assertFalse(verify_webhook_signature(payload, self._sign(payload, secret, t=old), secret))

    # ── La ventana de rotación de secreto ──────────────────────────────────
    # Durante la ventana la cabecera trae DOS ``v1``: la del secreto vigente
    # primero y la del anterior después. Los dos clientes —el que ya rotó su
    # servidor y el que todavía no— tienen que verificar, o la rotación pierde
    # entregas.
    def _sign_dual(self, payload, nuevo, viejo, t=None):
        t = t if t is not None else int(time.time())

        def mac(sec):
            return hmac.new(sec.encode(), f"{t}.{payload}".encode(), hashlib.sha256).hexdigest()

        return f"t={t},v1={mac(nuevo)},v1={mac(viejo)}"

    def test_rotacion_verifica_con_el_secreto_nuevo(self):
        payload = '{"x":1}'
        header = self._sign_dual(payload, "whsec_nuevo", "whsec_viejo")
        self.assertTrue(verify_webhook_signature(payload, header, "whsec_nuevo"))

    def test_rotacion_verifica_con_el_secreto_viejo(self):
        payload = '{"x":1}'
        header = self._sign_dual(payload, "whsec_nuevo", "whsec_viejo")
        self.assertTrue(verify_webhook_signature(payload, header, "whsec_viejo"))

    def test_rotacion_rechaza_un_secreto_ajeno(self):
        payload = '{"x":1}'
        header = self._sign_dual(payload, "whsec_nuevo", "whsec_viejo")
        self.assertFalse(verify_webhook_signature(payload, header, "whsec_ajeno"))

    def test_rotacion_construct_event_con_cualquiera_de_los_dos(self):
        payload = json.dumps({"id": "evt_1", "type": "run.completed"})
        header = self._sign_dual(payload, "whsec_nuevo", "whsec_viejo")
        self.assertEqual(construct_event(payload, header, "whsec_nuevo")["type"], "run.completed")
        self.assertEqual(construct_event(payload, header, "whsec_viejo")["type"], "run.completed")

    def test_rotacion_sigue_rechazando_una_cabecera_vencida(self):
        payload = '{"x":1}'
        old = int(time.time()) - 10_000
        header = self._sign_dual(payload, "whsec_nuevo", "whsec_viejo", t=old)
        self.assertFalse(verify_webhook_signature(payload, header, "whsec_nuevo"))


class TestClient(unittest.TestCase):
    def test_rejects_non_met_key(self):
        with self.assertRaises(ValueError):
            MetClient("sk-nope")

    def test_unwraps_success_envelope(self):
        c = MetClient("met_live_abc", workspace_id=7)
        with mock.patch.object(c, "_do", return_value=_ok({"id": "run_1", "status": "completed"})):
            out = c.request("GET", "/runs/run_1")
        self.assertEqual(out, {"id": "run_1", "status": "completed"})

    def test_maps_error_body_to_typed_error(self):
        c = MetClient("met_live_abc")
        resp = (401, {}, json.dumps({"error": {"type": "authentication_error", "code": "invalid_api_key"}}))
        with mock.patch.object(c, "_do", return_value=resp):
            with self.assertRaises(MetAuthError) as ctx:
                c.request("GET", "/runs/x")
        self.assertEqual(ctx.exception.code, "invalid_api_key")

    # ── 429: qué se reintenta y qué no ────────────────────────────────────

    @staticmethod
    def _err429(code, retry_after="0", message="Se acabó el cupo."):
        body = {"error": {"type": "rate_limit_error", "code": code, "message": message, "request_id": "req_1"}}
        return 429, {"retry-after": retry_after}, json.dumps(body)

    def test_quota_429_is_not_retried(self):
        cupos = [
            ("daily_request_limit_exceeded", "41000"),
            ("quota_exceeded", "0"),
            ("test_run_daily_cap", "0"),
            ("budget_exceeded", "0"),
        ]
        for code, retry_after in cupos:
            with self.subTest(code=code):
                c = MetClient("met_live_abc", max_retries=2)
                with mock.patch.object(c, "_do", return_value=self._err429(code, retry_after)) as do, \
                        mock.patch("meteor_ia._client.time.sleep") as sleep:
                    with self.assertRaises(MetRateLimitError) as ctx:
                        c.request("GET", "/x")
                self.assertEqual(do.call_count, 1)
                sleep.assert_not_called()
                err = ctx.exception
                self.assertEqual(err.code, code)
                self.assertEqual(err.message, "Se acabó el cupo.")
                self.assertEqual(err.retry_after, float(retry_after))
                self.assertTrue(err.is_quota)
                self.assertEqual(err.request_id, "req_1")

    def test_quota_429_is_not_retried_in_binary_download(self):
        c = MetClient("met_live_abc", max_retries=2)
        status, headers, text = self._err429("quota_exceeded")
        with mock.patch.object(c, "_do_bytes", return_value=(status, headers, text.encode())) as do, \
                mock.patch("meteor_ia._client.time.sleep") as sleep:
            with self.assertRaises(MetRateLimitError) as ctx:
                c.request_binary("GET", "/item-files/9/download")
        self.assertEqual(do.call_count, 1)
        sleep.assert_not_called()
        self.assertTrue(ctx.exception.is_quota)

    def test_rate_limited_429_is_still_retried(self):
        c = MetClient("met_live_abc", max_retries=2)
        with mock.patch.object(c, "_do", return_value=self._err429("rate_limited", "1")) as do, \
                mock.patch("meteor_ia._client.time.sleep") as sleep:
            with self.assertRaises(MetRateLimitError) as ctx:
                c.request("GET", "/x")
        self.assertEqual(do.call_count, 3)  # intento + 2 reintentos
        self.assertEqual([call.args[0] for call in sleep.call_args_list], [1.0, 1.0])
        self.assertFalse(ctx.exception.is_quota)

    def test_rate_limited_429_recovers_on_retry(self):
        c = MetClient("met_live_abc", max_retries=2)
        with mock.patch.object(c, "_do", side_effect=[self._err429("rate_limited"), _ok({"ok": 1})]), \
                mock.patch("meteor_ia._client.time.sleep"):
            self.assertEqual(c.request("GET", "/x"), {"ok": 1})

    def test_retry_after_above_cap_is_not_retried(self):
        c = MetClient("met_live_abc", max_retries=2)
        with mock.patch.object(c, "_do", return_value=self._err429("rate_limited", "61")) as do, \
                mock.patch("meteor_ia._client.time.sleep") as sleep:
            with self.assertRaises(MetRateLimitError) as ctx:
                c.request("GET", "/x")
        self.assertEqual(do.call_count, 1)
        sleep.assert_not_called()
        self.assertEqual(ctx.exception.retry_after, 61.0)

    def test_retry_after_as_http_date(self):
        from email.utils import formatdate

        from meteor_ia._client import _parse_retry_after

        ahora = time.time()
        with mock.patch("meteor_ia._client.time.time", return_value=ahora):
            self.assertEqual(_parse_retry_after(formatdate(ahora + 30, usegmt=True)), 30.0)
            self.assertEqual(_parse_retry_after(formatdate(ahora - 30, usegmt=True)), 0.0)
        self.assertIsNone(_parse_retry_after("mañana"))
        self.assertEqual(_parse_retry_after("12"), 12.0)

    def test_429_without_readable_body_is_retried_as_before(self):
        c = MetClient("met_live_abc", max_retries=1)
        with mock.patch.object(c, "_do", side_effect=[(429, {"retry-after": "0"}, "upstream"), _ok({"ok": 1})]) as do, \
                mock.patch("meteor_ia._client.time.sleep"):
            self.assertEqual(c.request("GET", "/x"), {"ok": 1})
        self.assertEqual(do.call_count, 2)

    def test_post_sends_idempotency_key(self):
        c = MetClient("met_live_abc", workspace_id=7)
        captured = {}

        def fake_do(method, url, headers, data):
            captured["headers"] = headers
            return _ok({"id": "run_1"})

        with mock.patch.object(c, "_do", side_effect=fake_do):
            c.request("POST", "/workspaces/7/runs", body={"input": "hola"})
        self.assertIn("Idempotency-Key", captured["headers"])

    def test_workspace_required_error(self):
        c = MetClient("met_live_abc")  # sin workspace default
        with self.assertRaises(MetInvalidRequestError):
            c.resolve_workspace()

    def test_runs_create_hits_right_path(self):
        met = Met("met_live_abc", workspace_id=7)
        captured = {}

        def fake_do(method, url, headers, data, timeout=None):
            captured["method"] = method
            captured["url"] = url
            return _ok({"id": "run_1", "status": "completed"})

        with mock.patch.object(met.client, "_do", side_effect=fake_do):
            run = met.runs.create("hola", met="ventas")
        self.assertEqual(captured["method"], "POST")
        self.assertTrue(captured["url"].endswith("/workspaces/7/runs"))
        self.assertEqual(run["status"], "completed")

    def test_runs_cancel_hits_right_path(self):
        met = Met("met_live_abc", workspace_id=7)
        captured = {}

        def fake_do(method, url, headers, data, timeout=None):
            captured["method"] = method
            captured["url"] = url
            captured["data"] = data
            return _ok({"id": "run_1", "status": "cancelled"})

        with mock.patch.object(met.client, "_do", side_effect=fake_do):
            run = met.runs.cancel("run_1")
        self.assertEqual(captured["method"], "POST")
        self.assertTrue(captured["url"].endswith("/workspaces/7/runs/run_1/cancel"))
        self.assertEqual(run["status"], "cancelled")
        self.assertIn("cancelled", RUN_TERMINAL_STATUSES)

    def test_runs_capabilities_and_restrictive_policy(self):
        met = Met("met_live_abc", workspace_id=40)
        with mock.patch.object(met.client, "request", return_value={"tool_policies": ["none"]}) as request:
            self.assertEqual(met.runs.capabilities(), {"tool_policies": ["none"]})
            request.assert_called_with("GET", "/workspaces/40/runs/capabilities")
            met.runs.create("fuente", met="Cotizador", tool_policy="none", attachments=[{"kind": "pdf", "url": "signed"}])
            self.assertEqual(request.call_args.kwargs["body"]["tool_policy"], "none")
            self.assertEqual(request.call_args.kwargs["body"]["attachments"][0]["kind"], "pdf")
            met.runs.create("normal")
            self.assertNotIn("tool_policy", request.call_args.kwargs["body"])
        with mock.patch.object(met.client, "stream", return_value=iter([])) as stream:
            list(met.runs.stream("fuente", met="Cotizador", tool_policy="none"))
            self.assertEqual(stream.call_args.kwargs["body"]["tool_policy"], "none")


class TestPostSinLlaveNoSeRepite(unittest.TestCase):
    """Un POST que no es idempotente no se repite a ciegas (P-0278).

    Si el primer intento venció o se cortó, el servidor pudo haberlo ejecutado:
    repetirlo corre el mismo trabajo otra vez. Con ``Idempotency-Key`` sí se puede.
    """

    def setUp(self):
        self.c = MetClient("met_live_abc", workspace_id=7, max_retries=2)
        patcher = mock.patch("meteor_ia._client.time.sleep")
        self.sleep = patcher.start()
        self.addCleanup(patcher.stop)

    def test_timeout_sin_llave_no_se_reintenta(self):
        with mock.patch.object(self.c, "_do", side_effect=TimeoutError("timed out")) as do:
            with self.assertRaises(TimeoutError):
                self.c.request("POST", "/x", body={}, no_idempotency=True)
        self.assertEqual(do.call_count, 1)

    def test_5xx_sin_llave_no_se_reintenta(self):
        caido = (504, {}, json.dumps({"error": {"type": "api_error", "code": "gateway_timeout", "message": "x"}}))
        with mock.patch.object(self.c, "_do", side_effect=[caido, _ok({"ok": 1})]) as do:
            with self.assertRaises(MetApiError):
                self.c.request("POST", "/x", body={}, no_idempotency=True)
        self.assertEqual(do.call_count, 1)

    def test_429_sin_llave_si_se_reintenta(self):
        limitado = (429, {"retry-after": "0"}, json.dumps({"error": {"type": "rate_limit_error", "code": "rate_limited"}}))
        with mock.patch.object(self.c, "_do", side_effect=[limitado, _ok({"ok": 1})]) as do:
            self.assertEqual(self.c.request("POST", "/x", body={}, no_idempotency=True), {"ok": 1})
        self.assertEqual(do.call_count, 2)

    def test_con_llave_se_reintenta_con_la_misma_llave(self):
        llaves = []

        def fake_do(method, url, headers, data):
            llaves.append(headers.get("Idempotency-Key"))
            if len(llaves) == 1:
                raise TimeoutError("timed out")
            return _ok({"id": "run_1"})

        with mock.patch.object(self.c, "_do", side_effect=fake_do):
            self.assertEqual(self.c.request("POST", "/workspaces/7/runs", body={"input": "x"}), {"id": "run_1"})
        self.assertEqual(len(llaves), 2)
        self.assertTrue(llaves[0])
        self.assertEqual(llaves[0], llaves[1])

    def test_llave_a_mano_en_minusculas_cuenta(self):
        with mock.patch.object(self.c, "_do", side_effect=[TimeoutError("t"), _ok({"ok": 1})]) as do:
            self.c.request("POST", "/x", body={}, no_idempotency=True, headers={"idempotency-key": "mia"})
        self.assertEqual(do.call_count, 2)

    def test_get_se_sigue_reintentando(self):
        with mock.patch.object(self.c, "_do", side_effect=[TimeoutError("t"), _ok({"ok": 1})]) as do:
            self.c.request("GET", "/x")
        self.assertEqual(do.call_count, 2)

    def test_retry_safe_vuelve_a_reintentar_ante_timeout_y_5xx(self):
        caido = (503, {"retry-after": "0"}, json.dumps({"error": {"type": "api_error", "code": "unavailable"}}))
        with mock.patch.object(self.c, "_do", side_effect=[TimeoutError("t"), caido, _ok({"ok": 1})]) as do:
            out = self.c.request("POST", "/x", no_idempotency=True, retry_safe=True)
        self.assertEqual(out, {"ok": 1})
        self.assertEqual(do.call_count, 3)
        self.assertNotIn("Idempotency-Key", do.call_args_list[0].args[2])


class TestPostSinLlaveQueSePuedeRepetir(unittest.TestCase):
    """Los recursos marcan con ``retry_safe`` los POST sin llave que se pueden repetir (P-0278).

    Repetir esos deja el mismo estado, así que conservan el reintento ante 5xx y red,
    como antes. Los que ejecutan la operación otra vez (o alternan) no se marcan.
    """

    SEGURAS = {
        "skills.activate": lambda m: m.skills.activate("s1"),
        "skills.deactivate": lambda m: m.skills.deactivate("s1"),
        "skills.link_to_agent": lambda m: m.skills.link_to_agent(3, "s1"),
        "functions.link": lambda m: m.functions.link(3, 4),
        "agents.link_skill": lambda m: m.agents.link_skill(3, 4),
        "contacts.mark_read": lambda m: m.contacts.mark_read(5),
        "contacts.pause_autopilot": lambda m: m.contacts.pause_autopilot(5, 30),
    }
    RIESGOSAS = {
        "webhooks.rotate_secret": lambda m: m.webhooks.rotate_secret(1),
        "webhooks.subscriptions.rotate_secret": lambda m: m.webhooks.subscriptions.rotate_secret("we_1"),
        "webhooks.subscriptions.send_test": lambda m: m.webhooks.subscriptions.send_test("we_1"),
        "webhooks.subscriptions.retry_delivery": lambda m: m.webhooks.subscriptions.retry_delivery("we_1", "d_1"),
        "events.replay": lambda m: m.events.replay("evt_1"),
        "contacts.set_autopilot": lambda m: m.contacts.set_autopilot(5),
    }

    def setUp(self):
        patcher = mock.patch("meteor_ia._client.time.sleep")
        patcher.start()
        self.addCleanup(patcher.stop)

    def _llamar(self, fn):
        met = Met("met_live_abc", workspace_id=7, max_retries=1)
        caido = (503, {"retry-after": "0"}, json.dumps({"error": {"type": "api_error", "code": "unavailable"}}))
        with mock.patch.object(met.client, "_do", side_effect=[caido, _ok({"ok": 1})]) as do:
            try:
                fn(met)
            except MetApiError:
                pass
        return do.call_count

    def test_las_marcadas_se_reintentan_ante_503(self):
        for nombre, fn in self.SEGURAS.items():
            with self.subTest(nombre):
                self.assertEqual(self._llamar(fn), 2)

    def test_las_que_no_se_pueden_repetir_no_se_reintentan(self):
        for nombre, fn in self.RIESGOSAS.items():
            with self.subTest(nombre):
                self.assertEqual(self._llamar(fn), 1)


class TestRunsCreateTimeoutLargo(unittest.TestCase):
    """``runs.create`` no corta un trabajo largo a los 60 s del cliente (P-0278)."""

    def _capturar(self, cliente=None, **kwargs):
        met = Met("met_live_abc", workspace_id=7, **(cliente or {}))
        visto = {}

        def fake_do(method, url, headers, data, timeout=None):
            visto["timeout"] = timeout
            visto["llave"] = headers.get("Idempotency-Key")
            return _ok({"id": "run_1", "status": "completed"})

        with mock.patch.object(met.client, "_do", side_effect=fake_do):
            met.runs.create("trabajo largo", **kwargs)
        return visto

    def test_usa_15_minutos_por_defecto(self):
        from meteor_ia import RUN_CREATE_TIMEOUT

        self.assertEqual(RUN_CREATE_TIMEOUT, 900.0)
        visto = self._capturar()
        self.assertEqual(visto["timeout"], 900.0)
        self.assertTrue(visto["llave"])

    def test_timeout_explicito_lo_cambia(self):
        self.assertEqual(self._capturar(timeout=30.0)["timeout"], 30.0)

    def test_respeta_el_timeout_explicito_del_cliente(self):
        # ``None`` en ``_do`` = el del cliente (urlopen recibe ``self._timeout``).
        met = Met("met_live_abc", workspace_id=7, timeout=20.0)
        visto = {}

        def fake_do(method, url, headers, data, timeout=None):
            visto["timeout"] = met.client._timeout if timeout is None else timeout
            return _ok({"id": "run_1", "status": "completed"})

        with mock.patch.object(met.client, "_do", side_effect=fake_do):
            met.runs.create("x")
        self.assertEqual(visto["timeout"], 20.0)

    def test_el_timeout_de_la_llamada_gana_al_del_cliente(self):
        self.assertEqual(self._capturar({"timeout": 20.0}, timeout=90.0)["timeout"], 90.0)

    def test_sin_timeout_del_cliente_el_default_sigue_siendo_60(self):
        self.assertEqual(MetClient("met_live_abc")._timeout, 60.0)
        self.assertFalse(MetClient("met_live_abc")._timeout_explicito)
        self.assertTrue(MetClient("met_live_abc", timeout=60.0)._timeout_explicito)


class TestTimeoutDelClienteHastaUrlopen(unittest.TestCase):
    """Lo que llega a ``urlopen`` en ``runs.create`` según el ``timeout`` del cliente (P-0278).

    Sin elegir: los 15 min de ``runs.create``. ``None`` explícito: sin límite, como
    siempre (``urlopen(timeout=None)``), y ``runs.create`` no lo pisa. Un número: ese.
    """

    def _timeout_en_urlopen(self, **cliente):
        met = Met("met_live_abc", workspace_id=7, **cliente)
        resp = mock.MagicMock()
        resp.__enter__.return_value = resp
        resp.status = 200
        resp.headers.items.return_value = [("content-type", "application/json")]
        resp.read.return_value = json.dumps({"success": True, "data": {"id": "run_1"}}).encode()
        with mock.patch("meteor_ia._client.urllib.request.urlopen", return_value=resp) as urlopen:
            met.runs.create("x")
            met.client.request("GET", "/me")
        return [c.kwargs["timeout"] for c in urlopen.call_args_list], met.client

    def test_sin_elegir_da_60_y_runs_create_15_min(self):
        (en_run, en_get), c = self._timeout_en_urlopen()
        self.assertEqual(c._timeout, 60.0)
        self.assertFalse(c._timeout_explicito)
        self.assertEqual(en_run, 900.0)
        self.assertEqual(en_get, 60.0)

    def test_none_explicito_no_tiene_limite_y_runs_create_no_lo_pisa(self):
        (en_run, en_get), c = self._timeout_en_urlopen(timeout=None)
        self.assertIsNone(c._timeout)
        self.assertTrue(c._timeout_explicito)
        self.assertIsNone(en_run)
        self.assertIsNone(en_get)

    def test_numero_explicito_se_respeta(self):
        (en_run, en_get), c = self._timeout_en_urlopen(timeout=20.0)
        self.assertTrue(c._timeout_explicito)
        self.assertEqual(en_run, 20.0)
        self.assertEqual(en_get, 20.0)

    def test_partner_recibe_lo_mismo(self):
        self.assertIsNone(Met("met_live_abc", timeout=None).partner.clients._client._timeout)
        self.assertEqual(Met("met_live_abc").partner.clients._client._timeout, 60.0)
        self.assertFalse(Met("met_live_abc").partner.clients._client._timeout_explicito)


class TestParityResources(unittest.TestCase):
    """Los recursos portados desde el SDK de TS pegan a las rutas/verbos correctos."""

    def setUp(self):
        self.met = Met("met_live_abc", workspace_id=7)
        self.calls = []

        def fake_do(method, url, headers, data):
            body = json.loads(data.decode()) if data else None
            self.calls.append({"method": method, "url": url, "body": body})
            return _ok({"ok": True})

        self._patch = mock.patch.object(self.met.client, "_do", side_effect=fake_do)
        self._patch.start()

    def tearDown(self):
        self._patch.stop()

    def _last(self):
        return self.calls[-1]

    def _assert(self, method, path_suffix):
        c = self._last()
        self.assertEqual(c["method"], method)
        self.assertTrue(c["url"].split("?")[0].endswith(path_suffix), f'{c["url"]} no termina en {path_suffix}')

    def test_new_resources_are_wired(self):
        for name in (
            "functions", "flows", "events", "variables", "images", "conversions",
            "snapshots", "channels", "conversations", "broadcasts",
        ):
            self.assertTrue(hasattr(self.met, name), f"Met.{name} no existe")
        self.assertTrue(hasattr(self.met.channels, "whatsapp"))
        self.assertTrue(hasattr(self.met.webhooks, "subscriptions"))

    def test_sites_wire_mapping(self):
        self.met.sites.create_static(name="Neuro", slug="neuro")
        self._assert("POST", "/sites/static")
        self.assertEqual(self._last()["body"], {"name": "Neuro", "slug": "neuro"})
        self.met.sites.deploy_files(7, files=[{"path": "index.html", "content": "<h1>hola</h1>"}])
        self._assert("POST", "/sites/7/deploys/files")
        self.met.sites.list_deploys(7, limit=5)
        self._assert("GET", "/sites/7/deploys")
        self.met.sites.activate(7, "abc")
        self._assert("POST", "/sites/7/deploys/abc/activate")
        self.met.sites.list(limit=10, starting_after="eyJrIjo4MTJ9")
        self._assert("GET", "/sites/static")
        self.assertIn("limit=10", self._last()["url"])
        self.assertIn("starting_after=eyJrIjo4MTJ9", self._last()["url"])

    def test_sites_text_wire_mapping(self):
        self.met.sites.get_text("brief-branding-vikta-fit", role="answer")
        self._assert("GET", "/sites/brief-branding-vikta-fit/text")
        self.assertIn("role=answer", self._last()["url"])
        self.met.sites.update_text(160, changes=[{"node_id": "fr", "text": "Vikta Fit"}])
        self._assert("PATCH", "/sites/160/text")
        self.assertEqual(self._last()["body"], {"changes": [{"node_id": "fr", "text": "Vikta Fit"}]})
        self.met.sites.list_blocks(q="brief")
        self._assert("GET", "/sites/blocks")
        self.assertIn("q=brief", self._last()["url"])
        self.met.sites.copy("brief-branding-persona-plantilla", name="Brief - Always Rising")
        self._assert("POST", "/sites/brief-branding-persona-plantilla/copy")
        self.assertEqual(self._last()["body"], {"name": "Brief - Always Rising"})

    def test_custom_connectors_wire_mapping(self):
        cc = self.met.custom_connectors
        cc.list(workspace_id=40)
        self._assert("GET", "/workspaces/40/custom-connectors")
        cc.templates(workspace_id=40)
        self._assert("GET", "/workspaces/40/custom-connectors/templates")
        cc.retrieve("48211", workspace_id=40)
        self._assert("GET", "/workspaces/40/custom-connectors/48211")
        cc.create(name="Facturación", url="https://mcp.x.com/mcp", auth_mode="bearer", secret="s", workspace_id=40)
        self._assert("POST", "/workspaces/40/custom-connectors")
        # Lo que no se pasa no viaja: un `null` en `template` no es «sin plantilla», es un dato.
        self.assertEqual(
            self._last()["body"],
            {"name": "Facturación", "url": "https://mcp.x.com/mcp", "auth_mode": "bearer", "secret": "s"},
        )
        cc.test("48211", workspace_id=40)
        self._assert("POST", "/workspaces/40/custom-connectors/48211/test")
        cc.set_disabled_actions("48211", ["borrar_factura"], workspace_id=40)
        self._assert("PUT", "/workspaces/40/custom-connectors/48211/actions")
        self.assertEqual(self._last()["body"], {"disabled": ["borrar_factura"]})
        cc.update_credentials("48211", auth_mode="api_key", secret="nuevo", header="X-K", workspace_id=40)
        self._assert("PUT", "/workspaces/40/custom-connectors/48211/credentials")
        self.assertEqual(self._last()["body"], {"auth_mode": "api_key", "secret": "nuevo", "header": "X-K"})
        cc.delete("48211", workspace_id=40)
        self._assert("DELETE", "/workspaces/40/custom-connectors/48211")

    def test_conversions_wire_mapping(self):
        self.met.conversions.report(contact_id=42, event_name="Lead", value=10, currency="USD")
        self._assert("POST", "/conversions")
        self.assertEqual(
            self._last()["body"],
            {"contact_id": 42, "event_name": "Lead", "value": 10, "currency": "USD", "evidence": None, "bucket": None},
        )

        self.met.conversions.report_web(event_name="Purchase", event_id="evt_1", fbp="fb.1")
        self._assert("POST", "/conversions/web")
        self.assertEqual(self._last()["body"]["event_id"], "evt_1")
        self.assertEqual(self._last()["body"]["fbp"], "fb.1")
        # Sin identificadores de Google no se manda ninguno; con ellos, tal cual.
        self.assertNotIn("gclid", self._last()["body"])
        self.met.conversions.report_web(event_name="Purchase", event_id="evt_2", gclid="Cj0K", wbraid="wb")
        self.assertEqual(self._last()["body"]["gclid"], "Cj0K")
        self.assertEqual(self._last()["body"]["wbraid"], "wb")
        self.assertNotIn("gbraid", self._last()["body"])

    def test_functions_wire_mapping(self):
        # El wire responde en español; el SDK expone inglés.
        def fake_do(method, url, headers, data):
            self.calls.append({"method": method, "url": url, "body": json.loads(data.decode()) if data else None})
            return _ok({"function_id": 9, "nombre": "lookup", "descripcion": "d", "function_prompt": "p",
                        "parameters": [], "flow_id": None, "http": None, "activo": True})

        with mock.patch.object(self.met.client, "_do", side_effect=fake_do):
            fn = self.met.functions.create(name="lookup", description="d")
        self._assert("POST", "/workspaces/7/functions")
        self.assertEqual(self._last()["body"], {"nombre": "lookup", "descripcion": "d"})
        self.assertEqual(fn["id"], 9)
        self.assertEqual(fn["name"], "lookup")
        self.assertTrue(fn["active"])

    def test_functions_link_unlink(self):
        self.met.functions.link(3, 9)
        self._assert("POST", "/workspaces/7/agents/3/functions/9/link")
        self.met.functions.unlink(3, 9)
        self._assert("DELETE", "/workspaces/7/agents/3/functions/9")

    def test_flows_publish(self):
        self.met.flows.publish("flow_1")
        self._assert("POST", "/workspaces/7/flows/flow_1/publish")
        self.met.flows.list_versions("flow_1", limit=5)
        self._assert("GET", "/workspaces/7/flows/flow_1/versions")
        self.met.flows.retrieve_version("flow_1", 5)
        self._assert("GET", "/workspaces/7/flows/flow_1/versions/5")
        self.met.flows.restore_version("flow_1", 5, force=True)
        self._assert("POST", "/workspaces/7/flows/flow_1/versions/5/restore")
        self.assertEqual(self._last()["body"], {"force": True})

    def test_flows_unarchive_e_include_archived(self):
        self.met.flows.unarchive("flow_1")
        self._assert("POST", "/workspaces/7/flows/flow_1/unarchive")
        self.met.flows.list(include_archived=True)
        self._assert("GET", "/workspaces/7/flows")
        self.assertIn("include_archived=true", self._last()["url"])
        self.met.flows.list()
        self.assertNotIn("include_archived", self._last()["url"])

    def test_events_list(self):
        """list() pega en el registro público, no en el historial de cambios."""
        self.met.events.list(limit=10, starting_after="evt_01", types=["run.completed"])
        self._assert("GET", "/events")

    def test_events_retrieve(self):
        self.met.events.retrieve("evt_01")
        self._assert("GET", "/events/evt_01")

    def test_events_changes(self):
        """El historial de cambios del workspace conserva su ruta."""
        self.met.events.changes(limit=10)
        self._assert("GET", "/workspaces/7/events")

    def test_variables_set_creates_when_absent(self):
        def fake_do(method, url, headers, data):
            body = json.loads(data.decode()) if data else None
            self.calls.append({"method": method, "url": url, "body": body})
            if method == "GET":
                return _ok([])  # no existe → crea
            return _ok({"id": 1, "name": "api_token"})

        with mock.patch.object(self.met.client, "_do", side_effect=fake_do):
            self.met.variables.set("api_token", "sk_live_x", encrypted=True)
        create = self.calls[-1]
        self.assertEqual(create["method"], "POST")
        self.assertTrue(create["url"].endswith("/variables"))
        self.assertEqual(create["body"]["name"], "api_token")
        self.assertTrue(create["body"]["is_encrypted"])

    def test_images_generate_debits_workspace_route(self):
        self.met.images.generate("un gato astronauta", aspect_ratio="1:1")
        self._assert("POST", "/workspaces/7/images/generate")
        self.assertEqual(self._last()["body"]["prompt"], "un gato astronauta")

    def test_snapshots_install(self):
        self.met.snapshots.install("snap_1", variables={"tono": "formal"})
        self._assert("POST", "/workspaces/7/snapshots/snap_1/install")
        self.assertEqual(self._last()["body"], {"variables": {"tono": "formal"}})

    def test_whatsapp_send_template_dry_run_query(self):
        self.met.channels.whatsapp.send_template("chan_1", template="hola", dry_run=True)
        c = self._last()
        self.assertTrue(c["url"].endswith("/channels/chan_1/whatsapp/send-template?dry_run=true"))

    def test_channels_get_config(self):
        self.met.channels.get_config(232)
        self._assert("GET", "/channels/232/config")

    def test_business_retrieve(self):
        self.assertTrue(hasattr(self.met, "business"))
        self.met.business.retrieve()
        self._assert("GET", "/workspaces/7/business")

    def test_business_update_solo_manda_lo_pasado(self):
        self.met.business.update(business_prompt="## Horario\nDe 7 a 19.")
        self._assert("PATCH", "/workspaces/7/business")
        self.assertEqual(self._last()["body"], {"business_prompt": "## Horario\nDe 7 a 19."})

    def test_business_update_vaciar_con_cadena_vacia(self):
        self.met.business.update(description="", workspace_id=9)
        self._assert("PATCH", "/workspaces/9/business")
        self.assertEqual(self._last()["body"], {"description": ""})

    def test_whatsapp_list_lines(self):
        self.met.channels.whatsapp.list_lines("chan_1")
        self._assert("GET", "/channels/chan_1/whatsapp/lines")

    def test_whatsapp_update_line(self):
        self.met.channels.whatsapp.update_line("chan_1", "1234567890", alias="Ventas", flow_id=None)
        self._assert("PATCH", "/channels/chan_1/whatsapp/lines/1234567890")
        # flow_id=None viaja como null: quita el flujo propio de la línea.
        self.assertEqual(self._last()["body"], {"alias": "Ventas", "flow_id": None})

    def test_channels_update_template(self):
        components = [{"type": "BODY", "text": "Hola {{1}}"}]
        self.met.channels.update_template(232, "987654", components=components, category="UTILITY", waba_id="waba_9")
        self._assert("PATCH", "/channels/232/templates/987654")
        self.assertEqual(
            self._last()["body"], {"components": components, "category": "UTILITY", "waba_id": "waba_9"}
        )

    def test_broadcasts_recipients(self):
        self.met.broadcasts.recipients("bc_1", limit=50, starting_after="eyJvIjoyfQ")
        self._assert("GET", "/workspaces/7/broadcasts/bc_1/recipients")
        url = self._last()["url"]
        self.assertIn("paginate=true", url)
        self.assertIn("limit=50", url)
        self.assertIn("starting_after=eyJvIjoyfQ", url)

    def test_team_list(self):
        self.assertTrue(hasattr(self.met, "team"))
        self.met.team.list(limit=50, starting_after="eyJpZCI6OX0")
        self._assert("GET", "/workspaces/7/team")
        url = self._last()["url"]
        self.assertIn("limit=50", url)
        self.assertIn("starting_after=eyJpZCI6OX0", url)
        self.assertNotIn("paginate", url)

    def test_events_list_filtros_contacto_y_fechas(self):
        import urllib.parse

        self.met.events.list(contact_id=42, since="2026-10-01T00:00:00-05:00", until="2026-10-02T00:00:00-05:00")
        self._assert("GET", "/events")
        q = urllib.parse.parse_qs(urllib.parse.urlparse(self._last()["url"]).query)
        self.assertEqual(q["contact_id"], ["42"])
        self.assertEqual(q["since"], ["2026-10-01T00:00:00-05:00"])
        self.assertEqual(q["until"], ["2026-10-02T00:00:00-05:00"])

    def test_conversations_messages(self):
        self.met.conversations.messages(42)
        self._assert("GET", "/workspaces/7/conversations/42/messages")

    def test_broadcasts_preview_count(self):
        self.met.broadcasts.preview_count([{"field": "etapa", "operator": "eq", "value": "lead"}])
        self._assert("POST", "/workspaces/7/broadcasts/preview-count")
        self.assertIn("filters", self._last()["body"])

    def test_webhook_subscriptions_create(self):
        self.met.webhooks.subscriptions.create("https://app/hook", ["run.completed"])
        self._assert("POST", "/webhook-endpoints")
        self.assertEqual(self._last()["body"]["enabled_events"], ["run.completed"])

    def test_webhook_subscriptions_update_no_toca_lo_que_no_pasas(self):
        self.met.webhooks.subscriptions.update("we_1", enabled_events=["contact.message.sent", "contact.message.failed"])
        self._assert("PATCH", "/webhook-endpoints/we_1")
        self.assertEqual(self._last()["body"], {"enabled_events": ["contact.message.sent", "contact.message.failed"]})

    def test_webhook_subscriptions_update_description_none_la_borra(self):
        self.met.webhooks.subscriptions.update("we_1", description=None)
        self.assertEqual(self._last()["body"], {"description": None})

    def test_webhook_subscriptions_update_sin_campos_falla(self):
        with self.assertRaises(ValueError):
            self.met.webhooks.subscriptions.update("we_1")

    def test_automations_crud(self):
        self.assertTrue(hasattr(self.met, "automations"))
        self.met.automations.create(name="nuevo lead", trigger_type="contact.created", flow_id="f1")
        self._assert("POST", "/workspaces/7/automations")
        self.assertEqual(self._last()["body"], {"name": "nuevo lead", "trigger_type": "contact.created", "flow_id": "f1"})
        self.met.automations.set_enabled("auto_1", False)
        self._assert("PATCH", "/workspaces/7/automations/auto_1")
        self.assertEqual(self._last()["body"], {"enabled": False})

    # ── P0-5: las 10 operaciones que el spec tenía y ningún SDK alcanzaba ─────
    #
    # Una por una, método + ruta + body exactos: es lo único que separa "el
    # método existe" de "el método pega donde dice el contrato".

    def test_automations_managed_runs_and_run_now(self):
        self.met.automations.runs("auto_1")
        self._assert("GET", "/workspaces/7/automations/auto_1/runs")
        self.met.automations.runs("auto_1", limit=50, workspace_id=9)
        self._assert("GET", "/workspaces/9/automations/auto_1/runs")
        self.assertIn("limit=50", self._last()["url"])

        # `input` viaja siempre, aunque venga vacío: el body es requerido.
        self.met.automations.run_now("auto_1")
        self._assert("POST", "/workspaces/7/automations/auto_1/run-now")
        self.assertEqual(self._last()["body"], {"input": {}})
        self.met.automations.run_now("auto_1", input={"fecha": "2026-08-20"})
        self.assertEqual(self._last()["body"], {"input": {"fecha": "2026-08-20"}})

        self.met.automations.update_schedule("auto_1", "0 12 * * 1-6")
        self._assert("PATCH", "/workspaces/7/automations/auto_1/schedule")
        self.assertEqual(self._last()["body"], {"recurrence_pattern": "0 12 * * 1-6"})

    def test_automations_managed_configuration(self):
        self.met.automations.update_configuration(
            "auto_1", expected_revision=2, recurrence_pattern="0 9 * * 1-5"
        )
        self._assert("PATCH", "/workspaces/7/automations/auto_1/configuration")
        self.assertEqual(
            self._last()["body"], {"expected_revision": 2, "recurrence_pattern": "0 9 * * 1-5"}
        )

        # `flow_id=None` desconecta el flujo: tiene que llegar como null.
        self.met.automations.update_configuration("auto_1", expected_revision=3, flow_id=None)
        self.assertEqual(self._last()["body"], {"expected_revision": 3, "flow_id": None})

        # `workspace_id` resuelve la ruta y NO se cuela al body.
        self.met.automations.update_configuration("auto_1", expected_revision=4, workspace_id=9)
        self._assert("PATCH", "/workspaces/9/automations/auto_1/configuration")
        self.assertEqual(self._last()["body"], {"expected_revision": 4})

        self.met.automations.restore_configuration("auto_1", expected_revision=5)
        self._assert("POST", "/workspaces/7/automations/auto_1/configuration/restore")
        self.assertEqual(self._last()["body"], {"expected_revision": 5})

        self.met.automations.configuration_history("auto_1", limit=10)
        self._assert("GET", "/workspaces/7/automations/auto_1/configuration/history")
        self.assertIn("limit=10", self._last()["url"])

    def test_workspaces_whatsapp_connect_session(self):
        self.met.workspaces.whatsapp_connect_session(501, return_origin="https://app.recompry.com")
        self._assert("POST", "/workspaces/501/whatsapp/connect-sessions")
        # Solo lo que se pasa: sin connection_type viaja vacío y el servidor usa coexistencia.
        self.assertEqual(self._last()["body"], {"return_origin": "https://app.recompry.com"})

    def test_workspaces_pausa_de_una_cuenta(self):
        self.met.workspaces.pause_account(303, reason="Pago")
        self._assert("POST", "/partner/accounts/303/pause")
        self.met.workspaces.account_pause(303)
        self._assert("GET", "/partner/accounts/303/pause")
        self.met.workspaces.resume_account(303)
        self._assert("DELETE", "/partner/accounts/303/pause")

    def test_workspaces_accounts_health(self):
        self.met.workspaces.accounts_health(limit=50)
        self._assert("GET", "/partner/accounts/health")

    def test_workspaces_health(self):
        self.met.workspaces.health(303)
        self._assert("GET", "/workspaces/303/health")

    def test_workspaces_whatsapp_disconnect(self):
        self.met.workspaces.whatsapp_disconnect(501, waba_id="waba-2")
        self._assert("POST", "/workspaces/501/whatsapp/disconnect")
        self.assertEqual(self._last()["body"], {"waba_id": "waba-2"})
        # Sin waba_id viaja vacío: con una sola cuenta, el servidor desconecta esa.
        self.met.workspaces.whatsapp_disconnect(501)
        self.assertEqual(self._last()["body"], {})

    def test_workspaces_whatsapp_business_profile(self):
        self.met.workspaces.whatsapp_business_profile(501, "1210946622112871")
        self._assert("GET", "/workspaces/501/whatsapp/lines/1210946622112871/business-profile")
        self.met.workspaces.update_whatsapp_business_profile(
            501, "1210946622112871", about="Hola", vertical="RESTAURANT"
        )
        self._assert("PATCH", "/workspaces/501/whatsapp/lines/1210946622112871/business-profile")
        # Solo lo que se pasa: lo demás del perfil no se toca.
        self.assertEqual(self._last()["body"], {"about": "Hola", "vertical": "RESTAURANT"})

    def test_workspaces_create_lista_y_credencial_del_conector(self):
        # P-0317 · R5: la cuenta nace con el case y el conector del partner.
        self.met.workspaces.create(
            business_name="Tienda Demo",
            owner_email="dueno@tienda-demo.test",
            owner_name="Dueño Demo",
            owner_phone="+573000000000",
            case="tienda_aveonline",
            connectors=[{"template": "aveonline", "secret": "ficticio"}],
            idempotency_key="alta-1",
        )
        self._assert("POST", "/workspaces")
        self.assertEqual(self._last()["body"]["case"], "tienda_aveonline")
        self.assertEqual(self._last()["body"]["connectors"], [{"template": "aveonline", "secret": "ficticio"}])

        # Sin case ni conectores, el cuerpo es el de siempre.
        self.met.workspaces.create(
            business_name="Tienda Demo", owner_email="dueno@tienda-demo.test", owner_name="Dueño Demo",
            owner_phone="+573000000000",
        )
        self.assertNotIn("case", self._last()["body"])
        self.assertNotIn("connectors", self._last()["body"])

        self.met.workspaces.set_partner_connector_secret(501, "aveonline", secret="ficticio")
        self._assert("PUT", "/workspaces/501/partner-connectors/aveonline/secret")
        self.assertEqual(self._last()["body"], {"secret": "ficticio"})

    def test_workspaces_upgrade_handover_and_payment_method(self):
        self.met.workspaces.upgrade(501, plan_slug="estudio", billing_cycle="yearly")
        self._assert("POST", "/workspaces/501/subscription")
        self.assertEqual(self._last()["body"], {"plan_slug": "estudio", "billing_cycle": "yearly"})

        self.met.workspaces.change_plan(501, plan_slug="oficina")
        self._assert("PUT", "/workspaces/501/subscription")
        self.assertEqual(self._last()["body"], {"plan_slug": "oficina"})

        self.met.workspaces.partner_balance()
        self._assert("GET", "/partner/balance")
        self.assertIn("api.met.meteor.com.co", self._last()["url"])

        # Sin body: el traspaso no lleva nada más que el workspace de la ruta.
        self.met.workspaces.handover(501)
        self._assert("POST", "/workspaces/501/handover")
        self.assertIsNone(self._last()["body"])

        self.met.workspaces.request_closure(501, authorization_ref="contrato-88")
        self._assert("POST", "/workspaces/501/closure")
        self.assertEqual(
            self._last()["body"], {"authorization_confirmed": True, "authorization_ref": "contrato-88"}
        )
        self.met.workspaces.get_closure(501)
        self._assert("GET", "/workspaces/501/closure")
        self.met.workspaces.revert_closure(501)
        self._assert("POST", "/workspaces/501/closure/revert")

        # `partner/payment-method` NO lleva workspace y NO cuelga de `met.partner`:
        # en el spec público hay UN solo server (api.met.meteor.com.co) y
        # `met.partner` enruta a otro host. Este assert fija el host.
        self.met.workspaces.payment_method()
        self._assert("GET", "/partner/payment-method")
        self.assertIn("api.met.meteor.com.co", self._last()["url"])
        self.assertNotIn("partners.meteor.com.co", self._last()["url"])

        self.met.workspaces.setup_payment_method(
            success_url="https://p.co/ok", cancel_url="https://p.co/no"
        )
        self._assert("POST", "/partner/payment-method/setup")
        self.assertEqual(
            self._last()["body"],
            {"success_url": "https://p.co/ok", "cancel_url": "https://p.co/no"},
        )

    def test_skills_lifecycle(self):
        self.assertTrue(hasattr(self.met, "skills"))
        self.met.skills.all()
        self.assertTrue(self._last()["url"].endswith("/skills/all"))
        self.met.skills.activate("sk_1")
        self._assert("POST", "/workspaces/7/skills/sk_1/activate")
        self.met.skills.link_to_agent(3, "sk_1")
        self._assert("POST", "/workspaces/7/agents/3/skills/sk_1/link")
        operations = [
            {
                "operation_id": "op-1",
                "source_skill_id": 1,
                "target_skill_id": 2,
                "linked": True,
            }
        ]
        self.met.skills.batch_for_agent(3, operations)
        self._assert("PUT", "/workspaces/7/agents/3/skills/batch")
        self.assertEqual(self._last()["body"], {"operations": operations})

    def test_contacts_bulk_and_ai(self):
        self.met.contacts.bulk_delete({"contact_ids": [1, 2, 3]})
        self._assert("DELETE", "/contacts/bulk")
        self.assertEqual(self._last()["body"], {"contact_ids": [1, 2, 3]})
        self.met.contacts.enrich(42)
        self._assert("POST", "/contacts/42/enrich")
        self.met.contacts.counts()
        self._assert("GET", "/contacts/counts")

    def test_collections_fields_views(self):
        self.met.collections.add_field(3, {"key": "monto", "type": "number"})
        self._assert("POST", "/collections/3/fields")
        self.met.collections.update_field(9, {"label": "Monto"})
        self._assert("PATCH", "/fields/9")
        self.met.collections.remove_view(5)
        self._assert("DELETE", "/collection-views/5")
        self.met.collections.reorder_views(3, [2, 1])
        self._assert("PATCH", "/collections/3/views/reorder")
        self.assertEqual(self._last()["body"], {"order": [2, 1]})
        self.met.collections.pin(3, True)
        self._assert("PUT", "/collections/3/pin")
        self.assertEqual(self._last()["body"], {"pinned": True})

    def test_contacts_update_pasa_lo_suelto_a_data(self):
        self.met.contacts.update(7, first_name="Ana", phone="+573001112233", id_empresa="X1")
        self._assert("PATCH", "/contacts/7")
        self.assertEqual(
            self._last()["body"],
            {"data": {"$first_name": "Ana", "$phone": "+573001112233", "id_empresa": "X1"}},
        )
        self.met.contacts.update(7, first_name="Vieja", data={"$first_name": "Ana"})
        self.assertEqual(self._last()["body"], {"data": {"$first_name": "Ana"}})
        self.met.contacts.update(7, email=None)
        self.assertEqual(self._last()["body"], {"data": {"$email": None}})

    def test_contacts_new_methods(self):
        self.met.contacts.lines(42)
        self._assert("GET", "/contacts/42/lines")
        self.met.contacts.messages(42, line_id="wa-1")
        self._assert("GET", "/contacts/42/messages")
        self.assertIn("line_id=wa-1", self._last()["url"])
        self.met.contacts.send_message(42, "Hola", line_id="wa-1")
        self._assert("POST", "/contacts/42/messages")
        self.assertEqual(self._last()["body"]["line_id"], "wa-1")
        self.met.contacts.timeline(42)
        self._assert("GET", "/contacts/42/timeline")
        self.met.contacts.pipeline_summary()
        self._assert("GET", "/contacts/pipeline-summary")
        self.met.contacts.search_messages(42, "factura")
        self._assert("GET", "/contacts/42/messages/search")
        self.met.contacts.set_autopilot(42, False)
        self._assert("POST", "/contacts/42/autopilot")
        self.assertEqual(self._last()["body"], {"enabled": False})
        self.met.contacts.pause_autopilot(42, 30)
        self._assert("POST", "/contacts/42/autopilot/pause")
        self.met.contacts.tool_calls(42)
        self._assert("GET", "/contacts/42/tool-calls")
        self.met.contacts.delete_all()
        self._assert("DELETE", "/contacts")

    def test_items_gaps_and_subresources(self):
        self.met.items.find_orphans()
        self._assert("GET", "/items/orphans")
        self.met.items.import_items(3, {"rows": []})
        self._assert("POST", "/collections/3/items/import")
        self.met.items.patch_merge(3, 9, {"data": {"x": 1}})
        self._assert("PATCH", "/collections/3/items/9")
        self.met.items.set_code(9, "INV-001")
        self._assert("PATCH", "/items/9/code")
        self.met.items.clear_thumbnail(9)
        self._assert("DELETE", "/items/9/thumbnail")
        self.met.items.comments.create(9, {"text": "hola"})
        self._assert("POST", "/items/9/comments")
        self.met.items.content.reorder(9, ["b2", "b1"])
        self._assert("POST", "/items/9/content/reorder")
        self.assertEqual(self._last()["body"], {"order": ["b2", "b1"]})
        self.met.items.links.delete(4)
        self._assert("DELETE", "/item-links/4")

    def test_tasks_subresources(self):
        self.met.tasks.steps.create("t1", {"name": "paso"})
        self._assert("POST", "/tasks/t1/steps")
        self.met.tasks.steps.reorder("t1", ["s2", "s1"])
        self._assert("POST", "/tasks/t1/steps/reorder")
        self.met.tasks.comments.create("t1", {"text": "hola"})
        self._assert("POST", "/tasks/t1/comments")
        self.met.tasks.views.list()
        self._assert("GET", "/workspaces/7/task-views")
        self.met.tasks.views.update("v1", {"name": "x"})
        self._assert("PATCH", "/task-views/v1")
        self.met.tasks.workspace_activity()
        self._assert("GET", "/workspaces/7/tasks-activity")

    def test_scattered_method_gaps(self):
        self.met.flows.find_run("r1")
        self._assert("GET", "/workspaces/7/flow-runs/r1")
        self.met.flows.cancel_run("r1")
        self._assert("POST", "/workspaces/7/flow-runs/r1/cancel")
        self.met.flows.node_registry()
        self._assert("GET", "/node-registry")
        self.met.flows.test_node("f1", "n1", {"input": 1})
        self._assert("POST", "/workspaces/7/flows/f1/nodes/n1/test")
        self.met.billing.addons()
        self._assert("GET", "/billing/addons")
        self.met.integrations.active_mcps()
        self._assert("GET", "/mcps/active")
        self.met.agents.list_skills(3)
        self._assert("GET", "/agents/3/skills")
        self.met.agents.set_disabled_tools(3, ["t1"])
        self._assert("PUT", "/workspaces/7/agents/3/disabled-tools")
        self.assertEqual(self._last()["body"], {"disabled_tools": ["t1"]})
        self.met.agents.list_prompt_versions(3, limit=10)
        self._assert("GET", "/workspaces/7/agents/3/prompt-versions")
        self.assertIn("limit=10", self._last()["url"])
        self.met.agents.retrieve_prompt_version(3, 31)
        self._assert("GET", "/workspaces/7/agents/3/prompt-versions/31")
        self.met.agents.restore_prompt_version(3, 31)
        self._assert("POST", "/workspaces/7/agents/3/prompt-versions/31/restore")
        self.met.agents.list_config_versions(3, limit=10)
        self._assert("GET", "/workspaces/7/agents/3/config-versions")
        self.assertIn("limit=10", self._last()["url"])
        self.met.agents.retrieve_config_version(3, 71)
        self._assert("GET", "/workspaces/7/agents/3/config-versions/71")
        self.met.agents.restore_config_version(3, 71, include_prompt=True)
        self._assert("POST", "/workspaces/7/agents/3/config-versions/71/restore")
        self.assertEqual(self._last()["body"], {"include_prompt": True})
        self.met.agents.handoff_rules(3)
        self._assert("GET", "/workspaces/7/agents/3/handoff-rules")
        self.met.agents.set_handoff_rules(3, [{"code": "TH-1", "evidence": "judgment"}])
        self._assert("PUT", "/workspaces/7/agents/3/handoff-rules")
        self.assertEqual(self._last()["body"], {"rules": [{"code": "TH-1", "evidence": "judgment"}]})
        self.met.agents.list(external_key="tienda.entregas")
        self._assert("GET", "/workspaces/7/agents")
        self.assertIn("external_key=tienda.entregas", self._last()["url"])
        self.met.webhooks.connect_flow(5, "f1")
        self._assert("PUT", "/workspaces/7/webhooks/5/flow")
        self.met.webhooks.update_mappings(5, {"a": "b"})
        self._assert("PUT", "/workspaces/7/webhooks/5/mappings")
        self.met.variables.available()
        self._assert("GET", "/variables/available")
        self.met.variables.resolve({"template": "{{x}}"})
        self._assert("POST", "/variables/resolve")
        self.met.automations.catalog()
        self._assert("GET", "/trigger-catalog")

    def test_agent_groups_and_contact_tags(self):
        self.met.agent_groups.list()
        self._assert("GET", "/agent-groups")
        self.met.agent_groups.add_member(3, 42)
        self._assert("POST", "/agent-groups/3/members")
        self.assertEqual(self._last()["body"], {"user_id": 42})
        self.met.agent_groups.set_auto_assign(3, True)
        self._assert("PATCH", "/agent-groups/3/auto-assign")
        self.assertEqual(self._last()["body"], {"enabled": True})
        rules = [{"field": "asesor", "operator": "member", "values": [], "user_id": None}]
        self.met.agent_groups.set_assignment_rules(3, rules)
        self._assert("PUT", "/agent-groups/3/assignment-rules")
        self.assertEqual(self._last()["body"], {"rules": rules})
        self.met.agent_groups.remove_member(3, 42)
        self._assert("DELETE", "/agent-groups/3/members/42")
        self.met.contact_tags.create({"name": "lead"})
        self._assert("POST", "/contact-tags")
        self.met.contact_tags.rename(3, "cliente")
        self._assert("PATCH", "/contact-tags/3")

    def test_files_crud_paths(self):
        self.met.files.list(5)
        self._assert("GET", "/items/5/files")
        self.met.files.attach_url(5, "https://x/y.pdf", filename="y.pdf")
        self._assert("POST", "/items/5/files")
        self.assertEqual(self._last()["body"], {"url": "https://x/y.pdf", "filename": "y.pdf"})
        self.met.files.update(9, name="nuevo.txt")
        self._assert("PUT", "/item-files/9")
        self.assertEqual(self._last()["body"], {"name": "nuevo.txt"})
        self.met.files.delete(9)
        self._assert("DELETE", "/item-files/9")

    def test_files_upload_multipart(self):
        captured = {}

        def fake_do(method, url, headers, data):
            captured["method"] = method
            captured["url"] = url
            captured["content_type"] = headers.get("Content-Type")
            captured["data"] = data
            return _ok({"id": 1, "original_name": "a.txt", "download_url": "https://signed"})

        with mock.patch.object(self.met.client, "_do", side_effect=fake_do):
            out = self.met.files.upload(5, b"hola mundo", filename="a.txt", content_type="text/plain")
        self.assertEqual(captured["method"], "POST")
        self.assertTrue(captured["url"].endswith("/items/5/files"))
        self.assertIn("multipart/form-data; boundary=", captured["content_type"])
        self.assertIn(b'filename="a.txt"', captured["data"])
        self.assertIn(b"hola mundo", captured["data"])
        self.assertEqual(out["download_url"], "https://signed")

    def test_files_download_binary(self):
        def fake_bytes(method, url, headers, data):
            return (
                200,
                {"content-type": "application/pdf", "content-disposition": 'attachment; filename="doc.pdf"'},
                b"%PDF-1.4",
            )

        with mock.patch.object(self.met.client, "_do_bytes", side_effect=fake_bytes):
            out = self.met.files.download(9)
        self.assertEqual(out["data"], b"%PDF-1.4")
        self.assertEqual(out["content_type"], "application/pdf")
        self.assertEqual(out["filename"], "doc.pdf")

    def test_conversations_thread_messages(self):
        self.met.conversations.thread_messages(55)
        self._assert("GET", "/workspaces/7/threads/55/messages")

    def test_runs_steps_projects_trace(self):
        def fake_do(method, url, headers, data):
            return _ok(
                {
                    "id": "run_1",
                    "events": [
                        {"type": "run.started", "data": {"id": "run_1"}},
                        {"type": "run.step", "data": {"type": "tool_use", "iteration": 1, "tool_name": "buscar"}},
                        {"type": "run.output", "data": {"output": "ok"}},
                    ],
                }
            )

        with mock.patch.object(self.met.client, "_do", side_effect=fake_do):
            steps = self.met.runs.steps("run_1")
        self.assertEqual(steps, [{"type": "tool_use", "iteration": 1, "tool_name": "buscar"}])

    def test_folders_paths(self):
        self.met.folders.list()
        self._assert("GET", "/workspaces/7/folders")
        self.met.folders.hierarchy()
        self._assert("GET", "/workspaces/7/folders/hierarchy")
        self.met.folders.retrieve("fol_1")
        self._assert("GET", "/folders/fol_1")
        self.met.folders.create(name="Docs")
        self._assert("POST", "/workspaces/7/folders")
        self.assertEqual(self._last()["body"], {"name": "Docs"})
        self.met.folders.move("fol_1", "fol_parent")
        self._assert("POST", "/folders/fol_1/move")
        self.assertEqual(self._last()["body"], {"parent_folder_id": "fol_parent"})
        self.met.folders.move_collection(5, "fol_1")
        self._assert("POST", "/collections/5/move")
        self.assertEqual(self._last()["body"], {"folder_id": "fol_1"})
        self.met.folders.search_folders("docs")
        self._assert("GET", "/workspaces/7/folders/search")

    def test_reminders_paths(self):
        self.met.reminders.list(contact_id=5, status="pending")
        self._assert("GET", "/reminders")
        self.met.reminders.create(contact_id=5, scheduled_for="2026-08-01T10:00:00Z")
        self._assert("POST", "/reminders")
        self.assertEqual(self._last()["body"], {"contact_id": 5, "scheduled_for": "2026-08-01T10:00:00Z"})
        self.met.reminders.update(9, note="x")
        self._assert("PATCH", "/reminders/9")
        self.met.reminders.cancel(9)
        self._assert("DELETE", "/reminders/9")

    def test_slugs_paths(self):
        self.met.slugs.resolve_path("carpeta/coleccion")
        self._assert("GET", "/workspaces/7/resolve/carpeta/coleccion")
        self.met.slugs.resolve_by_code("AB12")
        self._assert("GET", "/resolve/code/AB12")
        self.met.slugs.resolve_item_by_slug(5, "inv-001")
        self._assert("GET", "/collections/5/items/by-slug/inv-001")
        self.met.slugs.update_item_slug(5, "nuevo")
        self._assert("PUT", "/items/5/slug")
        self.assertEqual(self._last()["body"], {"slug": "nuevo"})

    def test_assets_paths(self):
        self.met.assets.list(search="logo")
        self._assert("GET", "/workspaces/7/assets")
        self.met.assets.update("as_1", name="nuevo")
        self._assert("PATCH", "/workspaces/7/assets/as_1")
        self.met.assets.folders.list()
        self._assert("GET", "/workspaces/7/asset-folders")
        self.met.assets.folders.create(name="Logos")
        self._assert("POST", "/workspaces/7/asset-folders")
        self.assertEqual(self._last()["body"], {"name": "Logos"})

    def test_assets_upload_multipart(self):
        captured = {}

        def fake_do(method, url, headers, data):
            captured["url"] = url
            captured["data"] = data
            captured["content_type"] = headers.get("Content-Type")
            return _ok({"id": "as_1"})

        with mock.patch.object(self.met.client, "_do", side_effect=fake_do):
            self.met.assets.upload(b"img", filename="a.png", folder_id="fol_1", content_type="image/png")
        self.assertTrue(captured["url"].endswith("/workspaces/7/assets"))
        self.assertIn("multipart/form-data", captured["content_type"])
        self.assertIn(b'name="folder_id"', captured["data"])
        self.assertIn(b"fol_1", captured["data"])
        self.assertIn(b'filename="a.png"', captured["data"])


class TestPortalB2B3B6(unittest.TestCase):
    """Agenda (B3), aprobaciones (B2), widget web, Lead Ads, Campo IA y estado de
    canales (B6): mismo verbo, ruta, query y cuerpo que el SDK de TypeScript."""

    def setUp(self):
        self.met = Met("met_live_abc", workspace_id=7)
        self.calls = []

        def fake_do(method, url, headers, data):
            body = json.loads(data.decode()) if data else None
            self.calls.append({"method": method, "url": url, "body": body, "headers": headers})
            return _ok({"ok": True})

        self._patch = mock.patch.object(self.met.client, "_do", side_effect=fake_do)
        self._patch.start()

    def tearDown(self):
        self._patch.stop()

    def _last(self):
        return self.calls[-1]

    def _assert(self, method, path, query=None, body="__sin_cuerpo__"):
        import urllib.parse

        c = self._last()
        url = urllib.parse.urlparse(c["url"])
        self.assertEqual(c["method"], method)
        self.assertTrue(url.path.endswith(path), f'{c["url"]} no termina en {path}')
        self.assertEqual(dict(urllib.parse.parse_qsl(url.query)), query or {})
        if body != "__sin_cuerpo__":
            self.assertEqual(c["body"], body)

    def test_agenda(self):
        self.met.agenda.event_types()
        self._assert("GET", "/workspaces/7/agenda/event-types", body=None)
        self.met.agenda.resources(workspace_id=9)
        self._assert("GET", "/workspaces/9/agenda/resources", body=None)
        self.met.agenda.slots(event_type_id=3, from_="2026-11-03", to="2026-11-07")
        self._assert(
            "GET", "/workspaces/7/agenda/slots",
            query={"event_type_id": "3", "from": "2026-11-03", "to": "2026-11-07"},
        )
        self.met.agenda.bookings.list(from_="2026-11-01T00:00:00-05:00", status="confirmed", limit=5)
        self._assert(
            "GET", "/workspaces/7/agenda/bookings",
            query={"from": "2026-11-01T00:00:00-05:00", "status": "confirmed", "limit": "5"},
        )
        self.met.agenda.bookings.retrieve(91)
        self._assert("GET", "/workspaces/7/agenda/bookings/91")
        self.met.agenda.bookings.create(
            event_type_id=3, contact_id=4821, starts_at="2026-11-03T09:00:00-05:00", resource_id=5,
            idempotency_key="cita-1",
        )
        self._assert(
            "POST", "/workspaces/7/agenda/bookings",
            body={"event_type_id": 3, "contact_id": 4821, "starts_at": "2026-11-03T09:00:00-05:00", "resource_id": 5},
        )
        self.assertEqual(self._last()["headers"]["Idempotency-Key"], "cita-1")
        self.met.agenda.bookings.reschedule(91, starts_at="2026-11-04T10:00:00-05:00")
        self._assert(
            "POST", "/workspaces/7/agenda/bookings/91/reschedule",
            body={"starts_at": "2026-11-04T10:00:00-05:00"},
        )
        self.met.agenda.bookings.cancel(91, reason="El cliente no puede")
        self._assert("POST", "/workspaces/7/agenda/bookings/91/cancel", body={"reason": "El cliente no puede"})
        self.met.agenda.bookings.cancel(92)
        self._assert("POST", "/workspaces/7/agenda/bookings/92/cancel", body={})

    def test_agenda_configurar(self):
        self.met.agenda.create_resource(name="Dra. Ruiz", idempotency_key="r-1")
        self._assert("POST", "/workspaces/7/agenda/resources", body={"name": "Dra. Ruiz"})
        self.met.agenda.update_resource(5, is_active=False)
        self._assert("PATCH", "/workspaces/7/agenda/resources/5", body={"is_active": False})
        self.met.agenda.create_event_type(name="Limpieza", duration_min=45, resource_ids=[5])
        self._assert(
            "POST", "/workspaces/7/agenda/event-types",
            body={"name": "Limpieza", "duration_min": 45, "resource_ids": [5]},
        )
        self.met.agenda.update_event_type(3, price=95000)
        self._assert("PATCH", "/workspaces/7/agenda/event-types/3", body={"price": 95000})
        self.met.agenda.set_availability(resource_id=5, rules=[{"weekday": 1, "start_time": "08:00", "end_time": "12:00"}])
        self._assert(
            "PUT", "/workspaces/7/agenda/availability",
            body={"resource_id": 5, "rules": [{"weekday": 1, "start_time": "08:00", "end_time": "12:00"}]},
        )
        self.met.agenda.availability(resource_id=5)
        self._assert("GET", "/workspaces/7/agenda/availability", query={"resource_id": "5"})
        self.met.agenda.overrides(from_="2026-12-01")
        self._assert("GET", "/workspaces/7/agenda/overrides", query={"from": "2026-12-01"})
        self.met.agenda.create_override(date="2026-12-25")
        self._assert("POST", "/workspaces/7/agenda/overrides", body={"date": "2026-12-25"})
        self.met.agenda.blocks()
        self._assert("GET", "/workspaces/7/agenda/blocks")
        self.met.agenda.create_block(starts_at="2026-12-10T12:00:00-05:00", ends_at="2026-12-10T13:00:00-05:00")
        self._assert(
            "POST", "/workspaces/7/agenda/blocks",
            body={"starts_at": "2026-12-10T12:00:00-05:00", "ends_at": "2026-12-10T13:00:00-05:00"},
        )
        self.met.agenda.delete_block(21)
        self._assert("DELETE", "/workspaces/7/agenda/blocks/21")

    def test_approvals(self):
        self.met.approvals.list(status=["pending", "failed"], run_id="run_1", limit=10)
        self._assert(
            "GET", "/workspaces/7/approvals",
            query={"status": "pending,failed", "run_id": "run_1", "limit": "10"},
        )
        self.met.approvals.list(status="executed", starting_after="cur_1")
        self._assert("GET", "/workspaces/7/approvals", query={"status": "executed", "starting_after": "cur_1"})
        self.met.approvals.retrieve("apr/1")
        self._assert("GET", "/workspaces/7/approvals/apr%2F1", body=None)

    def test_routines_y_groups(self):
        self.met.routines.list()
        self._assert("GET", "/workspaces/7/routines", body=None)
        self.met.routines.retrieve("a/b")
        self._assert("GET", "/workspaces/7/routines/a%2Fb", body=None)
        self.met.groups.list(limit=5, starting_after="cur_1")
        self._assert("GET", "/workspaces/7/groups", query={"limit": "5", "starting_after": "cur_1"})
        self.met.groups.retrieve(1714)
        self._assert("GET", "/workspaces/7/groups/1714", body=None)

    def test_web_widget(self):
        self.met.web_widget.retrieve()
        self._assert("GET", "/workspaces/7/web-widget", body=None)
        self.met.web_widget.update(allowed_domains=["midominio.com"], primary_met_id=None)
        # Lo que se manda va tal cual: ``None`` limpia el Met (``null`` en el wire).
        self._assert(
            "PATCH", "/workspaces/7/web-widget",
            body={"allowed_domains": ["midominio.com"], "primary_met_id": None},
        )

    def test_lead_ads(self):
        self.met.lead_ads.list_forms(limit=2, starting_after="cur_9")
        self._assert("GET", "/workspaces/7/lead-ads/forms", query={"limit": "2", "starting_after": "cur_9"})
        self.met.lead_ads.retrieve_form("123456789")
        self._assert("GET", "/workspaces/7/lead-ads/forms/123456789", body=None)

    def test_videos(self):
        self.met.videos.templates()
        self._assert("GET", "/video-templates", body=None)
        props = {"escenas": [], "marca": {"colorPrimario": "#000000", "colorSecundario": "#FFFFFF"}}
        self.met.videos.create_render("promo", props)
        self._assert("POST", "/video-renders", body={"template": "promo", "props": props})
        self.met.videos.create_render("reel", props, format="9:16")
        self._assert("POST", "/video-renders", body={"template": "reel", "props": props, "format": "9:16"})
        self.met.videos.retrieve_render("vren_1")
        self._assert("GET", "/video-renders/vren_1", body=None)

    def test_studio(self):
        self.met.studio.list_recipes()
        self._assert("GET", "/studio/recipes", body=None)
        self.met.studio.create_recipe(base="gancho", name="Testimonio en 3 actos", purpose="Mostrar un resultado real.")
        self._assert(
            "POST", "/studio/recipes",
            body={"base": "gancho", "name": "Testimonio en 3 actos", "purpose": "Mostrar un resultado real."},
        )
        self.met.studio.retrieve_recipe("testimonio_en_3_actos")
        self._assert("GET", "/studio/recipes/testimonio_en_3_actos", body=None)
        self.met.studio.update_recipe("testimonio_en_3_actos", visibility="private")
        self._assert("PATCH", "/studio/recipes/testimonio_en_3_actos", body={"visibility": "private"})
        self.met.studio.delete_recipe("testimonio_en_3_actos")
        self._assert("DELETE", "/studio/recipes/testimonio_en_3_actos", body=None)
        self.met.studio.list_projects()
        self._assert("GET", "/studio/projects", body=None)
        self.met.studio.list_project_versions("9b2d3c4e-1f0a-4c6b-8d7e-5a4b3c2d1e0f")
        self._assert("GET", "/studio/projects/9b2d3c4e-1f0a-4c6b-8d7e-5a4b3c2d1e0f/versions", body=None)
        self.met.studio.list_styles()
        self._assert("GET", "/studio/styles", body=None)
        self.met.studio.create_style(name="Cuaderno de obra", purpose="Explicativos de oficios.", visibility="all")
        self._assert("POST", "/studio/styles", body={"name": "Cuaderno de obra", "purpose": "Explicativos de oficios.", "visibility": "all"})
        self.met.studio.retrieve_style("cuaderno_de_obra")
        self._assert("GET", "/studio/styles/cuaderno_de_obra", body=None)
        self.met.studio.update_style("cuaderno_de_obra", guide="## Paleta")
        self._assert("PATCH", "/studio/styles/cuaderno_de_obra", body={"guide": "## Paleta"})
        self.met.studio.delete_style("cuaderno_de_obra")
        self._assert("DELETE", "/studio/styles/cuaderno_de_obra", body=None)
        self.met.studio.generate_voice([{"text": "Hola"}], voice_of="Clip")
        self._assert("POST", "/studio/voice", body={"lines": [{"text": "Hola"}], "voice_of": "Clip"})
        self.met.studio.import_video("a1", "Lanzamiento", format="9:16")
        self._assert("POST", "/studio/projects/import", body={"asset_id": "a1", "title": "Lanzamiento", "format": "9:16"})

    def test_ai_fields(self):
        self.met.ai_fields.generate(4, 9, "resumen ia")
        self._assert("POST", "/collections/4/items/9/ai-fields/resumen%20ia/generate", body=None)
        self.met.ai_fields.create_run(4, "resumen", only_empty=False, limit=50)
        self._assert("POST", "/collections/4/ai-fields/resumen/runs", body={"only_empty": False, "limit": 50})
        self.met.ai_fields.create_run(4, "resumen")
        self._assert("POST", "/collections/4/ai-fields/resumen/runs", body={})
        self.met.ai_fields.retrieve_run("aifr_1")
        self._assert("GET", "/ai-field-runs/aifr_1", body=None)

    def test_channels_status(self):
        self.met.channels.status()
        self._assert("GET", "/workspaces/7/channels/status", body=None)

    def test_iteradores_siguen_next_cursor(self):
        casos = [
            ("/workspaces/7/agenda/bookings", lambda: self.met.agenda.bookings.iterate(limit=2)),
            ("/workspaces/7/approvals", lambda: self.met.approvals.iterate(limit=2)),
            ("/workspaces/7/groups", lambda: self.met.groups.iterate(limit=2)),
            ("/workspaces/7/lead-ads/forms", lambda: self.met.lead_ads.iterate_forms(limit=2)),
        ]
        for ruta, recorrer in casos:
            with self.subTest(ruta=ruta):
                paginas = [
                    _ok({"data": [{"id": 1}, {"id": 2}], "has_more": True, "next_cursor": "c2"}),
                    _ok({"data": [{"id": 3}], "has_more": False, "next_cursor": None}),
                ]
                urls = []

                def fake_do(method, url, headers, data):
                    urls.append(url)
                    return paginas.pop(0)

                with mock.patch.object(self.met.client, "_do", side_effect=fake_do):
                    ids = [fila["id"] for fila in recorrer()]
                self.assertEqual(ids, [1, 2, 3])
                self.assertIn(ruta + "?limit=2", urls[0])
                self.assertNotIn("paginate", urls[0])
                self.assertIn("starting_after=c2", urls[1])

    def test_wait_for_run_para_en_estado_terminal(self):
        estados = [_ok({"id": "aifr_1", "status": "running"}), _ok({"id": "aifr_1", "status": "completed"})]
        with mock.patch.object(self.met.client, "_do", side_effect=lambda *a, **k: estados.pop(0)), \
                mock.patch("meteor_ia._wait.time.sleep"):
            run = self.met.ai_fields.wait_for_run("aifr_1", interval=0.01)
        self.assertEqual(run["status"], "completed")


class TestMeIntrospection(unittest.TestCase):
    """``met.me.retrieve()`` — introspección de la key (``GET /me``).

    Fija las tres cosas que el endpoint promete y que nada más vigila: que el
    secreto no viaje, que cada dueño vea lo suyo (workspace vs partner) y que
    ``livemode`` acompañe a ``env``.
    """

    IDENTIDAD_WORKSPACE = {
        "object": "identity",
        "livemode": True,
        "api_key": {
            "id": "key_01HXYZ",
            "object": "api_key",
            "owner_type": "workspace",
            "env": "live",
            "scopes": ["items:read", "runs:read"],
            "rate_limit_rpm": 120,
            "monthly_quota": None,
        },
        "workspace": {"object": "workspace", "id": 7, "slug": "acme"},
        "partner": None,
    }

    def _met_con(self, identidad, key="met_live_abc"):
        met = Met(key, workspace_id=7)
        calls = []

        def fake_do(method, url, headers, data):
            calls.append({"method": method, "url": url})
            return _ok(identidad)

        patch = mock.patch.object(met.client, "_do", side_effect=fake_do)
        patch.start()
        self.addCleanup(patch.stop)
        return met, calls

    def test_retrieve_hits_me_and_unwraps(self):
        met, calls = self._met_con(self.IDENTIDAD_WORKSPACE)
        yo = met.me.retrieve()
        self.assertEqual(calls[-1]["method"], "GET")
        self.assertTrue(calls[-1]["url"].split("?")[0].endswith("/me"))
        # Des-envuelto: el usuario del SDK nunca ve {success, data}.
        self.assertEqual(yo["object"], "identity")
        self.assertEqual(yo["workspace"]["id"], 7)

    def test_workspace_key_sees_its_workspace_and_no_partner(self):
        met, _ = self._met_con(self.IDENTIDAD_WORKSPACE)
        yo = met.me.retrieve()
        self.assertEqual(yo["api_key"]["owner_type"], "workspace")
        self.assertEqual(yo["workspace"]["id"], 7)
        self.assertIsNone(yo["partner"])

    def test_partner_key_sees_its_partner(self):
        identidad = json.loads(json.dumps(self.IDENTIDAD_WORKSPACE))
        identidad["api_key"]["owner_type"] = "partner"
        identidad["workspace"] = {"object": "workspace", "id": 42, "slug": "cliente"}
        identidad["partner"] = {"object": "partner", "id": "prt_9f3"}
        met, _ = self._met_con(identidad)
        yo = met.me.retrieve()
        self.assertEqual(yo["api_key"]["owner_type"], "partner")
        self.assertEqual(yo["partner"]["id"], "prt_9f3")
        self.assertEqual(yo["workspace"]["id"], 42)

    def test_livemode_follows_env(self):
        identidad = json.loads(json.dumps(self.IDENTIDAD_WORKSPACE))
        identidad["livemode"] = False
        identidad["api_key"]["env"] = "test"
        met, _ = self._met_con(identidad, key="met_test_abc")
        yo = met.me.retrieve()
        self.assertFalse(yo["livemode"])
        self.assertEqual(yo["api_key"]["env"], "test")

    def test_secret_never_travels(self):
        met, _ = self._met_con(self.IDENTIDAD_WORKSPACE)
        plano = json.dumps(met.me.retrieve())
        for rastro in ("met_live_", "met_test_", "key_hash", "secret"):
            self.assertNotIn(rastro, plano)



class TestCostoPorLlamada(unittest.TestCase):
    """P-0235 · H15: filtros de origen en ``executions`` y recorrido de ``rows``."""

    def _met_con(self, respuestas):
        met = Met("met_live_abc", workspace_id=7)
        calls = []
        cola = list(respuestas)

        def fake_do(method, url, headers, data):
            calls.append({"method": method, "url": url})
            return _ok(cola.pop(0) if len(cola) > 1 else cola[0])

        patch = mock.patch.object(met.client, "_do", side_effect=fake_do)
        patch.start()
        self.addCleanup(patch.stop)
        return met, calls

    def test_executions_manda_los_filtros_y_omite_los_vacios(self):
        met, calls = self._met_con([{"rows": [], "total": 0, "limit": 1, "offset": 0, "totals": None}])
        met.billing.executions(met_id=42, line_id="1210946622112871", run_id="run_01JB", from_="2026-10-01", limit=1)
        url = calls[-1]["url"]
        self.assertIn("/billing/executions?", url)
        for esperado in ("met_id=42", "line_id=1210946622112871", "run_id=run_01JB", "from=2026-10-01", "limit=1"):
            self.assertIn(esperado, url)
        self.assertNotIn("offset=", url)
        self.assertNotIn("to=", url.split("?")[1])

    def test_iterate_executions_recorre_rows(self):
        met, calls = self._met_con([
            {"rows": [{"execution_id": "a"}, {"execution_id": "b"}], "total": 3, "limit": 2, "offset": 0},
            {"rows": [{"execution_id": "c"}], "total": 3, "limit": 2, "offset": 2},
        ])
        ids = [e["execution_id"] for e in met.billing.iterate_executions(limit=2, run_id="run_01JB")]
        self.assertEqual(ids, ["a", "b", "c"])
        self.assertEqual(len(calls), 2)
        self.assertIn("offset=2", calls[1]["url"])
        self.assertIn("run_id=run_01JB", calls[1]["url"])

    def test_consumption_por_linea(self):
        met, calls = self._met_con([[]])
        met.billing.consumption(by="line", **{"from": "2026-10-01"})
        self.assertIn("by=line", calls[-1]["url"])
        self.assertIn("from=2026-10-01", calls[-1]["url"])


class TestBillingLimits(unittest.TestCase):
    """``met.billing.limits()`` — límites del plan (``GET /billing/limits``)."""

    LIMITES = {
        "object": "plan_limits",
        "plan": {"slug": "oficina", "name": "Oficina", "price_monthly_usd": 299},
        "resources": [
            {
                "key": "api_requests_daily",
                "label": "Peticiones de API",
                "period": "day",
                "used": 11210,
                "included": 10000,
                "extra": 1000,
                "limit": 11000,
                "unlimited": False,
                "enforcement": "soft",
                "resets_at": "2026-09-26T00:00:00.000Z",
                "addons": [
                    {
                        "id": 14,
                        "slug": "api_daily_1000",
                        "name": "1.000 peticiones de API extra al día",
                        "grants": 1000,
                        "price_usd": 15,
                        "owned_quantity": 1,
                    }
                ],
            }
        ],
    }

    def _met_con(self, datos):
        met = Met("met_live_abc", workspace_id=7)
        calls = []

        def fake_do(method, url, headers, data):
            calls.append({"method": method, "url": url, "data": data})
            return _ok(datos)

        patch = mock.patch.object(met.client, "_do", side_effect=fake_do)
        patch.start()
        self.addCleanup(patch.stop)
        return met, calls

    def test_limits_hits_billing_limits_and_unwraps(self):
        met, calls = self._met_con(self.LIMITES)
        limites = met.billing.limits()
        self.assertEqual(calls[-1]["method"], "GET")
        self.assertTrue(calls[-1]["url"].split("?")[0].endswith("/billing/limits"))
        self.assertIsNone(calls[-1]["data"])
        self.assertEqual(limites["object"], "plan_limits")
        self.assertEqual(limites["plan"]["slug"], "oficina")
        api = limites["resources"][0]
        self.assertEqual(api["limit"], 11000)
        self.assertEqual(api["addons"][0]["owned_quantity"], 1)

    def test_limits_without_subscription_has_plan_none(self):
        met, _ = self._met_con({"object": "plan_limits", "plan": None, "resources": []})
        limites = met.billing.limits()
        self.assertIsNone(limites["plan"])
        self.assertEqual(limites["resources"], [])

    def test_plan_limits_types_are_exported(self):
        import meteor_ia

        for nombre in ("PlanLimits", "PlanLimitsPlan", "PlanLimitResource", "PlanLimitAddon"):
            self.assertIn(nombre, meteor_ia.__all__)
            self.assertTrue(hasattr(meteor_ia, nombre))


class TestListasPaginadas(unittest.TestCase):
    """Iteradores de las listas que crecen solas (P-0235 · R8): piden ``paginate=true`` y
    siguen ``next_cursor`` en ``starting_after`` hasta ``has_more`` falso."""

    CASOS = [
        ("tasks.iterate", "/workspaces/7/tasks", lambda m: m.tasks.iterate(limit=2)),
        ("tasks.iterate_activity", "/tasks/t-1/activity", lambda m: m.tasks.iterate_activity("t-1", limit=2)),
        ("tasks.iterate_linked_items", "/tasks/t-1/linked-items", lambda m: m.tasks.iterate_linked_items("t-1", limit=2)),
        ("tasks.iterate_workspace_activity", "/workspaces/7/tasks-activity", lambda m: m.tasks.iterate_workspace_activity(limit=2)),
        ("tasks.comments.iterate", "/tasks/t-1/comments", lambda m: m.tasks.comments.iterate("t-1", limit=2)),
        ("conversations.iterate", "/workspaces/7/conversations", lambda m: m.conversations.iterate(limit=2)),
        ("conversations.iterate_messages", "/workspaces/7/conversations/42/messages", lambda m: m.conversations.iterate_messages(42, limit=2)),
        ("broadcasts.iterate", "/workspaces/7/broadcasts", lambda m: m.broadcasts.iterate(limit=2)),
        ("broadcasts.iterate_recipients", "/workspaces/7/broadcasts/bc_1/recipients", lambda m: m.broadcasts.iterate_recipients("bc_1", limit=2)),
        ("contacts.iterate_notes", "/contacts/42/notes", lambda m: m.contacts.iterate_notes(42, limit=2)),
        ("contacts.iterate_search_messages", "/contacts/42/messages/search", lambda m: m.contacts.iterate_search_messages(42, "hola", limit=2)),
        ("contacts.iterate_duplicates", "/contacts/42/duplicates", lambda m: m.contacts.iterate_duplicates(42, limit=2)),
        ("items.comments.iterate", "/items/9/comments", lambda m: m.items.comments.iterate(9, limit=2)),
        ("files.iterate", "/items/9/files", lambda m: m.files.iterate(9, limit=2)),
        ("items.links.iterate", "/items/9/links", lambda m: m.items.links.iterate(9, limit=2)),
        ("events.iterate_item_activity", "/items/9/activity", lambda m: m.events.iterate_item_activity(9, limit=2)),
        ("reminders.iterate", "/reminders", lambda m: m.reminders.iterate(limit=2)),
        ("billing.iterate_invoices", "/billing/invoices", lambda m: m.billing.iterate_invoices(limit=2)),
    ]

    @staticmethod
    def _met_con(paginas):
        met = Met("met_live_abc", workspace_id=7)
        urls = []
        respuestas = list(paginas)

        def fake_do(method, url, headers, data):
            urls.append(url)
            if not respuestas:
                raise AssertionError("no debería pedir otra página")
            return _ok(respuestas.pop(0))

        return met, urls, mock.patch.object(met.client, "_do", side_effect=fake_do)

    def test_cada_iterador_recorre_dos_paginas_y_para(self):
        import urllib.parse

        for nombre, ruta, recorrer in self.CASOS:
            with self.subTest(iterador=nombre):
                met, urls, parche = self._met_con([
                    {"data": [{"id": 1}, {"id": 2}], "has_more": True, "next_cursor": "eyJvIjoyfQ"},
                    {"data": [{"id": 3}], "has_more": False, "next_cursor": None},
                ])
                with parche:
                    ids = [fila["id"] for fila in recorrer(met)]
                self.assertEqual(ids, [1, 2, 3])
                self.assertEqual(len(urls), 2)
                primera = urllib.parse.urlparse(urls[0])
                segunda = urllib.parse.urlparse(urls[1])
                q1 = urllib.parse.parse_qs(primera.query)
                q2 = urllib.parse.parse_qs(segunda.query)
                self.assertTrue(primera.path.endswith(ruta), urls[0])
                self.assertEqual(q1.get("paginate"), ["true"])
                self.assertEqual(q1.get("limit"), ["2"])
                self.assertNotIn("starting_after", q1)
                self.assertTrue(segunda.path.endswith(ruta), urls[1])
                self.assertEqual(q2.get("paginate"), ["true"])
                # El cursor es el next_cursor tal cual, no el id de la última fila.
                self.assertEqual(q2.get("starting_after"), ["eyJvIjoyfQ"])

    def test_los_metodos_de_siempre_no_cambian(self):
        met, urls, parche = self._met_con([[{"id": 1}], [{"id": 2}], [{"id": 3}]])
        with parche:
            self.assertEqual(met.tasks.list(), [{"id": 1}])
            self.assertEqual(met.contacts.notes(42), [{"id": 2}])
            self.assertEqual(met.reminders.list(), [{"id": 3}])
        for url in urls:
            self.assertNotIn("paginate", url)

    def test_team_iterate_sigue_next_cursor_sin_paginate(self):
        """``/team`` responde siempre con la forma nueva: no se manda ``paginate``."""
        met, urls, parche = self._met_con([
            {"data": [{"id": 1}, {"id": 2}], "has_more": True, "next_cursor": "eyJpZCI6Mn0"},
            {"data": [{"id": 3}], "has_more": False, "next_cursor": None},
        ])
        with parche:
            ids = [p["id"] for p in met.team.iterate(limit=2)]
        self.assertEqual(ids, [1, 2, 3])
        self.assertIn("/workspaces/7/team?", urls[0])
        self.assertIn("limit=2", urls[0])
        self.assertNotIn("paginate", urls[0])
        self.assertIn("starting_after=eyJpZCI6Mn0", urls[1])

    def test_paginate_sin_next_cursor_sigue_usando_el_id(self):
        met, urls, parche = self._met_con([
            {"data": [{"id": "run_b"}, {"id": "run_a"}], "has_more": True},
            {"data": [], "has_more": False},
        ])
        with parche:
            list(met.client.paginate("/workspaces/7/runs"))
        self.assertIn("starting_after=run_a", urls[1])
        self.assertNotIn("paginate", urls[0])


class TestContactsMessagesPaso0(unittest.TestCase):
    """Medición del 29-ago, paso 0: el SDK declaraba ``{data, has_more}`` y mandaba
    ``starting_after``, que el servidor ignora. El endpoint devuelve una lista y
    retrocede con ``before``."""

    def test_devuelve_la_lista_y_retrocede_con_before(self):
        met = Met("met_live_abc")
        mensajes = [{"id": 10, "content": "hola"}, {"id": 11, "content": "qué tal"}]
        with mock.patch.object(met.client, "_do", return_value=_ok(mensajes)) as do:
            res = met.contacts.messages(42, limit=2, before=12)
        self.assertIsInstance(res, list)
        self.assertEqual(res, mensajes)
        url = do.call_args[0][1]
        self.assertIn("/contacts/42/messages?", url)
        self.assertIn("before=12", url)
        self.assertIn("limit=2", url)
        self.assertNotIn("starting_after", url)


class _FakeClock:
    """Reloj falso para ``meteor_ia._wait``: ``sleep`` avanza ``monotonic`` sin esperar."""

    def __init__(self):
        self.now = 0.0
        self.sleeps = []

    def monotonic(self):
        return self.now

    def sleep(self, seconds):
        self.sleeps.append(seconds)
        self.now += seconds


class TestWait(unittest.TestCase):
    """``runs.wait`` y ``flows.wait_run``: pausa creciente, Retry-After y timeout."""

    def setUp(self):
        # max_retries=0: el 429 le llega a wait() en vez de reintentarse en el cliente.
        self.met = Met("met_live_abc", workspace_id=7, max_retries=0)
        self.clock = _FakeClock()
        self._patch = mock.patch("meteor_ia._wait.time", self.clock)
        self._patch.start()
        self.addCleanup(self._patch.stop)

    @staticmethod
    def _err429(code="rate_limited", retry_after="7"):
        body = {"error": {"type": "rate_limit_error", "code": code,
                          "message": f"Espera {retry_after} segundos y reintenta (ver la cabecera Retry-After)."}}
        return 429, {"retry-after": retry_after}, json.dumps(body)

    def test_runs_wait_honors_retry_after_and_stops_at_terminal(self):
        respuestas = [
            _ok({"id": "run_1", "status": "running"}),
            self._err429(retry_after="7"),
            _ok({"id": "run_1", "status": "completed", "output": "listo"}),
        ]
        with mock.patch.object(self.met.client, "_do", side_effect=respuestas) as do:
            run = self.met.runs.wait("run_1")
        self.assertEqual(run["status"], "completed")
        self.assertEqual(do.call_count, 3)
        self.assertIn("/runs/run_1", do.call_args_list[0][0][1])
        # 1 s de pausa inicial; tras el 429, los 7 s que pidió Retry-After.
        self.assertEqual(self.clock.sleeps, [1.0, 7.0])

    def test_flows_wait_run_grows_interval_and_waiting_is_not_terminal(self):
        def detalle(status):
            return _ok({"run": {"id": "fr_1", "status": status, "error": None}, "nodes": []})

        respuestas = [detalle("running"), detalle("waiting"), detalle("success")]
        with mock.patch.object(self.met.client, "_do", side_effect=respuestas) as do:
            out = self.met.flows.wait_run("fr_1")
        self.assertEqual(out["run"]["status"], "success")
        self.assertIn("/workspaces/7/flow-runs/fr_1", do.call_args_list[0][0][1])
        self.assertEqual(self.clock.sleeps, [1.0, 1.5])

    def test_interval_caps_at_max_interval(self):
        respuestas = [_ok({"id": "r", "status": "running"})] * 4 + [_ok({"id": "r", "status": "failed"})]
        with mock.patch.object(self.met.client, "_do", side_effect=respuestas):
            run = self.met.runs.wait("r", interval=6.0, max_interval=10.0)
        self.assertEqual(run["status"], "failed")
        self.assertEqual(self.clock.sleeps, [6.0, 9.0, 10.0, 10.0])

    def test_timeout_raises_with_last_status(self):
        from meteor_ia import MetWaitTimeoutError

        running = _ok({"run": {"id": "fr_1", "status": "running"}, "nodes": []})
        with mock.patch.object(self.met.client, "_do", return_value=running) as do:
            with self.assertRaises(MetWaitTimeoutError) as ctx:
                self.met.flows.wait_run("fr_1", timeout=5.0)
        self.assertEqual(ctx.exception.code, "wait_timeout")
        self.assertEqual(ctx.exception.run_id, "fr_1")
        self.assertEqual(ctx.exception.last_status, "running")
        # 0 s, 1 s, 2,5 s y 4,75 s: cuatro consultas en 5 s, no un bucle.
        self.assertEqual(do.call_count, 4)
        self.assertEqual(self.clock.now, 5.0)

    def test_quota_429_is_raised_without_waiting(self):
        with mock.patch.object(self.met.client, "_do", return_value=self._err429("quota_exceeded", "3600")):
            with self.assertRaises(MetRateLimitError) as ctx:
                self.met.runs.wait("run_1")
        self.assertTrue(ctx.exception.is_quota)
        self.assertEqual(self.clock.sleeps, [])

    def test_retry_after_beyond_timeout_raises_the_429(self):
        with mock.patch.object(self.met.client, "_do", return_value=self._err429(retry_after="30")):
            with self.assertRaises(MetRateLimitError) as ctx:
                self.met.runs.wait("run_1", timeout=10.0)
        self.assertEqual(ctx.exception.retry_after, 30)
        self.assertEqual(self.clock.sleeps, [])

    def test_timeout_is_a_hard_cap_even_with_client_retries(self):
        from meteor_ia import MetWaitTimeoutError

        met = Met("met_live_abc", workspace_id=7)  # cliente con sus 2 reintentos
        timeouts = []

        def colgado(method, url, headers, data, timeout=None):
            timeouts.append(timeout)
            self.clock.now += timeout  # el request se queda colgado hasta su timeout
            raise TimeoutError("timed out")

        with mock.patch.object(met.client, "_do", side_effect=colgado):
            with self.assertRaises(MetWaitTimeoutError):
                met.runs.wait("run_1", timeout=5.0)
        self.assertEqual(timeouts, [5.0])  # una consulta, con el tiempo que quedaba
        self.assertEqual(self.clock.now, 5.0)

    def test_5xx_is_retried_by_wait_not_by_the_client(self):
        met = Met("met_live_abc", workspace_id=7)  # cliente con sus 2 reintentos
        caido = (503, {}, json.dumps({"error": {"type": "api_error", "code": "unavailable", "message": "No disponible."}}))
        respuestas = [caido, caido, _ok({"id": "run_1", "status": "completed"})]
        with mock.patch.object(met.client, "_do", side_effect=respuestas) as do, \
                mock.patch("meteor_ia._client.time.sleep") as client_sleep:
            run = met.runs.wait("run_1")
        self.assertEqual(run["status"], "completed")
        self.assertEqual(do.call_count, 3)
        client_sleep.assert_not_called()
        self.assertEqual(self.clock.sleeps, [1.0, 1.0])
        self.assertEqual(do.call_args_list[0].kwargs, {"timeout": 300.0})

    def test_4xx_is_raised_without_waiting(self):
        no_existe = (404, {}, json.dumps({"error": {"type": "invalid_request_error", "code": "not_found", "message": "No existe."}}))
        with mock.patch.object(self.met.client, "_do", return_value=no_existe) as do:
            with self.assertRaises(MetInvalidRequestError):
                self.met.runs.wait("run_1")
        self.assertEqual(do.call_count, 1)
        self.assertEqual(self.clock.sleeps, [])


if __name__ == "__main__":
    unittest.main()


class TestPartnerEnergy(unittest.TestCase):
    """`met.partner.energy` (contrato 3.122.0): verbo, ruta, host de partners, query y cuerpo."""

    def setUp(self):
        self.met = Met("met_live_abc")
        self.calls = []
        energia = self.met.partner.energy

        def fake_do(method, url, headers, data):
            body = json.loads(data.decode()) if data else None
            self.calls.append({"method": method, "url": url, "body": body, "headers": headers})
            return _ok({"ok": True})

        self._patch = mock.patch.object(energia._client, "_do", side_effect=fake_do)
        self._patch.start()

    def tearDown(self):
        self._patch.stop()

    def _assert(self, method, path, query=None, body="__sin_cuerpo__"):
        import urllib.parse

        c = self.calls[-1]
        url = urllib.parse.urlparse(c["url"])
        self.assertEqual(c["method"], method)
        self.assertIn("partners", url.netloc)
        self.assertTrue(url.path.endswith(path), f'{c["url"]} no termina en {path}')
        self.assertEqual(dict(urllib.parse.parse_qsl(url.query)), query or {})
        if body != "__sin_cuerpo__":
            self.assertEqual(c["body"], body)

    def test_saldo_y_movimientos(self):
        e = self.met.partner.energy
        e.balance()
        self._assert("GET", "/partner/energy/balance", body=None)
        e.recharge(100, idempotency_key="pedido-1")
        self._assert("POST", "/partner/energy/balance/recharges", body={"amount_usd": 100})
        self.assertEqual(self.calls[-1]["headers"].get("Idempotency-Key"), "pedido-1")
        # Sin recargar_faltante no se manda: el servidor responde 402 y no cobra.
        e.assign(30, external_ref="ave-com-X")
        self._assert("POST", "/partner/energy/assignments", body={"external_ref": "ave-com-X", "amount_usd": 30})
        e.return_energy(10, workspace_id=7)
        self._assert("POST", "/partner/energy/returns", body={"workspace_id": 7, "amount_usd": 10})
        e.movements(desde="2026-11-01", hasta="2026-11-30", tipo="recarga")
        self._assert("GET", "/partner/energy/movements", query={"desde": "2026-11-01", "hasta": "2026-11-30", "tipo": "recarga"}, body=None)
        e.executions(desde="2026-12-01", external_ref="ave-com-X", limit=50)
        self._assert("GET", "/partner/energy/executions", query={"desde": "2026-12-01", "external_ref": "ave-com-X", "limit": "50"}, body=None)
        e.settings(umbral_aviso_usd=80)
        self._assert("PATCH", "/partner/energy/settings", body={"umbral_aviso_usd": 80})

    def test_cuentas(self):
        e = self.met.partner.energy
        e.accounts.list(periodo="2026-11", external_ref="X")
        self._assert("GET", "/partner/energy/accounts", query={"periodo": "2026-11", "external_ref": "X"}, body=None)
        e.accounts.get(7, periodo="2026-11")
        self._assert("GET", "/partner/energy/accounts/7", query={"periodo": "2026-11"}, body=None)
        e.accounts.update(7, asignacion_automatica=False)
        self._assert("PATCH", "/partner/energy/accounts/7", body={"asignacion_automatica": False})


class TestPartnerWebhookEndpoints(unittest.TestCase):
    """`met.partner.webhook_endpoints` (contrato 3.123.0): rutas, host de partners y verificación de la firma."""

    def setUp(self):
        self.met = Met("met_live_abc")
        self.calls = []
        wh = self.met.partner.webhook_endpoints

        def fake_do(method, url, headers, data):
            body = json.loads(data.decode()) if data else None
            self.calls.append({"method": method, "url": url, "body": body})
            return _ok({"ok": True})

        self._patch = mock.patch.object(wh._client, "_do", side_effect=fake_do)
        self._patch.start()

    def tearDown(self):
        self._patch.stop()

    def test_rutas(self):
        import urllib.parse

        wh = self.met.partner.webhook_endpoints
        wh.create("https://ave.test/h", ["partner.balance.low"])
        wh.list()
        wh.update("abc", enabled_events=["*"])
        wh.delete("abc")
        wh.deliveries("abc", limit=10)
        wh.event_types()
        vistas = [(c["method"], urllib.parse.urlparse(c["url"]).path) for c in self.calls]
        self.assertTrue(all("partners" in urllib.parse.urlparse(c["url"]).netloc for c in self.calls))
        self.assertEqual(
            [m for m, _ in vistas], ["POST", "GET", "PATCH", "DELETE", "GET", "GET"]
        )
        self.assertTrue(vistas[0][1].endswith("/partner/webhook-endpoints"))
        self.assertTrue(vistas[4][1].endswith("/partner/webhook-endpoints/abc/deliveries"))
        self.assertTrue(vistas[5][1].endswith("/partner/webhook-endpoints/event-types"))
        self.assertEqual(self.calls[0]["body"], {"url": "https://ave.test/h", "enabled_events": ["partner.balance.low"]})

    def test_firma(self):
        import hashlib
        import hmac
        import time

        from meteor_ia.webhooks import MetSignatureVerificationError

        cuerpo = json.dumps({"id": "evt_1", "type": "partner.balance.low", "data": {"saldo_usd": 40}})
        t = int(time.time())
        firma = hmac.new(b"whsec_x", f"{t}.{cuerpo}".encode(), hashlib.sha256).hexdigest()
        cabecera = f"t={t},v1={firma}"
        wh = self.met.partner.webhook_endpoints
        self.assertEqual(wh.construct_event(cuerpo, cabecera, "whsec_x")["type"], "partner.balance.low")
        with self.assertRaises(MetSignatureVerificationError):
            wh.construct_event(cuerpo.replace("40", "41"), cabecera, "whsec_x")
        with self.assertRaises(MetSignatureVerificationError):
            wh.construct_event(cuerpo, cabecera, "whsec_otro")
