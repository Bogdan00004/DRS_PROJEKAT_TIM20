// Vlasnik: Aleksandar
import { useLocation } from "react-router-dom";

export default function Login() {
  // poruka posle uspesne registracije
  const poruka = useLocation().state?.poruka;
  return (
    <section>
      <h1>Prijava</h1>
      {poruka && <div className="poruka-uspeha">{poruka}</div>}
      <p>Forma za prijavu (Issue #5).</p>
    </section>
  );
}
