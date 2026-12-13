"""Admin: korisnici i zahtevi za autora (Aleksandar, Issues #11-#12)."""
from flask import Blueprint, request

from app.extensions import db
from app.models.user import ULOGE, User
from app.schemas.user import UserSchema
from app.utils.decorators import current_user, role_required
from app.utils.upload import delete_image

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
    # sve tabele sa FK ka users imaju ondelete="CASCADE" (O18): baza brise i
    # zahteve, staze, ocene, komentare, prelaske, pracenja i obavestenja korisnika.
    # DELETE ide direktno u bazu (ne preko ORM relacija), pa radi i ako neka relacija
    # nema passive_deletes=True
    db.session.execute(db.delete(User).where(User.id == user.id))
    db.session.commit()
    delete_image(slika)
    # TODO (Mladen): kad postoji invalidate_trail_caches(), pozvati je ovde (top liste)
    return "", 204
