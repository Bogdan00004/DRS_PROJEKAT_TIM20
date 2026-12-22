from flask import current_app

from app.extensions import redis_client


def osvezi_kes_staza(stare_koordinate=None):
    # Poziva se posle commit-a. Dok zajednicki servisi ne postoje, brisemo iste kljuceve.
    try:
        try:
            from app.services.cache_service import invalidate_trail_caches
        except ModuleNotFoundError as err:
            if err.name != "app.services.cache_service":
                raise
            redis_client.delete("cache:popular_trails", "cache:top_authors")
        else:
            invalidate_trail_caches()
    except Exception:
        current_app.logger.exception("Keš top lista nije obrisan")

    if stare_koordinate is None:
        return
    try:
        try:
            from app.services.weather_service import invalidate_weather
        except ModuleNotFoundError as err:
            if err.name != "app.services.weather_service":
                raise
            lat, lon = stare_koordinate
            kljuc = f"{round(lat, 2):.2f}:{round(lon, 2):.2f}"
            redis_client.delete(f"weather:{kljuc}", f"weather_backup:{kljuc}")
        else:
            invalidate_weather(*stare_koordinate)
    except Exception:
        current_app.logger.exception("Keš prognoze nije obrisan za %s", stare_koordinate)
