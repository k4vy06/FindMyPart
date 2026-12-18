"""PartSequence database model for atomic sequential Part ID generation."""

from app.extensions import db


class PartSequence(db.Model):
    """Tracks the current numeric sequence counter per category code."""

    __tablename__ = "part_sequences"

    id = db.Column(db.Integer, primary_key=True)
    category_code = db.Column(db.String(16), unique=True, nullable=False, index=True)
    current_sequence = db.Column(db.Integer, nullable=False, default=0)
