import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { createComment, getComments } from "../api/trails";
import { useAuth } from "../context/AuthContext";
import { formatDatum, greskePolja, imgUrl, porukaGreske } from "../utils/format";
import { proveri, slika, tekst } from "../utils/validators";
import FormField from "./FormField";
import TrailImage from "./TrailImage";

const PRAZNO = { naslov: "", tekst: "" };

export default function TrailComments({ trailId }) {
  const { user, hasRole } = useAuth();
  const [page, setPage] = useState(1);
  const [osvezi, setOsvezi] = useState(0);
  const [ucitano, setUcitano] = useState("");
  const [lista, setLista] = useState({ items: [], total: 0, pages: 0 });
  const [greskaListe, setGreskaListe] = useState("");
  const [podaci, setPodaci] = useState(PRAZNO);
  const [fajl, setFajl] = useState(null);
  const [greske, setGreske] = useState({});
  const [greska, setGreska] = useState("");
  const [poruka, setPoruka] = useState("");
  const [salje, setSalje] = useState(false);
  const izbor = useRef(null);
  const kljuc = `${trailId}:${page}:${osvezi}`;
  const ucitava = ucitano !== kljuc;

  useEffect(() => {
    const controller = new AbortController();
    getComments(trailId, { page, per_page: 10 }, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setLista(res.data);
          setGreskaListe("");
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) setGreskaListe(porukaGreske(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setUcitano(kljuc);
      });
    return () => controller.abort();
  }, [trailId, page, kljuc]);

  const izaberi = (e) => {
    const novi = e.target.files?.[0];
    const problem = novi ? slika(novi) || (!novi.size ? "Fajl je prazan." : "") : "";
    setGreske((g) => ({ ...g, slika: problem }));
    setFajl(problem ? null : novi || null);
    if (problem) e.target.value = "";
  };
  const posalji = async (e) => {
    e.preventDefault();
    const nadjene = proveri({ naslov: tekst(200), tekst: tekst(10000) }, podaci);
    if (greske.slika) nadjene.slika = greske.slika;
    setGreske(nadjene);
    setGreska("");
    setPoruka("");
    if (Object.keys(nadjene).length) return;
    setSalje(true);
    try {
      await createComment(trailId, podaci, fajl);
      setPodaci(PRAZNO);
      setFajl(null);
      if (izbor.current) izbor.current.value = "";
      setPoruka("Komentar je dodat.");
      if (page !== 1) setPage(1);
      else setOsvezi((n) => n + 1);
    } catch (err) {
      setGreske(greskePolja(err));
      setGreska(porukaGreske(err));
    } finally {
      setSalje(false);
    }
  };

  return (
    <section className="staza-odeljak staza-komentari">
      <h2>Komentari</h2>
      <div>
      {hasRole("AUTOR", "PLANINAR") ? (
        <form onSubmit={posalji} noValidate>
          <fieldset disabled={salje} className="staza-komentar-forma">
            <FormField
              label="Naslov komentara"
              name="komentar_naslov"
              maxLength={200}
              value={podaci.naslov}
              error={greske.naslov}
              onChange={(e) => {
                setPodaci((p) => ({ ...p, naslov: e.target.value }));
                setGreske((g) => ({ ...g, naslov: "" }));
              }}
            />
            <FormField
              label="Tekst komentara"
              name="komentar_tekst"
              as="textarea"
              rows={4}
              maxLength={10000}
              value={podaci.tekst}
              error={greske.tekst}
              onChange={(e) => {
                setPodaci((p) => ({ ...p, tekst: e.target.value }));
                setGreske((g) => ({ ...g, tekst: "" }));
              }}
            />
            <div className="polje">
              <label htmlFor="komentar_slika">Slika komentara (opciono)</label>
              <input
                ref={izbor}
                id="komentar_slika"
                type="file"
                accept="image/png,image/jpeg"
                onChange={izaberi}
              />
              {greske.slika && <span className="greska-polja">{greske.slika}</span>}
              {(fajl || greske.slika) && (
                <button
                  type="button"
                  className="btn btn-sporedno"
                  onClick={() => {
                    setFajl(null);
                    setGreske((g) => ({ ...g, slika: "" }));
                    if (izbor.current) izbor.current.value = "";
                  }}
                >
                  Ukloni sliku komentara
                </button>
              )}
            </div>
            <button className="btn" type="submit">
              {salje ? "Slanje..." : "Dodaj komentar"}
            </button>
          </fieldset>
        </form>
      ) : (
        !user && (
          <p>
            <Link to="/login">Prijavite se</Link> da ostavite komentar.
          </p>
        )
      )}
      {poruka && (
        <p className="poruka-uspeha" role="status">
          {poruka}
        </p>
      )}
      {greska && (
        <p className="poruka-greske" role="alert">
          {greska}
        </p>
      )}
      {ucitava ? (
        <p role="status">Učitavanje komentara...</p>
      ) : greskaListe ? (
        <div className="poruka-greske" role="alert">
          <p>{greskaListe}</p>
          <button className="btn btn-sporedno" onClick={() => setOsvezi((n) => n + 1)}>
            Učitaj komentare ponovo
          </button>
        </div>
      ) : (
        <>
          <p className="staza-sporedno">Ukupno komentara: {lista.total}</p>
          {!lista.items.length && <p>Još nema komentara na ovoj stazi.</p>}
          {lista.items.map((k) => (
            <article className="staza-komentar" key={k.id}>
              <header>
                <img className="staza-komentar-avatar" src={imgUrl(k.user.slika_url)} alt="" />
                <strong>
                  {k.user.ime} {k.user.prezime}
                </strong>
                <time className="staza-sporedno" dateTime={k.created_at}>
                  {formatDatum(k.created_at)}
                </time>
              </header>
              <h3>{k.naslov}</h3>
              <p className="staza-tekst">{k.tekst}</p>
              {k.slika_url && (
                <TrailImage
                  className="staza-komentar-slika"
                  src={imgUrl(k.slika_url)}
                  alt={`Slika uz komentar: ${k.naslov}`}
                />
              )}
            </article>
          ))}
          {lista.pages > 1 && (
            <nav className="staze-strane" aria-label="Stranice komentara">
              <button
                className="btn btn-sporedno"
                disabled={page <= 1}
                onClick={() => setPage((n) => n - 1)}
              >
                Prethodni komentari
              </button>
              <span>
                Strana {page} od {lista.pages}
              </span>
              <button
                className="btn btn-sporedno"
                disabled={page >= lista.pages}
                onClick={() => setPage((n) => n + 1)}
              >
                Sledeći komentari
              </button>
            </nav>
          )}
        </>
      )}
      </div>
    </section>
  );
}
