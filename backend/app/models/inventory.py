"""Inventory database model linking canonical Part IDs to seller stock listings."""

from datetime import datetime, timezone

from app.extensions import db

ALLOWED_STOCK_STATUSES = ("In Stock", "Low Stock", "Out of Stock", "Unavailable")


def utcnow() -> datetime:
    """Return current UTC timestamp."""
    return datetime.now(timezone.utc)


class Inventory(db.Model):
    """Seller-specific spare-part stock listing referencing a canonical Part."""

    __tablename__ = "inventories"

    id = db.Column(db.Integer, primary_key=True)
    inventory_code = db.Column(db.String(32), unique=True, nullable=False, index=True)
    part_id = db.Column(
        db.Integer, db.ForeignKey("parts.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    business_id = db.Column(
        db.Integer,
        db.ForeignKey("business_profiles.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    quantity = db.Column(db.Integer, nullable=False, default=0)
    price = db.Column(db.Float, nullable=False, default=0.0)
    city = db.Column(db.String(100), nullable=False, index=True)
    industrial_area = db.Column(db.String(120), nullable=False, index=True)
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    stock_status = db.Column(db.String(32), nullable=False, default="In Stock", index=True)
    is_demo = db.Column(db.Boolean, nullable=False, default=True)
    last_updated = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    part = db.relationship("Part")
    business = db.relationship("BusinessProfile")

    def to_dict(self, distance_km: float | None = None) -> dict:
        """Serialize inventory listing with linked part and business metadata."""
        return {
            "id": self.id,
            "inventory_code": self.inventory_code,
            "part_id": self.part_id,
            "part_code": self.part.part_code if self.part else None,
            "part_name": self.part.part_name if self.part else None,
            "category_name": (
                self.part.category.category_name
                if self.part and self.part.category
                else None
            ),
            "category_code": (
                self.part.category.category_code
                if self.part and self.part.category
                else None
            ),
            "manufacturer": self.part.manufacturer if self.part else "",
            "model_number": self.part.model_number if self.part else "",
            "business_id": self.business_id,
            "business_name": (
                self.business.business_name
                if self.business
                else "Demonstration Seller (Unlinked)"
            ),
            "business_type": self.business.business_type if self.business else "Supplier",
            "quantity": self.quantity,
            "price": self.price,
            "city": self.city,
            "industrial_area": self.industrial_area,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "stock_status": self.stock_status,
            "is_demo": self.is_demo,
            "distance_km": round(distance_km, 2) if distance_km is not None else None,
            "distance_display": (
                f"{distance_km:.2f} km" if distance_km is not None else "Distance unavailable"
            ),
            "last_updated": self.last_updated.isoformat() if self.last_updated else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
