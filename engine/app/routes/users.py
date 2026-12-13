"""Profil, slika profila, zahtev za autora (Aleksandar, Issues #7, #10)."""
from flask import Blueprint, request
from sqlalchemy.exc import IntegrityError
from werkzeug.security import check_password_hash, generate_password_hash

from app.extensions import db
from app.models.user import User
from app.schemas.user import UpdateProfileSchema, UserSchema
from app.utils.decorators import current_user, login_required
from app.utils.upload import delete_image, save_image

users_bp = Blueprint("users", __name__)

EMAIL_ZAUZET = "Email je već registrovan"


def _profil(user):
    podaci = UserSchema().dump(user)
    # poslednji zahtev za ulogu autora (model RoleRequest dolazi u Issue #10)
    podaci["role_request"] = None
    return podaci


def _email_zauzet():
    return {"error": EMAIL_ZAUZET, "details": {"email": [EMAIL_ZAUZET]}}, 409


def _neispravno(details):
    return {"error": "Neispravni podaci", "details": details}, 400


@users_bp.get("/me")
@login_required
def get_me():
    return _profil(current_user())


@users_bp.put("/me")
@login_required
def update_me():
    user = current_user()
    podaci = UpdateProfileSchema().load(request.get_json(silent=True) or {})

    stara = podaci.pop("stara_lozinka", None)
    nova = podaci.pop("nova_lozinka", None)
    if stara or nova:
        if not stara:
            return _neispravno({"stara_lozinka": ["Unesite staru lozinku."]})
        if not nova:
            return _neispravno({"nova_lozinka": ["Unesite novu lozinku."]})
        if not check_password_hash(user.password_hash, stara):
            return _neispravno({"stara_lozinka": ["Stara lozinka nije tačna."]})
        user.password_hash = generate_password_hash(nova)

    if podaci["email"] != user.email and db.session.scalar(
        db.select(User.id).where(User.email == podaci["email"])
    ):
        return _email_zauzet()

    # sema ne propusta ulogu, slika_url ni created_at
    for polje, vrednost in podaci.items():
        setattr(user, polje, vrednost)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return _email_zauzet()
    return _profil(user)


@users_bp.post("/me/avatar")
@login_required
def upload_avatar():
    user = current_user()
    nova = save_image(request.files.get("slika"), "avatars")
    stara = user.slika_url
    user.slika_url = nova
    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        delete_image(nova)
        raise
    delete_image(stara)  # da se uploads/ ne puni
    return _profil(user)
