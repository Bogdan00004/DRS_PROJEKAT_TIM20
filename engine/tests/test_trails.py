import copy
import io
import os
from pathlib import Path
import tempfile
import types
import unittest
from unittest.mock import Mock, patch
from uuid import uuid4

from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import IntegrityError


class TrailTestCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        database_url = os.getenv("TEST_DATABASE_URL")
        redis_url = os.getenv("TEST_REDIS_URL")
        if not database_url or not redis_url:
            raise unittest.SkipTest("Podesite TEST_DATABASE_URL i TEST_REDIS_URL (zaseban Redis DB).")
        url = make_url(database_url)
        if url.get_backend_name() != "postgresql":
            raise ValueError("Testovi koriste PostgreSQL.")
        url = url.set(drivername="postgresql+psycopg2")
        os.environ["REDIS_URL"] = redis_url

        from app import create_app
        from app.config import Config
        from app.extensions import db, redis_client
        from flask_migrate import upgrade
        from werkzeug.security import generate_password_hash

        cls.db, cls.redis = db, redis_client
        cls.redis.ping()
        cls.schema = "test_staze_" + uuid4().hex
        cls.engine = create_engine(url)
        cls.addClassCleanup(cls.engine.dispose)
        with cls.engine.begin() as connection:
            connection.execute(text(f'CREATE SCHEMA "{cls.schema}"'))
        cls.addClassCleanup(cls.obrisi_semu)
        cls.uploads = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.uploads.cleanup)

        class TestConfig(Config):
            TESTING = True
            SQLALCHEMY_DATABASE_URI = url
            SQLALCHEMY_ENGINE_OPTIONS = {"connect_args": {"options": f"-csearch_path={cls.schema}"}}
            JWT_SECRET_KEY = "test-staze-kljuc-samo-za-lokalnu-proveru"
            REDIS_URL = redis_url
            UPLOAD_FOLDER = cls.uploads.name

        cls.app = create_app(za_worker=True, config_class=TestConfig)
        cls.addClassCleanup(cls.zatvori_bazu)
        with cls.app.app_context():
            upgrade(directory=str(Path(__file__).resolve().parents[1] / "migrations"))
        cls.password_hash = generate_password_hash("Test123!")

    @classmethod
    def obrisi_semu(cls):
        with cls.engine.begin() as connection:
            connection.execute(text(f'DROP SCHEMA "{cls.schema}" CASCADE'))

    @classmethod
    def zatvori_bazu(cls):
        with cls.app.app_context():
            cls.db.session.remove()
            cls.db.engine.dispose()

    def setUp(self):
        from datetime import date
        from app.models import User
        from flask_jwt_extended import create_access_token

        context = self.app.app_context()
        context.push()
        self.addCleanup(context.pop)
        self.addCleanup(self.db.session.remove)
        self.db.session.execute(self.db.delete(User))
        self.db.session.commit()
        self.client = self.app.test_client()
        self.ids, self.headers = {}, {}
        for ime, uloga in (("autor", "AUTOR"), ("drugi", "AUTOR"),
                           ("planinar", "PLANINAR"), ("admin", "ADMIN")):
            user = User(
                ime=ime, prezime="Test", email=f"{ime}@test.com", uloga=uloga,
                password_hash=self.password_hash, datum_rodjenja=date(2000, 1, 1),
                pol="MUSKI", drzava="Srbija", ulica="Test", broj="1",
            )
            self.db.session.add(user)
            self.db.session.flush()
            self.ids[ime] = user.id
            self.headers[ime] = {"Authorization": "Bearer " + create_access_token(identity=str(user.id))}
        self.db.session.commit()
        self.podaci = {
            "naziv": "Midžor sa Babinog zuba", "masiv": "Stara planina", "tip": "USPON_NA_VRH",
            "duzina_km": 16.5, "uspon_m": 700, "najvisa_tacka_m": 2169,
            "vrh_lat": 43.3947, "vrh_lon": 22.6772, "sezona": "Leto",
            "doba_dana": "Jutro", "trajanje_min": 300, "tezina": "SREDNJA",
            "velicina_grupe": 4, "oprema": "Cipele, voda", "markirana": True,
            "koraci": [{"opis": "Polazak sa Babinog zuba"}, {"opis": "Uspon do vrha"}],
        }

    def napravi(self, **izmene):
        podaci = {**copy.deepcopy(self.podaci), **izmene}
        odgovor = self.client.post("/api/trails", json=podaci, headers=self.headers["autor"])
        self.assertEqual(odgovor.status_code, 201, odgovor.json)
        return odgovor.json

    def kes(self, kljuc):
        self.redis.setex(kljuc, 600, "test")
        self.addCleanup(self.redis.delete, kljuc)


class TrailsTest(TrailTestCase):
    def test_javna_lista_i_nepostojeca_staza(self):
        self.assertEqual(self.client.get("/api/trails").json["total"], 0)
        self.assertEqual(self.client.get("/api/trails/999999").status_code, 404)
        self.assertIn("USPON_NA_VRH", self.client.get("/api/trails/options").json["tipovi"])

    def test_samo_autor_objavljuje(self):
        for ko, status in ((None, 401), ("planinar", 403), ("admin", 403)):
            with self.subTest(ko=ko):
                odgovor = self.client.post("/api/trails", json=self.podaci, headers=self.headers.get(ko, {}))
                self.assertEqual(odgovor.status_code, status)
        staza = self.napravi()
        self.assertEqual(staza["author_id"], self.ids["autor"])
        self.assertEqual([k["redni_broj"] for k in staza["koraci"]], [1, 2])
        self.assertNotIn("email", staza["author"])
        self.assertNotIn("password_hash", staza["author"])

    def test_validacija_podataka(self):
        neispravno = {
            "naziv": [" ", "a" * 201, None], "tip": ["NEPOZNATO"], "tezina": ["srednja"],
            "duzina_km": [0, -1, True, "nan", "inf"], "uspon_m": [0, 1.5, True, 2147483648],
            "vrh_lat": [-90.1, 90.1, "nan"], "vrh_lon": [-180.1, 180.1],
            "trajanje_min": [0], "velicina_grupe": [-1], "markirana": ["false", 1, None],
            "koraci": [[], [{"opis": " "}], ["opis"], None],
        }
        for polje, vrednosti in neispravno.items():
            for vrednost in vrednosti:
                with self.subTest(polje=polje, vrednost=vrednost):
                    odgovor = self.client.post(
                        "/api/trails", json={**self.podaci, polje: vrednost}, headers=self.headers["autor"],
                    )
                    self.assertEqual(odgovor.status_code, 400, odgovor.json)
                    self.assertIn(polje, odgovor.json["details"])
        self.assertEqual(self.client.get("/api/trails").json["total"], 0)

    def test_obavezna_polja_i_pogresno_telo(self):
        for polje in self.podaci.keys() - {"markirana"}:
            with self.subTest(polje=polje):
                podaci = {k: v for k, v in self.podaci.items() if k != polje}
                odgovor = self.client.post("/api/trails", json=podaci, headers=self.headers["autor"])
                self.assertEqual(odgovor.status_code, 400)
        for telo in ([], "tekst", 3, None):
            with self.subTest(telo=telo):
                odgovor = self.client.post("/api/trails", json=telo, headers=self.headers["autor"])
                self.assertEqual(odgovor.status_code, 400)

    def test_ciscenje_i_ignorisan_author_id(self):
        staza = self.napravi(naziv="  Midžor  ", author_id=self.ids["drugi"], slika_url="/tudja.png")
        self.assertEqual(staza["naziv"], "Midžor")
        self.assertEqual(staza["author_id"], self.ids["autor"])
        self.assertIsNone(staza["slika_url"])
        self.assertFalse(staza["kucni_ljubimci"])

    def test_izmena_deonica_i_vlasnistvo(self):
        staza = self.napravi()
        url = f'/api/trails/{staza["id"]}'
        for ko in ("drugi", "planinar", "admin"):
            with self.subTest(ko=ko):
                self.assertEqual(self.client.put(url, json=self.podaci, headers=self.headers[ko]).status_code, 403)
                self.assertEqual(self.client.delete(url, headers=self.headers[ko]).status_code, 403)
        podaci = {**self.podaci, "naziv": "Novi naziv", "koraci": [{"opis": "Nova deonica"}]}
        odgovor = self.client.put(url, json=podaci, headers=self.headers["autor"])
        self.assertEqual(odgovor.status_code, 200, odgovor.json)
        self.assertEqual([k["opis"] for k in odgovor.json["koraci"]], ["Nova deonica"])
        self.assertEqual(odgovor.json["author_id"], self.ids["autor"])
        los = self.client.put(url, json={**podaci, "koraci": []}, headers=self.headers["autor"])
        self.assertEqual(los.status_code, 400)
        self.assertEqual(self.client.get(url).json["naziv"], "Novi naziv")

    def test_filteri_i_paginacija(self):
        self.napravi(naziv="Staza 100%", masiv="Tara", tezina="LAKA")
        self.napravi(naziv="Staza 1000", masiv="Tara", tezina="ZAHTEVNA")
        self.napravi()
        self.assertEqual(self.client.get("/api/trails?masiv=tara").json["total"], 2)
        self.assertEqual(self.client.get("/api/trails?masiv=Tara&tezina=LAKA").json["total"], 1)
        self.assertEqual(self.client.get("/api/trails", query_string={"q": "%"}).json["total"], 1)
        prva = self.client.get("/api/trails?per_page=2").json
        druga = self.client.get("/api/trails?per_page=2&page=2").json
        self.assertEqual((prva["total"], prva["pages"], len(druga["items"])), (3, 2, 1))
        self.assertFalse({s["id"] for s in prva["items"]} & {s["id"] for s in druga["items"]})
        self.assertEqual(self.client.get("/api/trails?page=99").json["items"], [])
        for query in ("page=0", "page=x", "page=99999999999999999999", "per_page=101", "tezina=NEPOZNATO"):
            self.assertEqual(self.client.get("/api/trails?" + query).status_code, 400)

    def test_zbirne_ocene_omiljene_i_licni_podaci(self):
        from app.models import Favorite, Rating
        staza = self.napravi()
        tid = staza["id"]
        self.db.session.add_all([
            Rating(trail_id=tid, user_id=self.ids["planinar"], ocena=2),
            Rating(trail_id=tid, user_id=self.ids["drugi"], ocena=4),
            *[Favorite(trail_id=tid, user_id=self.ids[ko]) for ko in ("planinar", "drugi", "admin")],
        ])
        self.db.session.commit()
        javno = self.client.get(f"/api/trails/{tid}").json
        licno = self.client.get(f"/api/trails/{tid}", headers=self.headers["planinar"]).json
        self.assertEqual((javno["prosecna_ocena"], javno["broj_omiljenih"]), (3, 3))
        self.assertEqual((javno["moja_ocena"], javno["omiljena"]), (None, False))
        self.assertEqual((licno["moja_ocena"], licno["omiljena"]), (2, True))
        self.assertEqual(self.client.get("/api/trails").json["items"][0]["prosecna_ocena"], 3)

    def test_slika_provera_zamena_i_brisanje(self):
        from PIL import Image
        staza = self.napravi()
        url = f'/api/trails/{staza["id"]}/image'
        self.assertEqual(self.client.post(url, headers=self.headers["drugi"]).status_code, 403)
        self.assertEqual(self.client.post(url, headers=self.headers["autor"]).status_code, 400)
        los = self.client.post(url, headers=self.headers["autor"], data={"slika": (io.BytesIO(b"nije slika"), "slika.png")})
        self.assertEqual(los.status_code, 400)
        prethodna = None
        for _ in range(2):
            slika = io.BytesIO()
            Image.new("RGB", (8, 8), "green").save(slika, format="PNG")
            slika.seek(0)
            odgovor = self.client.post(url, headers=self.headers["autor"], data={"slika": (slika, "staza.png")})
            self.assertEqual(odgovor.status_code, 200, odgovor.json)
            putanja = Path(self.uploads.name) / odgovor.json["slika_url"].removeprefix("/uploads/")
            self.assertTrue(putanja.is_file())
            with self.client.get(odgovor.json["slika_url"]) as odgovor_slike:
                self.assertEqual(odgovor_slike.status_code, 200)
            if prethodna:
                self.assertFalse(prethodna.exists())
            prethodna = putanja
        self.assertEqual(self.client.delete(url.removesuffix("/image"), headers=self.headers["autor"]).status_code, 204)
        self.assertFalse(prethodna.exists())

    def test_brisanje_staze_kaskadno(self):
        from app.models import Comment, Favorite, Rating, TrailStep, User
        tid = self.napravi()["id"]
        uid = self.ids["planinar"]
        self.db.session.add_all([
            Rating(trail_id=tid, user_id=uid, ocena=5), Favorite(trail_id=tid, user_id=uid),
            Comment(trail_id=tid, user_id=uid, naslov="Utisci", tekst="Lepa staza"),
        ])
        self.db.session.commit()
        odgovor = self.client.delete(f"/api/trails/{tid}", headers=self.headers["autor"])
        self.assertEqual(odgovor.status_code, 204)
        for model in (TrailStep, Rating, Favorite, Comment):
            self.assertEqual(self.db.session.scalar(self.db.select(self.db.func.count()).select_from(model)), 0)
        self.assertIsNotNone(self.db.session.get(User, uid))

    def test_brisanje_autora_kaskadno(self):
        from app.models import Trail, TrailStep
        self.napravi()
        odgovor = self.client.delete(f'/api/admin/users/{self.ids["autor"]}', headers=self.headers["admin"])
        self.assertEqual(odgovor.status_code, 204)
        for model in (Trail, TrailStep):
            self.assertEqual(self.db.session.scalar(self.db.select(self.db.func.count()).select_from(model)), 0)

    def test_ogranicenja_u_bazi(self):
        from app.models import Favorite, Rating
        tid = self.napravi()["id"]
        par = {"trail_id": tid, "user_id": self.ids["planinar"]}
        for vrednost in (0, 6):
            with self.subTest(vrednost=vrednost), self.assertRaises(IntegrityError):
                with self.db.session.begin_nested():
                    self.db.session.execute(self.db.insert(Rating).values(**par, ocena=vrednost))
        self.db.session.execute(self.db.insert(Favorite).values(**par))
        with self.assertRaises(IntegrityError):
            with self.db.session.begin_nested():
                self.db.session.execute(self.db.insert(Favorite).values(**par))

    def test_invalidacija_kesa_i_starih_koordinata(self):
        for kljuc in ("cache:popular_trails", "cache:top_authors", "weather:43.39:22.68",
                      "weather_backup:43.39:22.68", "weather:44.00:23.00"):
            self.kes(kljuc)
        staza = self.napravi()
        self.assertFalse(self.redis.exists("cache:popular_trails", "cache:top_authors"))
        url = f'/api/trails/{staza["id"]}'
        self.client.put(url, json=self.podaci, headers=self.headers["autor"])
        self.assertTrue(self.redis.exists("weather:43.39:22.68"))
        odgovor = self.client.put(url, json={**self.podaci, "vrh_lat": 44}, headers=self.headers["autor"])
        self.assertEqual(odgovor.status_code, 200)
        self.assertFalse(self.redis.exists("weather:43.39:22.68", "weather_backup:43.39:22.68"))
        self.assertTrue(self.redis.exists("weather:44.00:23.00"))

    def test_povezivanje_sa_zajednickim_servisima(self):
        kes = types.ModuleType("app.services.cache_service")
        kes.invalidate_trail_caches = Mock()
        vreme = types.ModuleType("app.services.weather_service")
        vreme.invalidate_weather = Mock()
        with patch.dict("sys.modules", {kes.__name__: kes, vreme.__name__: vreme}):
            staza = self.napravi()
            self.client.put(f'/api/trails/{staza["id"]}', json={**self.podaci, "vrh_lat": 44}, headers=self.headers["autor"])
        self.assertEqual(kes.invalidate_trail_caches.call_count, 2)
        vreme.invalidate_weather.assert_called_once_with(self.podaci["vrh_lat"], self.podaci["vrh_lon"])

    def test_neispravan_i_odjavljen_token_na_detaljima(self):
        from flask_jwt_extended import decode_token
        tid = self.napravi()["id"]
        self.assertEqual(self.client.get(f"/api/trails/{tid}", headers={"Authorization": "Bearer pogresan"}).status_code, 401)
        token = self.headers["planinar"]["Authorization"].removeprefix("Bearer ")
        self.addCleanup(self.redis.delete, "jwt_blacklist:" + decode_token(token)["jti"])
        self.assertEqual(self.client.post("/api/auth/logout", headers=self.headers["planinar"]).status_code, 200)
        self.assertEqual(self.client.get(f"/api/trails/{tid}", headers=self.headers["planinar"]).status_code, 401)


if __name__ == "__main__":
    unittest.main()
