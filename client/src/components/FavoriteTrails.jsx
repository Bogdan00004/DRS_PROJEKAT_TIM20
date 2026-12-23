import { useEffect, useState } from "react";
import { getFavorites, removeFavorite } from "../api/trails";
import { useAuth } from "../context/AuthContext";
import { porukaGreske } from "../utils/format";
import TrailCard from "./TrailCard";
import "../pages/Trails.css";

export default function FavoriteTrails() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [osvezi, setOsvezi] = useState(0);
  const [ucitano, setUcitano] = useState("");
  const [podaci, setPodaci] = useState({ items: [], total: 0, pages: 0 });
  const [greska, setGreska] = useState("");
  const [greskaBrisanja, setGreskaBrisanja] = useState("");
  const [brise, setBrise] = useState(null);
  const kljuc = `${user.id}:${page}:${osvezi}`;
  const ucitava = ucitano !== kljuc;

  useEffect(() => {
    const controller = new AbortController();
    getFavorites({ page, per_page: 12 }, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          if (!res.data.items.length && page > 1) {
            setPage(Math.max(1, res.data.pages));
            return;
          }
          setPodaci(res.data);
          setGreska("");
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) setGreska(porukaGreske(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setUcitano(kljuc);
      });
    return () => controller.abort();
  }, [page, kljuc]);

  const ukloni = async (id) => {
    setBrise(id);
    setGreskaBrisanja("");
    try {
      await removeFavorite(id);
      if (podaci.items.length === 1 && page > 1) setPage((n) => n - 1);
      else setOsvezi((n) => n + 1);
    } catch (err) {
      if (err.response?.status === 404) setOsvezi((n) => n + 1);
      else setGreskaBrisanja(porukaGreske(err));
    } finally {
      setBrise(null);
    }
  };

  return (
    <section className="staza-omiljene">
      <h2>Omiljene staze</h2>
      {greskaBrisanja && (
        <p className="poruka-greske" role="alert">
          {greskaBrisanja}
        </p>
      )}
      {ucitava ? (
        <p role="status">Učitavanje omiljenih staza...</p>
      ) : greska ? (
        <div className="poruka-greske" role="alert">
          <p>{greska}</p>
          <button className="btn btn-sporedno" onClick={() => setOsvezi((n) => n + 1)}>
            Učitaj omiljene ponovo
          </button>
        </div>
      ) : (
        <>
          <p className="staza-sporedno">Ukupno: {podaci.total}</p>
          {!podaci.items.length && <p>Još niste dodali nijednu stazu u omiljene.</p>}
          <div className="staze-mreza">
            {podaci.items.map((s) => (
              <div className="staza-omiljena" key={s.id}>
                <TrailCard staza={s} />
                <button
                  className="btn btn-sporedno"
                  disabled={brise !== null}
                  onClick={() => ukloni(s.id)}
                >
                  {brise === s.id ? "Uklanjanje..." : "Ukloni iz omiljenih"}
                </button>
              </div>
            ))}
          </div>
          {podaci.pages > 1 && (
            <nav className="staze-strane" aria-label="Stranice omiljenih staza">
              <button
                className="btn btn-sporedno"
                disabled={page <= 1}
                onClick={() => setPage((n) => n - 1)}
              >
                Prethodne omiljene
              </button>
              <span>
                Strana {page} od {podaci.pages}
              </span>
              <button
                className="btn btn-sporedno"
                disabled={page >= podaci.pages}
                onClick={() => setPage((n) => n + 1)}
              >
                Sledeće omiljene
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
