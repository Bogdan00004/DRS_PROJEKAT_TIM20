import { useMemo } from "react";
import { greben, linija, suma, useSirinaCrteza } from "../utils/drawing";

const V = 900;

const DALEKO = [[-80, 470], [150, 390], [330, 450], [560, 330], [760, 430], [980, 350], [1200, 420], [1520, 340]];
const SREDINA = [[-80, 560], [120, 500], [300, 570], [520, 470], [700, 540], [1120, 520], [1300, 430], [1520, 520]];
const VRH = [[-80, 800], [180, 720], [380, 640], [560, 500], [690, 390], [800, 265], [890, 360], [1010, 470], [1160, 560], [1330, 690], [1520, 760]];
const BLIZE = [[-80, 760], [200, 800], [480, 850], [760, 870], [1050, 840], [1280, 790], [1520, 740]];
const NAPRED = [[-80, 830], [200, 880], [480, 860], [760, 905], [1050, 870], [1280, 890], [1520, 820]];
// preko prevoja: gore sa leve, dole sa desne strane
const KRIVINE = [[40, 845], [170, 822], [330, 770], [270, 722], [440, 690], [560, 640], [500, 590], [620, 540], [700, 470], [670, 430], [745, 370], [800, 268], [862, 372], [925, 440], [890, 500], [1000, 552], [1110, 620], [1060, 672], [1200, 716], [1310, 760], [1400, 800]];

// Crtez se pravi za oblik ekrana, da cela staza stane i na telefon
function nacrtaj(S) {
  const visina = S < 900 ? 0.74 : 1;
  const m = (t) => t.map(([x, y]) => [(x * S) / 1440, 850 - (850 - y) * visina]);
  const oblik = (t) => `M${linija(t)}L${S + 80} ${V + 200}L-80 ${V + 200}Z`;
  const glavni = greben(m(VRH), 5, 60);
  const [vx, vy] = m([[800, 265]])[0];
  const blize = greben(m(BLIZE), 11, 30);
  const napred = greben(m(NAPRED), 33, 40);
  const tacke = m(KRIVINE);
  const staza = tacke.flatMap((b, i) => {
    const [a, c, d] = [tacke[i - 1] || b, tacke[i + 1], tacke[i + 2] || tacke[i + 1]];
    if (!c) return [b];
    return Array.from({ length: 12 }, (_, k) => {
      const t = k / 12;
      return [0, 1].map((o) => 0.5 * (2 * b[o] + (c[o] - a[o]) * t + (2 * a[o] - 5 * b[o] + 4 * c[o] - d[o]) * t * t + (3 * b[o] - a[o] - 3 * c[o] + d[o]) * t ** 3));
    });
  });
  const duzine = [0];
  for (let i = 1; i < staza.length; i++) duzine.push(duzine[i - 1] + Math.hypot(staza[i][0] - staza[i - 1][0], staza[i][1] - staza[i - 1][1]));
  const sneg = glavni.filter(([, y]) => y < vy + 85 * visina);
  const [s1, s2] = [sneg[0], sneg.at(-1)];
  const zubi = [0.86, 0.72, 0.6, 0.47, 0.34, 0.2, 0.1].map((u, i) => [s1[0] + (s2[0] - s1[0]) * u, s1[1] + (s2[1] - s1[1]) * u + (i % 2 ? -22 : 30) * visina]);
  const desno = (x, y) => `${vx + ((x - 800) * S) / 1440} ${850 - (850 - y) * visina}`;
  return {
    daleko: oblik(greben(m(DALEKO), 7, 70)),
    sredina: oblik(greben(m(SREDINA), 21, 80)),
    glavni: oblik(glavni),
    senka: `M${linija(glavni.filter(([x]) => x >= vx))}L${S + 80} ${V + 200}L${desno(860, 1100)}L${desno(900, 760)}L${desno(820, 640)}L${desno(880, 520)}L${desno(805, 400)}Z`,
    sneg: `M${linija([...sneg, ...zubi])}Z`,
    blize: oblik(blize) + suma(blize, 3, 26, 62),
    napred: oblik(napred) + suma(napred, 9, 44, 120),
    staza: `M${linija(staza)}`,
    naStazi: (udeo) => staza[duzine.findIndex((d) => d >= udeo * duzine.at(-1))],
  };
}

export default function MountainScene({ broj }) {
  const S = useSirinaCrteza(V);
  const c = useMemo(() => nacrtaj(S), [S]);
  const svg = { viewBox: `0 0 ${S} ${V}`, preserveAspectRatio: "xMidYMax slice" };

  return (
    <div className="planina" aria-hidden="true">
      <div className="sloj p-vece" />
      <div className="sloj p-sunce" />
      <svg className="sloj" style={{ "--p": "7%" }} {...svg}>
        <linearGradient id="p-daleko" x1="0" y1="0" x2="0" y2="1"><stop offset=".05" stopColor="#8d6f6b" /><stop offset=".4" stopColor="#dba783" /></linearGradient>
        <path d={c.daleko} fill="url(#p-daleko)" />
      </svg>
      <div className="sloj p-magla" style={{ "--x": "-4%" }} />
      <svg className="sloj" style={{ "--p": "4%" }} {...svg}>
        <linearGradient id="p-sredina" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4c5559" /><stop offset=".4" stopColor="#a78777" /></linearGradient>
        <path d={c.sredina} fill="url(#p-sredina)" />
      </svg>
      <div className="sloj p-magla p-magla-niza" style={{ "--x": "4%" }} />
      <svg {...svg}>
        <linearGradient id="p-glavni" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#566865" /><stop offset=".65" stopColor="#1c2f2e" /></linearGradient>
        <linearGradient id="p-senka" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1f3133" /><stop offset=".7" stopColor="#0f1d1e" /></linearGradient>
        <path d={c.glavni} fill="url(#p-glavni)" />
        <path d={c.sneg} fill="#f1ece4" />
        <path d={c.senka} fill="url(#p-senka)" fillOpacity=".86" />
        <path className="staza-trag" d={c.staza} />
      </svg>
      <svg {...svg}>
        <path className="staza-linija" d={c.staza} pathLength="1" />
        {Array.from({ length: broj }, (_, i) => {
          const [x, y] = c.naStazi((i + 0.5) / broj);
          return <circle key={i} className="staza-tacka" style={{ "--i": i }} cx={x} cy={y} r="10" />;
        })}
        <g className="planinar" style={{ offsetPath: `path("${c.staza}")` }}>
          <path d="M-1-24L-7-1M-1-24L6-13L7-1M0-40L-1-24M1-37L11-28M12-34L15 0" />
          <path className="ranac" d="M-4-39L-5-27" />
          <circle cx="2" cy="-48" r="5.5" />
        </g>
      </svg>
      <svg className="sloj" style={{ "--p": "-4%" }} {...svg}><path d={c.blize} fill="#0c1a1b" /></svg>
      <svg className="sloj" style={{ "--p": "-9%" }} {...svg}><path d={c.napred} fill="#050b0c" /></svg>
    </div>
  );
}
