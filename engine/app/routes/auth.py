"""Registracija, prijava, odjava (Aleksandar, Issues #4-#6)."""
from flask import Blueprint, request
from sqlalchemy.exc import IntegrityError
from werkzeug.security import generate_password_hash

from app.extensions import db
from app.models.user import User
from app.schemas.user import RegisterSchema, UserSchema

auth_bp = Blueprint("auth", __name__)

EMAIL_ZAUZET = "Email je već registrovan"


def _email_zauzet():
    return {"error": EMAIL_ZAUZET, "details": {"email": [EMAIL_ZAUZET]}}, 409


@auth_bp.post("/register")
def register():
    # silent=True: neispravan JSON ili pogresan Content-Type ide u validaciju kao prazno telo
    podaci = RegisterSchema().load(request.get_json(silent=True) or {})

    if db.session.scalar(db.select(User.id).where(User.email == podaci["email"])):
        return _email_zauzet()

    lozinka = podaci.pop("password")
    user = User(**podaci, password_hash=generate_password_hash(lozinka), uloga="PLANINAR")
    db.session.add(user)
    try:
        db.session.commit()
    except IntegrityError:
        # dva istovremena zahteva sa istim imejlom: jedinstveni indeks odbija drugi
        db.session.rollback()
        return _email_zauzet()

    return UserSchema().dump(user), 201
