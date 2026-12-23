import { Link } from "react-router-dom";
import { imgUrl } from "../utils/format";
import { formatOcena, formatTrajanje, TEZINE } from "../utils/trails";
import TrailImage from "./TrailImage";

export default function TrailCard({ staza }) {
  return (
    <article className="card staza-kartica">
      <Link to={`/trails/${staza.id}`} aria-label={`Otvori stazu: ${staza.naziv}`}>
        <TrailImage src={staza.slika_url ? imgUrl(staza.slika_url) : ""} alt={staza.naziv} />
      </Link>
      <div className="staza-kartica-sadrzaj">
        <p className="staza-sporedno">{staza.masiv}</p>
        <h2>
          <Link to={`/trails/${staza.id}`}>{staza.naziv}</Link>
        </h2>
        <span className={`staza-oznaka tezina-${staza.tezina.toLowerCase()}`}>
          {TEZINE[staza.tezina] || staza.tezina}
        </span>
        <dl className="staza-kratko">
          <div>
            <dt>Dužina</dt>
            <dd>{staza.duzina_km} km</dd>
          </div>
          <div>
            <dt>Uspon</dt>
            <dd>{staza.uspon_m} m</dd>
          </div>
          <div>
            <dt>Trajanje</dt>
            <dd>{formatTrajanje(staza.trajanje_min)}</dd>
          </div>
        </dl>
        <p className="staza-ocena">
          Ocena: {formatOcena(staza.prosecna_ocena)}{" "}
          <span className="staza-sporedno">· Omiljena: {staza.broj_omiljenih}</span>
        </p>
        <p className="staza-sporedno">
          Autor:{" "}
          <Link to={`/authors/${staza.author.id}`}>
            {staza.author.ime} {staza.author.prezime}
          </Link>
        </p>
      </div>
    </article>
  );
}
