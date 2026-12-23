# DRS_PROJEKAT_TIM20
Projektni zadatak iz predmeta distribuirani računarski sistemi.

Platforma za razmenu planinarskih staza i uspona. Tim 20: Aleksandar Petrović, Nikola Zeković, Bogdan Pećanac, Mladen Kovačević.

## Pokretanje za razvoj

Potrebno: Python 3.12, Node.js 22, Docker Desktop.

```powershell
# 1. Podesavanja: kopiraj primere i popuni (.env nikad ne ide na GitHub)
copy .env.example .env
copy client\.env.example client\.env

# 2. Baza i Redis
docker compose up -d db redis

# 3. Engine (Flask + Socket.IO), http://localhost:5000
cd engine
py -3.12 -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
flask db upgrade
python seed.py
python wsgi.py

# 4. Klijent (React), http://localhost:5173 (drugi terminal, iz korena repozitorijuma)
cd client
npm ci
npm run dev
```

Provera: `http://localhost:5000/api/health` vraća `{"status": "ok"}`.

## Testni nalozi (`engine/seed.py`)

| Uloga | Imejl | Lozinka |
|---|---|---|
| Administrator | `admin@drs.com` | `Admin123!` |
| Autor | `autor1@drs.com`, `autor2@drs.com` | `Autor123!` |
| Planinar | `planinar1@drs.com` … `planinar4@drs.com` | `Planinar123!` |

`planinar3` ima zahtev za ulogu autora na čekanju, a `planinar4` odbijen zahtev sa razlogom. Ponovno pokretanje `seed.py` ne pravi duplikate.

## Prijava, korisnici i admin

- **Registracija** (`POST /api/auth/register`): svaki nov korisnik je PLANINAR. Lozinka se čuva kao heš (scrypt), najmanje 8 znakova, bar jedno slovo i jedna cifra. Imejl se čuva malim slovima.
- **Prijava** (`POST /api/auth/login`): vraća `{"token", "user"}`. Token je JWT, važi `JWT_ACCESS_MINUTES` (60 min) i klijent ga čuva u `localStorage` (`drs_token`).
- **Blokada:** posle 3 neuspešne prijave za isti imejl prijava je blokirana 15 minuta (429 i zaglavlje `Retry-After`), i za tačnu lozinku.
- **Odjava** (`POST /api/auth/logout`): token ide na crnu listu u Redis-u i odmah prestaje da važi (i za WebSocket).
- **Promena lozinke** (`PUT /api/users/me` sa `stara_lozinka` i `nova_lozinka`): svi raniji tokeni korisnika prestaju da važe (drugi uređaji su odjavljeni), a odgovor sadrži nov `token`.
- **Uloge:** PLANINAR, AUTOR, ADMIN. Uloga se uvek čita iz baze (`@role_required`), pa promena važi odmah, i sa starim tokenom.
- **Zahtev za autora:** planinar šalje zahtev sa profila; admin ga dobija uživo (`role_request_new`), odobrava ili odbija sa razlogom, a korisnik dobija imejl i događaj `role_request_decided`.
- **Admin:** pregled korisnika sa pretragom i filtrom uloge, brisanje naloga (sa svim podacima korisnika). Admin ne može da obriše sebe ni drugog admina.

### Redis ključevi

| Ključ | Vrednost | Traje |
|---|---|---|
| `login_fail:<email>` | broj neuspešnih prijava | 15 min od prvog promašaja |
| `login_block:<email>` | blokada prijave | 15 min |
| `jwt_blacklist:<jti>` | odjavljen token | do isteka tokena |
| `jwt_lozinka:<user_id>` | vreme poslednje promene lozinke (tokeni izdati ranije ne važe) | koliko traje token |

Pregled: `docker compose exec redis redis-cli`, pa npr. `TTL login_block:demo@drs.com`. Ručno skidanje blokade: `DEL login_block:<email>`.

### WebSocket

Klijent se povezuje sa `io(API_URL, { auth: { token } })`. Bez tokena, sa neispravnim, isteklim ili opozvanim tokenom veza se odbija. Svaki korisnik je u sobi `user_<id>`, a admin i u sobi `admins`.

## Staze (backend)

Posle preuzimanja izmena pokrenuti `flask db upgrade` iz foldera `engine`.
Modeli su `Trail`, `TrailStep`, `Rating`, `Favorite` i `Comment`.
Veze ka korisniku koriste tabelu `users`; brisanje korisnika ili staze kaskadno briše povezane zapise.

| Metod | Ruta | Namena |
|---|---|---|
| GET | `/api/trails/options` | Dozvoljeni tipovi i težine |
| GET | `/api/trails` | Javna lista: `masiv`, `tezina`, `q`, `page`, `per_page` (12, najviše 100) |
| GET | `/api/trails/<id>` | Detalji, deonice, autor, prosek ocena i broj omiljenih |
| POST | `/api/trails` | Nova staza, samo AUTOR |
| PUT | `/api/trails/<id>` | Zamena podataka i deonica, samo autor te staze |
| DELETE | `/api/trails/<id>` | Brisanje, samo autor te staze |
| POST | `/api/trails/<id>/image` | Slika kao `multipart/form-data`, polje `slika` |

POST i PUT primaju isti JSON. Vreme je ukupan broj minuta. Tip i težina su vrednosti
iz `/options`, a redosled deonica određuje njihov redosled u nizu `koraci`:

```json
{
  "naziv": "Midžor sa Babinog zuba",
  "masiv": "Stara planina",
  "tip": "USPON_NA_VRH",
  "duzina_km": 16.5,
  "uspon_m": 700,
  "najvisa_tacka_m": 2169,
  "vrh_lat": 43.3947,
  "vrh_lon": 22.6772,
  "sezona": "Leto",
  "doba_dana": "Jutro",
  "trajanje_min": 300,
  "tezina": "SREDNJA",
  "velicina_grupe": 4,
  "oprema": "Cipele, voda",
  "markirana": true,
  "izvor_vode": false,
  "planinarski_dom": false,
  "pogodno_za_decu": false,
  "kucni_ljubimci": false,
  "koraci": [{"opis": "Polazak sa Babinog zuba"}, {"opis": "Uspon do vrha"}]
}
```

Lista vraća `items`, `total`, `page` i `pages`. Detalji dodatno vraćaju `moja_ocena`
i `omiljena` kada je poslat token. Bez ocena je `prosecna_ocena: null`.
Za autora se javno vraćaju samo ID, ime, prezime i slika.

Promene staze i slike brišu `cache:popular_trails` i `cache:top_authors`.
Izmena koordinata briše prognozu i rezervnu kopiju za stare koordinate.
Kada budu dodati `cache_service.invalidate_trail_caches()` i
`weather_service.invalidate_weather(lat, lon)`, koriste se te funkcije.
Do tada se brišu dogovoreni Redis ključevi direktno.

### Ocene, omiljene, komentari i autori

| Metod | Ruta | Namena |
|---|---|---|
| PUT | `/api/trails/<id>/rating` | JSON `{"value": 1}` do 5; sledeći poziv menja postojeću ocenu |
| POST / DELETE | `/api/trails/<id>/favorite` | Dodavanje ili uklanjanje staze iz omiljenih |
| GET | `/api/users/me/favorites` | Omiljene prijavljenog korisnika, sa paginacijom |
| GET | `/api/trails/<id>/comments` | Javni komentari, najnoviji prvi, sa paginacijom |
| POST | `/api/trails/<id>/comments` | `multipart/form-data`: `naslov`, `tekst`, opciono `slika` |
| GET | `/api/authors/<id>` | Javni profil autora, statistika i paginirana lista njegovih staza |

Ocene i komentare ostavljaju PLANINAR i AUTOR; autor ne može da oceni sopstvenu stazu.
Jedan korisnik ima najviše jednu ocenu i jedan zapis omiljene za istu stazu.
Promene ocena i omiljenih, kao i brisanje naloga kod admina, invalidiraju keš top lista.
Javni podaci autora i komentatora ne sadrže imejl, adresu ni druge privatne podatke.

Komentar se prvo sačuva, pa `posalji_imejl()` preda poruku Mladenovom
`app.services.queue.enqueue_email()`. Dok taj servis ne postoji, poruka se ispisuje u
konzolu, kao i kod odluke admina o ulozi. Greška u redu ne poništava sačuvan komentar.

Profil računa prosek svih pojedinačnih ocena na autorovim stazama.
Najviši osvojeni vrh se određuje isključivo iz `TrailLog` zapisa autora, uključujući
prelaske tuđih staza. Dok Bogdan ne doda i registruje `TrailLog` u `app.models`,
API vraća `dnevnik_dostupan: false`, a UI prikazuje da podatak nije dostupan.
Kada model postoji, autor bez prelazaka dobija `najvisi_vrh: null`.

### Stranice staza

- `/trails`: kartice, pretraga po nazivu, filteri po masivu i težini i paginacija.
  Filteri su u adresi, pa se čuvaju pri osvežavanju i povratku sa detalja.
- `/trails/<id>`: podaci staze, oprema, oznake, deonice i slika. Autor vidi dugmad
  za izmenu i brisanje; brisanje traži potvrdu.
- `/trails/new` i `/trails/<id>/edit`: zajednička forma sa validacijom, dodavanjem,
  uklanjanjem i promenom redosleda deonica. Sati i minuti se šalju kao ukupan broj minuta.
- Slika je JPG ili PNG do 2 MB. Ako podaci prođu, a slika ne, ponovni pokušaj ažurira
  već napravljenu stazu. Pri izmeni se postojeća slika čuva ako nije izabrana nova.
- Na detaljima su ocenjivanje zvezdicama, omiljene i komentari. Omiljene su i na
  korisničkom profilu. Klik na ime autora otvara njegov javni profil.

### Testne staze

`python seed.py` dodaje 10 staza na četiri masiva, ocene, omiljene i komentare.
Prve dve staze imaju iste koordinate Midžora, za proveru zajedničkog keša prognoze.
Podaci su za demonstraciju, sa približnim koordinatama i lokalnim testnim slikama.
Ponovno pokretanje ne pravi duplikate i ne menja postojeće podatke staze ili ocene.
Seed ne šalje imejlove i ne pravi prelaske, koji pripadaju Bogdanovom delu.

Provera klijenta, iz foldera `client`:

```powershell
npm ci
npm test
npm run lint
npm run build
```

### Provera API-ja za staze

Testovi koriste PostgreSQL i Redis. U zadatoj bazi naprave privremenu šemu koju na
kraju obrišu. Za Redis koristiti poseban broj baze, jer se proverava invalidacija keša.
Primer za lokalne servise i aktiviran venv, iz foldera `engine`:

```powershell
$env:TEST_DATABASE_URL = "postgresql://drs:drs@localhost:5432/drs"
$env:TEST_REDIS_URL = "redis://localhost:6379/15"
python -m unittest discover -s tests -v
```
