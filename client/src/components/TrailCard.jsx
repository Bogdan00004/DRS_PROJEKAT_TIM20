import { Link } from "react-router-dom";
import { slikaStaze } from "../utils/media";
import { formatBroj, formatOcena, formatTrajanje, TEZINE } from "../utils/trails";
import TrailImage from "./TrailImage";

export default function TrailCard({ staza, sizes }) {
  const { src, srcSet } = slikaStaze(staza.slika_url);
  return (
    <article className="staza-kartica otkrij">
      <Link
        to={`/trails/${staza.id}`}
        className="staza-kartica-slika"
        aria-label={`Otvori stazu: ${staza.naziv}`}
        data-kursor="Pogledaj"
        data-talas=""
      >
        <TrailImage src={src} srcSet={srcSet} sizes={sizes} alt={staza.naziv} />
        <span className={`staza-oznaka tezina-${staza.tezina.toLowerCase()}`}>
          {TEZINE[staza.tezina] || staza.tezina}
        </span>
      </Link>
      <div className="staza-kartica-sadrzaj">
        <div className="staza-kartica-naslov">
          <h3>
            <Link to={`/trails/${staza.id}`}>{staza.naziv}</Link>
          </h3>
          <p>{staza.masiv}</p>
        </div>
        <dl className="staza-kratko">
          <div>
            <dt>Dužina</dt>
            <dd>{formatBroj(staza.duzina_km)} km</dd>
          </div>
          <div>
            <dt>Uspon</dt>
            <dd>{staza.uspon_m} m</dd>
          </div>
          <div>
            <dt>Trajanje</dt>
            <dd>{formatTrajanje(staza.trajanje_min)}</dd>
          </div>
          <div>
            <dt>Ocena</dt>
            <dd>{formatOcena(staza.prosecna_ocena)}</dd>
          </div>
        </dl>
        <p className="staza-sporedno">
          Autor:{" "}
          <Link to={`/authors/${staza.author.id}`}>
            {staza.author.ime} {staza.author.prezime}
          </Link>
          , omiljena: {staza.broj_omiljenih}
        </p>
      </div>
    </article>
  );
}
