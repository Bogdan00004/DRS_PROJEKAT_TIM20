import { useMemo } from "react";
import { izohipsa, niz } from "../utils/drawing";
import "./AuthorRelief.css";

const W = 96;
const H = 66;
const KORAK = 10;
const SLOJEVI = 11;
const NAJVISE_ZASTAVICA = 9;
const BOJE = ["#e6ebe5", "#d3ddd4", "#bccbc0", "#a3b8aa", "#8aa595", "#728f80", "#5b7a6c", "#47665a", "#36534a", "#27413b", "#f3efe7"];

function napravi(seme, broj) {
  const r = niz(seme * 7919 + 13);
  r();
  // vrhovi po spirali, da budu razmaknuti i kad ih je vise
  const pocetak = r() * 6.28;
  const vrhovi = Array.from({ length: broj }, (_, i) => {
    const d = broj === 1 ? 0 : Math.sqrt((i + 0.6) / broj);
    const ugao = pocetak + i * 2.4;
    return { x: W / 2 + Math.cos(ugao) * d * W * 0.33, y: H / 2 + Math.sin(ugao) * d * H * 0.31, h: 1 - i * 0.05 - r() * 0.12, s: 5.5 + r() * 3 };
  });
  const [f1, f2] = [r() * 6, r() * 6];
  const visina = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dx = (x - W / 2) / (W / 2);
      const dy = (y - H / 2) / (H / 2);
      const osnova = 0.42 * Math.max(0, 1 - (dx * dx + dy * dy) ** 1.4);
      const sum = 0.05 * (Math.sin(x * 0.33 + f1) * Math.cos(y * 0.41 + f2) + 0.6 * Math.sin(x * 0.7 + y * 0.52 + f2));
      const vrh = vrhovi.reduce((z, t) => Math.max(z, (t.h - 0.3) * Math.exp(-((x - t.x) ** 2 + (y - t.y) ** 2) / (2 * t.s * t.s))), 0);
      const ivica = x < 1 || y < 1 || x > W - 2 || y > H - 2;
      visina[y * W + x] = ivica ? 0 : osnova * (1 + sum * 4) + vrh * 0.75 + (osnova > 0 ? sum * 0.5 : 0);
    }
  const najvise = visina.reduce((a, b) => Math.max(a, b), 0);
  const nivoi = Array.from({ length: SLOJEVI }, (_, i) => najvise * (0.06 + (0.88 * i) / (SLOJEVI - 1)));
  return {
    putevi: nivoi.map((n) => izohipsa(visina, n, W, H, KORAK)),
    zastavice: vrhovi.map((t) => {
      const h = visina[Math.round(t.y) * W + Math.round(t.x)];
      return { x: (t.x / W) * 100, y: (t.y / H) * 100, sloj: Math.max(0, nivoi.filter((n) => n < h).length - 1) };
    }),
  };
}

// Mapa koja se podigne u reljef; svaka zastavica je jedna objavljena staza
export default function AuthorRelief({ id, brojStaza }) {
  const zastavica = Math.min(brojStaza, NAJVISE_ZASTAVICA);
  const { putevi, zastavice } = useMemo(() => napravi(Number(id), Math.max(1, zastavica)), [id, zastavica]);

  return (
    <figure className="reljef">
      <div className="reljef-scena" aria-hidden="true">
        <div className="reljef-ploca">
          {putevi.map((d, i) => (
            <svg key={i} viewBox={`0 0 ${W * KORAK} ${H * KORAK}`} style={{ "--z": i }}>
              <path d={d} fill={BOJE[i]} fillRule="evenodd" />
            </svg>
          ))}
          {zastavice.slice(0, zastavica).map((z, i) => (
            <i key={i} style={{ left: `${z.x}%`, top: `${z.y}%`, "--z": z.sloj, "--i": i }}>
              <svg viewBox="0 0 30 54"><path d="M4 53V3" stroke="#0b0c0c" strokeWidth="2.5" strokeLinecap="round" /><path d="M5 4L28 12L5 21Z" fill="#d42a1c" /></svg>
            </i>
          ))}
        </div>
      </div>
      <figcaption>{brojStaza > 0 && brojStaza <= NAJVISE_ZASTAVICA ? "Svaka zastavica je jedna objavljena staza. Reljef je ilustracija." : "Reljef je ilustracija."}</figcaption>
    </figure>
  );
}
