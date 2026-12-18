"""Entry point for running the FindMyPart Flask backend (dev and Gunicorn WSGI)."""

import os

from app import create_app

app = create_app()

if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    is_prod = os.getenv("FLASK_ENV", "production").strip().lower() == "production"
    debug = (
        False
        if is_prod
        else os.getenv("FLASK_DEBUG", "False").strip().lower() in ("true", "1", "yes")
    )
    app.run(host="0.0.0.0", port=port, debug=debug)
