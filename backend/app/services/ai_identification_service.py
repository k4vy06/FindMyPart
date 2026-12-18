"""Google Gemini AI spare-part image identification and SQLite matching service."""

from __future__ import annotations

import json
import re
from typing import Literal

from pydantic import BaseModel, Field
from sqlalchemy import func, or_

from app.models.part import Part
from app.models.part_category import INITIAL_PART_CATEGORIES, PartCategory

ALLOWED_MIME_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
}

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}

CATEGORY_CODES = [code for _name, code, _desc in INITIAL_PART_CATEGORIES]
CATEGORY_NAME_BY_CODE = {code: name for name, code, _desc in INITIAL_PART_CATEGORIES}


class SparePartIdentificationSchema(BaseModel):
    """Structured JSON schema returned by Gemini for spare-part identification."""

    part_name: str = Field(
        description=(
            "Generic name of the industrial spare part visible in the image "
            "(e.g., 'Deep Groove Ball Bearing', 'Inductive Proximity Sensor', 'Hydraulic Solenoid Valve'). "
            "Use empty string if the image is not an industrial spare part or is unreadable."
        )
    )
    category: str = Field(
        description=(
            "Best matching category name from: "
            + ", ".join(name for name, _code, _desc in INITIAL_PART_CATEGORIES)
        )
    )
    category_code: Literal[
        "BRG", "SEN", "VLV", "MTR", "BLT", "HYD", "PNE", "ELE", "MEC", "AUT", "FST", "OTH"
    ] = Field(description="Corresponding 3-letter FindMyPart category code.")
    manufacturer: str = Field(
        description=(
            "Manufacturer/brand name ONLY if clearly printed/engraved/visible on the part or label. "
            "MUST be empty string '' if not clearly visible. Never invent or guess."
        )
    )
    model_number: str = Field(
        description=(
            "Model number or series code ONLY if clearly legible in the photograph. "
            "MUST be empty string '' if not clearly visible. Never invent or guess."
        )
    )
    visible_markings: list[str] = Field(
        default_factory=list,
        description="Exact stamped, engraved, printed, or nameplate text/codes visible on the part.",
    )
    technical_specifications: str = Field(
        description=(
            "Only visually observable characteristics or values explicitly printed on the label "
            "(e.g., voltage, pressure rating, seal type, port thread, mounting style). "
            "Do not invent dimensions or ratings not visible in the image."
        )
    )
    confidence: Literal["high", "medium", "low"] = Field(
        description=(
            "high: part type and key markings (model/brand) are clearly legible; "
            "medium: part type is clear but markings are partial/missing; "
            "low: blurry, obscured, ambiguous, or uncertain image."
        )
    )
    uncertainty_notes: str = Field(
        description="Brief note on any illegible markings, missing angles, or caveats for manual review."
    )


def detect_image_mime_type(file_bytes: bytes) -> str | None:
    """Validate actual image file signatures (magic bytes) to avoid spoofed extensions."""
    if len(file_bytes) >= 3 and file_bytes[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if len(file_bytes) >= 8 and file_bytes[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    if len(file_bytes) >= 12 and file_bytes[:4] == b"RIFF" and file_bytes[8:12] == b"WEBP":
        return "image/webp"
    return None


def _build_identification_prompt() -> str:
    categories_text = "\n".join(
        f"- {code}: {name} ({desc})" for name, code, desc in INITIAL_PART_CATEGORIES
    )
    return (
        "You are an industrial B2B spare-parts inspection assistant for FindMyPart.\n"
        "Analyze the attached photograph of a spare part and return ONLY structured JSON matching the schema.\n\n"
        "STRICT RULES:\n"
        "1. Do NOT invent, assume, or fabricate manufacturer names, model numbers, part numbers, or numeric specifications.\n"
        "2. Populate `manufacturer` and `model_number` ONLY if clearly readable on the part body, seal, engraving, or nameplate. Otherwise return empty string \"\".\n"
        "3. List every legible stamped/printed marking verbatim in `visible_markings`.\n"
        "4. In `technical_specifications`, report only visually observable details or values explicitly printed on the part/label.\n"
        "5. Set `confidence` to 'high' only when both the component type and identifying markings are clearly legible; 'medium' if the component type is clear but markings are partial/missing; 'low' if blurry, dark, or ambiguous.\n\n"
        "Valid FindMyPart categories:\n"
        f"{categories_text}"
    )


def identify_spare_part_with_gemini(
    image_bytes: bytes,
    mime_type: str,
    api_key: str,
    model_name: str = "gemini-3.8-flash",
) -> dict:
    """Send spare-part photograph to Google Gemini via google-genai SDK and parse structured JSON."""
    from google import genai
    from google.genai import types

    client = genai.Client(api_key=api_key)
    prompt = _build_identification_prompt()

    response = client.models.generate_content(
        model=model_name,
        contents=[
            types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
            prompt,
        ],
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=SparePartIdentificationSchema,
            temperature=0.1,
        ),
    )

    raw_text = (getattr(response, "text", None) or "").strip()
    if not raw_text:
        raise ValueError("Gemini returned an empty response.")

    parsed_json = json.loads(raw_text)
    validated = SparePartIdentificationSchema.model_validate(parsed_json)
    result = validated.model_dump()

    # Normalize category name to match our canonical table
    cat_code = result["category_code"]
    if cat_code in CATEGORY_NAME_BY_CODE:
        result["category"] = CATEGORY_NAME_BY_CODE[cat_code]
    return result


def _tokenize(text: str) -> list[str]:
    stop_words = {"the", "and", "for", "with", "part", "industrial", "type", "new", "demo"}
    tokens = [t for t in re.split(r"[^a-z0-9]+", (text or "").lower()) if len(t) >= 3]
    return [t for t in tokens if t not in stop_words]


def match_identified_part_to_db(identification: dict) -> dict:
    """
    Search SQLite Part table for matches without auto-assigning a Part ID to uncertain matches.

    Returns dict with:
    - match_status: 'exact_match' | 'possible_match' | 'no_match'
    - matched_part_code: str | None (populated ONLY for reliable exact_match)
    - matched_part: dict | None (populated ONLY for reliable exact_match)
    - candidates: list[dict] (candidate records for manual review when uncertain)
    - message: str
    """
    part_name = (identification.get("part_name") or "").strip()
    category_code = (identification.get("category_code") or "").strip().upper()
    manufacturer = (identification.get("manufacturer") or "").strip()
    model_number = (identification.get("model_number") or "").strip()
    visible_markings = [str(m).strip() for m in (identification.get("visible_markings") or []) if str(m).strip()]
    confidence = (identification.get("confidence") or "low").strip().lower()

    norm_model = model_number.upper()
    norm_mfg = manufacturer.lower()

    # 1. Reliable EXACT match check (never auto-assign on low confidence)
    if confidence in ("high", "medium") and len(norm_model) >= 3:
        exact_query = Part.query.filter(
            Part.identification_status != "rejected",
            or_(
                func.upper(Part.model_number) == norm_model,
                Part.normalized_mpn == norm_model,
            ),
        )
        exact_rows = exact_query.order_by(Part.id.asc()).all()

        for row in exact_rows:
            row_mfg = (row.manufacturer or "").strip().lower()
            # Reliable match requires manufacturer agreement if both sides specify a manufacturer
            if norm_mfg and row_mfg and norm_mfg != row_mfg:
                continue
            # Require high confidence for auto-assignment when manufacturer isn't recorded on both sides
            if (not norm_mfg or not row_mfg) and confidence != "high":
                continue
            return {
                "match_status": "exact_match",
                "matched_part_code": row.part_code,
                "matched_part": row.to_dict(),
                "candidates": [],
                "message": f"Reliable catalogue match found: {row.part_code}.",
            }

    # 2. Candidate search (NEVER auto-assigns matched_part_code)
    candidates: list[dict] = []
    seen_codes: set[str] = set()

    def _add_candidate(part: Part, reason: str) -> None:
        if part.part_code in seen_codes:
            return
        seen_codes.add(part.part_code)
        entry = part.to_dict()
        entry["match_reason"] = reason
        candidates.append(entry)

    # Check exact or partial model number / visible markings
    search_codes = []
    if len(norm_model) >= 3:
        search_codes.append(norm_model)
    for mark in visible_markings:
        clean_mark = mark.strip().upper()
        if len(clean_mark) >= 4 and clean_mark not in search_codes:
            search_codes.append(clean_mark)

    for code_term in search_codes[:5]:
        rows = (
            Part.query.filter(
                Part.identification_status != "rejected",
                or_(
                    Part.model_number.ilike(f"%{code_term}%"),
                    Part.manufacturer_part_number.ilike(f"%{code_term}%"),
                    Part.part_name.ilike(f"%{code_term}%"),
                ),
            )
            .order_by(Part.id.asc())
            .limit(5)
            .all()
        )
        for row in rows:
            _add_candidate(row, f"Shares marking/model '{code_term}'")

    # Check same category + part_name token overlap
    if category_code:
        cat = PartCategory.query.filter_by(category_code=category_code).first()
        if cat:
            name_tokens = _tokenize(part_name)
            cat_parts = (
                Part.query.filter(
                    Part.category_id == cat.id,
                    Part.identification_status != "rejected",
                )
                .order_by(Part.id.asc())
                .all()
            )
            for row in cat_parts:
                row_tokens = set(_tokenize(row.part_name))
                overlap = [t for t in name_tokens if t in row_tokens]
                if overlap:
                    _add_candidate(row, f"Similar {cat.category_name} entry ({', '.join(overlap[:2])})")

    if candidates:
        return {
            "match_status": "possible_match",
            "matched_part_code": None,
            "matched_part": None,
            "candidates": candidates[:5],
            "message": (
                "No exact match could be safely auto-assigned. Please review possible "
                "catalogue matches below, or confirm details to propose a new Part ID."
            ),
        }

    return {
        "match_status": "no_match",
        "matched_part_code": None,
        "matched_part": None,
        "candidates": [],
        "message": (
            "No matching spare part found in the SQLite catalogue. Please confirm or "
            "correct the extracted details and submit a new spare-part proposal."
        ),
    }
