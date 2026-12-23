from app.extensions import db
from app.models.trail import Favorite, Rating
from app.schemas.trail import TrailSchema, TrailSummarySchema


def prikazi_staze(staze, detalji=False, user_id=None):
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
