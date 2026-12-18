"""PartCategory database model for FindMyPart spare-part classification."""

from datetime import datetime, timezone

from app.extensions import db


def utcnow() -> datetime:
    """Return current UTC timestamp."""
    return datetime.now(timezone.utc)


INITIAL_PART_CATEGORIES = [
    ("Bearings", "BRG", "Ball bearings, roller bearings, needle bearings, and pillow blocks."),
    ("Sensors", "SEN", "Proximity, photoelectric, pressure, temperature, and level sensors."),
    ("Valves", "VLV", "Solenoid, ball, gate, check, and industrial control valves."),
    ("Motors", "MTR", "AC/DC induction motors, servo motors, and geared motors."),
    ("Belts and Conveyors", "BLT", "V-belts, timing belts, modular conveyor belts, and rollers."),
    ("Hydraulic Components", "HYD", "Hydraulic pumps, cylinders, hoses, manifolds, and accumulators."),
    ("Pneumatic Components", "PNE", "Air cylinders, FRL units, pneumatic fittings, and actuators."),
    ("Electrical Components", "ELE", "Contactors, relays, MCBs, drives, transformers, and switches."),
    ("Mechanical Components", "MEC", "Gears, couplings, shafts, pulleys, sprockets, and chains."),
    ("Industrial Automation", "AUT", "PLCs, HMIs, VFDs, encoders, and industrial control modules."),
    ("Fasteners", "FST", "Industrial bolts, nuts, studs, washers, circlips, and anchors."),
    ("Other Components", "OTH", "General maintenance spares and specialized industrial parts."),
]


class PartCategory(db.Model):
    """Standardized industrial spare-part category with unique 3-letter code."""

    __tablename__ = "part_categories"

    id = db.Column(db.Integer, primary_key=True)
    category_name = db.Column(db.String(120), unique=True, nullable=False)
    category_code = db.Column(db.String(16), unique=True, nullable=False, index=True)
    description = db.Column(db.Text, nullable=False, default="")
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    parts = db.relationship("Part", back_populates="category", lazy="dynamic")

    def to_dict(self, include_count: bool = False) -> dict:
        """Serialize category for API responses."""
        data = {
            "id": self.id,
            "category_name": self.category_name,
            "category_code": self.category_code,
            "description": self.description,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_count:
            data["part_count"] = self.parts.count()
        return data
