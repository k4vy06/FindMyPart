"""Helpers for Inventory codes, Request codes, Haversine distance, and demo MVP seeding."""

from __future__ import annotations

import math

from app.extensions import db
from app.models.business_profile import BusinessProfile
from app.models.inventory import Inventory
from app.models.part import Part
from app.models.purchase_request import PurchaseRequest
from app.models.user import User
from app.services.part_id_service import allocate_next_sequence


def allocate_code(prefix: str) -> str:
    """Allocate a sequential 6-digit public code (e.g., INV-000001, REQ-000001)."""
    seq = allocate_next_sequence(prefix)
    return f"{prefix}-{seq:06d}"


def compute_stock_status(quantity: int, force_unavailable: bool = False) -> str:
    """Derive stock status label cleanly from quantity or explicit unavailable flag."""
    if force_unavailable:
        return "Unavailable"
    if quantity <= 0:
        return "Out of Stock"
    if quantity <= 10:
        return "Low Stock"
    return "In Stock"


def parse_optional_coord(raw_val: object, min_val: float, max_val: float) -> tuple[float | None, bool]:
    """Parse optional lat/lng value. Returns (value_or_none, is_valid)."""
    if raw_val is None or str(raw_val).strip() == "":
        return None, True
    try:
        num = float(raw_val)
    except (TypeError, ValueError):
        return None, False
    if not math.isfinite(num) or num < min_val or num > max_val:
        return None, False
    return num, True


def haversine_distance_km(
    lat1: float | None,
    lon1: float | None,
    lat2: float | None,
    lon2: float | None,
) -> float | None:
    """Calculate great-circle distance in km using the Haversine formula."""
    if None in (lat1, lon1, lat2, lon2):
        return None
    try:
        rlat1 = math.radians(float(lat1))
        rlon1 = math.radians(float(lon1))
        rlat2 = math.radians(float(lat2))
        rlon2 = math.radians(float(lon2))
    except (TypeError, ValueError):
        return None

    dlat = rlat2 - rlat1
    dlon = rlon2 - rlon1
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(rlat1) * math.cos(rlat2) * math.sin(dlon / 2) ** 2
    )
    c = 2 * math.asin(min(1.0, math.sqrt(a)))
    earth_radius_km = 6371.0
    return earth_radius_km * c


def _ensure_demo_business(
    clerk_id: str,
    full_name: str,
    email: str,
    account_type: str,
    business_name: str,
    business_type: str,
    address: str,
    city: str,
    industrial_area: str,
    can_buy: bool,
    can_sell: bool,
) -> BusinessProfile:
    user = User.query.filter_by(clerk_id=clerk_id).first()
    if user and user.business_profile:
        return user.business_profile

    if not user:
        user = User(
            clerk_id=clerk_id,
            full_name=full_name,
            email=email,
            phone_number="+91 712 000 0000",
            account_type=account_type,
            can_buy=can_buy,
            can_sell=can_sell,
            is_active=True,
        )
        db.session.add(user)
        db.session.flush()

    bp = BusinessProfile(
        user_id=user.id,
        business_name=business_name,
        business_type=business_type,
        address=address,
        city=city,
        state="Maharashtra",
        industrial_area=industrial_area,
        pincode="440016",
        gstin="",
        udyam_number="",
    )
    db.session.add(bp)
    db.session.flush()
    return bp


def seed_demo_mvp_data() -> None:
    """Idempotently seed Nagpur demonstration suppliers, inventory, and 1 sample request."""
    if Inventory.query.count() > 0:
        return

    buyer = _ensure_demo_business(
        clerk_id="demo_factory_001",
        full_name="Varun Deshmukh (Demo)",
        email="demo.factory@findmypart.local",
        account_type="factory",
        business_name="AutoLine Precision Industries (Demo)",
        business_type="Factory / Manufacturer",
        address="Plot C-42, Hingna MIDC Industrial Estate",
        city="Nagpur",
        industrial_area="MIDC Hingna",
        can_buy=True,
        can_sell=True,
    )
    sup_hingna = _ensure_demo_business(
        clerk_id="demo_supplier_hingna",
        full_name="Nagpur Industrial Desk (Demo)",
        email="demo.hingna@findmypart.local",
        account_type="dealer_supplier",
        business_name="Nagpur Industrial Supplies (Demo)",
        business_type="Dealer / Supplier",
        address="Plot B-12, Hingna MIDC",
        city="Nagpur",
        industrial_area="MIDC Hingna",
        can_buy=False,
        can_sell=True,
    )
    sup_mihan = _ensure_demo_business(
        clerk_id="demo_supplier_mihan",
        full_name="Precision Bearing Desk (Demo)",
        email="demo.mihan@findmypart.local",
        account_type="dealer_supplier",
        business_name="Precision Bearing Co. (Demo)",
        business_type="Dealer / Supplier",
        address="Sector 4, MIHAN Industrial Area",
        city="Nagpur",
        industrial_area="MIHAN",
        can_buy=False,
        can_sell=True,
    )
    sup_butibori = _ensure_demo_business(
        clerk_id="demo_supplier_butibori",
        full_name="Sahaj Engineers Desk (Demo)",
        email="demo.butibori@findmypart.local",
        account_type="repair_shop",
        business_name="Sahaj Engineers & Surplus (Demo)",
        business_type="Repair Shop",
        address="Plot E-19, Butibori MIDC",
        city="Nagpur",
        industrial_area="Butibori MIDC",
        can_buy=True,
        can_sell=True,
    )

    # Map existing catalogue parts by part_code — never overwrite Part records
    parts_by_code = {p.part_code: p for p in Part.query.all()}

    seed_rows = [
        ("PL-BRG-00001", sup_hingna, 48, 320.0, "Nagpur", "MIDC Hingna", 21.1165, 78.9830),
        ("PL-BRG-00001", sup_mihan, 25, 335.0, "Nagpur", "MIHAN", 21.0525, 79.0430),
        # Intentionally leave coordinates missing on one row to show "Distance unavailable"
        ("PL-BRG-00001", sup_butibori, 14, 310.0, "Nagpur", "Butibori MIDC", None, None),
        ("PL-BRG-00002", sup_mihan, 8, 490.0, "Nagpur", "MIHAN", 21.0525, 79.0430),
        ("PL-SEN-00001", sup_hingna, 22, 1180.0, "Nagpur", "MIDC Hingna", 21.1165, 78.9830),
        ("PL-VLV-00001", sup_butibori, 12, 2450.0, "Nagpur", "Butibori MIDC", 20.9374, 78.9629),
        ("PL-MTR-00001", sup_butibori, 6, 8900.0, "Nagpur", "Butibori MIDC", 20.9374, 78.9629),
    ]

    created_inv: list[Inventory] = []
    for part_code, business, qty, price, city, area, lat, lng in seed_rows:
        part = parts_by_code.get(part_code)
        if not part:
            continue
        inv = Inventory(
            inventory_code=allocate_code("INV"),
            part_id=part.id,
            business_id=business.id,
            quantity=qty,
            price=price,
            city=city,
            industrial_area=area,
            latitude=lat,
            longitude=lng,
            stock_status=compute_stock_status(qty),
            is_demo=True,
        )
        db.session.add(inv)
        created_inv.append(inv)

    db.session.flush()

    if created_inv and PurchaseRequest.query.count() == 0:
        first_inv = created_inv[0]
        db.session.add(
            PurchaseRequest(
                request_code=allocate_code("REQ"),
                part_id=first_inv.part_id,
                inventory_id=first_inv.id,
                buyer_business_id=buyer.id,
                seller_business_id=first_inv.business_id,
                quantity=5,
                status="Pending",
                note="Demonstration enquiry for Line 2 maintenance.",
                is_demo=True,
            )
        )

    db.session.commit()
