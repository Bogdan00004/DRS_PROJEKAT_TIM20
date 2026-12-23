import { useEffect, useRef } from "react";

// Snimak bez zvuka koji ide u krug. Ucitava se i pusta tek kad dodje na ekran; uz "smanjen pokret" ostaje slika.
export default function VideoBackground({ src, poster, className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    const video = ref.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const posmatrac = new IntersectionObserver(([unos]) => {
      if (unos.isIntersecting) video.play().catch(() => {});
      else video.pause();
    });
    posmatrac.observe(video);
    return () => posmatrac.disconnect();
  }, []);

  return (
    <video ref={ref} className={className} poster={poster} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1}>
      <source src={src} type="video/mp4" />
    </video>
  );
}
