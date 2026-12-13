"""Konfiguracija aplikacije. Sve vrednosti dolaze iz okruzenja (.env lokalno, env_file u Docker-u)."""
import os
from datetime import timedelta

ENGINE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))


# Samo za lokalni razvoj; u .env (i u Docker-u) mora biti pravi nasumicni kljuc.
DEV_JWT_SECRET = "dev-secret-promeni-me"


def _int(name, default):
    return int(os.getenv(name, default))


def _database_url():
    # SQLAlchemy 2.1 za "postgresql://" podrazumeva psycopg 3; tim koristi psycopg2-binary.
    url = os.getenv("DATABASE_URL", "postgresql://drs:drs@localhost:5432/drs")
    if url.startswith("postgresql://"):
        url = "postgresql+psycopg2://" + url[len("postgresql://"):]
    return url


class Config:
    # Baza
    SQLALCHEMY_DATABASE_URI = _database_url()
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Redis
    REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

    # JWT
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY") or DEV_JWT_SECRET
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=_int("JWT_ACCESS_MINUTES", 60))

    # Klijent (CORS i Socket.IO dozvoljavaju samo ovaj origin)
    CLIENT_URL = os.getenv("CLIENT_URL", "http://localhost:5173")

    # Otpremanje slika
    MAX_CONTENT_LENGTH = 2 * 1024 * 1024  # 2 MB
    UPLOAD_FOLDER = os.getenv("UPLOAD_FOLDER", os.path.join(ENGINE_DIR, "uploads"))

    # Imejl (Mladen)
    MAIL_HOST = os.getenv("MAIL_HOST", "sandbox.smtp.mailtrap.io")
    MAIL_PORT = _int("MAIL_PORT", 587)
    MAIL_USER = os.getenv("MAIL_USER", "")
    MAIL_PASSWORD = os.getenv("MAIL_PASSWORD", "")
    MAIL_FROM = os.getenv("MAIL_FROM", "tim20@drs.local")

    # Prognoza i circuit breaker (Bogdan)
    WEATHER_API_URL = os.getenv("WEATHER_API_URL", "https://api.open-meteo.com/v1/forecast")
    WEATHER_TIMEOUT_SEC = _int("WEATHER_TIMEOUT_SEC", 3)
    CB_FAILURE_THRESHOLD = _int("CB_FAILURE_THRESHOLD", 5)
    CB_OPEN_SECONDS = _int("CB_OPEN_SECONDS", 60)

    # Nevreme (Bogdan)
    STORM_CHECK_MINUTES = _int("STORM_CHECK_MINUTES", 30)
    STORM_WIND_KMH = _int("STORM_WIND_KMH", 60)
    STORM_PRECIP_MM = _int("STORM_PRECIP_MM", 20)
