import { foto } from "../utils/media";
import "./AuthLayout.css";

// Prijava i registracija: fotografija sa jedne, forma sa druge strane
export default function AuthLayout({ slika, className = "", children }) {
  const { src, srcSet } = foto(slika);
  return (
    <div className="nalog puna-sirina">
      <div className="nalog-slika" aria-hidden="true">
        <img src={src} srcSet={srcSet} sizes="(max-width: 860px) 100vw, max(50vw, 150vh)" alt="" />
      </div>
      <section className={`nalog-forma ${className}`}>{children}</section>
    </div>
  );
}
