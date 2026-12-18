"""Business profile database model for FindMyPart B2B organizations."""

from app.extensions import db


class BusinessProfile(db.Model):
    """Business details linked one-to-one with a local User."""

    __tablename__ = "business_profiles"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    business_name = db.Column(db.String(160), nullable=False)
    business_type = db.Column(db.String(100), nullable=False)
    address = db.Column(db.String(255), nullable=False)
    city = db.Column(db.String(100), nullable=False)
    state = db.Column(db.String(100), nullable=False, default="")
    industrial_area = db.Column(db.String(120), nullable=False)
    pincode = db.Column(db.String(20), nullable=False, default="")
    gstin = db.Column(db.String(20), nullable=True)
    udyam_number = db.Column(db.String(30), nullable=True)

    user = db.relationship("User", back_populates="business_profile")

    def to_dict(self) -> dict:
        """Serialize business profile fields."""
        return {
            "id": self.id,
            "user_id": self.user_id,
            "business_name": self.business_name,
            "business_type": self.business_type,
            "address": self.address,
            "city": self.city,
            "state": self.state,
            "industrial_area": self.industrial_area,
            "pincode": self.pincode,
            "gstin": self.gstin or "",
            "udyam_number": self.udyam_number or "",
            "gstin_verified": False,
            "udyam_verified": False,
        }
