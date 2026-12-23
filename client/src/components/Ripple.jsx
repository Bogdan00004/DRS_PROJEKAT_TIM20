import { useEffect, useRef } from "react";

const TRAJANJE = 1100;

// Kad mis udje u element sa data-talas, slika u njemu se kratko zatalasa (SVG displacement)
export default function Ripple() {
  const ref = useRef(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    let okvir = 0;
    let slika = null;
    const stani = () => {
      cancelAnimationFrame(okvir);
      if (slika) slika.style.filter = "";
      slika = null;
    };
    const naUlaz = (e) => {
      const el = e.target.closest?.("[data-talas]");
      if (!el || el.contains(e.relatedTarget)) return;
      stani();
      slika = el.querySelector("img");
      if (!slika) return;
      slika.style.filter = "url(#talas)";
      const pocetak = performance.now();
      const korak = (t) => {
        const p = Math.min((t - pocetak) / TRAJANJE, 1);
        ref.current?.setAttribute("scale", String(Math.sin(p * Math.PI) * (1 - p) * 110));
        if (p < 1) okvir = requestAnimationFrame(korak);
        else stani();
      };
      okvir = requestAnimationFrame(korak);
    };
    document.addEventListener("pointerover", naUlaz);
    return () => {
      document.removeEventListener("pointerover", naUlaz);
      stani();
    };
  }, []);

  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <filter id="talas" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.006 0.012" numOctaves="2" seed="4" result="sum" />
        <feDisplacementMap ref={ref} in="SourceGraphic" in2="sum" scale="0" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}
