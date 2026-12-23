from flask import Blueprint, abort, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from sqlalchemy.dialects.postgresql import insert

from app.extensions import db
from app.models.trail import Comment, Favorite, Rating, TEZINE, TIPOVI_STAZA, Trail, TrailStep
from app.schemas.trail import TrailFilterSchema, TrailInputSchema
from app.schemas.social import CommentInputSchema, CommentSchema, PageSchema, RatingInputSchema
from app.services.emails import posalji_imejl
from app.services.trail_cache import osvezi_kes_staza
from app.services.trail_queries import prikazi_staze
from app.utils.decorators import current_user, login_required, role_required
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
        "items": prikazi_staze(strana.items), "total": strana.total,
        "page": strana.page, "pages": strana.pages,
    }


@trails_bp.get("/<int:trail_id>")
@jwt_required(optional=True)
def get_trail(trail_id):
    staza = _staza(trail_id)
    identity = get_jwt_identity()
    user_id = int(identity) if identity is not None else None
    return prikazi_staze([staza], detalji=True, user_id=user_id)[0]


@trails_bp.post("")
@role_required("AUTOR")
def create_trail():
    podaci = TrailInputSchema().load(request.get_json(silent=True))
    staza = Trail(author_id=current_user().id)
    _upisi(staza, podaci)
    db.session.add(staza)
    db.session.commit()
    osvezi_kes_staza()
    return prikazi_staze([staza], detalji=True, user_id=current_user().id)[0], 201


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
    return prikazi_staze([staza], detalji=True, user_id=current_user().id)[0]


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
    return prikazi_staze([staza], detalji=True, user_id=current_user().id)[0]


@trails_bp.put("/<int:trail_id>/rating")
@role_required("AUTOR", "PLANINAR")
def rate_trail(trail_id):
    staza = _staza(trail_id)
    user = current_user()
    if staza.author_id == user.id:
        abort(403, "Ne možete oceniti svoju stazu")
    podaci = RatingInputSchema().load(request.get_json(silent=True))
    upit = insert(Rating).values(user_id=user.id, trail_id=staza.id, ocena=podaci["value"])
    db.session.execute(upit.on_conflict_do_update(
        index_elements=["user_id", "trail_id"], set_={"ocena": podaci["value"]},
    ))
    db.session.commit()
    osvezi_kes_staza()
    return prikazi_staze([staza], detalji=True, user_id=user.id)[0]


@trails_bp.route("/<int:trail_id>/favorite", methods=["POST", "DELETE"])
@login_required
def favorite_trail(trail_id):
    staza = _staza(trail_id)
    user_id = current_user().id
    if request.method == "POST":
        db.session.execute(insert(Favorite).values(user_id=user_id, trail_id=staza.id)
                           .on_conflict_do_nothing(index_elements=["user_id", "trail_id"]))
    else:
        db.session.execute(db.delete(Favorite).where(
            Favorite.user_id == user_id, Favorite.trail_id == staza.id,
        ))
    db.session.commit()
    osvezi_kes_staza()
    return prikazi_staze([staza], detalji=True, user_id=user_id)[0]


@trails_bp.get("/<int:trail_id>/comments")
def list_comments(trail_id):
    _staza(trail_id)
    podaci = PageSchema().load(request.args.to_dict())
    upit = (db.select(Comment).where(Comment.trail_id == trail_id)
            .options(db.joinedload(Comment.user))
            .order_by(Comment.created_at.desc(), Comment.id.desc()))
    strana = db.paginate(upit, **podaci, error_out=False)
    return {
        "items": CommentSchema(many=True).dump(strana.items), "total": strana.total,
        "page": strana.page, "pages": strana.pages,
    }


@trails_bp.post("/<int:trail_id>/comments")
@role_required("AUTOR", "PLANINAR")
def create_comment(trail_id):
    staza = _staza(trail_id)
    user = current_user()
    podaci = CommentInputSchema().load(request.form.to_dict())
    fajl = request.files.get("slika")
    nova = save_image(fajl, "comments") if fajl and fajl.filename else None
    komentar = Comment(trail_id=staza.id, user_id=user.id, slika_url=nova, **podaci)
    db.session.add(komentar)
    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        delete_image(nova)
        raise
    posalji_imejl(
        staza.author.email, "DRS planinarenje: novi komentar na vašoj stazi",
        f"{user.ime} {user.prezime} je ostavio komentar na stazu {staza.naziv}.\n\n"
        f"{komentar.naslov}\n\n{komentar.tekst}",
    )
    return CommentSchema().dump(komentar), 201
