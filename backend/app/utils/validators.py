"""Input validation and role-permission helpers for Clerk-backed B2B accounts."""

import re

from app.models.user import ALLOWED_ACCOUNT_TYPES

EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")

DEFAULT_CAPABILITIES = {
    "factory": (True, True),
    "dealer_supplier": (False, True),
    "repair_shop": (True, True),
}

DEFAULT_BUSINESS_TYPES = {
    "factory": "Factory / Manufacturer",
    "dealer_supplier": "Dealer / Supplier",
    "repair_shop": "Repair Shop",
}


def normalize_email(raw_email: str | None) -> str:
    """Return normalized lowercase email string."""
    return (raw_email or "").strip().lower()


def validate_email_format(email: str) -> bool:
    """Check whether email matches a valid email pattern."""
    return bool(email and len(email) <= 255 and EMAIL_REGEX.match(email))


def validate_account_type(account_type: str | None) -> str | None:
    """Validate allowed B2B account types and block public admin assignment."""
    cleaned = (account_type or "").strip().lower()
    if cleaned in ("admin", "administrator", "superadmin"):
        return None
    if cleaned in ALLOWED_ACCOUNT_TYPES:
        return cleaned
    return None


def resolve_capabilities(
    account_type: str, raw_can_buy: object = None, raw_can_sell: object = None
) -> tuple[bool, bool]:
    """Resolve buyer/seller booleans using sensible role defaults."""
    default_buy, default_sell = DEFAULT_CAPABILITIES[account_type]
    can_buy = default_buy if raw_can_buy is None else bool(raw_can_buy)
    can_sell = default_sell if raw_can_sell is None else bool(raw_can_sell)
    return can_buy, can_sell


def build_user_permissions(user) -> dict:
    """Compute role- and capability-based navigation permissions for a user."""
    can_buy = bool(user.can_buy)
    can_sell = bool(user.can_sell)

    allowed_views = ["dashboard", "catalogue", "profile", "verification", "analytics", "settings"]

    if user.account_type == "factory":
        if can_buy:
            allowed_views.extend(["find-part", "suppliers", "requests"])
        if can_sell:
            allowed_views.append("inventory")
    elif user.account_type == "dealer_supplier":
        if can_sell:
            allowed_views.extend(["inventory", "requests"])
        if can_buy:
            allowed_views.extend(["find-part", "suppliers"])
    elif user.account_type == "repair_shop":
        if can_sell:
            allowed_views.extend(["inventory", "requests"])
        if can_buy:
            allowed_views.extend(["find-part", "suppliers"])

    return {
        "account_type": user.account_type,
        "can_buy": can_buy,
        "can_sell": can_sell,
        "allowed_views": list(dict.fromkeys(allowed_views)),
    }
