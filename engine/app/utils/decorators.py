"""Zastita ruta: login_required (Issue #7), role_required(*uloge) (Issue #8) i current_user().
Korisnik i uloga se uvek citaju iz baze, ne iz tokena: kad admin promeni ulogu,
vazi odmah, i sa starim tokenom.

Ugovor za ostale:
    from app.utils.decorators import current_user, login_required, role_required

    @login_required                 # bilo ko prijavljen
    def moje_staze():
        user = current_user()

    @role_required("AUTOR")          # samo AUTOR
    @role_required("AUTOR", "ADMIN") # AUTOR ili ADMIN
    def nova_staza():
        user = current_user()

Odgovori: bez tokena, los, istekao ili opozvan token -> 401; obrisan korisnik -> 401
"Korisnik ne postoji"; pogresna uloga -> 403 "Nemate pravo pristupa".
"""
from functools import wraps

from flask import g
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from app.extensions import db
from app.models.user import ULOGE, User


def _ucitaj_korisnika():
    verify_jwt_in_request()
    user = db.session.get(User, int(get_jwt_identity()))
    if user is None:
        # nalog je obrisan, a token jos vazi
        return None, ({"error": "Korisnik ne postoji", "details": {}}, 401)
    g.current_user = user
    return user, None


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        _, greska = _ucitaj_korisnika()
        return greska or fn(*args, **kwargs)

    return wrapper


def role_required(*uloge):
    # greska u kodu (npr. @role_required bez zagrada ili "autor" malim slovima) puca pri pokretanju
    if not uloge or any(u not in ULOGE for u in uloge):
        raise ValueError(f"role_required: dozvoljene uloge su {ULOGE}, dato {uloge}")

    def dekorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user, greska = _ucitaj_korisnika()
            if greska:
                return greska
            if user.uloga not in uloge:
                return {"error": "Nemate pravo pristupa", "details": {}}, 403
            return fn(*args, **kwargs)

        return wrapper

    return dekorator


def current_user():
    return g.current_user
