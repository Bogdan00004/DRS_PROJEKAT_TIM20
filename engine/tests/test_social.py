import io
from pathlib import Path
import types
from unittest.mock import Mock, patch

from PIL import Image
import sqlalchemy as sa

from test_trails import TrailTestCase


def slika():
    tok = io.BytesIO()
    Image.new("RGB", (12, 12), "green").save(tok, format="PNG")
    tok.seek(0)
    return tok, "slika.png"


class SocialTest(TrailTestCase):
    def broj(self, model):
        return self.db.session.scalar(self.db.select(self.db.func.count()).select_from(model))

    def test_ocena_unos_izmena_i_prosek(self):
        from app.models import Rating
        tid = self.napravi()["id"]
        url = f"/api/trails/{tid}/rating"
        for ocena in (1, 5):
            res = self.client.put(url, json={"value": ocena}, headers=self.headers["planinar"])
            self.assertEqual(res.status_code, 200, res.json)
            self.assertEqual(res.json["moja_ocena"], ocena)
        self.assertEqual(self.broj(Rating), 1)
        res = self.client.put(url, json={"value": 3}, headers=self.headers["drugi"])
        self.assertEqual(res.json["prosecna_ocena"], 4)

    def test_ocena_validacija_i_prava(self):
        from app.models import Rating
        url = f'/api/trails/{self.napravi()["id"]}/rating'
        for vrednost in (0, 6, 1.5, True, False, "5", None):
            with self.subTest(vrednost=vrednost):
                res = self.client.put(url, json={"value": vrednost}, headers=self.headers["planinar"])
                self.assertEqual(res.status_code, 400, res.json)
        for ko, status in ((None, 401), ("autor", 403), ("admin", 403)):
            self.assertEqual(self.client.put(url, json={"value": 5}, headers=self.headers.get(ko, {})).status_code, status)
        self.assertEqual(self.client.put("/api/trails/99999/rating", json={"value": 5}, headers=self.headers["planinar"]).status_code, 404)
        self.assertEqual(self.broj(Rating), 0)

    def test_istovremene_ocene_ne_prave_duplikate(self):
        from concurrent.futures import ThreadPoolExecutor
        from app.models import Rating
        tid = self.napravi()["id"]
        headers = self.headers["planinar"]

        def posalji(value):
            with self.app.test_client() as client:
                return client.put(f"/api/trails/{tid}/rating", json={"value": value}, headers=headers).status_code

        with ThreadPoolExecutor(max_workers=2) as pool:
            self.assertEqual(list(pool.map(posalji, [2, 5])), [200, 200])
        self.assertEqual(self.broj(Rating), 1)

    def test_omiljene_su_idempotentne_i_pripadaju_korisniku(self):
        from app.models import Favorite
        tid = self.napravi()["id"]
        url = f"/api/trails/{tid}/favorite"
        for _ in range(2):
            res = self.client.post(url, json={"user_id": self.ids["drugi"]}, headers=self.headers["planinar"])
            self.assertEqual(res.status_code, 200)
            self.assertTrue(res.json["omiljena"])
        self.assertEqual(self.broj(Favorite), 1)
        self.assertEqual(self.client.get("/api/users/me/favorites", headers=self.headers["planinar"]).json["total"], 1)
        self.assertEqual(self.client.get("/api/users/me/favorites", headers=self.headers["drugi"]).json["total"], 0)
        self.assertEqual(self.client.get("/api/users/me/favorites").status_code, 401)
        for _ in range(2):
            self.assertFalse(self.client.delete(url, headers=self.headers["planinar"]).json["omiljena"])
        self.assertEqual(self.broj(Favorite), 0)

    def test_paginacija_omiljenih(self):
        for i in range(3):
            tid = self.napravi(naziv=f"Staza {i}")["id"]
            self.client.post(f"/api/trails/{tid}/favorite", headers=self.headers["planinar"])
        res = self.client.get("/api/users/me/favorites?per_page=2&page=2", headers=self.headers["planinar"])
        self.assertEqual((res.json["total"], res.json["pages"], len(res.json["items"])), (3, 2, 1))
        self.assertEqual(self.client.get("/api/users/me/favorites?page=0", headers=self.headers["planinar"]).status_code, 400)

    def test_ocena_i_omiljena_brisu_kes(self):
        tid = self.napravi()["id"]
        for metod, sufiks, podaci in (("put", "rating", {"value": 4}), ("post", "favorite", {}), ("delete", "favorite", {})):
            self.kes("cache:popular_trails")
            self.kes("cache:top_authors")
            res = getattr(self.client, metod)(f"/api/trails/{tid}/{sufiks}", json=podaci, headers=self.headers["planinar"])
            self.assertEqual(res.status_code, 200)
            self.assertFalse(self.redis.exists("cache:popular_trails", "cache:top_authors"))

    def test_komentar_sa_slikom_i_imejlom(self):
        tid = self.napravi()["id"]
        with patch("app.routes.trails.posalji_imejl") as imejl:
            res = self.client.post(f"/api/trails/{tid}/comments", headers=self.headers["planinar"], data={
                "naslov": "  Utisci  ", "tekst": "  Lepa staza!  ", "slika": slika(),
                "user_id": str(self.ids["drugi"]),
            })
        self.assertEqual(res.status_code, 201, res.json)
        self.assertEqual((res.json["naslov"], res.json["tekst"], res.json["user_id"]), ("Utisci", "Lepa staza!", self.ids["planinar"]))
        imejl.assert_called_once()
        self.assertEqual(imejl.call_args.args[0], "autor@test.com")
        self.assertIn("planinar Test", imejl.call_args.args[2])
        self.assertIn(self.podaci["naziv"], imejl.call_args.args[2])
        self.assertIn("Lepa staza!", imejl.call_args.args[2])
        putanja = Path(self.uploads.name) / res.json["slika_url"].removeprefix("/uploads/")
        self.assertTrue(putanja.is_file())
        self.assertNotIn("email", res.json["user"])
        self.assertNotIn("password_hash", res.json["user"])

    def test_komentar_validacija_i_prava(self):
        from app.models import Comment
        tid = self.napravi()["id"]
        url = f"/api/trails/{tid}/comments"
        for podaci in ({}, {"naslov": " ", "tekst": "tekst"}, {"naslov": "x" * 201, "tekst": "tekst"},
                       {"naslov": "Naslov", "tekst": "x" * 10001},
                       {"naslov": "Naslov", "tekst": "tekst", "slika": (io.BytesIO(b"nije png"), "slika.png")}):
            self.assertEqual(self.client.post(url, data=podaci, headers=self.headers["planinar"]).status_code, 400)
        self.assertEqual(self.client.post(url, data={"naslov": "Naslov", "tekst": "tekst"}).status_code, 401)
        self.assertEqual(self.client.post(url, data={"naslov": "Naslov", "tekst": "tekst"}, headers=self.headers["admin"]).status_code, 403)
        self.assertEqual(self.broj(Comment), 0)

    def test_komentari_su_javni_poredjani_i_paginirani(self):
        tid = self.napravi()["id"]
        with patch("app.routes.trails.posalji_imejl"):
            for i in range(13):
                res = self.client.post(f"/api/trails/{tid}/comments", headers=self.headers["planinar"], data={"naslov": f"Naslov {i}", "tekst": "Tekst"})
                self.assertEqual(res.status_code, 201)
        prva = self.client.get(f"/api/trails/{tid}/comments?per_page=5").json
        druga = self.client.get(f"/api/trails/{tid}/comments?per_page=5&page=2").json
        self.assertEqual((prva["total"], prva["pages"]), (13, 3))
        self.assertEqual(prva["items"][0]["naslov"], "Naslov 12")
        self.assertFalse({k["id"] for k in prva["items"]} & {k["id"] for k in druga["items"]})

    def test_greska_reda_za_imejl_ne_obara_komentar(self):
        tid = self.napravi()["id"]
        red = types.ModuleType("app.services.queue")
        red.enqueue_email = Mock(side_effect=RuntimeError("Red nije dostupan"))
        with patch.dict("sys.modules", {red.__name__: red}), self.assertLogs(self.app.logger, level="ERROR"):
            res = self.client.post(f"/api/trails/{tid}/comments", headers=self.headers["planinar"], data={"naslov": "Utisci", "tekst": "Lepa staza"})
        self.assertEqual(res.status_code, 201)
        red.enqueue_email.assert_called_once()

    def test_profil_autora_statistika_i_privatnost(self):
        from app.models import Rating
        staze = [self.napravi(naziv=f"Staza {i}") for i in range(3)]
        for tid, uid, ocena in [(staze[0]["id"], self.ids["planinar"], 5),
                               (staze[0]["id"], self.ids["drugi"], 5),
                               (staze[1]["id"], self.ids["planinar"], 2)]:
            self.db.session.add(Rating(trail_id=tid, user_id=uid, ocena=ocena))
        self.db.session.commit()
        res = self.client.get(f'/api/authors/{self.ids["autor"]}?per_page=2')
        self.assertEqual(res.status_code, 200, res.json)
        self.assertEqual((res.json["broj_staza"], res.json["prosecna_ocena"]), (3, 4))
        self.assertEqual(len(res.json["staze"]["items"]), 2)
        self.assertIn("created_at", res.json)
        for polje in ("email", "password_hash", "datum_rodjenja", "ulica", "broj"):
            self.assertNotIn(polje, res.json)
        self.assertIsNone(res.json["najvisi_vrh"])
        self.assertFalse(res.json["dnevnik_dostupan"])
        self.assertEqual(self.client.get(f'/api/authors/{self.ids["planinar"]}').status_code, 404)
        self.assertEqual(self.client.get("/api/authors/999999").status_code, 404)

    def test_najvisi_vrh_koristi_prelaske_a_ne_objavljene_staze(self):
        self.napravi(najvisa_tacka_m=2169)
        nizak = self.napravi(naziv="Niža staza", najvisa_tacka_m=1065)
        tabela = sa.Table("test_prelasci", sa.MetaData(), sa.Column("trail_id", sa.Integer), sa.Column("user_id", sa.Integer))
        tabela.create(self.db.engine)
        log = types.SimpleNamespace(trail_id=tabela.c.trail_id, user_id=tabela.c.user_id)
        try:
            with patch("app.models.TrailLog", log, create=True):
                url = f'/api/authors/{self.ids["autor"]}'
                self.assertIsNone(self.client.get(url).json["najvisi_vrh"])
                self.assertTrue(self.client.get(url).json["dnevnik_dostupan"])
                self.db.session.execute(tabela.insert().values(trail_id=nizak["id"], user_id=self.ids["autor"]))
                self.db.session.commit()
                self.assertEqual(self.client.get(url).json["najvisi_vrh"]["najvisa_tacka_m"], 1065)
                tudja = self.client.post("/api/trails", json={**self.podaci, "naziv": "Tuđa visoka staza", "najvisa_tacka_m": 2200}, headers=self.headers["drugi"]).json
                self.db.session.execute(tabela.insert().values(trail_id=tudja["id"], user_id=self.ids["autor"]))
                self.db.session.commit()
                self.assertEqual(self.client.get(url).json["najvisi_vrh"]["id"], tudja["id"])
        finally:
            self.db.session.rollback()
            tabela.drop(self.db.engine)

    def test_seed_moze_dva_puta_i_cuva_izmene(self):
        from app.models import Comment, Favorite, Rating, Trail
        from seed import seed_users
        from seed_trails import seed_social, seed_trails
        seed_users()
        staze = seed_trails()
        seed_social(staze)
        prvi = [self.broj(model) for model in (Trail, Rating, Favorite, Comment)]
        self.assertEqual(prvi, [10, 20, 10, 4])
        self.assertEqual(len({s.masiv for s in staze}), 4)
        self.assertEqual((staze[0].vrh_lat, staze[0].vrh_lon), (staze[1].vrh_lat, staze[1].vrh_lon))
        staze[0].oprema = "Izmenjena oprema"
        self.db.session.commit()
        seed_users()
        seed_social(seed_trails())
        self.assertEqual([self.broj(model) for model in (Trail, Rating, Favorite, Comment)], prvi)
        self.assertEqual(self.db.session.get(Trail, staze[0].id).oprema, "Izmenjena oprema")
        for s in staze:
            self.assertTrue((Path(self.uploads.name) / s.slika_url.removeprefix("/uploads/")).is_file())

    def test_admin_brise_kes_i_slike_autora_i_komentara(self):
        tid = self.napravi()["id"]
        res = self.client.post(f"/api/trails/{tid}/image", data={"slika": slika()}, headers=self.headers["autor"])
        slika_staze = Path(self.uploads.name) / res.json["slika_url"].removeprefix("/uploads/")
        with patch("app.routes.trails.posalji_imejl"):
            res = self.client.post(f"/api/trails/{tid}/comments", headers=self.headers["planinar"], data={"naslov": "Slika", "tekst": "Sa ture", "slika": slika()})
        slika_komentara = Path(self.uploads.name) / res.json["slika_url"].removeprefix("/uploads/")
        self.kes("cache:popular_trails")
        self.kes("cache:top_authors")
        res = self.client.delete(f'/api/admin/users/{self.ids["autor"]}', headers=self.headers["admin"])
        self.assertEqual(res.status_code, 204)
        self.assertFalse(slika_staze.exists())
        self.assertFalse(slika_komentara.exists())
        self.assertFalse(self.redis.exists("cache:popular_trails", "cache:top_authors"))
