import { FOTOGRAFIJE, foto, SNIMCI } from "../utils/media";
import "./Sources.css";

// Autori i licence na jednom mestu; CC BY i CC BY-SA traze da ostanu navedeni
export default function Sources() {
  return (
    <section>
      <h1>Izvori fotografija</h1>
      <p className="izvori-uvod">
        Fotografije su sa Wikimedia Commons, smanjene i isečene. Prerađene verzije važe pod istom licencom.
      </p>
      <ul className="izvori">
        {Object.entries(FOTOGRAFIJE).map(([kljuc, f]) => (
          <li key={kljuc}>
            <img src={foto(kljuc).src} alt="" loading="lazy" decoding="async" />
            <a href={f.izvor} target="_blank" rel="noreferrer">{f.naslov}</a>
            <span>{f.autor}, {f.licenca}</span>
          </li>
        ))}
      </ul>
      <h2>Snimci</h2>
      <ul className="izvori-spisak">
        {SNIMCI.map((s) => (
          <li key={s.izvor}>
            <a href={s.izvor} target="_blank" rel="noreferrer">{s.naslov}</a>, Mixkit Free License
          </li>
        ))}
      </ul>
    </section>
  );
}
