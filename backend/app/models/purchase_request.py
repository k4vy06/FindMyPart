"""PurchaseRequest database model for buyer-to-seller spare-part enquiries."""

from datetime import datetime, timezone

from app.extensions import db

ALLOWED_REQUEST_STATUSES = ("Pending", "Accepted", "Rejected", "Completed", "Cancelled")


def utcnow() -> datetime:
    """Return current UTC timestamp."""
    return datetime.now(timezone.utc)


class PurchaseRequest(db.Model):
    """B2B purchase enquiry referencing a canonical Part and specific seller Inventory."""

    __tablename__ = "purchase_requests"

    id = db.Column(db.Integer, primary_key=True)
    request_code = db.Column(db.String(32), unique=True, nullable=False, index=True)
    part_id = db.Column(
        db.Integer, db.ForeignKey("parts.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    inventory_id = db.Column(
        db.Integer,
        db.ForeignKey("inventories.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    buyer_business_id = db.Column(
        db.Integer,
        db.ForeignKey("business_profiles.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    seller_business_id = db.Column(
        db.Integer,
        db.ForeignKey("business_profiles.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    quantity = db.Column(db.Integer, nullable=False)
    status = db.Column(db.String(32), nullable=False, default="Pending", index=True)
    note = db.Column(db.Text, nullable=False, default="")
    is_demo = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    part = db.relationship("Part")
    inventory = db.relationship("Inventory")
    buyer_business = db.relationship("BusinessProfile", foreign_keys=[buyer_business_id])
    seller_business = db.relationship("BusinessProfile", foreign_keys=[seller_business_id])

    def to_dict(self) -> dict:
        """Serialize purchase request with linked part, inventory, buyer, and seller info."""
        return {
            "id": self.id,
            "request_code": self.request_code,
            "part_id": self.part_id,
            "part_code": self.part.part_code if self.part else None,
            "part_name": self.part.part_name if self.part else None,
            "model_number": self.part.model_number if self.part else "",
            "inventory_id": self.inventory_id,
            "inventory_code": self.inventory.inventory_code if self.inventory else None,
            "unit_price": self.inventory.price if self.inventory else None,
            "available_stock": self.inventory.quantity if self.inventory else None,
            "buyer_business_id": self.buyer_business_id,
            "buyer_business_name": (
                self.buyer_business.business_name
                if self.buyer_business
                else "Demo Factory Buyer"
            ),
            "seller_business_id": self.seller_business_id,
            "seller_business_name": (
                self.seller_business.business_name
                if self.seller_business
                else "Demo Supplier"
            ),
            "city": self.inventory.city if self.inventory else "",
            "industrial_area": self.inventory.industrial_area if self.inventory else "",
            "quantity": self.quantity,
            "status": self.status,
            "note": self.note,
            "is_demo": self.is_demo,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
