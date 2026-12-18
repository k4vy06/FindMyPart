"""Purchase request / enquiry workflow endpoints under /api/requests."""

from flask import Blueprint, g, jsonify, request

from app.extensions import db
from app.models.inventory import Inventory
from app.models.purchase_request import ALLOWED_REQUEST_STATUSES, PurchaseRequest
from app.services.mvp_service import allocate_code, compute_stock_status
from app.utils.demo_auth import demo_access_required

requests_bp = Blueprint("requests", __name__, url_prefix="/api/requests")

ALLOWED_TRANSITIONS = {
    "Pending": {"Accepted", "Rejected", "Cancelled"},
    "Accepted": {"Completed"},
    "Rejected": set(),
    "Completed": set(),
    "Cancelled": set(),
}


def _error(message: str, status_code: int = 400):
    return jsonify({"status": "error", "message": message}), status_code


def _find_request(id_or_code: str) -> PurchaseRequest | None:
    cleaned = str(id_or_code).strip()
    if cleaned.isdigit():
        return db.session.get(PurchaseRequest, int(cleaned))
    return PurchaseRequest.query.filter_by(request_code=cleaned.upper()).first()


@requests_bp.route("", methods=["GET"])
def list_requests():
    """List purchase requests with optional status filter."""
    query = PurchaseRequest.query

    status_filter = (request.args.get("status") or "").strip()
    if status_filter and status_filter.lower() not in ("all", "all requests"):
        query = query.filter(PurchaseRequest.status.ilike(status_filter))

    rows = query.order_by(PurchaseRequest.created_at.desc(), PurchaseRequest.id.desc()).all()

    return (
        jsonify(
            {
                "status": "success",
                "demo_mode": True,
                "requests": [row.to_dict() for row in rows],
                "total": len(rows),
            }
        ),
        200,
    )


@requests_bp.route("", methods=["POST"])
@demo_access_required
def create_request():
    """Create a Pending purchase enquiry without deducting seller stock."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return _error("Request body must be valid JSON.", 400)

    inv = None
    if data.get("inventory_id") is not None and str(data.get("inventory_id")).strip():
        try:
            inv = db.session.get(Inventory, int(data.get("inventory_id")))
        except (TypeError, ValueError):
            inv = None
    elif data.get("inventory_code"):
        inv = Inventory.query.filter_by(
            inventory_code=str(data.get("inventory_code")).strip().upper()
        ).first()

    if not inv:
        return _error("A valid inventory listing is required.", 404)

    if inv.stock_status == "Unavailable":
        return _error("This inventory listing is currently marked Unavailable.", 409)

    try:
        quantity = int(data.get("quantity"))
    except (TypeError, ValueError):
        return _error("Requested quantity must be a valid integer.", 400)

    if quantity <= 0:
        return _error("Requested quantity must be greater than zero.", 400)

    if quantity > inv.quantity:
        return _error(
            f"Requested quantity ({quantity}) exceeds currently available stock ({inv.quantity}).",
            409,
        )

    buyer_business_id = (
        g.current_user.business_profile.id
        if (g.current_user and g.current_user.business_profile)
        else None
    )

    note = (data.get("note") or "").strip()

    req = PurchaseRequest(
        request_code=allocate_code("REQ"),
        part_id=inv.part_id,
        inventory_id=inv.id,
        buyer_business_id=buyer_business_id,
        seller_business_id=inv.business_id,
        quantity=quantity,
        status="Pending",
        note=note,
        is_demo=True,
    )
    db.session.add(req)
    db.session.commit()

    return (
        jsonify(
            {
                "status": "success",
                "message": "Purchase request sent successfully (Demo Mode). Stock is reserved only upon seller acceptance.",
                "demo_mode": True,
                "request": req.to_dict(),
            }
        ),
        201,
    )


@requests_bp.route("/<string:id_or_code>/status", methods=["PATCH"])
@demo_access_required
def update_request_status(id_or_code: str):
    """Transition request status transactionally and recheck/deduct stock on acceptance."""
    req = _find_request(id_or_code)
    if not req:
        return _error(f"Purchase request '{id_or_code}' not found.", 404)

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return _error("Request body must be valid JSON.", 400)

    next_status = (data.get("status") or "").strip()
    if next_status not in ALLOWED_REQUEST_STATUSES:
        return _error(
            f"Status must be one of: {', '.join(ALLOWED_REQUEST_STATUSES)}.",
            400,
        )

    if req.status == next_status:
        return _error(
            f"Request {req.request_code} is already '{req.status}'. Duplicate transition rejected.",
            409,
        )

    if next_status not in ALLOWED_TRANSITIONS.get(req.status, set()):
        return _error(
            f"Invalid status transition from '{req.status}' to '{next_status}'.",
            409,
        )

    try:
        if next_status == "Accepted":
            inv = db.session.get(Inventory, req.inventory_id)
            if not inv or inv.stock_status == "Unavailable":
                db.session.rollback()
                return _error("Cannot accept request: inventory listing is unavailable.", 409)
            if req.quantity > inv.quantity:
                db.session.rollback()
                return _error(
                    f"Insufficient stock to accept request: need {req.quantity}, available {inv.quantity}.",
                    409,
                )
            # Atomic conditional deduction inside transaction
            inv.quantity = inv.quantity - req.quantity
            inv.stock_status = compute_stock_status(inv.quantity)

        req.status = next_status
        db.session.commit()
    except Exception as exc:
        db.session.rollback()
        return _error(f"Failed to update request status: {exc}", 500)

    return (
        jsonify(
            {
                "status": "success",
                "message": f"Request {req.request_code} updated to {req.status} (Demo Mode).",
                "demo_mode": True,
                "request": req.to_dict(),
            }
        ),
        200,
    )
