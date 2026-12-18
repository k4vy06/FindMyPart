"""Demo user profile management and role-permission endpoints."""

from flask import Blueprint, g, jsonify, request

from app.extensions import db
from app.models.business_profile import BusinessProfile
from app.models.user import User
from app.utils.demo_auth import demo_access_required, require_permissions
from app.utils.validators import (
    DEFAULT_BUSINESS_TYPES,
    build_user_permissions,
    normalize_email,
    resolve_capabilities,
    validate_account_type,
    validate_email_format,
)

users_bp = Blueprint("users", __name__, url_prefix="/api")


def _error(message: str, status_code: int = 400, errors: dict | None = None):
    payload = {"status": "error", "message": message}
    if errors:
        payload["errors"] = errors
    return jsonify(payload), status_code


def _serialize_user_with_permissions(user: User) -> dict:
    data = user.to_dict()
    data["permissions"] = build_user_permissions(user)
    data["demo_mode"] = True
    return data


@users_bp.route("/users/onboarding", methods=["POST"])
@demo_access_required
def complete_onboarding():
    """Create a demonstration User and BusinessProfile if none exists for the actor."""
    if g.current_user:
        return _error("Business profile is already configured for this demo account.", 409)

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return _error("Request body must be valid JSON.", 400)

    full_name = (data.get("full_name") or "").strip()
    email = normalize_email(data.get("email"))
    phone_number = (data.get("phone_number") or "").strip()
    raw_account_type = data.get("account_type")

    business_name = (data.get("business_name") or "").strip()
    address = (data.get("address") or "").strip()
    city = (data.get("city") or "").strip()
    state = (data.get("state") or "").strip()
    industrial_area = (data.get("industrial_area") or "").strip()
    pincode = (data.get("pincode") or "").strip()
    gstin = (data.get("gstin") or "").strip() or None
    udyam_number = (data.get("udyam_number") or "").strip() or None

    field_errors = {}
    if not full_name:
        field_errors["full_name"] = "Full name is required."
    if not validate_email_format(email):
        field_errors["email"] = "A valid email address is required."
    if not phone_number or len(phone_number) < 7:
        field_errors["phone_number"] = "A valid phone number is required."
    if not business_name:
        field_errors["business_name"] = "Business name is required."
    if not address:
        field_errors["address"] = "Business address is required."
    if not city:
        field_errors["city"] = "City is required."
    if not industrial_area:
        field_errors["industrial_area"] = "Industrial area is required."

    account_type = validate_account_type(raw_account_type)
    if not account_type:
        field_errors["account_type"] = (
            "Account type must be one of: factory, dealer_supplier, repair_shop."
        )

    if field_errors:
        return _error("Validation failed.", 400, field_errors)

    if User.query.filter_by(email=email).first():
        return _error("An account with this email is already registered.", 409)

    can_buy, can_sell = resolve_capabilities(
        account_type, data.get("can_buy"), data.get("can_sell")
    )
    if not can_buy and not can_sell:
        return _error("Select at least one business capability (can_buy or can_sell).", 400)

    business_type = (data.get("business_type") or "").strip() or DEFAULT_BUSINESS_TYPES[account_type]

    user = User(
        clerk_id=g.actor_id,
        full_name=full_name,
        email=email,
        phone_number=phone_number,
        account_type=account_type,
        can_buy=can_buy,
        can_sell=can_sell,
        is_active=True,
    )
    profile = BusinessProfile(
        user=user,
        business_name=business_name,
        business_type=business_type,
        address=address,
        city=city,
        state=state,
        industrial_area=industrial_area,
        pincode=pincode,
        gstin=gstin,
        udyam_number=udyam_number,
    )

    db.session.add(user)
    db.session.add(profile)
    db.session.commit()

    return (
        jsonify(
            {
                "status": "success",
                "message": "Demo business profile saved successfully.",
                "demo_mode": True,
                "user": _serialize_user_with_permissions(user),
            }
        ),
        201,
    )


@users_bp.route("/users/me", methods=["GET"])
@demo_access_required
def get_my_user():
    """Retrieve the active demonstration user profile from SQLite."""
    if not g.current_user:
        return _error("Demo profile not found.", 404)

    return (
        jsonify(
            {
                "status": "success",
                "demo_mode": True,
                "user": _serialize_user_with_permissions(g.current_user),
            }
        ),
        200,
    )


@users_bp.route("/users/me", methods=["PATCH"])
@demo_access_required
def update_my_user():
    """Update demonstration user's personal info and buyer/seller capabilities."""
    user = g.current_user
    if not user:
        return _error("Demo profile not found.", 404)

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return _error("Request body must be valid JSON.", 400)

    if "clerk_id" in data or "is_active" in data:
        return _error("System identity fields cannot be modified.", 403)

    if "full_name" in data:
        full_name = (data.get("full_name") or "").strip()
        if not full_name:
            return _error("Full name cannot be empty.", 400)
        user.full_name = full_name

    if "email" in data:
        email = normalize_email(data.get("email"))
        if not validate_email_format(email):
            return _error("A valid email address is required.", 400)
        existing = User.query.filter(User.email == email, User.id != user.id).first()
        if existing:
            return _error("Another account already uses this email.", 409)
        user.email = email

    if "phone_number" in data:
        phone = (data.get("phone_number") or "").strip()
        if len(phone) < 7:
            return _error("A valid phone number is required.", 400)
        user.phone_number = phone

    next_buy = user.can_buy if "can_buy" not in data else bool(data.get("can_buy"))
    next_sell = user.can_sell if "can_sell" not in data else bool(data.get("can_sell"))
    if not next_buy and not next_sell:
        return _error("At least one capability (can_buy or can_sell) must be enabled.", 400)

    user.can_buy = next_buy
    user.can_sell = next_sell
    db.session.commit()

    return (
        jsonify(
            {
                "status": "success",
                "message": "Demo user profile updated successfully.",
                "demo_mode": True,
                "user": _serialize_user_with_permissions(user),
            }
        ),
        200,
    )


@users_bp.route("/business/profile", methods=["GET"])
@demo_access_required
def get_business_profile():
    """Retrieve the active demonstration BusinessProfile."""
    user = g.current_user
    if not user or not user.business_profile:
        return _error("Business profile not found.", 404)

    return (
        jsonify(
            {
                "status": "success",
                "demo_mode": True,
                "business_profile": user.business_profile.to_dict(),
                "account_type": user.account_type,
                "can_buy": user.can_buy,
                "can_sell": user.can_sell,
            }
        ),
        200,
    )


@users_bp.route("/business/profile", methods=["PATCH"])
@demo_access_required
def update_business_profile():
    """Update the active demonstration BusinessProfile fields."""
    user = g.current_user
    if not user or not user.business_profile:
        return _error("Business profile not found.", 404)

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return _error("Request body must be valid JSON.", 400)

    profile = user.business_profile
    required_text = ("business_name", "address", "city", "industrial_area")
    optional_text = ("business_type", "state", "pincode")

    for field in required_text:
        if field in data:
            val = (data.get(field) or "").strip()
            if not val:
                return _error(f"{field.replace('_', ' ').title()} cannot be empty.", 400)
            setattr(profile, field, val)

    for field in optional_text:
        if field in data:
            setattr(profile, field, (data.get(field) or "").strip())

    if "gstin" in data:
        profile.gstin = (data.get("gstin") or "").strip() or None
    if "udyam_number" in data:
        profile.udyam_number = (data.get("udyam_number") or "").strip() or None

    db.session.commit()

    return (
        jsonify(
            {
                "status": "success",
                "message": "Demo business profile updated successfully.",
                "demo_mode": True,
                "business_profile": profile.to_dict(),
                "user": _serialize_user_with_permissions(user),
            }
        ),
        200,
    )


@users_bp.route("/access/find-part", methods=["GET"])
@require_permissions(account_types=("factory", "repair_shop", "dealer_supplier"), require_buy=True)
def check_find_part_access():
    """Verify buyer permission for Find My Part."""
    return jsonify({"status": "success", "access": "find-part", "demo_mode": True}), 200


@users_bp.route("/access/suppliers", methods=["GET"])
@require_permissions(account_types=("factory", "repair_shop", "dealer_supplier"), require_buy=True)
def check_suppliers_access():
    """Verify buyer permission for Nearby Suppliers."""
    return jsonify({"status": "success", "access": "suppliers", "demo_mode": True}), 200


@users_bp.route("/access/inventory", methods=["GET"])
@require_permissions(require_sell=True)
def check_inventory_access():
    """Verify seller capability (can_sell=True) for inventory."""
    return jsonify({"status": "success", "access": "inventory", "demo_mode": True}), 200


@users_bp.route("/access/requests", methods=["GET"])
@require_permissions(account_types=("factory", "dealer_supplier", "repair_shop"))
def check_requests_access():
    """Verify B2B account access to requests/enquiries."""
    return jsonify({"status": "success", "access": "requests", "demo_mode": True}), 200
