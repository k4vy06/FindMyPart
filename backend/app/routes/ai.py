"""AI spare-part image identification endpoints under /api/ai."""

from pathlib import Path

from flask import Blueprint, current_app, jsonify, request

from app.services.ai_identification_service import (
    ALLOWED_EXTENSIONS,
    ALLOWED_MIME_TYPES,
    detect_image_mime_type,
    identify_spare_part_with_gemini,
    match_identified_part_to_db,
)

ai_bp = Blueprint("ai", __name__, url_prefix="/api/ai")


def _error(message: str, status_code: int = 400):
    return jsonify({"status": "error", "message": message}), status_code


@ai_bp.route("/identify", methods=["POST"])
def identify_part():
    """Accept an uploaded spare-part image, identify via Gemini, and match against SQLite."""
    if "image" not in request.files:
        return _error("No image file provided. Upload using form field 'image'.", 400)

    file = request.files["image"]
    if not file or not file.filename:
        return _error("Selected image file is empty.", 400)

    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        return _error(
            "Unsupported image format. Please upload a JPG, PNG, or WEBP photograph.",
            400,
        )

    declared_mime = (file.mimetype or "").lower()
    if declared_mime and declared_mime not in ALLOWED_MIME_TYPES:
        return _error(
            "Invalid image MIME type. Allowed types: image/jpeg, image/png, image/webp.",
            400,
        )

    image_bytes = file.read()
    if not image_bytes:
        return _error("Uploaded image file contains no data.", 400)

    max_mb = current_app.config.get("MAX_IMAGE_UPLOAD_MB", 10)
    if len(image_bytes) > max_mb * 1024 * 1024:
        return _error(f"Image file is too large. Maximum allowed size is {max_mb} MB.", 413)

    detected_mime = detect_image_mime_type(image_bytes)
    if not detected_mime:
        return _error(
            "Uploaded file does not appear to be a valid JPG, PNG, or WEBP image.",
            400,
        )

    api_key = current_app.config.get("GEMINI_API_KEY")
    if not api_key:
        return _error(
            "Gemini API key is not configured on the backend. "
            "Set GEMINI_API_KEY in backend/.env and restart the Flask server.",
            503,
        )

    model_name = current_app.config.get("GEMINI_MODEL", "gemini-3.8-flash")

    try:
        identification = identify_spare_part_with_gemini(
            image_bytes=image_bytes,
            mime_type=detected_mime,
            api_key=api_key,
            model_name=model_name,
        )
    except ValueError as exc:
        return _error(f"AI response could not be parsed cleanly: {exc}", 502)
    except Exception as exc:
        return _error(f"Gemini AI identification request failed: {exc}", 502)

    match_result = match_identified_part_to_db(identification)

    return (
        jsonify(
            {
                "status": "success",
                "model": model_name,
                "identification": identification,
                "match": match_result,
            }
        ),
        200,
    )
