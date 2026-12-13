import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="center">
      <h1>Stranica nije pronađena</h1>
      <p><Link to="/trails">Nazad na staze</Link></p>
    </section>
  );
}
