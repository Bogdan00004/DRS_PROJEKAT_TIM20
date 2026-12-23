import { useMemo } from "react";
import { greben, linija, niz, suma, useSirinaCrteza } from "../utils/drawing";
import "./LakeScene.css";

const V = 460;
const VODA = 330;

function dobaDana() {
  const sat = new Date().getHours();
  if (sat >= 5 && sat < 10) return ["jutro", "Dobro jutro"];
  if (sat >= 10 && sat < 17) return ["dan", "Dobar dan"];
  if (sat >= 17 && sat < 21) return ["vece", "Dobro veče"];
  return ["noc", "Dobro veče"];
}

function nacrtaj(S) {
  const red = (visine, seme, grubost) => greben(visine.map((y, i) => [-40 + ((S + 80) * i) / (visine.length - 1), y]), seme, grubost);
  const oblik = (t) => `M${linija(t)}L${S + 40} ${VODA}L-40 ${VODA}Z`;
  const obala = red([300, 318, 326, 328, 326, 316, 296], 4, 8);
  const r = niz(77);
  return {
    daleko: oblik(red([250, 190, 235, 150, 225, 175, 240, 200], 19, 46)),
    blize: oblik(red([240, 275, 235, 290, 270, 285, 225, 250], 31, 34)),
    obala: oblik(obala) + suma(obala, 9, 15, 46),
    zvezde: Array.from({ length: 60 }, () => [r() * S, r() * 190, 0.5 + r() * 1.1]),
    talasi: Array.from({ length: 26 }, () => { const y = VODA + 10 + r() ** 1.3 * 115; const d = 20 + (y - VODA) * 0.9 * (0.5 + r()); const x = r() * S; return `M${x.toFixed(0)} ${y.toFixed(0)}h${d.toFixed(0)}`; }).join(""),
  };
}

// Zaglavlje profila: jezero cije nebo prati doba dana kod korisnika
export default function LakeScene({ children }) {
  const S = useSirinaCrteza(V, 0.5);
  const c = useMemo(() => nacrtaj(S), [S]);
  const [doba, pozdrav] = useMemo(() => dobaDana(), []);
  const planine = <><path className="j-daleko" d={c.daleko} /><path className="j-blize" d={c.blize} /><path className="j-obala" d={c.obala} /></>;

  return (
    <header className={`jezero puna-sirina doba-${doba}`}>
      <div className="jezero-nebo" aria-hidden="true"><i className="jezero-oblak" /><i className="jezero-oblak" /></div>
      <svg viewBox={`0 0 ${S} ${V}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        {doba === "noc" && c.zvezde.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity=".8" />)}
        <circle className="j-telo" cx={S * 0.72} cy={doba === "dan" ? 80 : 150} r="24" />
        {planine}
        <rect className="j-voda" x="-10" y={VODA} width={S + 20} height={V} />
        <g transform={`translate(0 ${VODA * 1.5}) scale(1 -.5)`} opacity=".42">{planine}</g>
        <path className="j-talasi" d={c.talasi} />
        <g className="j-camac"><path d="M-34 0Q0 15 34 0L26 11Q0 17-26 11Z" /><path d="M-4 2L-2-16L10-6M10-14L-8 12" /><circle cx="-2" cy="-23" r="4.5" /></g>
      </svg>
      <div className="jezero-tekst"><p>{pozdrav}</p>{children}</div>
    </header>
  );
}
