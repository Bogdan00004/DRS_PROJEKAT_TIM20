import { useMemo } from "react";
import { izohipsa, niz } from "../utils/drawing";
import { formatBroj } from "../utils/trails";
import "./TrailPeak.css";

const W = 120;
const H = 72;
const KORAK = 10;
const BOJE = ["#14292c", "#1a3336", "#213e40", "#2a4a4a", "#355856", "#436762", "#547870", "#6b8b80", "#889f92", "#abb7a8", "#d0d1c3", "#f3efe7"];

// Vrh je uvek u sredini, a grebeni oko njega su drugaciji za svaku stazu
function napravi(seme) {
  const r = niz(seme * 7919 + 31);
  r();
  const [a, b, c, d] = [r() * 6, r() * 6, r() * 6, r() * 6];
  const visina = new Float32Array(W * H);
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const dx = (x - (W - 1) / 2) / 34;
      const dy = (y - (H - 1) / 2) / 27;
      const od = Math.hypot(dx, dy);
      const ugao = Math.atan2(dy, dx);
      const greben = 1 + Math.min(1, od * 1.6) * (0.2 * Math.sin(3 * ugao + a) + 0.13 * Math.sin(5 * ugao + b + od) + 0.05 * Math.sin(9 * ugao + c));
      const sum = Math.min(1, od) * 0.05 * (Math.sin(x * 0.24 + c) * Math.cos(y * 0.29 + d) + 0.5 * Math.sin(x * 0.55 + y * 0.42 + a));
      visina[y * W + x] = Math.exp(-1.15 * od / greben) + sum;
    }
  return BOJE.map((_, i) => izohipsa(visina, 0.13 + (i / (BOJE.length - 1)) * 0.77, W, H, KORAK));
}

const stepeni = (broj, plus, minus) => `${formatBroj(Math.abs(broj), 4)}° ${broj < 0 ? minus : plus}`;

// Vrh staze nacrtan izohipsama. Crtez se pravi u kodu, bez spoljnih servisa.
export default function TrailPeak({ staza }) {
  const { id, vrh_lat: lat, vrh_lon: lon, najvisa_tacka_m: visina } = staza;
  const slojevi = useMemo(() => napravi(id), [id]);
  const sirina = stepeni(lat, "N", "S");
  const duzina = stepeni(lon, "E", "W");

  return (
    <section className="staza-odeljak">
      <div>
        <h2>Vrh staze</h2>
        <dl className="vrh-podaci">
          <dt>Geografska širina</dt>
          <dd>{sirina}</dd>
          <dt>Geografska dužina</dt>
          <dd>{duzina}</dd>
        </dl>
        <a href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=14/${lat}/${lon}`} target="_blank" rel="noreferrer">
          Otvori na mapi
        </a>
      </div>
      <figure className="vrh-crtez">
        <div aria-hidden="true">
          {slojevi.map((d, i) => (
            <svg key={i} viewBox={`0 0 ${(W - 1) * KORAK} ${(H - 1) * KORAK}`} preserveAspectRatio="xMidYMid slice" style={{ "--i": i }}>
              <path d={d} fill={BOJE[i]} fillRule="evenodd" />
            </svg>
          ))}
          <i className="vrh-osa vrh-osa-sirina"><span>{sirina}</span></i>
          <i className="vrh-osa vrh-osa-duzina"><span>{duzina}</span></i>
          <i className="vrh-tacka" />
          <strong>{visina} m</strong>
        </div>
        <figcaption>Ilustracija, nije mapa terena.</figcaption>
      </figure>
    </section>
  );
}
