"""Socket.IO handleri: povezivanje sa JWT tokenom i sobe (Issue #9, Aleksandar).

Ugovor za tim:
- klijent se povezuje sa io(API_URL, {auth: {token}}); bez tokena, sa losim, isteklim ili
  odjavljenim tokenom veza se odbija (na klijentu connect_error, err.message je poruka ispod)
- svaki prijavljen korisnik je u sobi soba_korisnika(id) = "user_{id}", admin i u SOBA_ADMINA
- slanje iz rute ili servisa: socketio.emit("dogadjaj", podaci, to=soba_korisnika(user.id))
- uloga se cita iz baze pri povezivanju (kao role_required), ne iz tokena
"""
from flask import current_app, request
from flask_jwt_extended import decode_token
from flask_socketio import ConnectionRefusedError, join_room

from app.extensions import db, socketio
from app.models.user import User
from app.utils.tokeni import je_opozvan

SOBA_ADMINA = "admins"


def soba_korisnika(user_id):
    return f"user_{user_id}"


def _proveri_token(token):
    """Vraca korisnika za ispravan access token, inace baca ConnectionRefusedError."""
    if not token or not isinstance(token, str):
        raise ConnectionRefusedError("Potrebna je prijava")
    try:
        podaci = decode_token(token)  # proverava potpis i istek, ali ne i crnu listu
    except Exception:
        raise ConnectionRefusedError("Neispravan ili istekao token")
    if podaci.get("type") != "access":
        raise ConnectionRefusedError("Neispravan ili istekao token")
    if je_opozvan(podaci["jti"]):
        raise ConnectionRefusedError("Token je opozvan")
    try:
        user = db.session.get(User, int(podaci["sub"]))
    except (TypeError, ValueError):
        raise ConnectionRefusedError("Neispravan ili istekao token")
    if user is None:
        raise ConnectionRefusedError("Korisnik ne postoji")
    return user


@socketio.on("connect")
def on_connect(auth=None):
    token = auth.get("token") if isinstance(auth, dict) else None
    try:
        user = _proveri_token(token)
    except ConnectionRefusedError:
        raise
    except Exception:
        # Redis ili baza ne rade: veza se odbija, token ne prolazi bez provere
        current_app.logger.exception("Greska pri proveri socket tokena")
        raise ConnectionRefusedError("Greška na serveru")

    join_room(soba_korisnika(user.id))
    if user.uloga == "ADMIN":
        join_room(SOBA_ADMINA)
    current_app.logger.debug("Socket %s povezan: korisnik %s", request.sid, user.id)


@socketio.on("disconnect")
def on_disconnect(reason=None):
    current_app.logger.debug("Socket %s prekinut (%s)", request.sid, reason)
