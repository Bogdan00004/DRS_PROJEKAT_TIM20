import { useEffect, useRef } from "react";

// Krug koji prati mis i preko elemenata sa data-kursor ispisuje kratku oznaku
export default function Cursor() {
  const ref = useRef(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches)
      return;
    const el = ref.current;
    const cilj = { x: 0, y: 0 };
    const sada = { x: 0, y: 0 };
    let okvir = 0;
    const crtaj = () => {
      sada.x += (cilj.x - sada.x) * 0.2;
      sada.y += (cilj.y - sada.y) * 0.2;
      el.style.translate = `${sada.x}px ${sada.y}px`;
      okvir = Math.abs(cilj.x - sada.x) + Math.abs(cilj.y - sada.y) > 0.2 ? requestAnimationFrame(crtaj) : 0;
    };
    const naPomeraj = (e) => {
      cilj.x = e.clientX;
      cilj.y = e.clientY;
      const oznaka = e.target.closest?.("[data-kursor]")?.dataset.kursor || "";
      if (oznaka) el.firstChild.textContent = oznaka;
      if (oznaka && !el.classList.contains("vidljiv")) Object.assign(sada, cilj);
      el.classList.toggle("vidljiv", Boolean(oznaka));
      if (!okvir) okvir = requestAnimationFrame(crtaj);
    };
    const sakrij = () => el.classList.remove("vidljiv");
    window.addEventListener("pointermove", naPomeraj, { passive: true });
    window.addEventListener("click", sakrij);
    window.addEventListener("scroll", sakrij, { passive: true });
    document.addEventListener("pointerleave", sakrij);
    return () => {
      cancelAnimationFrame(okvir);
      window.removeEventListener("pointermove", naPomeraj);
      window.removeEventListener("click", sakrij);
      window.removeEventListener("scroll", sakrij);
      document.removeEventListener("pointerleave", sakrij);
    };
  }, []);

  return (
    <div ref={ref} className="kursor" aria-hidden="true">
      <span />
    </div>
  );
}
