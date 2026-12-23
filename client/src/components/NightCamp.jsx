import { useMemo } from "react";
import { greben, linija, niz, suma, useSirinaCrteza } from "../utils/drawing";
import StarStory from "./StarStory";
import "./NightCamp.css";

const V = 800;

function nacrtaj(S) {
  const oblik = (t) => `M${linija(t)}L${S + 60} ${V + 120}L-60 ${V + 120}Z`;
  const red = (visine, seme, grubost) => greben(visine.map((y, i) => [-60 + ((S + 120) * i) / (visine.length - 1), y]), seme, grubost);
  const r = niz(42);
  const zemlja = red([610, 640, 625, 640, 615], 8, 10);
  const napred = red([700, 745, 735, 750, 690], 14, 20);
  return {
    zvezde: Array.from({ length: Math.round(S / 13) }, () => [r() * S, r() * 400, 0.6 + r() ** 3 * 2.2, r()])
      .filter(([x, y]) => y < 46 || (y > 330 && x > S * 0.6)), // ne iza natpisa
    daleko: oblik(red([470, 380, 440, 300, 420, 350, 460], 17, 80)),
    sredina: oblik(red([520, 560, 470, 540, 500, 440, 530], 29, 60)),
    zemlja: oblik(zemlja) + suma(zemlja.filter(([x]) => x < S * 0.4 || x > S * 0.93), 6, 24, 130),
    napred: oblik(napred) + suma(napred.filter(([x]) => x < S * 0.22 || x > S * 0.84), 12, 50, 210),
  };
}

// Kraj strane: kamp pod zvezdama i jedna zanimljivost, druga na svakoj strani
export default function NightCamp({ strana }) {
  const S = useSirinaCrteza(V, 0.86);
  const c = useMemo(() => nacrtaj(S), [S]);
  const svg = { viewBox: `0 0 ${S} ${V}`, preserveAspectRatio: "xMidYMax slice" };
  const [x, k] = S < 700 ? [S * 0.4, 0.66] : S < 1150 ? [S * 0.48, 0.9] : [S * 0.66, 1];

  return (
    <div className="kamp">
      <div className="kamp-crtez" aria-hidden="true">
        <svg className="kamp-sloj" style={{ "--p": "9%" }} {...svg}>
          {c.zvezde.map(([cx, cy, r, sjaj], i) => <circle key={i} cx={cx} cy={cy} r={r} fill="#fff" opacity={0.35 + sjaj * 0.65} />)}
        </svg>
        <i className="kamp-padalica" />
        <div className="kamp-sloj kamp-mesec" style={{ "--p": "30%" }} />
        <svg className="kamp-sloj" style={{ "--p": "7%" }} {...svg}><path d={c.daleko} fill="#1c3040" /></svg>
        <svg className="kamp-sloj" style={{ "--p": "4%" }} {...svg}><path d={c.sredina} fill="#122230" /></svg>
        <svg {...svg}>
          <radialGradient id="k-sjaj"><stop offset="0" stopColor="#ff9d4d" stopOpacity=".55" /><stop offset="1" stopColor="#ff9d4d" stopOpacity="0" /></radialGradient>
          <linearGradient id="k-sator" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ffc873" /><stop offset="1" stopColor="#d9482f" /></linearGradient>
          <path d={c.zemlja} fill="#0a161c" />
          <ellipse className="kamp-sjaj" cx={x + 120 * k} cy="640" rx={300 * k} ry={120 * k} fill="url(#k-sjaj)" />
          <g transform={`translate(${x} 652) scale(${k})`}>
            <path d="M-115 0L-25-118L70 0Z" fill="url(#k-sator)" />
            <path d="M-115 0L-25-118L-62 0Z" fill="#8f2419" />
            <path d="M-20 0L-25-118L22 0Z" fill="#3a1410" />
            <path d="M-25-118L-29-128M-115 0L-138 6M70 0L92 6" stroke="#d8c9b4" strokeWidth="3" strokeLinecap="round" />
            <path d="M118 6L172-6M120-6L170 6" stroke="#6b4028" strokeWidth="9" strokeLinecap="round" />
            <g className="plamen"><path d="M145-68C168-38 172-22 164-8C158 2 132 2 126-8C118-24 138-34 145-68Z" fill="#ff7a2e" /></g>
            <g className="plamen plamen-unutra"><path d="M146-42C158-24 160-14 154-6C150 0 140 0 136-6C131-16 142-22 146-42Z" fill="#ffd982" /></g>
            {[0, 1, 2, 3, 4].map((i) => <circle key={i} className="iskra" style={{ "--i": i }} cx={136 + i * 5} cy="-50" r="2.4" fill="#ffb45e" />)}
            <g transform="translate(222 0)" fill="none" stroke="#050a0d" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4-14L10-46L-14-34M4-14L-20-20L-24 4M-10 4H26" /><circle cx="8" cy="-62" r="5" strokeWidth="9" />
            </g>
          </g>
        </svg>
        <svg className="kamp-sloj" style={{ "--p": "-8%" }} {...svg}><path d={c.napred} fill="#04090c" /></svg>
      </div>
      <StarStory key={strana} strana={strana} />
    </div>
  );
}
