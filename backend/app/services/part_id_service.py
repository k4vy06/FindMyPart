"""Unique Part ID generation, duplicate prevention, and catalogue seeding service."""

from sqlalchemy import func, update
from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models.part import Part
from app.models.part_category import INITIAL_PART_CATEGORIES, PartCategory
from app.models.part_sequence import PartSequence

DEMO_CATALOGUE_PARTS = [
    {
        "category_code": "BRG",
        "part_code": "PL-BRG-00001",
        "part_name": "Ball Bearing 6205-2RS",
        "model_number": "6205-2RS",
        "description": "Demonstration catalogue entry for Ball Bearing 6205-2RS.",
    },
    {
        "category_code": "BRG",
        "part_code": "PL-BRG-00002",
        "part_name": "Ball Bearing 6305-2RS",
        "model_number": "6305-2RS",
        "description": "Demonstration catalogue entry for Ball Bearing 6305-2RS.",
    },
    {
        "category_code": "SEN",
        "part_code": "PL-SEN-00001",
        "part_name": "Proximity Sensor",
        "model_number": "",
        "description": "Demonstration catalogue entry for Proximity Sensor.",
    },
    {
        "category_code": "VLV",
        "part_code": "PL-VLV-00001",
        "part_name": "Hydraulic Valve",
        "model_number": "",
        "description": "Demonstration catalogue entry for Hydraulic Valve.",
    },
    {
        "category_code": "MTR",
        "part_code": "PL-MTR-00001",
        "part_name": "Industrial AC Motor",
        "model_number": "",
        "description": "Demonstration catalogue entry for Industrial AC Motor.",
    },
]


def normalize_mpn(raw_mpn: str | None) -> str | None:
    """Normalize manufacturer part number for reliable duplicate comparison."""
    cleaned = (raw_mpn or "").strip().upper()
    return cleaned or None


def seed_initial_catalogue_data() -> None:
    """Idempotently seed the 12 PartCategory rows, PartSequence rows, and 5 demo parts."""
    for name, code, desc in INITIAL_PART_CATEGORIES:
        category = PartCategory.query.filter_by(category_code=code).first()
        if not category:
            db.session.add(
                PartCategory(category_name=name, category_code=code, description=desc)
            )
        seq = PartSequence.query.filter_by(category_code=code).first()
        if not seq:
            db.session.add(PartSequence(category_code=code, current_sequence=0))
    db.session.flush()

    if Part.query.count() == 0:
        for item in DEMO_CATALOGUE_PARTS:
            cat = PartCategory.query.filter_by(category_code=item["category_code"]).first()
            if not cat:
                continue
            seq_num = allocate_next_sequence(item["category_code"])
            part_code = f"PL-{item['category_code']}-{seq_num:05d}"
            db.session.add(
                Part(
                    part_code=part_code,
                    part_name=item["part_name"],
                    category_id=cat.id,
                    manufacturer="",
                    model_number=item["model_number"],
                    manufacturer_part_number=None,
                    normalized_mpn=None,
                    description=item["description"],
                    technical_specifications="Demonstration catalogue entry — manufacturer specifications not provided.",
                    reference_image_url=None,
                    identification_status="pending_review",
                    is_demo=True,
                    created_by_clerk_id="system_demo_seed",
                )
            )
    db.session.commit()


def allocate_next_sequence(category_code: str) -> int:
    """Atomically increment and return the next sequence number for category_code."""
    seq_row = PartSequence.query.filter_by(category_code=category_code).first()
    if not seq_row:
        db.session.add(PartSequence(category_code=category_code, current_sequence=0))
        db.session.flush()

    db.session.execute(
        update(PartSequence)
        .where(PartSequence.category_code == category_code)
        .values(current_sequence=PartSequence.current_sequence + 1)
    )
    db.session.flush()

    updated_seq = (
        db.session.query(PartSequence.current_sequence)
        .filter_by(category_code=category_code)
        .scalar()
    )
    return int(updated_seq)


def find_matching_part_by_mpn(manufacturer: str, normalized_mpn: str | None) -> Part | None:
    """Find an existing non-rejected part matching both manufacturer and MPN."""
    clean_mfg = (manufacturer or "").strip().lower()
    if not clean_mfg or not normalized_mpn:
        return None

    return (
        Part.query.filter(
            func.lower(Part.manufacturer) == clean_mfg,
            Part.normalized_mpn == normalized_mpn,
            Part.identification_status != "rejected",
        )
        .order_by(Part.id.asc())
        .first()
    )


def create_or_reuse_part(
    *,
    part_name: str,
    category: PartCategory,
    manufacturer: str,
    model_number: str,
    manufacturer_part_number: str | None,
    description: str,
    technical_specifications: str,
    reference_image_url: str | None,
    created_by_clerk_id: str,
) -> tuple[Part, str]:
    """
    Create a new Part with a sequential PL-{CODE}-{SEQ} ID or handle duplicate MPN.

    Returns (part, outcome) where outcome is:
    - 'reused_verified': matched existing verified part by (manufacturer, MPN) -> reuse Part ID
    - 'duplicate_pending': matched existing pending_review part by (manufacturer, MPN)
    - 'created': newly created part with a freshly allocated unique Part ID
    """
    norm_mpn = normalize_mpn(manufacturer_part_number)
    existing = find_matching_part_by_mpn(manufacturer, norm_mpn)
    if existing:
        if existing.identification_status == "verified":
            return existing, "reused_verified"
        return existing, "duplicate_pending"

    # Retry loop guards against rare concurrent sequence/insert collisions
    for _ in range(3):
        try:
            seq_num = allocate_next_sequence(category.category_code)
            part_code = f"PL-{category.category_code}-{seq_num:05d}"

            part = Part(
                part_code=part_code,
                part_name=part_name,
                category_id=category.id,
                manufacturer=manufacturer,
                model_number=model_number,
                manufacturer_part_number=norm_mpn,
                normalized_mpn=norm_mpn,
                description=description,
                technical_specifications=technical_specifications,
                reference_image_url=reference_image_url,
                identification_status="pending_review",
                is_demo=False,
                created_by_clerk_id=created_by_clerk_id,
            )
            db.session.add(part)
            db.session.commit()
            return part, "created"
        except IntegrityError:
            db.session.rollback()

    raise RuntimeError("Failed to allocate unique Part ID after retries.")
