import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getTrails } from "../api/trails";
import { slikaStaze } from "../utils/media";
import { TEZINE } from "../utils/trails";
import CountUp from "./CountUp";
import TrailImage from "./TrailImage";
import "./TrailsBento.css";

const PO_STRANI = 100;

async function sveStaze(signal) {
  const { data } = await getTrails({ page: 1, per_page: PO_STRANI }, signal);
  const ostale = await Promise.all(
    Array.from({ length: Math.max(0, data.pages - 1) }, (_, i) =>
      getTrails({ page: i + 2, per_page: PO_STRANI }, signal),
    ),
  );
  return [data, ...ostale.map((o) => o.data)].flatMap((d) => d.items);
}

// Pregled ponude: staza sa najvisom tackom, ukupne brojke i izbor tezine (isti filter kao u listi).
// Ako podaci ne stignu, blok se ne prikazuje, a lista ispod sama prijavljuje gresku.
export default function TrailsBento({ tezina, onTezina }) {
  const [staze, setStaze] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    sveStaze(controller.signal)
      .then(setStaze)
      .catch(() => !controller.signal.aborted && setStaze([]));
    return () => controller.abort();
  }, []);

  if (!staze) return <div className="pregled pregled-prazan" aria-hidden="true" />;
  if (!staze.length) return null;
  const najvisa = staze.reduce((a, b) => (b.najvisa_tacka_m > a.najvisa_tacka_m ? b : a));
  const { src, srcSet } = slikaStaze(najvisa.slika_url);
  const duzina = Math.round(staze.reduce((zbir, s) => zbir + s.duzina_km, 0));

  return (
    <section className="pregled" aria-label="Pregled ponude">
      <Link to={`/trails/${najvisa.id}`} className="pregled-polje pregled-foto otkrij" data-kursor="Pogledaj" data-talas="">
        <TrailImage src={src} srcSet={srcSet} sizes="(max-width: 1000px) max(100vw, 600px), 75vw" alt="" />
        <span className="pregled-tekst">
          <span>Najviša tačka u ponudi</span>
          <strong><CountUp value={najvisa.najvisa_tacka_m} /> m</strong>
          <span>{najvisa.naziv}</span>
        </span>
      </Link>
      <dl className="pregled-polje pregled-brojke otkrij">
        <div>
          <dt>Ukupno staza</dt>
          <dd><CountUp value={staze.length} /></dd>
        </div>
        <div>
          <dt>Kilometara</dt>
          <dd><CountUp value={duzina} /></dd>
        </div>
      </dl>
      {Object.entries(TEZINE).map(([k, naziv]) => (
        <button
          key={k}
          type="button"
          className={`pregled-polje pregled-tezina otkrij tezina-${k.toLowerCase()}`}
          aria-pressed={tezina === k}
          onClick={() => onTezina(tezina === k ? "" : k)}
        >
          <span className="pregled-broj">{staze.filter((s) => s.tezina === k).length}</span>
          <span>{naziv}</span>
        </button>
      ))}
    </section>
  );
}
