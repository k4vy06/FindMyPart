"""Part catalogue database model with unique public PL-{CODE}-{SEQ} identifier."""

from datetime import datetime, timezone

from app.extensions import db

ALLOWED_IDENTIFICATION_STATUSES = ("pending_review", "verified", "rejected")


def utcnow() -> datetime:
    """Return current UTC timestamp."""
    return datetime.now(timezone.utc)


class Part(db.Model):
    """Canonical industrial spare-part catalogue entry (product/model level)."""

    __tablename__ = "parts"

    id = db.Column(db.Integer, primary_key=True)
    part_code = db.Column(db.String(32), unique=True, nullable=False, index=True)
    part_name = db.Column(db.String(200), nullable=False, index=True)
    category_id = db.Column(
        db.Integer, db.ForeignKey("part_categories.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    manufacturer = db.Column(db.String(150), nullable=False, default="", index=True)
    model_number = db.Column(db.String(120), nullable=False, default="", index=True)
    manufacturer_part_number = db.Column(db.String(120), nullable=True, index=True)
    normalized_mpn = db.Column(db.String(120), nullable=True, index=True)
    description = db.Column(db.Text, nullable=False, default="")
    technical_specifications = db.Column(db.Text, nullable=False, default="")
    reference_image_url = db.Column(db.String(500), nullable=True)
    identification_status = db.Column(
        db.String(32), nullable=False, default="pending_review", index=True
    )
    is_demo = db.Column(db.Boolean, nullable=False, default=False)
    created_by_clerk_id = db.Column(db.String(128), nullable=False, index=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    category = db.relationship("PartCategory", back_populates="parts")

    def to_dict(self) -> dict:
        """Serialize canonical spare-part entry for API responses."""
        return {
            "id": self.id,
            "part_code": self.part_code,
            "part_name": self.part_name,
            "category_id": self.category_id,
            "category_name": self.category.category_name if self.category else None,
            "category_code": self.category.category_code if self.category else None,
            "manufacturer": self.manufacturer,
            "model_number": self.model_number,
            "manufacturer_part_number": self.manufacturer_part_number or "",
            "description": self.description,
            "technical_specifications": self.technical_specifications,
            "reference_image_url": self.reference_image_url or "",
            "identification_status": self.identification_status,
            "is_demo": self.is_demo,
            "created_by_clerk_id": self.created_by_clerk_id,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
