import tempfile
import unittest
from pathlib import Path

import app as app_module


class AbsensiApiTest(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        app_module.DB_PATH = Path(self.temp_dir.name) / "test.db"
        app_module.init_db()
        app_module.app.config.update(TESTING=True)
        self.client = app_module.app.test_client()

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_dashboard_has_seed_data(self):
        response = self.client.get("/api/dashboard")
        self.assertEqual(response.status_code, 200)
        payload = response.get_json()
        self.assertEqual(payload["summary"]["total"], 4)
        self.assertEqual(payload["summary"]["hadir"], 2)

    def test_duplicate_member_is_rejected(self):
        first = self.client.post("/api/members", json={"name": "Nadia Putri"})
        duplicate = self.client.post("/api/members", json={"name": " nadia   putri "})
        self.assertEqual(first.status_code, 201)
        self.assertEqual(duplicate.status_code, 409)

    def test_duplicate_date_is_rejected(self):
        dashboard = self.client.get("/api/dashboard").get_json()
        existing_date = dashboard["dates"][0]["date_value"]
        response = self.client.post("/api/dates", json={"date": existing_date})
        self.assertEqual(response.status_code, 409)

    def test_status_update_is_visible_in_dashboard(self):
        dashboard = self.client.get("/api/dashboard").get_json()
        member_id = dashboard["rows"][0]["id"]
        date_id = dashboard["active_date"]["id"]
        update = self.client.patch("/api/attendance", json={"member_id": member_id, "date_id": date_id, "status": "Izin"})
        self.assertEqual(update.status_code, 200)
        refreshed = self.client.get(f"/api/dashboard?date_id={date_id}").get_json()
        row = next(item for item in refreshed["rows"] if item["id"] == member_id)
        self.assertEqual(row["status"], "Izin")


if __name__ == "__main__":
    unittest.main()
