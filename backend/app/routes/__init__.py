"""API route blueprints package for FindMyPart."""

from app.routes.ai import ai_bp
from app.routes.health import health_bp
from app.routes.inventory import inventory_bp
from app.routes.parts import parts_bp
from app.routes.requests import requests_bp
from app.routes.users import users_bp

__all__ = ["ai_bp", "health_bp", "inventory_bp", "parts_bp", "requests_bp", "users_bp"]
