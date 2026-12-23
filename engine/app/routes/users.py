"""Profil, slika profila, zahtev za autora (Aleksandar, Issues #7, #10)."""
from flask import Blueprint, current_app, request
from flask_jwt_extended import create_access_token
from sqlalchemy.exc import IntegrityError
from werkzeug.security import check_password_hash, generate_password_hash

from app.extensions import db, socketio
from app.models.role_request import RoleRequest
from app.models.user import User
from app.models.trail import Favorite, Trail
from app.schemas.social import PageSchema
from app.services.trail_queries import prikazi_staze
from app.schemas.role_request import RoleRequestSchema
from app.schemas.user import UpdateProfileSchema, UserSchema
from app.sockets.events import SOBA_ADMINA
from app.utils.decorators import current_user, login_required, role_required
from app.utils.tokeni import opozovi_sve_tokene
from app.utils.upload import delete_image, save_image

users_bp = Blueprint("users", __name__)

EMAIL_ZAUZET = "Email je već registrovan"


def _poslednji_zahtev(user_id):
    return db.session.scalar(
        db.select(RoleRequest)
        .where(RoleRequest.user_id == user_id)
        .order_by(RoleRequest.created_at.desc(), RoleRequest.id.desc())
        .limit(1)
    )


def _profil(user):
    podaci = UserSchema().dump(user)
    # poslednji zahtev za ulogu autora ili null (profil prikazuje status i dugme)
    zahtev = _poslednji_zahtev(user.id)
    podaci["role_request"] = RoleRequestSchema().dump(zahtev) if zahtev else None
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
    lozinka_promenjena = bool(stara and nova)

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

    odgovor = _profil(user)
    if lozinka_promenjena:
        # stari tokeni (i ukraden, i u drugom pregledacu) prestaju da vaze; ovaj pregledac
        # dobija nov token u odgovoru i ostaje prijavljen
        opozovi_sve_tokene(user.id)
        odgovor["token"] = create_access_token(
            identity=str(user.id), additional_claims={"role": user.uloga}
        )
    return odgovor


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


NA_CEKANJU = "Već imate zahtev na čekanju"


@users_bp.post("/me/role-request")
@role_required("PLANINAR")
def send_role_request():
    user = current_user()
    # brza provera; delimicni unique indeks u bazi hvata i dva istovremena zahteva
    if db.session.scalar(
        db.select(RoleRequest.id).where(
            RoleRequest.user_id == user.id, RoleRequest.status == "NA_CEKANJU"
        )
    ):
        return {"error": NA_CEKANJU, "details": {}}, 409
    zahtev = RoleRequest(user_id=user.id, status="NA_CEKANJU")
    db.session.add(zahtev)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return {"error": NA_CEKANJU, "details": {}}, 409

    podaci = RoleRequestSchema().dump(zahtev)
    # tek posle commit-a; ako Redis ne radi, zahtev je ipak sacuvan (admin ga vidi u listi)
    try:
        socketio.emit("role_request_new", podaci, to=SOBA_ADMINA)
    except Exception:
        current_app.logger.exception("role_request_new nije poslat adminima")
    return podaci, 201


@users_bp.get("/me/role-request")
@login_required
def get_role_request():
    zahtev = _poslednji_zahtev(current_user().id)
    if zahtev is None:
        return {"error": "Nemate nijedan zahtev", "details": {}}, 404
    return RoleRequestSchema().dump(zahtev)


@users_bp.get("/me/favorites")
@login_required
def list_favorites():
    podaci = PageSchema().load(request.args.to_dict())
    upit = (db.select(Trail).join(Favorite, Favorite.trail_id == Trail.id)
            .where(Favorite.user_id == current_user().id)
            .options(db.joinedload(Trail.author))
            .order_by(Trail.created_at.desc(), Trail.id.desc()))
    strana = db.paginate(upit, **podaci, error_out=False)
    return {"items": prikazi_staze(strana.items), "total": strana.total,
            "page": strana.page, "pages": strana.pages}
