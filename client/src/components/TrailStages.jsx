import MountainScene from "./MountainScene";
import "./TrailStages.css";

const NAJDUZI_OPIS = 320;

// Deonice kao uspon: scena stoji, a planinar ide stazom dok se skroluje
export default function TrailStages({ koraci }) {
  const najduzi = Math.max(...koraci.map((k) => k.opis.length));
  // duzi tekst ne staje u scenu od jednog ekrana, pa se tada prikazuje obican spisak ispod crteza
  const klasa = najduzi > NAJDUZI_OPIS ? "mirno" : najduzi > 90 ? "ziva ds-duze" : "ziva";

  return (
    <section className={`ds puna-sirina ${klasa}`} style={{ "--n": koraci.length }}>
      <div className="ds-scena">
        <h2>Deonice</h2>
        <MountainScene broj={koraci.length} />
        <ol>
          {koraci.map((k, i) => (
            <li key={k.id} style={{ "--i": i }}>
              <span className="ds-broj" aria-hidden="true">{i + 1}</span>
              <p>{k.opis}</p>
            </li>
          ))}
        </ol>
        <small className="ds-napomena">Ilustracija, nije stvarni profil staze.</small>
      </div>
    </section>
  );
}
