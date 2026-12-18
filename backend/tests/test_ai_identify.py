"""Backend tests for POST /api/ai/identify Gemini image recognition and SQLite matching."""

import io
import os
import tempfile
import unittest
from unittest.mock import patch

from app import create_app
from app.config import Config
from app.extensions import db
from app.services.part_id_service import seed_initial_catalogue_data

# Minimal valid 1x1 PNG bytes
VALID_PNG_BYTES = (
    b"\x89PNG\r\n\x1a\n"
    b"\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
    b"\x00\x00\x00\x0cIDATx\x9cc\xf8\xcf\xc0\x00\x00\x03\x01\x01\x00\x18\xdd\x8d\xb0"
    b"\x00\x00\x00\x00IEND\xaeB`\x82"
)


class AIIdentifyTestCase(unittest.TestCase):
    """Test image validation, Gemini integration, and safe SQLite Part ID matching."""

    def setUp(self):
        self.db_fd, self.db_path = tempfile.mkstemp(suffix=".db")
        db_path = self.db_path

        class TestConfig(Config):
            TESTING = True
            SQLALCHEMY_DATABASE_URI = f"sqlite:///{db_path}"
            DEMO_MODE = True
            GEMINI_API_KEY = "test-gemini-key"
            GEMINI_MODEL = "gemini-3.8-flash"
            MAX_IMAGE_UPLOAD_MB = 1
            MAX_CONTENT_LENGTH = 1024 * 1024

        self.app = create_app(TestConfig)
        self.client = self.app.test_client()
        with self.app.app_context():
            db.create_all()
            seed_initial_catalogue_data()

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()
            db.engine.dispose()
        os.close(self.db_fd)
        os.unlink(self.db_path)

    def test_validation_rejects_missing_spoofed_and_oversized_images(self):
        # Missing file
        res_missing = self.client.post("/api/ai/identify")
        self.assertEqual(res_missing.status_code, 400)

        # Invalid extension
        res_ext = self.client.post(
            "/api/ai/identify",
            data={"image": (io.BytesIO(b"hello"), "notes.txt")},
            content_type="multipart/form-data",
        )
        self.assertEqual(res_ext.status_code, 400)

        # Spoofed magic bytes (claims .png but isn't PNG)
        res_spoof = self.client.post(
            "/api/ai/identify",
            data={"image": (io.BytesIO(b"not-a-real-png"), "bearing.png")},
            content_type="multipart/form-data",
        )
        self.assertEqual(res_spoof.status_code, 400)

        # Oversized file (> 1 MB test limit)
        big_bytes = VALID_PNG_BYTES + (b"\x00" * (1024 * 1024 + 100))
        res_big = self.client.post(
            "/api/ai/identify",
            data={"image": (io.BytesIO(big_bytes), "huge.png")},
            content_type="multipart/form-data",
        )
        self.assertEqual(res_big.status_code, 413)

    def test_missing_api_key_returns_503(self):
        self.app.config["GEMINI_API_KEY"] = None
        res = self.client.post(
            "/api/ai/identify",
            data={"image": (io.BytesIO(VALID_PNG_BYTES), "bearing.png")},
            content_type="multipart/form-data",
        )
        self.assertEqual(res.status_code, 503)
        self.assertIn("GEMINI_API_KEY", res.get_json()["message"])

    @patch("app.routes.ai.identify_spare_part_with_gemini")
    def test_exact_match_returns_existing_part_id(self, mock_gemini):
        mock_gemini.return_value = {
            "part_name": "Ball Bearing 6205-2RS",
            "category": "Bearings",
            "category_code": "BRG",
            "manufacturer": "",
            "model_number": "6205-2RS",
            "visible_markings": ["6205-2RS"],
            "technical_specifications": "Double rubber sealed bearing",
            "confidence": "high",
            "uncertainty_notes": "",
        }

        res = self.client.post(
            "/api/ai/identify",
            data={"image": (io.BytesIO(VALID_PNG_BYTES), "bearing_6205.png")},
            content_type="multipart/form-data",
        )
        self.assertEqual(res.status_code, 200)
        body = res.get_json()
        self.assertEqual(body["model"], "gemini-3.8-flash")
        self.assertEqual(body["match"]["match_status"], "exact_match")
        self.assertEqual(body["match"]["matched_part_code"], "PL-BRG-00001")

    @patch("app.routes.ai.identify_spare_part_with_gemini")
    def test_uncertain_visual_match_does_not_auto_assign_part_id(self, mock_gemini):
        mock_gemini.return_value = {
            "part_name": "Ball Bearing",
            "category": "Bearings",
            "category_code": "BRG",
            "manufacturer": "",
            "model_number": "",
            "visible_markings": [],
            "technical_specifications": "Shielded bearing; markings obscured by grease.",
            "confidence": "low",
            "uncertainty_notes": "Model number not readable from this angle.",
        }

        res = self.client.post(
            "/api/ai/identify",
            data={"image": (io.BytesIO(VALID_PNG_BYTES), "greasy_bearing.png")},
            content_type="multipart/form-data",
        )
        self.assertEqual(res.status_code, 200)
        match = res.get_json()["match"]
        self.assertEqual(match["match_status"], "possible_match")
        self.assertIsNone(match["matched_part_code"])
        self.assertGreaterEqual(len(match["candidates"]), 1)

    @patch("app.routes.ai.identify_spare_part_with_gemini")
    def test_no_match_prompts_new_part_proposal(self, mock_gemini):
        mock_gemini.return_value = {
            "part_name": "Optical Rotary Encoder",
            "category": "Industrial Automation",
            "category_code": "AUT",
            "manufacturer": "",
            "model_number": "E6B2-CWZ6C",
            "visible_markings": ["E6B2-CWZ6C"],
            "technical_specifications": "Incremental rotary encoder",
            "confidence": "high",
            "uncertainty_notes": "",
        }

        res = self.client.post(
            "/api/ai/identify",
            data={"image": (io.BytesIO(VALID_PNG_BYTES), "encoder.png")},
            content_type="multipart/form-data",
        )
        self.assertEqual(res.status_code, 200)
        match = res.get_json()["match"]
        self.assertEqual(match["match_status"], "no_match")
        self.assertIsNone(match["matched_part_code"])
        self.assertEqual(match["candidates"], [])

    def test_production_disables_demo_writes(self):
        db_path = self.db_path

        class ProdConfig(Config):
            TESTING = True
            SQLALCHEMY_DATABASE_URI = f"sqlite:///{db_path}"
            DEMO_MODE = False

        prod_app = create_app(ProdConfig)
        with prod_app.app_context():
            db.create_all()

        client = prod_app.test_client()
        self.assertEqual(client.get("/api/health").status_code, 200)
        self.assertEqual(
            client.post(
                "/api/parts",
                json={"part_name": "Test Bearing", "category_code": "BRG"},
            ).status_code,
            401,
        )
        with prod_app.app_context():
            db.session.remove()
            db.engine.dispose()


if __name__ == "__main__":
    unittest.main()
