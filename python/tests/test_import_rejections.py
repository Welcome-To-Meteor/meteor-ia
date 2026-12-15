"""[I.R] Acuse de entradas retenidas: transporte simulado, nunca red real."""
import json
import unittest
from unittest import mock

from meteor_ia import Met
from meteor_ia.errors import MetApiError, MetAuthError, MetInvalidRequestError, MetRateLimitError


class TestImportRejections(unittest.TestCase):
    def test_stored_existing_and_unconfirmed_are_not_reinterpreted(self):
        for status in ("stored", "existing", "unconfirmed"):
            with self.subTest(status=status):
                met = Met("met_live_synthetic", max_retries=0)
                body = {"rejections": [{"source": "aveonline", "event_id": "synthetic",
                                         "reason": "invalid_phone"}]}
                result = {"results": [{"row": 0, "status": status}]}
                wire = (200, {}, json.dumps({"success": True, "data": result}))
                with mock.patch.object(met.client, "_do", return_value=wire) as transport:
                    self.assertEqual(met.contacts.report_import_rejections(body), result)
                self.assertEqual(transport.call_count, 1)
                method, url, headers, data = transport.call_args.args
                self.assertEqual(method, "POST")
                self.assertTrue(url.endswith("/contacts/import-rejections"))
                self.assertEqual(json.loads(data.decode()), body)
                self.assertTrue(headers.get("Idempotency-Key"))

    def test_http_errors_never_become_success_or_retry(self):
        for status, error_type, error_class in (
            (400, "invalid_request_error", MetInvalidRequestError),
            (401, "authentication_error", MetAuthError),
            (403, "invalid_request_error", MetInvalidRequestError),
            (429, "rate_limit_error", MetRateLimitError),
            (503, "api_error", MetApiError),
        ):
            with self.subTest(status=status):
                met = Met("met_live_synthetic", max_retries=0)
                wire = (status, {}, json.dumps({"success": False, "error": {
                    "type": error_type, "code": "report_unconfirmed"}}))
                with mock.patch.object(met.client, "_do", return_value=wire) as transport:
                    with self.assertRaises(error_class) as caught:
                        met.contacts.report_import_rejections({"rejections": []})
                self.assertEqual(caught.exception.status, status)
                self.assertEqual(caught.exception.code, "report_unconfirmed")
                self.assertEqual(transport.call_count, 1)
