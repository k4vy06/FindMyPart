"""User database model linked to Clerk authentication identity."""

from datetime import datetime, timezone

from app.extensions import db

ALLOWED_ACCOUNT_TYPES = ("factory", "dealer_supplier", "repair_shop")


def utcnow() -> datetime:
    """Return current UTC timestamp."""
    return datetime.now(timezone.utc)


class User(db.Model):
    """Local FindMyPart B2B user profile keyed by Clerk user ID."""

    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    clerk_id = db.Column(db.String(128), unique=True, nullable=False, index=True)
    full_name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    phone_number = db.Column(db.String(30), nullable=False)
    account_type = db.Column(db.String(32), nullable=False)
    can_buy = db.Column(db.Boolean, nullable=False, default=True)
    can_sell = db.Column(db.Boolean, nullable=False, default=False)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    business_profile = db.relationship(
        "BusinessProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
    )

    def to_dict(self) -> dict:
        """Serialize user and linked business profile safely."""
        return {
            "id": self.id,
            "clerk_id": self.clerk_id,
            "full_name": self.full_name,
            "email": self.email,
            "phone_number": self.phone_number,
            "account_type": self.account_type,
            "can_buy": self.can_buy,
            "can_sell": self.can_sell,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
            "business_profile": self.business_profile.to_dict()
            if self.business_profile
            else None,
        }
