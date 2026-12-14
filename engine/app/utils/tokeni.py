"""Opozivanje JWT tokena u Redis-u. Koristi ga i provera tokena pri socket connect-u.

- odjava: jti tokena ide na crnu listu (jwt_blacklist:<jti>)
- promena lozinke: pamti se trenutak promene (jwt_lozinka:<user_id>), pa ne vazi nijedan
  token tog korisnika izdat pre toga (ni ukraden, ni onaj u drugom pregledacu)
Kljucevi zive koliko i token, jer posle isteka token ionako ne vazi.
"""
import time

from flask import current_app

from app.extensions import redis_client


def _kljuc(jti):
    return f"jwt_blacklist:{jti}"


def _kljuc_lozinke(user_id):
    return f"jwt_lozinka:{user_id}"


def opozovi(claims):
    """Stavlja token na crnu listu (odjava)."""
    preostalo = max(int(claims["exp"] - time.time()), 1)
    redis_client.setex(_kljuc(claims["jti"]), preostalo, 1)


def opozovi_sve_tokene(user_id):
    """Posle promene lozinke: svi tokeni korisnika izdati pre ove sekunde vise ne vaze.
    Novi token napravljen odmah posle ima isti ili kasniji iat, pa vazi."""
    trajanje = int(current_app.config["JWT_ACCESS_TOKEN_EXPIRES"].total_seconds())
    redis_client.setex(_kljuc_lozinke(user_id), max(trajanje, 1), int(time.time()))


def je_opozvan(claims):
    """claims: dekodiran token (jti, sub, iat)."""
    pipe = redis_client.pipeline()
    pipe.exists(_kljuc(claims["jti"]))
    pipe.get(_kljuc_lozinke(claims["sub"]))
    na_listi, promenjena = pipe.execute()
    if na_listi:
        return True
    return promenjena is not None and int(claims.get("iat", 0)) < int(promenjena)
