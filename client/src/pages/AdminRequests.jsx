// Vlasnik: Aleksandar
import { useCallback, useEffect, useState } from "react";
import { approveRequest, getRoleRequests, rejectRequest } from "../api/admin";
import Modal from "../components/Modal";
import { useSocket } from "../context/SocketContext";
import { greskePolja, porukaGreske } from "../utils/format";
import "./AdminUsers.css"; // zajednicki izgled admin tabela
import "./AdminRequests.css";

const STATUSI = { NA_CEKANJU: "Na čekanju", ODOBREN: "Odobren", ODBIJEN: "Odbijen" };
const RAZLOG_MIN = 5;
const RAZLOG_MAX = 500;

const datumVreme = (iso) => (iso ? new Date(iso).toLocaleString("sr-RS") : "");
const proveriRazlog = (r) =>
  r.trim().length < RAZLOG_MIN
    ? `Razlog je obavezan (najmanje ${RAZLOG_MIN} znakova).`
    : r.trim().length > RAZLOG_MAX
      ? `Razlog može imati najviše ${RAZLOG_MAX} znakova.`
      : "";

// Issue #10 + #12: lista zahteva za ulogu autora, novi stizu uzivo (role_request_new),
// Odobri odmah, Odbij preko modala sa obaveznim razlogom. Korisnik dobija imejl i dogadjaj.
export default function AdminRequests() {
  const socket = useSocket();
  const [status, setStatus] = useState("NA_CEKANJU");
  const [zahtevi, setZahtevi] = useState([]);
  const [osvezi, setOsvezi] = useState(0);
  const [ucitano, setUcitano] = useState(null);
  const [greska, setGreska] = useState("");
  const [poruka, setPoruka] = useState("");
  const [radi, setRadi] = useState(null); // id zahteva koji se upravo odobrava
  const [zaOdbijanje, setZaOdbijanje] = useState(null);
  const [razlog, setRazlog] = useState("");
  const [greskaRazloga, setGreskaRazloga] = useState("");
  const [odbija, setOdbija] = useState(false);

  const kljuc = `${status}|${osvezi}`;
  const ucitava = ucitano !== kljuc;

  useEffect(() => {
    let aktivno = true;
    getRoleRequests(status)
      .then((res) => {
        if (!aktivno) return;
        setZahtevi(res.data);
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
  }, [status, kljuc]);

  // novi zahtev se dodaje na vrh bez osvezavanja (samo ako odgovara filteru)
  useEffect(() => {
    if (!socket) return;
    const naNovi = (z) => {
      if (status && z.status !== status) return;
      setZahtevi((p) => (p.some((x) => x.id === z.id) ? p : [z, ...p]));
    };
    socket.on("role_request_new", naNovi);
    return () => socket.off("role_request_new", naNovi);
  }, [socket, status]);

  // posle odluke: red nestaje iz "Na čekanju", u ostalim prikazima dobija novi status
  const zameni = (z) =>
    setZahtevi((p) =>
      status && z.status !== status ? p.filter((x) => x.id !== z.id) : p.map((x) => (x.id === z.id ? z : x))
    );

  // 404 ili 409: zahtev je obrisan ili ga je resio drugi admin, lista se osvezava
  const zastareo = (err) => {
    if (![404, 409].includes(err.response?.status)) return false;
    setPoruka("");
    setGreska(`${porukaGreske(err)}. Lista je osvežena.`);
    setOsvezi((n) => n + 1);
    return true;
  };

  const odobri = async (z) => {
    setRadi(z.id);
    setPoruka("");
    setGreska("");
    try {
      const res = await approveRequest(z.id);
      zameni(res.data);
      setPoruka(`Zahtev korisnika ${z.ime} ${z.prezime} je odobren. Korisnik je sada autor.`);
    } catch (err) {
      if (!zastareo(err)) setGreska(porukaGreske(err));
    } finally {
      setRadi(null);
    }
  };

  const otvoriOdbijanje = (z) => {
    setPoruka("");
    setGreska("");
    setRazlog("");
    setGreskaRazloga("");
    setZaOdbijanje(z);
  };

  const zatvoriModal = useCallback(() => {
    if (!odbija) setZaOdbijanje(null);
  }, [odbija]);

  const potvrdiOdbijanje = async (e) => {
    e.preventDefault();
    const g = proveriRazlog(razlog);
    setGreskaRazloga(g);
    if (g) return;
    setOdbija(true);
    try {
      const res = await rejectRequest(zaOdbijanje.id, razlog.trim());
      zameni(res.data);
      setPoruka(`Zahtev korisnika ${zaOdbijanje.ime} ${zaOdbijanje.prezime} je odbijen.`);
      setZaOdbijanje(null);
    } catch (err) {
      if (zastareo(err)) setZaOdbijanje(null);
      else setGreskaRazloga(greskePolja(err).razlog || porukaGreske(err));
    } finally {
      setOdbija(false);
    }
  };

  return (
    <section className="admin-zahtevi">
      <h1>Zahtevi za ulogu autora</h1>
      <p className="admin-sporedno">Novi zahtevi se pojavljuju ovde bez osvežavanja stranice.</p>

      <div className="admin-zahtevi-filter" role="group" aria-label="Status zahteva">
        {[["NA_CEKANJU", "Na čekanju"], ["ODOBREN", "Odobreni"], ["ODBIJEN", "Odbijeni"], ["", "Svi"]].map(
          ([k, naziv]) => (
            <button
              key={k || "svi"}
              type="button"
              className={`btn btn-malo${status === k ? "" : " btn-sporedno"}`}
              aria-pressed={status === k}
              onClick={() => {
                setPoruka("");
                setGreska("");
                setStatus(k);
              }}
            >
              {naziv}
            </button>
          )
        )}
      </div>

      {poruka && <p className="poruka-uspeha" role="status">{poruka}</p>}
      {greska && <p className="poruka-greske" role="alert">{greska}</p>}

      <div className="card admin-tabela-okvir">
        <table className="admin-tabela">
          <thead>
            <tr>
              <th>Korisnik</th>
              <th>Email</th>
              <th>Poslat</th>
              <th>Status</th>
              <th>Rešen</th>
              <th aria-label="Akcije" />
            </tr>
          </thead>
          <tbody>
            {zahtevi.map((z) => (
              <tr key={z.id}>
                <td>{z.ime} {z.prezime}</td>
                <td>{z.email}</td>
                <td>{datumVreme(z.created_at)}</td>
                <td>
                  <span className={`oznaka-statusa status-${z.status.toLowerCase()}`}>{STATUSI[z.status]}</span>
                  {z.razlog && <div className="admin-razlog" title={z.razlog}>{z.razlog}</div>}
                </td>
                <td>{datumVreme(z.decided_at)}</td>
                <td className="admin-akcije">
                  {z.status === "NA_CEKANJU" && (
                    <span className="admin-zahtevi-dugmad">
                      <button
                        type="button"
                        className="btn btn-malo"
                        disabled={radi !== null}
                        onClick={() => odobri(z)}
                      >
                        {radi === z.id ? "Odobravanje..." : "Odobri"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-opasno btn-malo"
                        disabled={radi !== null}
                        onClick={() => otvoriOdbijanje(z)}
                      >
                        Odbij
                      </button>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!ucitava && zahtevi.length === 0 && !greska && (
          <p className="center admin-sporedno">
            {status === "NA_CEKANJU" ? "Nema zahteva na čekanju." : "Nema zahteva."}
          </p>
        )}
        {ucitava && zahtevi.length === 0 && <p className="center admin-sporedno">Učitavanje...</p>}
      </div>

      <Modal
        open={Boolean(zaOdbijanje)}
        title="Odbijanje zahteva"
        onClose={zatvoriModal}
        actions={
          <>
            <button type="button" className="btn btn-sporedno" onClick={zatvoriModal} disabled={odbija}>
              Otkaži
            </button>
            <button type="submit" form="forma-odbijanja" className="btn btn-opasno" disabled={odbija}>
              {odbija ? "Slanje..." : "Odbij zahtev"}
            </button>
          </>
        }
      >
        {zaOdbijanje && (
          <form id="forma-odbijanja" onSubmit={potvrdiOdbijanje} noValidate>
            <p>
              Zahtev korisnika <strong>{zaOdbijanje.ime} {zaOdbijanje.prezime}</strong> ({zaOdbijanje.email}).
              Razlog će dobiti imejlom i videti na profilu.
            </p>
            <div className={`polje${greskaRazloga ? " ima-gresku" : ""}`}>
              <label htmlFor="razlog">Razlog odbijanja</label>
              <textarea
                id="razlog"
                rows={4}
                maxLength={RAZLOG_MAX}
                value={razlog}
                autoFocus
                onChange={(e) => {
                  setRazlog(e.target.value);
                  if (greskaRazloga) setGreskaRazloga("");
                }}
              />
              <span className="admin-sporedno">{razlog.trim().length}/{RAZLOG_MAX}</span>
              {greskaRazloga && <span className="greska-polja" role="alert">{greskaRazloga}</span>}
            </div>
          </form>
        )}
      </Modal>
    </section>
  );
}
