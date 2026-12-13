"""login_required i current_user (Issue #7); role_required(*uloge) dolazi u Issue #8 (Aleksandar).
Korisnik se uvek cita iz baze, ne iz tokena.

Ugovor za ostale:
    from app.utils.decorators import current_user, login_required

    @login_required
    def moje_staze():
        user = current_user()
"""
from functools import wraps

from flask import g
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from app.extensions import db
from app.models.user import User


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


def current_user():
    return g.current_user
