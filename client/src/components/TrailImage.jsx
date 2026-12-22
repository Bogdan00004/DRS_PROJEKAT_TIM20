import { useState } from "react";

export default function TrailImage({ src, alt, className = "" }) {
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
      alt={alt}
      className={`staza-slika ${className}`}
      onError={() => setNeispravna(src)}
    />
  );
}
