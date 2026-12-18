"""Demo mode request context and role/capability permission decorators."""

from functools import wraps

from flask import current_app, g, jsonify, request

from app.extensions import db
from app.models.business_profile import BusinessProfile
from app.models.user import User

DEFAULT_DEMO_ACTOR_ID = "demo_factory_001"


def ensure_demo_user_and_profile(actor_id: str = DEFAULT_DEMO_ACTOR_ID) -> User:
    """Idempotently ensure a default demonstration User and BusinessProfile exist in SQLite."""
    user = User.query.filter_by(clerk_id=actor_id).first()
    if user:
        if not user.business_profile:
            db.session.add(
                BusinessProfile(
                    user=user,
                    business_name="AutoLine Precision Industries (Demo)",
                    business_type="Factory / Manufacturer",
                    address="Plot C-42, Hingna MIDC Industrial Estate",
                    city="Nagpur",
                    state="Maharashtra",
                    industrial_area="MIDC Hingna",
                    pincode="440016",
                    gstin="",
                    udyam_number="",
                )
            )
            db.session.commit()
        return user

    demo_email = "demo.factory@findmypart.local"
    if User.query.filter_by(email=demo_email).first():
        demo_email = f"{actor_id}@findmypart.local"

    user = User(
        clerk_id=actor_id,
        full_name="Varun Deshmukh (Demo)",
        email=demo_email,
        phone_number="+91 98220 00112",
        account_type="factory",
        can_buy=True,
        can_sell=True,
        is_active=True,
    )
    profile = BusinessProfile(
        user=user,
        business_name="AutoLine Precision Industries (Demo)",
        business_type="Factory / Manufacturer",
        address="Plot C-42, Hingna MIDC Industrial Estate",
        city="Nagpur",
        state="Maharashtra",
        industrial_area="MIDC Hingna",
        pincode="440016",
        gstin="",
        udyam_number="",
    )
    db.session.add(user)
    db.session.add(profile)
    db.session.commit()
    return user


def demo_access_required(fn):
    """Allow access only when DEMO_MODE is explicitly enabled in non-production environments."""

    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not current_app.config.get("DEMO_MODE", False):
            return (
                jsonify(
                    {
                        "status": "error",
                        "message": "Authentication required. Demo mode is disabled in this environment.",
                    }
                ),
                401,
            )

        actor_id = (request.headers.get("X-Demo-User") or DEFAULT_DEMO_ACTOR_ID).strip()
        user = User.query.filter_by(clerk_id=actor_id).first()
        if not user and actor_id == DEFAULT_DEMO_ACTOR_ID:
            user = ensure_demo_user_and_profile(actor_id)

        if user and not user.is_active:
            return (
                jsonify({"status": "error", "message": "User account is deactivated."}),
                403,
            )

        g.demo_mode = True
        g.actor_id = actor_id
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def require_permissions(
    account_types: tuple[str, ...] | None = None,
    require_buy: bool = False,
    require_sell: bool = False,
):
    """Enforce demo-mode environment guard plus account_type and buyer/seller rules."""

    def decorator(fn):
        @wraps(fn)
        @demo_access_required
        def wrapper(*args, **kwargs):
            user = g.current_user
            if not user:
                return (
                    jsonify(
                        {
                            "status": "error",
                            "message": "Demo user profile not found.",
                        }
                    ),
                    404,
                )

            if account_types and user.account_type not in account_types:
                return (
                    jsonify(
                        {
                            "status": "error",
                            "message": "Forbidden: account type does not have access to this resource.",
                        }
                    ),
                    403,
                )

            if require_buy and not user.can_buy:
                return (
                    jsonify(
                        {
                            "status": "error",
                            "message": "Forbidden: buyer capability (can_buy) is required.",
                        }
                    ),
                    403,
                )

            if require_sell and not user.can_sell:
                return (
                    jsonify(
                        {
                            "status": "error",
                            "message": "Forbidden: seller capability (can_sell) is required.",
                        }
                    ),
                    403,
                )

            return fn(*args, **kwargs)

        return wrapper

    return decorator
