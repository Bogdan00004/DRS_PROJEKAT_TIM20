import { useState } from "react";

export default function TrailImage({ src, srcSet, sizes = "(max-width: 760px) 130vw, 65vw", alt, className = "", loading = "lazy" }) {
  const [neispravna, setNeispravna] = useState("");
  if (!src || neispravna === src) {
    return (
      <div className={`staza-slika staza-bez-slike ${className}`}>
        <span>Slika nije dostupna</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      loading={loading}
      decoding="async"
      className={`staza-slika ${className}`}
      onError={() => setNeispravna(src)}
    />
  );
}
