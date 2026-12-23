import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { getAuthor } from "../api/trails";
import AuthorRelief from "../components/AuthorRelief";
import TrailCard from "../components/TrailCard";
import { formatDatum, imgUrl, porukaGreske } from "../utils/format";
import { formatOcena } from "../utils/trails";
import "./Trails.css";

export default function AuthorProfile() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const broj = Number(params.get("page") || 1);
  const page = Number.isInteger(broj) && broj > 0 && broj <= 2147483647 ? broj : 1;
  const [author, setAuthor] = useState(null);
  const [greska, setGreska] = useState("");
  const [ucitano, setUcitano] = useState("");
  const [osvezi, setOsvezi] = useState(0);
  const kljuc = `${id}:${page}:${osvezi}`;

  useEffect(() => {
    const controller = new AbortController();
    getAuthor(id, { page, per_page: 12 }, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setAuthor(res.data);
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
  }, [id, page, kljuc]);

  if (ucitano !== kljuc)
    return (
      <p className="center" role="status">
        Učitavanje autora...
      </p>
    );
  if (greska)
    return (
      <section>
        <Link to="/trails">Sve staze</Link>
        <div className="poruka-greske" role="alert">
          <p>{greska}</p>
          <button className="btn" onClick={() => setOsvezi((n) => n + 1)}>
            Pokušaj ponovo
          </button>
        </div>
      </section>
    );
  if (!author) return null;
  return (
    <section className="staza-autor">
      <Link to="/trails">Sve staze</Link>
      <header className="card staza-autor-zaglavlje">
        <img src={imgUrl(author.slika_url)} alt="Slika autora" />
        <div>
          <h1>
            {author.ime} {author.prezime}
          </h1>
          <p className="staza-sporedno">Član od {formatDatum(author.created_at)}</p>
        </div>
        <AuthorRelief id={id} brojStaza={author.broj_staza} />
      </header>
      <dl className="staza-statistika">
        <div className="card">
          <dt>Objavljenih staza</dt>
          <dd>{author.broj_staza}</dd>
        </div>
        <div className="card">
          <dt>Prosečna ocena</dt>
          <dd>{formatOcena(author.prosecna_ocena)}</dd>
        </div>
        <div className="card">
          <dt>Najviši osvojeni vrh</dt>
          <dd>
            {author.najvisi_vrh ? (
              <Link to={`/trails/${author.najvisi_vrh.id}`}>
                {author.najvisi_vrh.naziv} · {author.najvisi_vrh.najvisa_tacka_m} m
              </Link>
            ) : author.dnevnik_dostupan ? (
              "Još nema zabeleženih prelazaka."
            ) : (
              "Podatak trenutno nije dostupan."
            )}
          </dd>
        </div>
      </dl>
      <h2>Staze autora</h2>
      {!author.staze.items.length && <p>Nema staza na ovoj strani.</p>}
      <div className="staze-mreza">
        {author.staze.items.map((s) => (
          <TrailCard key={s.id} staza={s} />
        ))}
      </div>
      {author.staze.pages > 1 && (
        <nav className="staze-strane" aria-label="Stranice staza autora">
          <button
            className="btn btn-sporedno"
            disabled={page <= 1}
            onClick={() => setParams({ page: String(page - 1) })}
          >
            Prethodne staze
          </button>
          <span>
            Strana {page} od {author.staze.pages}
          </span>
          <button
            className="btn btn-sporedno"
            disabled={page >= author.staze.pages}
            onClick={() => setParams({ page: String(page + 1) })}
          >
            Sledeće staze
          </button>
        </nav>
      )}
      {page > 1 && !author.staze.items.length && (
        <button className="btn" onClick={() => setParams({})}>
          Prva strana
        </button>
      )}
    </section>
  );
}
