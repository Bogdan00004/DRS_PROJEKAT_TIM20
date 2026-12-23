"""Zajednicka skripta za testne podatke (spaja Mladen).

Pokretanje (iz foldera engine, posle flask db upgrade): python seed.py
Skripta je idempotentna: moze se pokrenuti vise puta bez gresaka i duplikata.

seed_users(): admin, autori i planinari + zahtevi za autora (Issue #13, Aleksandar).
"""
from datetime import date, timedelta

from werkzeug.security import generate_password_hash

from app import create_app
from app.extensions import db
from app.models import RoleRequest, User
from app.models.user import sada
from app.services.trail_cache import osvezi_kes_staza
from seed_trails import seed_social, seed_trails

# ime, prezime, email, lozinka, uloga, pol, datum rodjenja, ulica, broj
KORISNICI = [
    ("Admin", "Adminović", "admin@drs.com", "Admin123!", "ADMIN", "MUSKI",
     date(1985, 3, 12), "Bulevar oslobođenja", "46"),
    ("Ana", "Jović", "autor1@drs.com", "Autor123!", "AUTOR", "ZENSKI",
     date(1990, 7, 24), "Knez Mihailova", "18"),
    ("Stefan", "Ilić", "autor2@drs.com", "Autor123!", "AUTOR", "MUSKI",
     date(1988, 11, 5), "Obrenovićeva", "7a"),
    ("Jovana", "Petrović", "planinar1@drs.com", "Planinar123!", "PLANINAR", "ZENSKI",
     date(1998, 1, 30), "Zmaj Jovina", "3"),
    ("Luka", "Nikolić", "planinar2@drs.com", "Planinar123!", "PLANINAR", "MUSKI",
     date(2001, 5, 17), "Cara Dušana", "112"),
    ("Milica", "Stojanović", "planinar3@drs.com", "Planinar123!", "PLANINAR", "ZENSKI",
     date(1995, 9, 9), "Vojvode Mišića", "25"),
    ("Nemanja", "Đorđević", "planinar4@drs.com", "Planinar123!", "PLANINAR", "MUSKI",
     date(2004, 2, 14), "Nemanjina", "bb"),
]

# email planinara -> (status, razlog odbijanja)
ZAHTEVI = {
    "planinar3@drs.com": ("NA_CEKANJU", None),
    "planinar4@drs.com": (
        "ODBIJEN",
        "Nalog je nov. Pošaljite zahtev ponovo kada budete imali više iskustva na stazama.",
    ),
}


def seed_users():
    """Dodaje testne naloge koji jos ne postoje (proverava se po imejlu).

    Zahtev za autora pravi se samo za nalog koji je upravo dodat, pa ponovno
    pokretanje ne pravi nove zahteve ni kad je stari u medjuvremenu resen.
    """
    dodati = 0
    for ime, prezime, email, lozinka, uloga, pol, rodjen, ulica, broj in KORISNICI:
        if db.session.scalar(db.select(User.id).where(User.email == email)):
            continue
        user = User(
            ime=ime,
            prezime=prezime,
            email=email,
            password_hash=generate_password_hash(lozinka),
            datum_rodjenja=rodjen,
            pol=pol,
            drzava="Srbija",
            ulica=ulica,
            broj=broj,
            uloga=uloga,
        )
        db.session.add(user)
        dodati += 1

        if email in ZAHTEVI:
            status, razlog = ZAHTEVI[email]
            zahtev = RoleRequest(user=user, status=status, razlog=razlog)
            if status != "NA_CEKANJU":
                zahtev.created_at = sada() - timedelta(days=2)
                zahtev.decided_at = sada() - timedelta(days=1)
            db.session.add(zahtev)

    db.session.commit()
    if dodati:
        print(f"Korisnici: dodato {dodati}, preskoceno {len(KORISNICI) - dodati}.")
    else:
        print("Korisnici vec postoje, preskacem.")


def main():
    app = create_app(za_worker=True)
    with app.app_context():
        seed_users()
        staze = seed_trails()
        seed_social(staze)
        osvezi_kes_staza()


if __name__ == "__main__":
    main()
