from flask import Blueprint, abort, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from app.extensions import db
from app.models.trail import Comment, Favorite, Rating, TEZINE, TIPOVI_STAZA, Trail, TrailStep
from app.schemas.trail import TrailFilterSchema, TrailInputSchema, TrailSchema, TrailSummarySchema
from app.services.trail_cache import osvezi_kes_staza
from app.utils.decorators import current_user, role_required
from app.utils.upload import delete_image, save_image

trails_bp = Blueprint("trails", __name__)


def _staza(trail_id):
    staza = db.session.get(Trail, trail_id)
    if staza is None:
        abort(404, "Staza ne postoji")
    return staza


def _moja_staza(trail_id):
    staza = _staza(trail_id)
    if staza.author_id != current_user().id:
        abort(403, "Samo autor staze može da je menja ili briše")
    return staza


def _prikaz(staze, detalji=False, user_id=None):
    sema = TrailSchema if detalji else TrailSummarySchema
    items = sema(many=True).dump(staze)
    if not items:
        return items
    ids = [s.id for s in staze]
    # Odvojeni zbirni upiti: spajanje ocena i omiljenih bi umnozilo redove.
    ocene = {
        tid: (float(prosek), moja)
        for tid, prosek, moja in db.session.execute(
            db.select(
                Rating.trail_id, db.func.avg(Rating.ocena),
                db.func.max(db.case((Rating.user_id == user_id, Rating.ocena), else_=None)),
            ).where(Rating.trail_id.in_(ids)).group_by(Rating.trail_id)
        )
    }
    omiljene = {
        tid: (broj, bool(moja))
        for tid, broj, moja in db.session.execute(
            db.select(
                Favorite.trail_id, db.func.count(),
                db.func.max(db.case((Favorite.user_id == user_id, 1), else_=0)),
            ).where(Favorite.trail_id.in_(ids)).group_by(Favorite.trail_id)
        )
    }
    for item in items:
        prosek, moja_ocena = ocene.get(item["id"], (None, None))
        broj, omiljena = omiljene.get(item["id"], (0, False))
        item.update(prosecna_ocena=prosek, broj_omiljenih=broj)
        if detalji:
            item.update(moja_ocena=moja_ocena, omiljena=omiljena)
    return items


def _upisi(staza, podaci):
    koraci = podaci.pop("koraci")
    for polje, vrednost in podaci.items():
        setattr(staza, polje, vrednost)
    if staza.id is not None:
        # Prvo brisanje starih deonica, da unique redni_broj ne smeta novim.
        staza.koraci.clear()
        db.session.flush()
    staza.koraci = [
        TrailStep(redni_broj=i, opis=k["opis"]) for i, k in enumerate(koraci, start=1)
    ]


@trails_bp.get("/options")
def options():
    return {"tipovi": list(TIPOVI_STAZA), "tezine": list(TEZINE)}


@trails_bp.get("")
def list_trails():
    filteri = TrailFilterSchema().load(request.args.to_dict())
    upit = db.select(Trail).options(db.joinedload(Trail.author))
    if filteri["masiv"]:
        upit = upit.where(db.func.lower(Trail.masiv) == filteri["masiv"].lower())
    if filteri["tezina"]:
        upit = upit.where(Trail.tezina == filteri["tezina"])
    if filteri["q"]:
        upit = upit.where(Trail.naziv.icontains(filteri["q"], autoescape=True))
    strana = db.paginate(
        upit.order_by(Trail.created_at.desc(), Trail.id.desc()),
        page=filteri["page"], per_page=filteri["per_page"], error_out=False,
    )
    return {
        "items": _prikaz(strana.items), "total": strana.total,
        "page": strana.page, "pages": strana.pages,
    }


@trails_bp.get("/<int:trail_id>")
@jwt_required(optional=True)
def get_trail(trail_id):
    staza = _staza(trail_id)
    identity = get_jwt_identity()
    user_id = int(identity) if identity is not None else None
    return _prikaz([staza], detalji=True, user_id=user_id)[0]


@trails_bp.post("")
@role_required("AUTOR")
def create_trail():
    podaci = TrailInputSchema().load(request.get_json(silent=True))
    staza = Trail(author_id=current_user().id)
    _upisi(staza, podaci)
    db.session.add(staza)
    db.session.commit()
    osvezi_kes_staza()
    return _prikaz([staza], detalji=True, user_id=current_user().id)[0], 201


@trails_bp.put("/<int:trail_id>")
@role_required("AUTOR")
def update_trail(trail_id):
    staza = _moja_staza(trail_id)
    podaci = TrailInputSchema().load(request.get_json(silent=True))
    stare = (staza.vrh_lat, staza.vrh_lon)
    _upisi(staza, podaci)
    db.session.commit()
    koordinate_promenjene = stare != (staza.vrh_lat, staza.vrh_lon)
    osvezi_kes_staza(stare if koordinate_promenjene else None)
    return _prikaz([staza], detalji=True, user_id=current_user().id)[0]


@trails_bp.delete("/<int:trail_id>")
@role_required("AUTOR")
def delete_trail(trail_id):
    staza = _moja_staza(trail_id)
    slike = [staza.slika_url, *db.session.scalars(
        db.select(Comment.slika_url).where(Comment.trail_id == staza.id)
    )]
    db.session.delete(staza)
    db.session.commit()
    for slika in slike:
        delete_image(slika)
    osvezi_kes_staza()
    return "", 204


@trails_bp.post("/<int:trail_id>/image")
@role_required("AUTOR")
def upload_trail_image(trail_id):
    staza = _moja_staza(trail_id)
    nova = save_image(request.files.get("slika"), "trails")
    stara = staza.slika_url
    staza.slika_url = nova
    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        delete_image(nova)
        raise
    delete_image(stara)
    osvezi_kes_staza()
    return _prikaz([staza], detalji=True, user_id=current_user().id)[0]
