import { foto } from "../utils/media";
import VideoBackground from "./VideoBackground";
import "./TrailsHero.css";

const MASIVI = [
  ["Stara planina", "masiv-stara-planina"],
  ["Kopaonik", "masiv-kopaonik"],
  ["Tara", "masiv-tara"],
  ["Zlatibor", "masiv-zlatibor"],
];

// Vrh strane sa stazama: snimak, naslov i izbor masiva (isti filter kao polje "Planinski masiv")
export default function TrailsHero({ masiv, onMasiv }) {
  return (
    <>
      <header className="uvod puna-sirina">
        <div className="uvod-okvir">
          <VideoBackground src="/media/video/vrhovi.mp4" poster="/media/video/vrhovi.webp" className="uvod-snimak" />
        </div>
        <div className="uvod-tekst">
          <h1>
            <span className="maska"><span>Planinarske</span></span>{" "}
            <span className="maska"><span style={{ "--i": 1 }}>staze</span></span>
          </h1>
          <div className="uvod-desno">
            <p>Pronađite stazu za sledeći uspon.</p>
            <a href="#lista" className="btn uvod-dugme">Pogledaj staze</a>
          </div>
        </div>
      </header>

      <section className="masivi" aria-labelledby="masivi-naslov">
        <div className="dva-stupca otkrij">
          <p>Masivi</p>
          <h2 id="masivi-naslov">Izaberite planinu, a mi ćemo izdvojiti staze koje vode na nju.</h2>
        </div>
        <div className="masivi-red puna-sirina">
          {MASIVI.map(([naziv, kljuc]) => {
            const { src, srcSet } = foto(kljuc);
            const izabran = masiv === naziv;
            return (
              <button
                key={kljuc}
                type="button"
                className="masiv"
                aria-pressed={izabran}
                data-kursor={izabran ? "Prikaži sve" : "Izaberi"}
                data-talas=""
                onClick={() => onMasiv(izabran ? "" : naziv)}
              >
                <img src={src} srcSet={srcSet} sizes="(max-width: 760px) 100vw, max(60vw, 130vh)" alt="" loading="lazy" />
                <span>{naziv}</span>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}
