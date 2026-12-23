import { useEffect, useState } from "react";
import { getTrails } from "../api/trails";
import TrailCard from "./TrailCard";

const BROJ = 3;

// Prvo staze sa istog masiva, pa ako ih nema dovoljno, staze iste tezine
export default function SimilarTrails({ staza }) {
  const { id, masiv, tezina } = staza;
  const [slicne, setSlicne] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    const trazi = (filter) => getTrails({ ...filter, page: 1, per_page: BROJ + 1 }, controller.signal);
    Promise.all([trazi({ masiv }), trazi({ tezina })])
      .then((odgovori) => {
        const poId = new Map(odgovori.flatMap((o) => o.data.items).map((s) => [s.id, s]));
        poId.delete(id);
        setSlicne([...poId.values()].slice(0, BROJ));
      })
      .catch(() => {}); // dodatak uz stazu: bez njega strana i dalje radi
    return () => controller.abort();
  }, [id, masiv, tezina]);

  if (!slicne.length) return null;
  return (
    <section className="staza-slicne">
      <h2>Slične staze</h2>
      <div className="staze-mreza">
        {slicne.map((s) => (
          <TrailCard key={s.id} staza={s} sizes="(max-width: 760px) 130vw, 45vw" />
        ))}
      </div>
    </section>
  );
}
