import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { getTrails } from "../api/trails";
import FormField from "../components/FormField";
import TrailCard from "../components/TrailCard";
import TrailsBento from "../components/TrailsBento";
import TrailsHero from "../components/TrailsHero";
import { useAuth } from "../context/AuthContext";
import { porukaGreske } from "../utils/format";
import { TEZINE } from "../utils/trails";
import "./Trails.css";

const izParametara = (params) => ({
  q: params.get("q") || "",
  masiv: params.get("masiv") || "",
  tezina: params.get("tezina") || "",
});

function ListaStaza({ params, setParams }) {
  const { hasRole } = useAuth();
  const location = useLocation();
  const pretraga = params.toString();
  const [unos, setUnos] = useState(() => izParametara(params));
  const [podaci, setPodaci] = useState({ items: [], total: 0, page: 1, pages: 0 });
  const [ucitano, setUcitano] = useState(null);
  const [greska, setGreska] = useState("");
  const [osvezi, setOsvezi] = useState(0);
  const ucitava = ucitano !== osvezi;

  useEffect(() => {
    const filteri = new URLSearchParams(pretraga);
    const brojStrane = Number(filteri.get("page") || 1);
    const page =
      Number.isInteger(brojStrane) && brojStrane > 0 && brojStrane <= 2147483647 ? brojStrane : 1;
    const controller = new AbortController();
    getTrails({ ...izParametara(filteri), page, per_page: 12 }, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setPodaci(res.data);
          setGreska("");
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) setGreska(porukaGreske(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setUcitano(osvezi);
      });
    return () => controller.abort();
  }, [pretraga, osvezi]);

  const trazi = (e) => {
    e.preventDefault();
    setParams(
      Object.fromEntries(
        Object.entries(unos)
          .map(([k, v]) => [k, v.trim()])
          .filter(([, v]) => v),
      ),
    );
  };
  const promeniStranu = (page) => {
    const novi = new URLSearchParams(params);
    novi.set("page", String(page));
    setParams(novi);
  };

  return (
    <section className="staze" id="lista">
      <div className="staze-zaglavlje">
        <h2>{params.get("masiv") || "Sve staze"}</h2>
        {hasRole("AUTOR") && (
          <Link to="/trails/new" className="btn">
            Dodaj stazu
          </Link>
        )}
      </div>
      {location.state?.poruka && (
        <p className="poruka-uspeha poruka-plutajuca" role="status">
          {location.state.poruka}
        </p>
      )}
      <form className="staze-filteri" onSubmit={trazi}>
        <FormField
          label="Pretraga po nazivu"
          name="q"
          type="search"
          maxLength={100}
          value={unos.q}
          onChange={(e) => setUnos({ ...unos, q: e.target.value })}
        />
        <FormField
          label="Planinski masiv"
          name="masiv"
          placeholder="npr. Stara planina"
          maxLength={100}
          value={unos.masiv}
          onChange={(e) => setUnos({ ...unos, masiv: e.target.value })}
        />
        <FormField
          label="Težina"
          name="tezina"
          as="select"
          value={unos.tezina}
          onChange={(e) => setUnos({ ...unos, tezina: e.target.value })}
        >
          <option value="">Sve težine</option>
          {Object.entries(TEZINE).map(([k, naziv]) => (
            <option key={k} value={k}>
              {naziv}
            </option>
          ))}
        </FormField>
        <div className="staze-filter-dugmad">
          <button className="btn" type="submit">
            Pretraži
          </button>
          <button
            className="btn btn-sporedno"
            type="button"
            onClick={() => {
              setUnos({ q: "", masiv: "", tezina: "" });
              setParams({});
            }}
          >
            Poništi
          </button>
        </div>
      </form>
      {ucitava ? (
        <p className="center" role="status">
          Učitavanje staza...
        </p>
      ) : greska ? (
        <div className="poruka-greske" role="alert">
          <p>{greska}</p>
          <button className="btn btn-sporedno" onClick={() => setOsvezi((n) => n + 1)}>
            Pokušaj ponovo
          </button>
        </div>
      ) : (
        <>
          <p className="staza-sporedno">Pronađeno staza: {podaci.total}</p>
          {podaci.items.length ? (
            <div className="staze-mreza">
              {podaci.items.map((s, i, sve) => (
                <TrailCard key={s.id} staza={s} sizes={i === sve.length - 1 && i % 2 === 0 ? "100vw" : undefined} />
              ))}
            </div>
          ) : (
            <div className="card center">
              <h3>Nema staza za ovaj izbor</h3>
              <p>Promenite pretragu ili poništite filtere.</p>
              {podaci.page > 1 && (
                <button className="btn" onClick={() => promeniStranu(1)}>
                  Prva strana
                </button>
              )}
            </div>
          )}
          {podaci.pages > 1 && (
            <nav className="staze-strane" aria-label="Stranice staza">
              <button
                className="btn btn-sporedno"
                disabled={podaci.page <= 1}
                onClick={() => promeniStranu(podaci.page - 1)}
              >
                Prethodna
              </button>
              <span>
                Strana {podaci.page} od {podaci.pages}
              </span>
              <button
                className="btn btn-sporedno"
                disabled={podaci.page >= podaci.pages}
                onClick={() => promeniStranu(podaci.page + 1)}
              >
                Sledeća
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}

export default function TrailsList() {
  const [params, setParams] = useSearchParams();
  const izaberi = (filter) => {
    setParams(filter);
    requestAnimationFrame(() => document.getElementById("lista")?.scrollIntoView());
  };
  return (
    <>
      <TrailsHero masiv={params.get("masiv") || ""} onMasiv={(masiv) => izaberi(masiv ? { masiv } : {})} />
      <TrailsBento tezina={params.get("tezina") || ""} onTezina={(tezina) => izaberi(tezina ? { tezina } : {})} />
      <ListaStaza key={params.toString()} params={params} setParams={setParams} />
    </>
  );
}
