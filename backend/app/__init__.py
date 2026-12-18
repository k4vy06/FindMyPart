"""Flask application factory for FindMyPart."""

from dotenv import load_dotenv
from flask import Flask, jsonify
from werkzeug.exceptions import HTTPException, RequestEntityTooLarge

# Load environment variables before importing Config so os.getenv reads .env values.
load_dotenv()

from app.config import Config
from app.extensions import cors, db, migrate
from app.models import (  # noqa: F401
    BusinessProfile,
    Inventory,
    Part,
    PartCategory,
    PartSequence,
    PurchaseRequest,
    User,
)
from app.routes import ai_bp, health_bp, inventory_bp, parts_bp, requests_bp, users_bp


def create_app(config_class: type[Config] = Config) -> Flask:
    """Create and configure the Flask application instance."""
    app = Flask(__name__)
    app.config.from_object(config_class)

    db.init_app(app)
    migrate.init_app(app, db)

    cors_origins = app.config.get("CORS_ORIGINS") or []
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": cors_origins}},
        allow_headers=["Content-Type", "Authorization", "X-Demo-User"],
    )

    @app.errorhandler(RequestEntityTooLarge)
    def handle_file_too_large(_err):
        max_mb = app.config.get("MAX_IMAGE_UPLOAD_MB", 10)
        return (
            jsonify(
                {
                    "status": "error",
                    "message": f"Image file exceeds the maximum allowed size of {max_mb} MB.",
                }
            ),
            413,
        )

    @app.errorhandler(404)
    def handle_not_found(_err):
        return jsonify({"status": "error", "message": "Resource not found."}), 404

    @app.errorhandler(405)
    def handle_method_not_allowed(_err):
        return jsonify({"status": "error", "message": "Method not allowed."}), 405

    @app.errorhandler(Exception)
    def handle_unexpected_error(err):
        if isinstance(err, HTTPException):
            return (
                jsonify({"status": "error", "message": err.description}),
                err.code or 500,
            )
        app.logger.exception("Unhandled server exception")
        return (
            jsonify(
                {
                    "status": "error",
                    "message": "An internal server error occurred.",
                }
            ),
            500,
        )

    app.register_blueprint(health_bp)
    app.register_blueprint(users_bp)
    app.register_blueprint(parts_bp)
    app.register_blueprint(ai_bp)
    app.register_blueprint(inventory_bp)
    app.register_blueprint(requests_bp)

    return app
