"""Seller inventory management and nearby spare-part discovery endpoints."""

from flask import Blueprint, g, jsonify, request
from sqlalchemy import or_

from app.extensions import db
from app.models.inventory import ALLOWED_STOCK_STATUSES, Inventory
from app.models.part import Part
from app.models.part_category import PartCategory
from app.models.purchase_request import PurchaseRequest
from app.services.mvp_service import (
    allocate_code,
    compute_stock_status,
    haversine_distance_km,
    parse_optional_coord,
)
from app.utils.demo_auth import demo_access_required

inventory_bp = Blueprint("inventory", __name__, url_prefix="/api/inventory")


def _error(message: str, status_code: int = 400, errors: dict | None = None):
    payload = {"status": "error", "message": message}
    if errors:
        payload["errors"] = errors
    return jsonify(payload), status_code


def _find_inventory(id_or_code: str) -> Inventory | None:
    cleaned = str(id_or_code).strip()
    if cleaned.isdigit():
        return db.session.get(Inventory, int(cleaned))
    return Inventory.query.filter_by(inventory_code=cleaned.upper()).first()


@inventory_bp.route("", methods=["GET"])
def list_inventory():
    """List inventory records with search and category/availability/location filters."""
    query = Inventory.query.join(Part).join(PartCategory)

    search = (request.args.get("q") or "").strip()
    if search:
        like_term = f"%{search}%"
        query = query.filter(
            or_(
                Inventory.inventory_code.ilike(like_term),
                Part.part_code.ilike(like_term),
                Part.part_name.ilike(like_term),
                Part.manufacturer.ilike(like_term),
                Part.model_number.ilike(like_term),
            )
        )

    category_param = (request.args.get("category") or "").strip()
    if category_param and category_param.lower() != "all":
        query = query.filter(
            or_(
                PartCategory.category_code == category_param.upper(),
                PartCategory.category_name.ilike(category_param),
            )
        )

    availability = (request.args.get("availability") or request.args.get("stock_status") or "").strip()
    if availability and availability.lower() != "all":
        if availability.lower() == "available":
            query = query.filter(
                Inventory.quantity > 0,
                Inventory.stock_status != "Unavailable",
            )
        else:
            query = query.filter(Inventory.stock_status.ilike(availability))

    city = (request.args.get("city") or "").strip()
    if city and city.lower() != "all":
        query = query.filter(Inventory.city.ilike(f"%{city}%"))

    industrial_area = (request.args.get("industrial_area") or "").strip()
    if industrial_area and industrial_area.lower() != "all":
        query = query.filter(Inventory.industrial_area.ilike(f"%{industrial_area}%"))

    rows = query.order_by(Inventory.last_updated.desc(), Inventory.id.desc()).all()

    return (
        jsonify(
            {
                "status": "success",
                "demo_mode": True,
                "inventory": [row.to_dict() for row in rows],
                "total": len(rows),
            }
        ),
        200,
    )


@inventory_bp.route("/search", methods=["GET"])
def search_nearby_inventory():
    """Discover sellers holding matching stock for a confirmed Part ID with Haversine distance."""
    part_code = (request.args.get("part_code") or "").strip().upper()
    city = (request.args.get("city") or "").strip()
    industrial_area = (request.args.get("industrial_area") or "").strip()
    category_param = (request.args.get("category") or "").strip()
    availability = (request.args.get("availability") or "all").strip()
    sort_by = (request.args.get("sort") or "distance").strip().lower()

    buyer_lat, lat_ok = parse_optional_coord(request.args.get("lat"), -90.0, 90.0)
    buyer_lng, lng_ok = parse_optional_coord(request.args.get("lng"), -180.0, 180.0)
    if not lat_ok or not lng_ok:
        return _error("Invalid buyer latitude or longitude coordinates.", 400)

    query = Inventory.query.join(Part).join(PartCategory)

    if part_code:
        # Strict match on canonical Part ID — never auto-match visually similar parts
        query = query.filter(Part.part_code == part_code)

    if city and city.lower() != "all":
        query = query.filter(Inventory.city.ilike(f"%{city}%"))

    if industrial_area and industrial_area.lower() != "all":
        query = query.filter(Inventory.industrial_area.ilike(f"%{industrial_area}%"))

    if category_param and category_param.lower() != "all":
        query = query.filter(
            or_(
                PartCategory.category_code == category_param.upper(),
                PartCategory.category_name.ilike(category_param),
            )
        )

    if availability and availability.lower() != "all":
        if availability.lower() in ("available", "in_stock_any"):
            query = query.filter(
                Inventory.quantity > 0,
                Inventory.stock_status != "Unavailable",
            )
        else:
            query = query.filter(Inventory.stock_status.ilike(availability))

    rows = query.all()
    results = []
    for row in rows:
        dist = haversine_distance_km(buyer_lat, buyer_lng, row.latitude, row.longitude)
        results.append(row.to_dict(distance_km=dist))

    if sort_by == "price_asc":
        results.sort(key=lambda r: (r["price"], r["distance_km"] if r["distance_km"] is not None else 9e9))
    elif sort_by == "price_desc":
        results.sort(key=lambda r: (-r["price"], r["distance_km"] if r["distance_km"] is not None else 9e9))
    elif sort_by == "updated":
        results.sort(key=lambda r: r["last_updated"] or "", reverse=True)
    else:
        # Default: sort by distance (items with valid distance first)
        results.sort(
            key=lambda r: (
                0 if r["distance_km"] is not None else 1,
                r["distance_km"] if r["distance_km"] is not None else 9e9,
                r["price"],
            )
        )

    return (
        jsonify(
            {
                "status": "success",
                "demo_mode": True,
                "part_code": part_code or None,
                "results": results,
                "total": len(results),
            }
        ),
        200,
    )


@inventory_bp.route("/<string:id_or_code>", methods=["GET"])
def get_inventory_item(id_or_code: str):
    """Fetch a single inventory record by numeric ID or inventory_code."""
    inv = _find_inventory(id_or_code)
    if not inv:
        return _error(f"Inventory listing '{id_or_code}' not found.", 404)
    return jsonify({"status": "success", "inventory": inv.to_dict()}), 200


@inventory_bp.route("", methods=["POST"])
@demo_access_required
def create_inventory():
    """Add a new seller inventory listing linked to an existing Part record."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return _error("Request body must be valid JSON.", 400)

    part = None
    if data.get("part_id") is not None and str(data.get("part_id")).strip():
        try:
            part = db.session.get(Part, int(data.get("part_id")))
        except (TypeError, ValueError):
            part = None
    elif data.get("part_code"):
        part = Part.query.filter_by(part_code=str(data.get("part_code")).strip().upper()).first()

    if not part:
        return _error("A valid existing Part ID or part_code is required.", 400)

    try:
        quantity = int(data.get("quantity"))
    except (TypeError, ValueError):
        return _error("Quantity must be a valid integer.", 400)
    if quantity < 0:
        return _error("Quantity cannot be negative.", 400)

    try:
        price = float(data.get("price"))
    except (TypeError, ValueError):
        return _error("Price must be a valid number.", 400)
    if price < 0:
        return _error("Price cannot be negative.", 400)

    city = (data.get("city") or "").strip()
    industrial_area = (data.get("industrial_area") or "").strip()
    if not city or not industrial_area:
        return _error("City and industrial_area are required.", 400)

    latitude, lat_ok = parse_optional_coord(data.get("latitude"), -90.0, 90.0)
    longitude, lng_ok = parse_optional_coord(data.get("longitude"), -180.0, 180.0)
    if not lat_ok or not lng_ok:
        return _error("Latitude must be between -90 and 90, longitude between -180 and 180.", 400)

    force_unavailable = str(data.get("stock_status") or "").strip().lower() == "unavailable"
    business_id = g.current_user.business_profile.id if (g.current_user and g.current_user.business_profile) else None

    inv = Inventory(
        inventory_code=allocate_code("INV"),
        part_id=part.id,
        business_id=business_id,
        quantity=quantity,
        price=round(price, 2),
        city=city,
        industrial_area=industrial_area,
        latitude=latitude,
        longitude=longitude,
        stock_status=compute_stock_status(quantity, force_unavailable=force_unavailable),
        is_demo=True,
    )
    db.session.add(inv)
    db.session.commit()

    return (
        jsonify(
            {
                "status": "success",
                "message": "Inventory listing created successfully (Demo Mode).",
                "demo_mode": True,
                "inventory": inv.to_dict(),
            }
        ),
        201,
    )


@inventory_bp.route("/<string:id_or_code>", methods=["PATCH"])
@demo_access_required
def update_inventory(id_or_code: str):
    """Update quantity, price, location, coordinates, or mark stock unavailable."""
    inv = _find_inventory(id_or_code)
    if not inv:
        return _error(f"Inventory listing '{id_or_code}' not found.", 404)

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return _error("Request body must be valid JSON.", 400)

    if "quantity" in data:
        try:
            qty = int(data.get("quantity"))
        except (TypeError, ValueError):
            return _error("Quantity must be a valid integer.", 400)
        if qty < 0:
            return _error("Quantity cannot be negative.", 400)
        inv.quantity = qty

    if "price" in data:
        try:
            price = float(data.get("price"))
        except (TypeError, ValueError):
            return _error("Price must be a valid number.", 400)
        if price < 0:
            return _error("Price cannot be negative.", 400)
        inv.price = round(price, 2)

    if "city" in data:
        city = (data.get("city") or "").strip()
        if not city:
            return _error("City cannot be empty.", 400)
        inv.city = city

    if "industrial_area" in data:
        area = (data.get("industrial_area") or "").strip()
        if not area:
            return _error("Industrial area cannot be empty.", 400)
        inv.industrial_area = area

    if "latitude" in data:
        lat, lat_ok = parse_optional_coord(data.get("latitude"), -90.0, 90.0)
        if not lat_ok:
            return _error("Invalid latitude value.", 400)
        inv.latitude = lat

    if "longitude" in data:
        lng, lng_ok = parse_optional_coord(data.get("longitude"), -180.0, 180.0)
        if not lng_ok:
            return _error("Invalid longitude value.", 400)
        inv.longitude = lng

    if "stock_status" in data:
        requested = (data.get("stock_status") or "").strip()
        if requested not in ALLOWED_STOCK_STATUSES:
            return _error(
                f"stock_status must be one of: {', '.join(ALLOWED_STOCK_STATUSES)}.",
                400,
            )
        if requested == "Unavailable":
            inv.stock_status = "Unavailable"
        else:
            inv.stock_status = compute_stock_status(inv.quantity)
    else:
        if inv.stock_status != "Unavailable":
            inv.stock_status = compute_stock_status(inv.quantity)

    db.session.commit()

    return (
        jsonify(
            {
                "status": "success",
                "message": "Inventory listing updated successfully (Demo Mode).",
                "demo_mode": True,
                "inventory": inv.to_dict(),
            }
        ),
        200,
    )


@inventory_bp.route("/<string:id_or_code>", methods=["DELETE"])
@demo_access_required
def delete_inventory(id_or_code: str):
    """Safely remove an inventory listing if no active purchase requests reference it."""
    inv = _find_inventory(id_or_code)
    if not inv:
        return _error(f"Inventory listing '{id_or_code}' not found.", 404)

    active_req_count = PurchaseRequest.query.filter(
        PurchaseRequest.inventory_id == inv.id,
        PurchaseRequest.status.in_(("Pending", "Accepted")),
    ).count()
    if active_req_count > 0:
        return _error(
            f"Cannot delete {inv.inventory_code} while {active_req_count} Pending/Accepted request(s) reference it. "
            "Mark it Unavailable instead.",
            409,
        )

    # Also protect historical Completed/Rejected/Cancelled references from FK failure
    historical_count = PurchaseRequest.query.filter_by(inventory_id=inv.id).count()
    if historical_count > 0:
        inv.quantity = 0
        inv.stock_status = "Unavailable"
        db.session.commit()
        return (
            jsonify(
                {
                    "status": "success",
                    "message": (
                        f"{inv.inventory_code} has historical request records, so it was marked Unavailable instead of deleted."
                    ),
                    "archived": True,
                    "inventory": inv.to_dict(),
                }
            ),
            200,
        )

    code = inv.inventory_code
    db.session.delete(inv)
    db.session.commit()

    return (
        jsonify(
            {
                "status": "success",
                "message": f"Inventory listing {code} deleted successfully.",
                "deleted_code": code,
            }
        ),
        200,
    )
