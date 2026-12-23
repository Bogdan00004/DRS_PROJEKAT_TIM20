"""Testne staze i drustveni deo. Poziva se iz seed.py, unutar app context-a."""
from pathlib import Path

from flask import current_app
from PIL import Image, ImageDraw
from sqlalchemy.dialects.postgresql import insert

from app.extensions import db
from app.models import Comment, Favorite, Rating, Trail, TrailStep, User

# naziv, masiv, tip, km, uspon, visina, lat, lon, minuti, tezina
STAZE = [
    ("Midžor sa Babinog zuba", "Stara planina", "USPON_NA_VRH", 16.5, 700, 2169, 43.3947, 22.6772, 300, "SREDNJA"),
    ("Midžor iz Toplog Dola", "Stara planina", "USPON_NA_VRH", 20, 1200, 2169, 43.3947, 22.6772, 480, "ZAHTEVNA"),
    ("Pančićev vrh iz Konaka", "Kopaonik", "USPON_NA_VRH", 10, 600, 2017, 43.2697, 20.8227, 240, "SREDNJA"),
    ("Šetnja do Jelovarnika", "Kopaonik", "JEDNOSMERNA", 6, 250, 1600, 43.2588, 20.8754, 180, "LAKA"),
    ("Nebeske stolice", "Kopaonik", "KRUZNA", 8, 350, 1913, 43.2570, 20.8330, 200, "SREDNJA"),
    ("Vidikovac Banjska stena", "Tara", "KRUZNA", 8, 350, 1065, 43.9780, 19.3744, 180, "LAKA"),
    ("Crnjeskovo", "Tara", "USPON_NA_VRH", 6, 300, 980, 43.8911, 19.5485, 150, "LAKA"),
    ("Krug kod Predovog krsta", "Tara", "KRUZNA", 10, 500, 1200, 43.9113, 19.3506, 240, "SREDNJA"),
    ("Uspon na Tornik", "Zlatibor", "USPON_NA_VRH", 12, 650, 1496, 43.6701, 19.6501, 300, "SREDNJA"),
    ("Greben Čigote", "Zlatibor", "GREBENSKA", 14, 700, 1422, 43.6706, 19.7486, 360, "ZAHTEVNA"),
]


def testna_slika(broj):
    folder = Path(current_app.config["UPLOAD_FOLDER"]) / "trails"
    folder.mkdir(parents=True, exist_ok=True)
    ime = f"seed-staza-{broj + 1}.png"
    putanja = folder / ime
    if not putanja.exists():
        slika = Image.new("RGB", (640, 360), "#e0edf1")
        crtaj = ImageDraw.Draw(slika)
        crtaj.ellipse((490, 40, 550, 100), fill="#ead59e")
        crtaj.polygon([(0, 300), (160, 95), (320, 290), (440, 150), (640, 310)], fill="#819b90")
        crtaj.polygon([(110, 160), (160, 95), (210, 157), (170, 144)], fill="#f5f7f5")
        boje = ("#42634c", "#566c50", "#3b6259", "#6c7852")
        crtaj.polygon([(0, 260), (180, 220), (390, 300), (640, 230), (640, 360), (0, 360)], fill=boje[broj % len(boje)])
        slika.save(putanja, format="PNG")
    return f"/uploads/trails/{ime}"


def seed_trails():
    autori = db.session.scalars(db.select(User).where(
        User.email.in_(["autor1@drs.com", "autor2@drs.com"]), User.uloga == "AUTOR",
    ).order_by(User.email)).all()
    if not autori:
        print("Nema testnih autora, preskacem staze.")
        return []
    staze, dodato = [], 0
    for i, (naziv, masiv, tip, km, uspon, visina, lat, lon, minuti, tezina) in enumerate(STAZE):
        author = autori[i % len(autori)]
        staza = db.session.scalar(db.select(Trail).where(Trail.naziv == naziv, Trail.author_id == author.id))
        if staza is None:
            staza = Trail(
                author_id=author.id, naziv=naziv, masiv=masiv, tip=tip, duzina_km=km,
                uspon_m=uspon, najvisa_tacka_m=visina, vrh_lat=lat, vrh_lon=lon,
                sezona="Proleće, leto i rana jesen", doba_dana="Rano jutro",
                trajanje_min=minuti, tezina=tezina, velicina_grupe=4,
                oprema="Planinarske cipele, voda, slojevita odeća i mapa.",
                slika_url=testna_slika(i), markirana=True,
                izvor_vode=masiv == "Tara", planinarski_dom=masiv == "Kopaonik",
                pogodno_za_decu=tezina == "LAKA", kucni_ljubimci=tezina != "ZAHTEVNA",
                koraci=[TrailStep(redni_broj=1, opis="Polazak sa dogovorenog mesta i izlazak na stazu."),
                        TrailStep(redni_broj=2, opis="Nastavak do najviše tačke i pauza."),
                        TrailStep(redni_broj=3, opis="Povratak i završetak ture.")],
            )
            db.session.add(staza)
            dodato += 1
        staze.append(staza)
    db.session.commit()
    print(f"Staze: dodato {dodato}, preskoceno {len(STAZE) - dodato}.")
    return staze


def seed_social(staze):
    planinari = db.session.scalars(db.select(User).where(
        User.email.in_([f"planinar{i}@drs.com" for i in range(1, 5)]), User.uloga == "PLANINAR",
    ).order_by(User.email)).all()
    if not planinari:
        return
    for i, staza in enumerate(staze):
        for j, user in enumerate(planinari[:2]):
            db.session.execute(insert(Rating).values(
                trail_id=staza.id, user_id=user.id, ocena=3 + (i + j) % 3,
            ).on_conflict_do_nothing(index_elements=["user_id", "trail_id"]))
        user = planinari[i % len(planinari)]
        db.session.execute(insert(Favorite).values(
            trail_id=staza.id, user_id=user.id,
        ).on_conflict_do_nothing(index_elements=["user_id", "trail_id"]))
        if i < 4 and not db.session.scalar(db.select(Comment.id).where(
            Comment.trail_id == staza.id, Comment.user_id == user.id, Comment.naslov == "Utisci sa staze",
        )):
            db.session.add(Comment(
                trail_id=staza.id, user_id=user.id, naslov="Utisci sa staze",
                tekst="Lepa tura i jasan opis deonica. Vredi ponoviti uspon.",
            ))
    db.session.commit()
    print("Ocene, omiljene i komentari su spremni.")
