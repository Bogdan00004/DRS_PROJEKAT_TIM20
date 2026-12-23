import { Link } from "react-router-dom";
import { foto } from "../utils/media";
import "./NotFound.css";

export default function NotFound() {
  const { src, srcSet } = foto("izgubljeni");
  return (
    <section className="izgubljeni puna-sirina">
      <img src={src} srcSet={srcSet} sizes="max(100vw, 180vh)" alt="" />
      <h1>Stranica nije pronađena</h1>
      <p><Link to="/trails">Nazad na staze</Link></p>
    </section>
  );
}
