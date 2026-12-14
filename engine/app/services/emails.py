"""Imejlovi posle odluke admina o zahtevu za autora (Issue #12, Aleksandar).

Slanje ide preko Mladenove enqueue_email(to, subject, body) iz app.services.queue (RQ worker),
pa HTTP odgovor ne ceka SMTP. Dok taj modul ne postoji, imejl se samo ispisuje u konzolu.
"""
from flask import current_app

NASLOV_ODOBREN = "DRS planinarenje: zahtev za ulogu autora je odobren"
NASLOV_ODBIJEN = "DRS planinarenje: zahtev za ulogu autora je odbijen"


def telo_odobren(ime):
    return (
        f"Zdravo {ime},\n\n"
        "Vaš zahtev za ulogu autora je odobren. Od sada možete objavljivati planinarske staze.\n\n"
        "Tim 20"
    )


def telo_odbijen(ime, razlog):
    return (
        f"Zdravo {ime},\n\n"
        "Vaš zahtev za ulogu autora je odbijen.\n"
        f"Razlog: {razlog}\n\n"
        "Novi zahtev možete poslati sa stranice profila.\n\n"
        "Tim 20"
    )


def _u_konzolu(to, subject, body):
    current_app.logger.warning("IMEJL (privremeno, bez slanja)\nZa: %s\nNaslov: %s\n\n%s", to, subject, body)


def posalji_imejl(to, subject, body):
    """Stavlja imejl u red. Greska u redu ne obara zahtev: odluka je vec sacuvana u bazi."""
    try:
        from app.services.queue import enqueue_email  # Mladen
    except ImportError:
        _u_konzolu(to, subject, body)
        return
    try:
        enqueue_email(to, subject, body)
    except Exception:
        current_app.logger.exception("Imejl za %s nije stavljen u red", to)
