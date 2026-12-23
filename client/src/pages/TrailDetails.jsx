import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { deleteTrail, getTrail } from "../api/trails";
import CountUp from "../components/CountUp";
import Modal from "../components/Modal";
import SimilarTrails from "../components/SimilarTrails";
import TrailImage from "../components/TrailImage";
import TrailActions from "../components/TrailActions";
import TrailComments from "../components/TrailComments";
import TrailStages from "../components/TrailStages";
import TrailPeak from "../components/TrailPeak";
import { useAuth } from "../context/AuthContext";
import { formatDatum, porukaGreske } from "../utils/format";
import { slikaStaze } from "../utils/media";
import { formatOcena, formatSati, OZNAKE, TEZINE, TIPOVI } from "../utils/trails";
import "./Trails.css";

export default function TrailDetails() {
  const { id } = useParams();
  const { user, hasRole } = useAuth();
  const navigate = useNavigate();
  const [staza, setStaza] = useState(null);
  const [greska, setGreska] = useState("");
  const [ucitano, setUcitano] = useState(null);
  const [osvezi, setOsvezi] = useState(0);
  const [potvrda, setPotvrda] = useState(false);
  const [brise, setBrise] = useState(false);
  const [greskaBrisanja, setGreskaBrisanja] = useState("");
  const kljuc = `${id}:${user?.id || ""}:${osvezi}`;
  const ucitava = ucitano !== kljuc;

  useEffect(() => {
    const controller = new AbortController();
    getTrail(id, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setStaza(res.data);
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
  }, [id, user?.id, kljuc]);

  const zatvori = useCallback(() => {
    if (!brise) {
      setPotvrda(false);
      setGreskaBrisanja("");
    }
  }, [brise]);
  const obrisi = async () => {
    setBrise(true);
    setGreskaBrisanja("");
    try {
      await deleteTrail(id);
      navigate("/trails", { replace: true, state: { poruka: "Staza je obrisana." } });
    } catch (err) {
      if (err.response?.status === 404) navigate("/trails", { replace: true });
      else setGreskaBrisanja(porukaGreske(err));
    } finally {
      setBrise(false);
    }
  };

  if (ucitava)
    return (
      <p className="center" role="status">
        Učitavanje staze...
      </p>
    );
  if (greska)
    return (
      <section>
        <Link to="/trails">Sve staze</Link>
        <div className="poruka-greske" role="alert">
          <p>{greska}</p>
          <button className="btn btn-sporedno" onClick={() => setOsvezi((n) => n + 1)}>
            Pokušaj ponovo
          </button>
        </div>
      </section>
    );
  if (!staza) return null;
  const moje = hasRole("AUTOR") && user.id === staza.author_id;
  const oznake = Object.entries(OZNAKE).filter(([k]) => staza[k]);
  const { src, srcSet } = slikaStaze(staza.slika_url);
  const glavne = [
    ["Dužina", staza.duzina_km, "km"],
    ["Ukupan uspon", staza.uspon_m, "m"],
    ["Najviša tačka", staza.najvisa_tacka_m, "m"],
    ["Trajanje", formatSati(staza.trajanje_min), "h"],
  ];
  const stavke = [
    ["Tip staze", TIPOVI[staza.tip] || staza.tip],
    ["Veličina grupe", staza.velicina_grupe],
    ["Sezona", staza.sezona],
    ["Polazak", staza.doba_dana],
  ];

  return (
    <article className="staza-detalji">
      <header className="staza-vrh puna-sirina">
        <TrailImage src={src} srcSet={srcSet} sizes="max(100vw, 150vh)" alt={staza.naziv} className="staza-naslovna" loading="eager" />
        <div className="staza-vrh-tekst">
          <p>{staza.masiv}</p>
          <h1>
            <span className="maska"><span>{staza.naziv}</span></span>
          </h1>
        </div>
      </header>
      <div className="staza-info-red">
        <Link to="/trails">Sve staze</Link>
        <span className={`staza-oznaka tezina-${staza.tezina.toLowerCase()}`}>
          {TEZINE[staza.tezina] || staza.tezina}
        </span>
        <span>Ocena: {formatOcena(staza.prosecna_ocena)}</span>
        <span>Omiljena: {staza.broj_omiljenih}</span>
        <span>
          Autor:{" "}
          <Link to={`/authors/${staza.author.id}`}>
            {staza.author.ime} {staza.author.prezime}
          </Link>
        </span>
        <span className="staza-sporedno">Objavljeno {formatDatum(staza.created_at)}</span>
        {moje && (
          <div className="staza-dugmad">
            <Link className="btn" to={`/trails/${id}/edit`}>
              Izmeni stazu
            </Link>
            <button className="btn btn-opasno" onClick={() => setPotvrda(true)}>
              Obriši stazu
            </button>
          </div>
        )}
      </div>
      <dl className="staza-brojke">
        {glavne.map(([naziv, vrednost, jedinica]) => (
          <div key={naziv} className="otkrij">
            <dt>{naziv}</dt>
            <dd>
              <CountUp value={vrednost} /><small> {jedinica}</small>
            </dd>
          </div>
        ))}
      </dl>
      <section className="staza-odeljak">
        <h2>O stazi</h2>
        <dl className="staza-podaci">
          {stavke.map(([naziv, vrednost]) => (
            <div key={naziv}>
              <dt>{naziv}</dt>
              <dd>{vrednost}</dd>
            </div>
          ))}
        </dl>
      </section>
      <TrailPeak staza={staza} />
      <section className="staza-odeljak">
        <h2>Oprema i oznake</h2>
        <div>
          <p className="staza-tekst staza-krupno">{staza.oprema}</p>
          <div className="staza-oznake">
            {oznake.map(([k, naziv]) => (
              <span className="staza-oznaka" key={k}>
                {naziv}
              </span>
            ))}
          </div>
        </div>
      </section>
      <TrailStages koraci={staza.koraci} />
      {/* Ovde se dodaju WeatherWidget, TrailLogs i FollowButton sa trailId={staza.id}. */}
      <TrailActions key={`${staza.id}:${user?.id || "gost"}`} staza={staza} onChange={setStaza} />
      <TrailComments key={staza.id} trailId={staza.id} />
      <SimilarTrails key={`slicne-${staza.id}`} staza={staza} />
      <Modal
        open={potvrda}
        title="Brisanje staze"
        onClose={zatvori}
        actions={
          <>
            <button className="btn btn-sporedno" onClick={zatvori} disabled={brise}>
              Otkaži
            </button>
            <button className="btn btn-opasno" onClick={obrisi} disabled={brise}>
              {brise ? "Brisanje..." : "Potvrdi brisanje"}
            </button>
          </>
        }
      >
        <p>
          Obrisati stazu <strong>{staza.naziv}</strong> i sve povezane zapise?
        </p>
        {greskaBrisanja && (
          <p className="poruka-greske" role="alert">
            {greskaBrisanja}
          </p>
        )}
      </Modal>
    </article>
  );
}
