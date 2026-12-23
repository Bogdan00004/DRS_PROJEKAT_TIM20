import { useEffect, useRef } from "react";
import { formatBroj } from "../utils/trails";

const TRAJANJE = 1400;

// Broj koji se odbroji kad udje na ekran. U HTML-u je odmah prava vrednost.
export default function CountUp({ value }) {
  const ref = useRef(null);
  const tekst = Number.isFinite(Number(value)) ? formatBroj(value) : value;

  useEffect(() => {
    const el = ref.current;
    const cilj = Number(value);
    if (!Number.isFinite(cilj) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const decimale = (String(value).split(".")[1] || "").length;
    let okvir = 0;
    const posmatrac = new IntersectionObserver(([unos]) => {
      if (!unos.isIntersecting) return;
      posmatrac.disconnect();
      const pocetak = performance.now();
      const korak = (t) => {
        const p = Math.min((t - pocetak) / TRAJANJE, 1);
        el.textContent = p < 1 ? formatBroj(cilj * (1 - (1 - p) ** 4), decimale) : tekst;
        if (p < 1) okvir = requestAnimationFrame(korak);
      };
      okvir = requestAnimationFrame(korak);
    });
    posmatrac.observe(el);
    return () => {
      posmatrac.disconnect();
      cancelAnimationFrame(okvir);
      el.textContent = tekst;
    };
  }, [value, tekst]);

  return <span ref={ref}>{tekst}</span>;
}
