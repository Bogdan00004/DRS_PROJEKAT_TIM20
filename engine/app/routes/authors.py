from flask import Blueprint, abort, request

from app import models
from app.extensions import db
from app.models import Rating, Trail, User
from app.schemas.social import PageSchema
from app.schemas.trail import TrailAuthorSchema
from app.services.trail_queries import prikazi_staze

authors_bp = Blueprint("authors", __name__)


def najvisi_osvojeni_vrh(author_id):
    # TrailLog dodaje Bogdan. Objavljena staza sama po sebi nije osvojen vrh.
    log = getattr(models, "TrailLog", None)
    if log is None:
        return None, False
    staza = db.session.scalar(
        db.select(Trail)
        .where(Trail.id.in_(db.select(log.trail_id).where(log.user_id == author_id)))
        .order_by(Trail.najvisa_tacka_m.desc(), Trail.id.asc()).limit(1)
    )
    vrh = {"id": staza.id, "naziv": staza.naziv, "najvisa_tacka_m": staza.najvisa_tacka_m} if staza else None
    return vrh, True


@authors_bp.get("/<int:author_id>")
def get_author(author_id):
    author = db.session.get(User, author_id)
    if author is None or author.uloga != "AUTOR":
        abort(404, "Autor ne postoji")
    podaci = PageSchema().load(request.args.to_dict())
    upit = (db.select(Trail).where(Trail.author_id == author.id)
            .options(db.joinedload(Trail.author))
            .order_by(Trail.created_at.desc(), Trail.id.desc()))
    strana = db.paginate(upit, **podaci, error_out=False)
    prosek = db.session.scalar(
        db.select(db.func.avg(Rating.ocena)).join(Trail, Rating.trail_id == Trail.id)
        .where(Trail.author_id == author.id)
    )
    vrh, dostupan = najvisi_osvojeni_vrh(author.id)
    return {
        **TrailAuthorSchema().dump(author), "created_at": author.created_at.isoformat(),
        "broj_staza": strana.total, "prosecna_ocena": float(prosek) if prosek is not None else None,
        "najvisi_vrh": vrh, "dnevnik_dostupan": dostupan,
        "staze": {"items": prikazi_staze(strana.items), "total": strana.total,
                  "page": strana.page, "pages": strana.pages},
    }
