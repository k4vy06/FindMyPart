"""Spare-part catalogue and unique Part ID endpoints under /api/parts."""

from flask import Blueprint, g, jsonify, request
from sqlalchemy import or_

from app.extensions import db
from app.models.part import ALLOWED_IDENTIFICATION_STATUSES, Part
from app.models.part_category import PartCategory
from app.services.part_id_service import create_or_reuse_part, normalize_mpn
from app.utils.demo_auth import demo_access_required

parts_bp = Blueprint("parts", __name__, url_prefix="/api/parts")


def _error(message: str, status_code: int = 400, errors: dict | None = None):
    payload = {"status": "error", "message": message}
    if errors:
        payload["errors"] = errors
    return jsonify(payload), status_code


@parts_bp.route("/categories", methods=["GET"])
def list_categories():
    """Return all standardized spare-part categories."""
    categories = PartCategory.query.order_by(PartCategory.id.asc()).all()
    return (
        jsonify(
            {
                "status": "success",
                "categories": [cat.to_dict(include_count=True) for cat in categories],
                "total": len(categories),
            }
        ),
        200,
    )


@parts_bp.route("", methods=["GET"])
def list_parts():
    """List spare parts with search (name, Part ID, manufacturer, model) and category filter."""
    query = Part.query.join(PartCategory)

    search = (request.args.get("q") or request.args.get("search") or "").strip()
    if search:
        like_pattern = f"%{search}%"
        query = query.filter(
            or_(
                Part.part_name.ilike(like_pattern),
                Part.part_code.ilike(like_pattern),
                Part.manufacturer.ilike(like_pattern),
                Part.model_number.ilike(like_pattern),
                Part.manufacturer_part_number.ilike(like_pattern),
            )
        )

    part_name_filter = (request.args.get("part_name") or "").strip()
    if part_name_filter:
        query = query.filter(Part.part_name.ilike(f"%{part_name_filter}%"))

    part_code_filter = (request.args.get("part_code") or "").strip()
    if part_code_filter:
        query = query.filter(Part.part_code.ilike(f"%{part_code_filter}%"))

    manufacturer_filter = (request.args.get("manufacturer") or "").strip()
    if manufacturer_filter:
        query = query.filter(Part.manufacturer.ilike(f"%{manufacturer_filter}%"))

    model_filter = (request.args.get("model_number") or "").strip()
    if model_filter:
        query = query.filter(Part.model_number.ilike(f"%{model_filter}%"))

    category_param = (request.args.get("category") or "").strip()
    if category_param and category_param.lower() != "all":
        if category_param.isdigit():
            query = query.filter(Part.category_id == int(category_param))
        else:
            query = query.filter(
                or_(
                    PartCategory.category_code == category_param.upper(),
                    PartCategory.category_name.ilike(category_param),
                )
            )

    parts = query.order_by(Part.id.desc()).all()
    categories_count = PartCategory.query.count()

    return (
        jsonify(
            {
                "status": "success",
                "parts": [p.to_dict() for p in parts],
                "total": len(parts),
                "categories_count": categories_count,
            }
        ),
        200,
    )


@parts_bp.route("/<string:part_code>", methods=["GET"])
def get_part_details(part_code: str):
    """Return complete spare-part details by public FindMyPart ID."""
    normalized_code = part_code.strip().upper()
    part = Part.query.filter_by(part_code=normalized_code).first()
    if not part:
        return _error(f"Spare part '{normalized_code}' not found.", 404)

    return jsonify({"status": "success", "part": part.to_dict()}), 200


@parts_bp.route("", methods=["POST"])
@demo_access_required
def register_part():
    """Register a new spare-part catalogue entry and generate a unique PL-{CODE}-{SEQ} ID."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return _error("Request body must be valid JSON.", 400)

    part_name = (data.get("part_name") or "").strip()
    raw_category_code = (data.get("category_code") or "").strip().upper()
    raw_category_id = data.get("category_id")
    manufacturer = (data.get("manufacturer") or "").strip()
    model_number = (data.get("model_number") or "").strip()
    mpn = (data.get("manufacturer_part_number") or "").strip() or None
    description = (data.get("description") or "").strip()
    tech_specs = (data.get("technical_specifications") or "").strip()
    image_url = (data.get("reference_image_url") or "").strip() or None

    field_errors = {}
    if not part_name:
        field_errors["part_name"] = "Part name is required."

    category = None
    if raw_category_id is not None and str(raw_category_id).strip():
        try:
            category = db.session.get(PartCategory, int(raw_category_id))
        except (TypeError, ValueError):
            category = None
    elif raw_category_code:
        category = PartCategory.query.filter_by(category_code=raw_category_code).first()

    if not category:
        field_errors["category"] = "A valid spare-part category is required."

    if field_errors:
        return _error("Validation failed.", 400, field_errors)

    part, outcome = create_or_reuse_part(
        part_name=part_name,
        category=category,
        manufacturer=manufacturer,
        model_number=model_number,
        manufacturer_part_number=mpn,
        description=description,
        technical_specifications=tech_specs,
        reference_image_url=image_url,
        created_by_clerk_id=g.actor_id,
    )

    if outcome == "reused_verified":
        return (
            jsonify(
                {
                    "status": "success",
                    "message": "Existing verified spare part matched by manufacturer part number.",
                    "reused": True,
                    "part_code": part.part_code,
                    "part": part.to_dict(),
                }
            ),
            200,
        )

    if outcome == "duplicate_pending":
        return (
            jsonify(
                {
                    "status": "error",
                    "message": (
                        f"A part with manufacturer part number '{part.manufacturer_part_number}' "
                        f"is already registered ({part.part_code}) and pending review."
                    ),
                    "existing_part_code": part.part_code,
                    "part": part.to_dict(),
                }
            ),
            409,
        )

    return (
        jsonify(
            {
                "status": "success",
                "message": "Spare Part Registered Successfully",
                "reused": False,
                "part_code": part.part_code,
                "part": part.to_dict(),
            }
        ),
        201,
    )


@parts_bp.route("/<string:part_code>", methods=["PATCH"])
@demo_access_required
def update_part(part_code: str):
    """Allow the authorized submitting actor to update part specifications."""
    normalized_code = part_code.strip().upper()
    part = Part.query.filter_by(part_code=normalized_code).first()
    if not part:
        return _error(f"Spare part '{normalized_code}' not found.", 404)

    if part.created_by_clerk_id not in (g.actor_id, "system_demo_seed"):
        return _error("Forbidden: only the submitting user can modify this catalogue entry.", 403)

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return _error("Request body must be valid JSON.", 400)

    if "part_code" in data or "created_by_clerk_id" in data:
        return _error("part_code and created_by_clerk_id cannot be modified.", 403)

    if "part_name" in data:
        new_name = (data.get("part_name") or "").strip()
        if not new_name:
            return _error("Part name cannot be empty.", 400)
        part.part_name = new_name

    for field in ("manufacturer", "model_number", "description", "technical_specifications"):
        if field in data:
            setattr(part, field, (data.get(field) or "").strip())

    if "reference_image_url" in data:
        part.reference_image_url = (data.get("reference_image_url") or "").strip() or None

    if "manufacturer_part_number" in data:
        norm_mpn = normalize_mpn(data.get("manufacturer_part_number"))
        part.manufacturer_part_number = norm_mpn
        part.normalized_mpn = norm_mpn

    if "identification_status" in data:
        next_status = (data.get("identification_status") or "").strip()
        if next_status not in ALLOWED_IDENTIFICATION_STATUSES:
            return _error(
                f"identification_status must be one of: {', '.join(ALLOWED_IDENTIFICATION_STATUSES)}.",
                400,
            )
        part.identification_status = next_status

    db.session.commit()

    return (
        jsonify(
            {
                "status": "success",
                "message": "Spare part specifications updated successfully.",
                "part": part.to_dict(),
            }
        ),
        200,
    )
