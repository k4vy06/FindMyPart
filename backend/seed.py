"""Idempotent database seed script for FindMyPart (safe on SQLite and PostgreSQL).

Run with:
    python seed.py
"""

from app import create_app
from app.services.mvp_service import seed_demo_mvp_data
from app.services.part_id_service import seed_initial_catalogue_data


def main() -> None:
    app = create_app()
    with app.app_context():
        seed_initial_catalogue_data()
        seed_demo_mvp_data()
        print("Seed completed successfully (idempotent — no duplicates created).")


if __name__ == "__main__":
    main()
