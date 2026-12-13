// Vlasnik: Aleksandar
import { useCallback, useEffect, useState } from "react";
import { deleteUser, getUsers } from "../api/admin";
import Modal from "../components/Modal";
import { useAuth } from "../context/AuthContext";
import { formatDatum, imgUrl, nazivUloge, NAZIVI_ULOGA, porukaGreske } from "../utils/format";
import "./AdminUsers.css";

const PO_STRANI = 20;

// Issue #11: lista korisnika (pretraga, filter po ulozi, paginacija) i brisanje naloga.
// Admin ne moze da obrise sebe ni drugog admina (server vraca 400/403), pa dugme za njih ne postoji.
export default function AdminUsers() {
  const { user: ja } = useAuth();
  const [unos, setUnos] = useState("");
  const [filter, setFilter] = useState({ q: "", uloga: "", page: 1 });
  const [podaci, setPodaci] = useState({ items: [], total: 0, page: 1, pages: 0 });
  const [osvezi, setOsvezi] = useState(0);
  const [ucitano, setUcitano] = useState(null);
  const [greska, setGreska] = useState("");
  const [poruka, setPoruka] = useState("");
  const [zaBrisanje, setZaBrisanje] = useState(null);
  const [brise, setBrise] = useState(false);
  const [greskaBrisanja, setGreskaBrisanja] = useState("");

  // lista se ucitava kad se promeni filter ili posle brisanja (osvezi)
  const kljuc = `${filter.q}|${filter.uloga}|${filter.page}|${osvezi}`;
  const ucitava = ucitano !== kljuc;

  useEffect(() => {
    let aktivno = true; // odgovor zastarele pretrage se odbacuje
    const params = { page: filter.page, per_page: PO_STRANI };
    if (filter.q) params.q = filter.q;
    if (filter.uloga) params.uloga = filter.uloga;
    getUsers(params)
      .then((res) => {
        if (!aktivno) return;
        // posle brisanja poslednjeg reda na strani, idi na prethodnu
        if (res.data.items.length === 0 && filter.page > 1 && res.data.pages > 0) {
          setFilter((f) => ({ ...f, page: res.data.pages }));
          return;
        }
        setPodaci(res.data);
        setGreska("");
        setUcitano(kljuc);
      })
      .catch((err) => {
        if (!aktivno) return;
        setGreska(porukaGreske(err));
        setUcitano(kljuc);
      });
    return () => {
      aktivno = false;
    };
  }, [filter, kljuc]);

  // pretraga krece 300 ms posle poslednjeg slova
  useEffect(() => {
    const t = setTimeout(() => {
      const q = unos.trim();
      setFilter((f) => (f.q === q ? f : { ...f, q, page: 1 }));
    }, 300);
    return () => clearTimeout(t);
  }, [unos]);

  const zatvoriModal = useCallback(() => {
    if (brise) return;
    setZaBrisanje(null);
    setGreskaBrisanja("");
  }, [brise]);

  const potvrdiBrisanje = async () => {
    setBrise(true);
    setGreskaBrisanja("");
    try {
      await deleteUser(zaBrisanje.id);
      setPoruka(`Korisnik ${zaBrisanje.ime} ${zaBrisanje.prezime} je obrisan.`);
      setZaBrisanje(null);
      setOsvezi((n) => n + 1);
    } catch (err) {
      // 404: vec obrisan (npr. u drugom tabu), osvezi listu
      if (err.response?.status === 404) {
        setZaBrisanje(null);
        setPoruka("Korisnik je već obrisan.");
        setOsvezi((n) => n + 1);
      } else {
        setGreskaBrisanja(porukaGreske(err));
      }
    } finally {
      setBrise(false);
    }
  };

  const mozeBrisanje = (k) => k.id !== ja?.id && k.uloga !== "ADMIN";

  return (
    <section className="admin-korisnici">
      <h1>Korisnici</h1>

      <div className="card admin-filteri">
        <div className="polje">
          <label htmlFor="pretraga">Pretraga</label>
          <input
            id="pretraga"
            type="search"
            placeholder="Ime, prezime ili email"
            value={unos}
            maxLength={100}
            onChange={(e) => setUnos(e.target.value)}
          />
        </div>
        <div className="polje">
          <label htmlFor="uloga">Uloga</label>
          <select
            id="uloga"
            value={filter.uloga}
            onChange={(e) => setFilter((f) => ({ ...f, uloga: e.target.value, page: 1 }))}
          >
            <option value="">Sve uloge</option>
            {Object.entries(NAZIVI_ULOGA).map(([k, naziv]) => (
              <option key={k} value={k}>{naziv}</option>
            ))}
          </select>
        </div>
      </div>

      {poruka && <p className="poruka-uspeha" role="status">{poruka}</p>}
      {greska && <p className="poruka-greske" role="alert">{greska}</p>}

      <div className="card admin-tabela-okvir">
        <table className="admin-tabela">
          <thead>
            <tr>
              <th>Ime</th>
              <th>Prezime</th>
              <th>Email</th>
              <th>Uloga</th>
              <th>Registrovan</th>
              <th aria-label="Akcije" />
            </tr>
          </thead>
          <tbody>
            {podaci.items.map((k) => (
              <tr key={k.id}>
                <td>
                  <span className="admin-ime">
                    <img src={imgUrl(k.slika_url)} alt="" className="admin-avatar" />
                    {k.ime}
                  </span>
                </td>
                <td>{k.prezime}</td>
                <td>{k.email}</td>
                <td>
                  <span className={`oznaka-uloge uloga-${k.uloga.toLowerCase()}`}>{nazivUloge(k.uloga)}</span>
                </td>
                <td>{formatDatum(k.created_at)}</td>
                <td className="admin-akcije">
                  {k.id === ja?.id ? (
                    <span className="admin-sporedno">Vi</span>
                  ) : mozeBrisanje(k) ? (
                    <button
                      type="button"
                      className="btn btn-opasno btn-malo"
                      onClick={() => {
                        setPoruka("");
                        setZaBrisanje(k);
                      }}
                    >
                      Obriši
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!ucitava && podaci.items.length === 0 && !greska && (
          <p className="center admin-sporedno">Nema korisnika za zadatu pretragu.</p>
        )}
        {ucitava && podaci.items.length === 0 && <p className="center admin-sporedno">Učitavanje...</p>}
      </div>

      <div className="admin-strane">
        <span className="admin-sporedno">Ukupno: {podaci.total}</span>
        {podaci.pages > 1 && (
          <div className="admin-strane-dugmad">
            <button
              type="button"
              className="btn btn-sporedno"
              disabled={ucitava || podaci.page <= 1}
              onClick={() => setFilter((f) => ({ ...f, page: podaci.page - 1 }))}
            >
              Prethodna
            </button>
            <span>Strana {podaci.page} od {podaci.pages}</span>
            <button
              type="button"
              className="btn btn-sporedno"
              disabled={ucitava || podaci.page >= podaci.pages}
              onClick={() => setFilter((f) => ({ ...f, page: podaci.page + 1 }))}
            >
              Sledeća
            </button>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(zaBrisanje)}
        title="Brisanje korisnika"
        onClose={zatvoriModal}
        actions={
          <>
            <button type="button" className="btn btn-sporedno" onClick={zatvoriModal} disabled={brise}>
              Otkaži
            </button>
            <button type="button" className="btn btn-opasno" onClick={potvrdiBrisanje} disabled={brise}>
              {brise ? "Brisanje..." : "Obriši"}
            </button>
          </>
        }
      >
        {zaBrisanje && (
          <>
            <p>
              Da li sigurno želite da obrišete nalog korisnika{" "}
              <strong>{zaBrisanje.ime} {zaBrisanje.prezime}</strong> ({zaBrisanje.email})?
            </p>
            <p className="admin-sporedno">
              Brišu se i svi njegovi podaci (staze, ocene, komentari, zahtevi). Ovo ne može da se poništi.
            </p>
            {greskaBrisanja && <p className="poruka-greske" role="alert">{greskaBrisanja}</p>}
          </>
        )}
      </Modal>
    </section>
  );
}
