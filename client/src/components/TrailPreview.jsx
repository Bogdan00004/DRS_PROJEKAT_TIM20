import { formatBroj, formatTrajanje, TEZINE } from "../utils/trails";
import TrailImage from "./TrailImage";
import TrailSketch from "./TrailSketch";

const vrednost = (unos, jedinica) => (Number(unos) > 0 ? `${formatBroj(unos)} ${jedinica}` : "-");

// Kako ce kartica izgledati u listi, dok autor popunjava formu (samo na sirem ekranu)
export default function TrailPreview({ podaci, slika }) {
  const minuti = Number(podaci.sati) * 60 + Number(podaci.minuti);
  return (
    <aside className="staza-forma-pregled" aria-label="Pregled kartice staze">
      <TrailSketch podaci={podaci} brojDeonica={podaci.koraci.length} />
      <p className="staza-sporedno">Ovako će izgledati u listi</p>
      <article className="staza-kartica">
        <div className="staza-kartica-slika">
          {slika ? (
            <TrailImage src={slika} alt="" />
          ) : (
            <div className="staza-slika staza-bez-slike">Izaberite sliku</div>
          )}
          {podaci.tezina && (
            <span className={`staza-oznaka tezina-${podaci.tezina.toLowerCase()}`}>
              {TEZINE[podaci.tezina] || podaci.tezina}
            </span>
          )}
        </div>
        <div className="staza-kartica-sadrzaj">
          <div className="staza-kartica-naslov">
            <h3>{podaci.naziv.trim() || "Naziv staze"}</h3>
            <p>{podaci.masiv.trim() || "Masiv"}</p>
          </div>
          <dl className="staza-kratko">
            <div>
              <dt>Dužina</dt>
              <dd>{vrednost(podaci.duzina_km, "km")}</dd>
            </div>
            <div>
              <dt>Uspon</dt>
              <dd>{vrednost(podaci.uspon_m, "m")}</dd>
            </div>
            <div>
              <dt>Trajanje</dt>
              <dd>{minuti > 0 ? formatTrajanje(minuti) : "-"}</dd>
            </div>
          </dl>
        </div>
      </article>
    </aside>
  );
}
