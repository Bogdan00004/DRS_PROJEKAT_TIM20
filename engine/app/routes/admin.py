"""Admin: korisnici i zahtevi za autora (Aleksandar, Issues #11-#12)."""
from flask import Blueprint, current_app, request

from app.extensions import db, socketio
from app.models.role_request import STATUSI, RoleRequest
from app.models.user import ULOGE, User, sada
from app.models.trail import Comment, Trail
from app.schemas.role_request import RejectSchema, RoleRequestSchema
from app.schemas.user import UserSchema
from app.services.emails import (
    NASLOV_ODBIJEN,
    NASLOV_ODOBREN,
    posalji_imejl,
    telo_odbijen,
    telo_odobren,
)
from app.sockets.events import soba_korisnika
from app.utils.decorators import current_user, role_required
from app.utils.upload import delete_image
from app.services.trail_cache import osvezi_kes_staza

admin_bp = Blueprint("admin", __name__)

MAKS_PO_STRANI = 100
POLJA_LISTE = ("id", "ime", "prezime", "email", "uloga", "created_at", "slika_url")


def _greska(poruka, status, details=None):
    return {"error": poruka, "details": details or {}}, status


@admin_bp.get("/users")
@role_required("ADMIN")
def list_users():
    # ?page=1&per_page=20&uloga=AUTOR&q=marko; neispravan broj strane -> podrazumevano
    page = max(request.args.get("page", 1, type=int), 1)
    per_page = min(max(request.args.get("per_page", 20, type=int), 1), MAKS_PO_STRANI)
    uloga = request.args.get("uloga", "").strip().upper()
    q = request.args.get("q", "").strip()[:100]

    if uloga and uloga not in ULOGE:
        return _greska("Neispravni podaci", 400, {"uloga": [f"Dozvoljeno: {', '.join(ULOGE)}."]})

    upit = db.select(User)
    if uloga:
        upit = upit.where(User.uloga == uloga)
    if q:
        # autoescape: % i _ u pretrazi se traze doslovno
        upit = upit.where(
            db.or_(
                User.ime.icontains(q, autoescape=True),
                User.prezime.icontains(q, autoescape=True),
                User.email.icontains(q, autoescape=True),
            )
        )
    upit = upit.order_by(User.created_at.desc(), User.id.desc())

    strana = db.paginate(upit, page=page, per_page=per_page, error_out=False)
    return {
        "items": UserSchema(only=POLJA_LISTE, many=True).dump(strana.items),
        "total": strana.total,
        "page": strana.page,
        "pages": strana.pages,
    }


@admin_bp.delete("/users/<int:user_id>")
@role_required("ADMIN")
def delete_user(user_id):
    user = db.session.get(User, user_id)
    if user is None:
        return _greska("Korisnik ne postoji", 404)
    if user.id == current_user().id:
        return _greska("Ne možete obrisati svoj nalog", 400)
    if user.uloga == "ADMIN":
        # sistem ne sme da ostane bez admina (O30)
        return _greska("Ne možete obrisati drugog administratora", 403)

    slika = user.slika_url
    staze = db.select(Trail.id).where(Trail.author_id == user.id)
    slike = [slika, *db.session.scalars(db.select(Trail.slika_url).where(Trail.author_id == user.id)),
             *db.session.scalars(db.select(Comment.slika_url).where(
                 db.or_(Comment.user_id == user.id, Comment.trail_id.in_(staze)),
             ))]
    # sve tabele sa FK ka users imaju ondelete="CASCADE" (O18): baza brise i
    # zahteve, staze, ocene, komentare, prelaske, pracenja i obavestenja korisnika.
    # DELETE ide direktno u bazu (ne preko ORM relacija), pa radi i ako neka relacija
    # nema passive_deletes=True
    db.session.execute(db.delete(User).where(User.id == user.id))
    db.session.commit()
    for slika in slike:
        delete_image(slika)
    osvezi_kes_staza()
    return "", 204


# --- Zahtevi za ulogu autora (Issue #12) ---


@admin_bp.get("/role-requests")
@role_required("ADMIN")
def list_role_requests():
    # ?status=NA_CEKANJU; bez statusa sve. Bez paginacije (zahteva je malo), najnoviji prvi
    status = request.args.get("status", "").strip().upper()
    if status and status not in STATUSI:
        return _greska("Neispravni podaci", 400, {"status": [f"Dozvoljeno: {', '.join(STATUSI)}."]})

    upit = db.select(RoleRequest).options(db.joinedload(RoleRequest.user))
    if status:
        upit = upit.where(RoleRequest.status == status)
    upit = upit.order_by(RoleRequest.created_at.desc(), RoleRequest.id.desc())
    return RoleRequestSchema(many=True).dump(db.session.scalars(upit).all())


def _zahtev_na_cekanju(rid):
    """Zahtev zakljucan do commit-a (FOR UPDATE): dva admina ne mogu istovremeno da ga rese."""
    zahtev = db.session.scalar(
        db.select(RoleRequest).where(RoleRequest.id == rid).with_for_update()
    )
    if zahtev is None:
        return None, _greska("Zahtev ne postoji", 404)
    if zahtev.status != "NA_CEKANJU":
        db.session.rollback()
        return None, _greska("Zahtev je već rešen", 409)
    return zahtev, None


def _obavesti(zahtev, naslov, telo):
    """Posle commit-a: imejl (preko reda) i dogadjaj u sobu korisnika. Greske ne obaraju odgovor."""
    posalji_imejl(zahtev.user.email, naslov, telo)
    try:
        socketio.emit(
            "role_request_decided",
            {"id": zahtev.id, "status": zahtev.status, "razlog": zahtev.razlog},
            to=soba_korisnika(zahtev.user_id),
        )
    except Exception:
        current_app.logger.exception("role_request_decided nije poslat korisniku %s", zahtev.user_id)


@admin_bp.post("/role-requests/<int:rid>/approve")
@role_required("ADMIN")
def approve_role_request(rid):
    zahtev, greska = _zahtev_na_cekanju(rid)
    if greska:
        return greska
    zahtev.status, zahtev.decided_at = "ODOBREN", sada()
    if zahtev.user.uloga == "PLANINAR":  # admin ostaje admin
        zahtev.user.uloga = "AUTOR"
    db.session.commit()
    _obavesti(zahtev, NASLOV_ODOBREN, telo_odobren(zahtev.user.ime))
    return RoleRequestSchema().dump(zahtev)


@admin_bp.post("/role-requests/<int:rid>/reject")
@role_required("ADMIN")
def reject_role_request(rid):
    # validacija pre zakljucavanja; neispravan JSON ide u validaciju kao prazno telo
    podaci = RejectSchema().load(request.get_json(silent=True) or {})
    zahtev, greska = _zahtev_na_cekanju(rid)
    if greska:
        return greska
    zahtev.status, zahtev.razlog, zahtev.decided_at = "ODBIJEN", podaci["razlog"], sada()
    db.session.commit()
    _obavesti(zahtev, NASLOV_ODBIJEN, telo_odbijen(zahtev.user.ime, zahtev.razlog))
    return RoleRequestSchema().dump(zahtev)
