from flask import Blueprint
from sqlalchemy import text

from app.extensions import db, redis_client

health_bp = Blueprint("health", __name__)


@health_bp.get("/health")
def health():
    stanje = {}
    try:
        db.session.execute(text("SELECT 1"))
        stanje["db"] = "ok"
    except Exception as e:  # noqa: BLE001
        db.session.rollback()
        stanje["db"] = str(e).splitlines()[0]
    try:
        redis_client.ping()
        stanje["redis"] = "ok"
    except Exception as e:  # noqa: BLE001
        stanje["redis"] = str(e)

    if all(v == "ok" for v in stanje.values()):
        return {"status": "ok"}
    return {"error": "Servis nije dostupan", "details": stanje}, 503
