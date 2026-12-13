"""Otpremljene slike: GET /uploads/<putanja>, bez prijave (Issue #7, Aleksandar)."""
from flask import Blueprint, current_app, send_from_directory

uploads_bp = Blueprint("uploads", __name__)


@uploads_bp.get("/<path:filename>")
def uploaded_file(filename):
    # send_from_directory odbija putanje van foldera (npr. ../.env) sa 404
    return send_from_directory(current_app.config["UPLOAD_FOLDER"], filename, max_age=3600)
