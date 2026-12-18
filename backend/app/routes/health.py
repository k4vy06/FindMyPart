"""Health-check endpoints for FindMyPart API."""

from flask import Blueprint, jsonify
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.extensions import db

health_bp = Blueprint("health", __name__, url_prefix="/api")


@health_bp.route("/health", methods=["GET"])
def health_check():
    """Verify backend availability and SQLite database connectivity."""
    try:
        db.session.execute(text("SELECT 1"))
        return (
            jsonify(
                {
                    "status": "success",
                    "application": "FindMyPart",
                    "backend": "running",
                    "database": "connected",
                }
            ),
            200,
        )
    except SQLAlchemyError:
        db.session.rollback()
        return (
            jsonify(
                {
                    "status": "error",
                    "application": "FindMyPart",
                    "backend": "running",
                    "database": "disconnected",
                }
            ),
            503,
        )
