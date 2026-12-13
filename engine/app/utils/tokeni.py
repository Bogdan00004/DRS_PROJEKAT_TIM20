"""Crna lista JWT tokena u Redis-u (odjava). Koristi je i provera tokena pri socket connect-u."""
import time

from app.extensions import redis_client


def _kljuc(jti):
    return f"jwt_blacklist:{jti}"


def opozovi(claims):
    """Stavlja token na crnu listu; kljuc zivi koliko i token (posle isteka ionako ne vazi)."""
    preostalo = max(int(claims["exp"] - time.time()), 1)
    redis_client.setex(_kljuc(claims["jti"]), preostalo, 1)


def je_opozvan(jti):
    return bool(redis_client.exists(_kljuc(jti)))
