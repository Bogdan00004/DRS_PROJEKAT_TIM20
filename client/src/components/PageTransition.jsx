import { useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";
import { useLocation } from "react-router-dom";

const smanjenPokret = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Animira promenu strane. Dok traje prelaz, rute i dalje dobijaju staru lokaciju.
// Promena parametara na istoj strani (filteri, paginacija) prolazi odmah, bez animacije.
export default function PageTransition({ children }) {
  const location = useLocation();
  const [prikazana, setPrikazana] = useState(location);
  const istaStrana = prikazana.pathname === location.pathname;

  if (istaStrana && prikazana !== location) setPrikazana(location);

  useLayoutEffect(() => {
    if (prikazana.pathname === location.pathname) return;
    let vazi = true;
    const zameni = () => {
      if (!vazi) return;
      flushSync(() => setPrikazana(location));
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    if (document.startViewTransition && !smanjenPokret()) {
      const prelaz = document.startViewTransition(zameni);
      // brzo kliktanje prekida prethodni prelaz
      prelaz.ready.catch(() => {});
      prelaz.finished.catch(() => {});
    } else queueMicrotask(zameni);
    return () => {
      vazi = false;
    };
  }, [location, prikazana.pathname]);

  return children(istaStrana ? location : prikazana);
}
