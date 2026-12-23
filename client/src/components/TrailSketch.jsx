import { formatBroj } from "../utils/trails";
import "./TrailSketch.css";

const TLO = 158;
// strmina i nazubljenost grebena po tezini
const OBLIK = { LAKA: [1.1, 2], SREDNJA: [1.7, 7], ZAHTEVNA: [2.6, 13] };

// Skica ture na formi: raste sa usponom, grublja je sa tezinom, a markacije su deonice
export default function TrailSketch({ podaci, brojDeonica }) {
  const uspon = Math.max(0, Number(podaci.uspon_m) || 0);
  const visina = 24 + 104 * (1 - Math.exp(-uspon / 900));
  const [strmina, zubi] = OBLIK[podaci.tezina] || OBLIK.SREDNJA;
  const y = (t) => {
    const u = 1 - Math.abs(t - 0.56) / (t < 0.56 ? 0.56 : 0.44);
    const zub = Math.round(t * 28) % 2 ? 1 : -0.6;
    const nazub = u < 0.97 ? zub * zubi * Math.min(1, u * 2) * Math.min(1, visina / 90) : 0;
    return Math.min(TLO - 2, TLO - visina * (u ** strmina * 0.94 + 0.03) + nazub);
  };
  const tacke = Array.from({ length: 29 }, (_, i) => [10 + (i / 28) * 380, y(i / 28)]);
  const put = tacke.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join(" L ");
  const [vx, vy] = tacke.reduce((n, t) => (t[1] < n[1] ? t : n));
  const vrh = Number(podaci.najvisa_tacka_m) > 0 ? `${formatBroj(podaci.najvisa_tacka_m)} m` : "";

  return (
    <figure className="skica" aria-hidden="true">
      <svg viewBox="0 0 400 178">
        <path className="skica-brdo" style={{ d: `path("M ${put} L 390 ${TLO} L 10 ${TLO} Z")` }} />
        <path className="skica-linija" style={{ d: `path("M ${put}")` }} />
        {Array.from({ length: Math.min(brojDeonica, 14) }, (_, i) => {
          const [a, b] = tacke[Math.round(((i + 0.5) / Math.min(brojDeonica, 14)) * 28)];
          return <circle key={i} className="skica-tacka" r="5" style={{ transform: `translate(${a}px, ${b}px)` }} />;
        })}
        <text className="skica-vrh" textAnchor="middle" style={{ transform: `translate(${vx}px, ${vy - 14}px)` }}>{vrh}</text>
        <text x="390" y="176" textAnchor="end">{Number(podaci.duzina_km) > 0 ? `${formatBroj(podaci.duzina_km)} km` : ""}</text>
      </svg>
      <figcaption className="staza-sporedno">Skica prati vaš unos, nije stvarni profil staze.</figcaption>
    </figure>
  );
}
