"""Comprehensive backend tests for Inventory, Nearby Discovery, Haversine, and Purchase Requests."""

import os
import tempfile
import unittest

from app import create_app
from app.config import Config
from app.extensions import db
from app.services.mvp_service import haversine_distance_km, seed_demo_mvp_data
from app.services.part_id_service import seed_initial_catalogue_data


class MVPEndToEndTestCase(unittest.TestCase):
    """Test seller inventory, nearby discovery with distance, and purchase requests."""

    def setUp(self):
        self.db_fd, self.db_path = tempfile.mkstemp(suffix=".db")
        db_path = self.db_path

        class TestConfig(Config):
            TESTING = True
            SQLALCHEMY_DATABASE_URI = f"sqlite:///{db_path}"
            DEMO_MODE = True

        self.app = create_app(TestConfig)
        self.client = self.app.test_client()
        with self.app.app_context():
            db.create_all()
            seed_initial_catalogue_data()
            seed_demo_mvp_data()

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()
            db.engine.dispose()
        os.close(self.db_fd)
        os.unlink(self.db_path)

    def test_inventory_crud_and_validation(self):
        # Reject negative quantity
        res_neg_qty = self.client.post(
            "/api/inventory",
            json={
                "part_code": "PL-BRG-00001",
                "quantity": -5,
                "price": 300,
                "city": "Nagpur",
                "industrial_area": "MIDC Hingna",
            },
        )
        self.assertEqual(res_neg_qty.status_code, 400)

        # Reject negative price
        res_neg_price = self.client.post(
            "/api/inventory",
            json={
                "part_code": "PL-BRG-00001",
                "quantity": 10,
                "price": -100,
                "city": "Nagpur",
                "industrial_area": "MIDC Hingna",
            },
        )
        self.assertEqual(res_neg_price.status_code, 400)

        # Reject invalid Part ID
        res_bad_part = self.client.post(
            "/api/inventory",
            json={
                "part_code": "PL-INVALID-99999",
                "quantity": 10,
                "price": 300,
                "city": "Nagpur",
                "industrial_area": "MIDC Hingna",
            },
        )
        self.assertEqual(res_bad_part.status_code, 400)

        # Add valid inventory
        res_add = self.client.post(
            "/api/inventory",
            json={
                "part_code": "PL-SEN-00001",
                "quantity": 20,
                "price": 1250.5,
                "city": "Nagpur",
                "industrial_area": "MIHAN",
                "latitude": 21.0525,
                "longitude": 79.0430,
            },
        )
        self.assertEqual(res_add.status_code, 201)
        inv = res_add.get_json()["inventory"]
        inv_code = inv["inventory_code"]
        self.assertTrue(inv_code.startswith("INV-"))
        self.assertEqual(inv["quantity"], 20)
        self.assertEqual(inv["stock_status"], "In Stock")

        # Update inventory quantity & price
        res_patch = self.client.patch(
            f"/api/inventory/{inv_code}",
            json={"quantity": 8, "price": 1199},
        )
        self.assertEqual(res_patch.status_code, 200)
        updated = res_patch.get_json()["inventory"]
        self.assertEqual(updated["quantity"], 8)
        self.assertEqual(updated["price"], 1199.0)
        self.assertEqual(updated["stock_status"], "Low Stock")

        # Mark unavailable
        res_unavail = self.client.patch(
            f"/api/inventory/{inv_code}",
            json={"stock_status": "Unavailable"},
        )
        self.assertEqual(res_unavail.status_code, 200)
        self.assertEqual(res_unavail.get_json()["inventory"]["stock_status"], "Unavailable")

        # Delete inventory
        res_del = self.client.delete(f"/api/inventory/{inv_code}")
        self.assertEqual(res_del.status_code, 200)
        self.assertEqual(self.client.get(f"/api/inventory/{inv_code}").status_code, 404)

    def test_nearby_discovery_and_haversine_distance(self):
        # Sanity check Haversine formula (~9-10 km between Hingna & MIHAN)
        d = haversine_distance_km(21.1165, 78.9830, 21.0525, 79.0430)
        self.assertIsNotNone(d)
        self.assertGreater(d, 5.0)
        self.assertLess(d, 15.0)

        # Search PL-BRG-00001 with buyer coords in MIDC Hingna
        res = self.client.get(
            "/api/inventory/search?part_code=PL-BRG-00001&lat=21.1165&lng=78.9830&sort=distance"
        )
        self.assertEqual(res.status_code, 200)
        results = res.get_json()["results"]
        self.assertEqual(len(results), 3)

        # Closest seller (same Hingna coords) should be first with ~0 km
        self.assertEqual(results[0]["industrial_area"], "MIDC Hingna")
        self.assertEqual(results[0]["distance_km"], 0.0)

        # Seller with missing coordinates must appear last with "Distance unavailable"
        self.assertEqual(results[-1]["industrial_area"], "Butibori MIDC")
        self.assertIsNone(results[-1]["distance_km"])
        self.assertEqual(results[-1]["distance_display"], "Distance unavailable")

        # Verify price sorting
        res_price = self.client.get("/api/inventory/search?part_code=PL-BRG-00001&sort=price_asc")
        prices = [r["price"] for r in res_price.get_json()["results"]]
        self.assertEqual(prices, sorted(prices))

    def test_purchase_request_lifecycle_and_stock_consistency(self):
        # Use INV-000002 (25 units of PL-BRG-00001 at MIHAN)
        inv_before = self.client.get("/api/inventory/INV-000002").get_json()["inventory"]
        self.assertEqual(inv_before["quantity"], 25)

        # Reject zero/negative quantity
        self.assertEqual(
            self.client.post(
                "/api/requests",
                json={"inventory_code": "INV-000002", "quantity": 0},
            ).status_code,
            400,
        )

        # Reject quantity exceeding available stock
        self.assertEqual(
            self.client.post(
                "/api/requests",
                json={"inventory_code": "INV-000002", "quantity": 999},
            ).status_code,
            409,
        )

        # Create valid purchase request (stock must NOT be deducted yet)
        res_create = self.client.post(
            "/api/requests",
            json={
                "inventory_code": "INV-000002",
                "quantity": 10,
                "note": "Line 1 urgent bearing replacement",
            },
        )
        self.assertEqual(res_create.status_code, 201)
        req_code = res_create.get_json()["request"]["request_code"]
        self.assertTrue(req_code.startswith("REQ-"))
        self.assertEqual(res_create.get_json()["request"]["status"], "Pending")

        inv_after_send = self.client.get("/api/inventory/INV-000002").get_json()["inventory"]
        self.assertEqual(inv_after_send["quantity"], 25)

        # Accept request -> deducts 10 units (25 -> 15)
        res_accept = self.client.patch(
            f"/api/requests/{req_code}/status",
            json={"status": "Accepted"},
        )
        self.assertEqual(res_accept.status_code, 200)
        self.assertEqual(res_accept.get_json()["request"]["status"], "Accepted")

        inv_after_accept = self.client.get("/api/inventory/INV-000002").get_json()["inventory"]
        self.assertEqual(inv_after_accept["quantity"], 15)

        # Prevent duplicate acceptance (409)
        res_dup = self.client.patch(
            f"/api/requests/{req_code}/status",
            json={"status": "Accepted"},
        )
        self.assertEqual(res_dup.status_code, 409)

        # Mark accepted request as Completed
        res_done = self.client.patch(
            f"/api/requests/{req_code}/status",
            json={"status": "Completed"},
        )
        self.assertEqual(res_done.status_code, 200)
        self.assertEqual(res_done.get_json()["request"]["status"], "Completed")

        # Create another request and Reject it (stock unchanged)
        res_req2 = self.client.post(
            "/api/requests",
            json={"inventory_code": "INV-000002", "quantity": 5},
        )
        req2_code = res_req2.get_json()["request"]["request_code"]
        res_rej = self.client.patch(
            f"/api/requests/{req2_code}/status",
            json={"status": "Rejected"},
        )
        self.assertEqual(res_rej.status_code, 200)
        self.assertEqual(res_rej.get_json()["request"]["status"], "Rejected")
        self.assertEqual(
            self.client.get("/api/inventory/INV-000002").get_json()["inventory"]["quantity"],
            15,
        )

        # Verify health endpoint still works
        self.assertEqual(self.client.get("/api/health").status_code, 200)


if __name__ == "__main__":
    unittest.main()
