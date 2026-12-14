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
