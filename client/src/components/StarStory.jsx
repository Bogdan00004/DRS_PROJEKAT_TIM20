import { useEffect, useMemo, useRef, useState } from "react";
import { niz } from "../utils/drawing";
import { zanimljivostZa } from "../utils/trivia";
import "./StarStory.css";

// Zvezde se skupe u sazvezdje koje crta pricu, pa se iz mraka pojavi tekst
export default function StarStory({ strana }) {
  const okvir = useRef(null);
  const [vidi, setVidi] = useState(false);
  const { udica, prica, crtez } = useState(() => zanimljivostZa(strana))[0];
  const zvezde = useMemo(() => {
    const r = niz(7);
    return [...new Set(crtez.flatMap((l) => l.split(" ")))].map((t) => {
      const [x, y] = t.split(",");
      return { x, y, r: 0.5 + r() ** 2 * 0.75, stil: { "--dx": `${(r() - 0.5) * 90}px`, "--dy": `${(r() - 0.7) * 60}px`, "--k": `${r() * 0.5}s` } };
    });
  }, [crtez]);

  useEffect(() => {
    const posmatrac = new IntersectionObserver(([unos]) => {
      if (!unos.isIntersecting) return;
      setVidi(true);
      posmatrac.disconnect();
    }, { threshold: 0.6 });
    posmatrac.observe(okvir.current);
    return () => posmatrac.disconnect();
  }, []);

  return (
    <div className={`prica${vidi ? " vidi" : ""}`} ref={okvir}>
      <svg className="sazvezdje" viewBox="0 0 100 80" aria-hidden="true">
        <radialGradient id="z-sjaj"><stop offset="0" stopColor="#cfe2ff" /><stop offset="0.35" stopColor="#a9c8f5" stopOpacity=".35" /><stop offset="1" stopColor="#a9c8f5" stopOpacity="0" /></radialGradient>
        {crtez.filter((l) => l.includes(" ")).map((l) => <polyline key={l} points={l} pathLength="1" />)}
        {zvezde.map(({ x, y, r, stil }) => (
          <g key={`${x},${y}`} style={stil}>
            <circle className="zvezda-sjaj" cx={x} cy={y} r={r * 5} /><circle cx={x} cy={y} r={r} />
          </g>
        ))}
      </svg>
      <div className="prica-tekst">
        <h2>Da li si znao?</h2>
        <p className="prica-udica">{udica}</p>
        <p className="prica-kraj">{prica}</p>
      </div>
    </div>
  );
}
