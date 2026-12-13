"""Registracija, prijava, odjava (Aleksandar, Issues #4-#6)."""
import math

from flask import Blueprint, request
from flask_jwt_extended import create_access_token, get_jwt, jwt_required
from sqlalchemy.exc import IntegrityError
from werkzeug.security import check_password_hash, generate_password_hash

from app.extensions import db, redis_client
from app.models.user import User
from app.schemas.user import LoginSchema, RegisterSchema, UserSchema
from app.utils.tokeni import opozovi

auth_bp = Blueprint("auth", __name__)

EMAIL_ZAUZET = "Email je već registrovan"
POGRESNA_PRIJAVA = "Pogrešan email ili lozinka"

# Blokada prijave (specifikacija: 3 neuspesna pokusaja -> 15 min)
MAKS_POKUSAJA = 3
BLOKADA_SEK = 15 * 60
PROZOR_SEK = 15 * 60  # brojac pokusaja zivi 15 min od prvog promasaja

_lazni_hes = None


def _kljuc_pokusaja(email):
    return f"login_fail:{email}"


def _kljuc_blokade(email):
    return f"login_block:{email}"


def _blokirano(sekundi):
    minuta = max(1, math.ceil(sekundi / 60))
    telo = {
        "error": f"Tri neuspešna pokušaja. Prijava je blokirana još {minuta} min.",
        "details": {"retry_after": sekundi},
    }
    return telo, 429, {"Retry-After": str(sekundi)}


def _proveri_lozinku(user, lozinka):
    """Za nepostojeci imejl se ipak racuna hes, da vreme odgovora ne otkrije da li nalog postoji."""
    global _lazni_hes
    if user is None:
        if _lazni_hes is None:
            _lazni_hes = generate_password_hash("lazna-lozinka-1")
        check_password_hash(_lazni_hes, lozinka)
        return False
    return check_password_hash(user.password_hash, lozinka)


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


@auth_bp.post("/login")
def login():
    podaci = LoginSchema().load(request.get_json(silent=True) or {})
    email = podaci["email"]  # seme vec radi strip().lower()

    # 1. blokada: lozinka se uopste ne proverava (TTL -2 = kljuc ne postoji)
    preostalo = redis_client.ttl(_kljuc_blokade(email))
    if preostalo != -2:
        return _blokirano(preostalo if preostalo > 0 else BLOKADA_SEK)

    user = db.session.scalar(db.select(User).where(User.email == email))

    # 2. pogresan imejl ili lozinka: brojac po imejlu, isti odgovor u oba slucaja
    if not _proveri_lozinku(user, podaci["password"]):
        pipe = redis_client.pipeline()
        pipe.incr(_kljuc_pokusaja(email))
        pipe.expire(_kljuc_pokusaja(email), PROZOR_SEK, nx=True)  # TTL samo pri prvom promasaju
        promasaja = pipe.execute()[0]
        if promasaja >= MAKS_POKUSAJA:
            pipe = redis_client.pipeline()
            pipe.setex(_kljuc_blokade(email), BLOKADA_SEK, 1)
            pipe.delete(_kljuc_pokusaja(email))
            pipe.execute()
            return _blokirano(BLOKADA_SEK)
        return {"error": POGRESNA_PRIJAVA, "details": {}}, 401

    # 3. uspeh: brojac krece iz pocetka
    redis_client.delete(_kljuc_pokusaja(email))
    token = create_access_token(identity=str(user.id), additional_claims={"role": user.uloga})
    return {"token": token, "user": UserSchema().dump(user)}


@auth_bp.post("/logout")
@jwt_required()
def logout():
    opozovi(get_jwt())
    return {"message": "Uspešno ste se odjavili."}, 200
