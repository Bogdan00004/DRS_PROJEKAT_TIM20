"""Fabrika aplikacije.

create_app()                -> API + Socket.IO server (wsgi.py)
create_app(za_worker=True)  -> samo app context, bez socket servera (RQ worker, storm_checker)
"""
import os

from dotenv import load_dotenv

# .env je u korenu repozitorijuma; u Docker-u ga nema pa promenljive dolaze iz okruzenja.
load_dotenv(os.path.join(os.path.dirname(__file__), "..", "..", ".env"))

from flask import Flask  # noqa: E402
from marshmallow import ValidationError  # noqa: E402
from werkzeug.exceptions import HTTPException  # noqa: E402

from app.config import DEV_JWT_SECRET, Config  # noqa: E402
from app.extensions import cors, db, jwt, migrate, socketio  # noqa: E402
from app.utils.tokeni import je_opozvan  # noqa: E402


PORUKE_GRESAKA = {
    400: "Neispravan zahtev",
    401: "Potrebna je prijava",
    403: "Nemate pravo pristupa",
    404: "Resurs nije pronađen",
    405: "Metod nije dozvoljen",
    409: "Konflikt sa postojećim podacima",
    413: "Fajl je prevelik (najviše 2 MB)",
}


def greska(poruka, status, details=None):
    """Jedinstven format greske za ceo API: {"error": "...", "details": {...}}."""
    return {"error": poruka, "details": details or {}}, status


def create_app(za_worker=False, config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    if app.config["JWT_SECRET_KEY"] == DEV_JWT_SECRET:
        app.logger.warning("JWT_SECRET_KEY nije postavljen u .env, koristi se razvojni kljuc")

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    cors.init_app(app, origins=[app.config["CLIENT_URL"]], supports_credentials=True)

    if not za_worker:
        socketio.init_app(
            app,
            cors_allowed_origins=app.config["CLIENT_URL"],
            message_queue=app.config["REDIS_URL"],
        )
        from app.sockets import events  # noqa: F401  (registruje socket handlere)

    from app import models  # noqa: F401  (da Flask-Migrate vidi modele)

    _registruj_blueprintove(app)
    _registruj_greske(app)
    _registruj_jwt()

    return app


def _registruj_blueprintove(app):
    from app.routes.admin import admin_bp
    from app.routes.auth import auth_bp
    from app.routes.health import health_bp
    from app.routes.uploads import uploads_bp
    from app.routes.users import users_bp
    from app.routes.trails import trails_bp
    from app.routes.authors import authors_bp

    # Svaki clan tima dodaje svoj blueprint u ovu listu.
    blueprints = [
        (health_bp, "/api"),
        (auth_bp, "/api/auth"),
        (users_bp, "/api/users"),
        (admin_bp, "/api/admin"),
        (uploads_bp, "/uploads"),
        (trails_bp, "/api/trails"),
        (authors_bp, "/api/authors"),
    ]
    for bp, prefix in blueprints:
        app.register_blueprint(bp, url_prefix=prefix)


def _registruj_greske(app):
    @app.errorhandler(ValidationError)
    def validation_error(err):
        return greska("Neispravni podaci", 400, err.messages)

    @app.errorhandler(HTTPException)
    def http_error(err):
        # abort(403, "poruka") zadrzava svoju poruku; podrazumevani engleski tekst
        # iz Werkzeug-a (npr. neispravan JSON u telu, nepostojeca ruta) menja se srpskim
        if err.description and err.description != type(err).description:
            poruka = err.description
        else:
            poruka = PORUKE_GRESAKA.get(err.code, err.name)
        return greska(poruka, err.code)

    @app.errorhandler(Exception)
    def server_error(err):
        app.logger.exception(err)
        db.session.rollback()
        return greska("Greška na serveru", 500)


def _registruj_jwt():
    # Odjava (Issue #6) i promena lozinke: opozvan token u Redis-u vise ne vazi.
    # Poziva se za svaku zasticenu rutu; ako Redis ne radi, zahtev pada (500), token ne prolazi.
    @jwt.token_in_blocklist_loader
    def na_crnoj_listi(_header, payload):
        return je_opozvan(payload)

    @jwt.unauthorized_loader
    def bez_tokena(reason):
        return greska("Potrebna je prijava", 401, {"token": reason})

    @jwt.expired_token_loader
    def istekao(_header, _payload):
        return greska("Token je istekao", 401)

    @jwt.invalid_token_loader
    def neispravan(reason):
        return greska("Neispravan token", 401, {"token": reason})

    @jwt.revoked_token_loader
    def opozvan(_header, _payload):
        return greska("Token je opozvan", 401)
