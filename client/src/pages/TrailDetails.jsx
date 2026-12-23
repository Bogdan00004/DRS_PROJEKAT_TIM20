import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { deleteTrail, getTrail } from "../api/trails";
import Modal from "../components/Modal";
import TrailImage from "../components/TrailImage";
import TrailActions from "../components/TrailActions";
import TrailComments from "../components/TrailComments";
import { useAuth } from "../context/AuthContext";
import { formatDatum, imgUrl, porukaGreske } from "../utils/format";
import { formatOcena, formatTrajanje, OZNAKE, TEZINE, TIPOVI } from "../utils/trails";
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
  const stavke = [
    ["Tip staze", TIPOVI[staza.tip] || staza.tip],
    ["Dužina", `${staza.duzina_km} km`],
    ["Ukupan uspon", `${staza.uspon_m} m`],
    ["Najviša tačka", `${staza.najvisa_tacka_m} m`],
    ["Trajanje", formatTrajanje(staza.trajanje_min)],
    ["Veličina grupe", staza.velicina_grupe],
    ["Sezona", staza.sezona],
    ["Polazak", staza.doba_dana],
    ["Koordinate vrha", `${staza.vrh_lat}, ${staza.vrh_lon}`],
  ];

  return (
    <article className="staza-detalji">
      <Link to="/trails">Sve staze</Link>
      <header className="staze-zaglavlje">
        <div>
          <p className="staza-sporedno">{staza.masiv}</p>
          <h1>{staza.naziv}</h1>
        </div>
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
      </header>
      <TrailImage
        src={staza.slika_url ? imgUrl(staza.slika_url) : ""}
        alt={staza.naziv}
        className="staza-naslovna"
      />
      <div className="staza-info-red">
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
      </div>
      <section className="card staza-odeljak">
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
      <section className="card staza-odeljak">
        <h2>Oprema i oznake</h2>
        <p className="staza-tekst">{staza.oprema}</p>
        <div className="staza-oznake">
          {oznake.map(([k, naziv]) => (
            <span className="staza-oznaka" key={k}>
              {naziv}
            </span>
          ))}
        </div>
      </section>
      <section className="card staza-odeljak">
        <h2>Deonice</h2>
        <ol className="staza-deonice">
          {staza.koraci.map((k) => (
            <li key={k.id} className="staza-tekst">
              {k.opis}
            </li>
          ))}
        </ol>
      </section>
      {/* Ovde se dodaju WeatherWidget, TrailLogs i FollowButton sa trailId={staza.id}. */}
      <TrailActions key={`${staza.id}:${user?.id || "gost"}`} staza={staza} onChange={setStaza} />
      <TrailComments key={staza.id} trailId={staza.id} />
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
