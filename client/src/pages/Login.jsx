// Vlasnik: Aleksandar
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import FormField from "../components/FormField";
import { useAuth } from "../context/AuthContext";
import { greskePolja, porukaGreske } from "../utils/format";
import * as v from "../utils/validators";

// Na prijavi se ne proveravaju pravila lozinke (to radi registracija), samo da polja nisu prazna
const PRAVILA = { email: v.email, password: v.obavezno };

export default function Login() {
  const { login } = useAuth();
  const stanje = useLocation().state;
  // poruka i imejl stizu sa registracije
  const [podaci, setPodaci] = useState({ email: stanje?.email || "", password: "" });
  const [greske, setGreske] = useState({});
  const [greska, setGreska] = useState("");
  const [uspeh, setUspeh] = useState(stanje?.poruka || "");
  const [salje, setSalje] = useState(false);

  const promena = (e) => {
    const { name, value } = e.target;
    setPodaci((p) => ({ ...p, [name]: value }));
    if (greske[name]) setGreske((g) => ({ ...g, [name]: "" }));
  };

  const posalji = async (e) => {
    e.preventDefault();
    setGreska("");
    setUspeh("");
    const nadjene = v.proveri(PRAVILA, podaci);
    setGreske(nadjene);
    if (Object.keys(nadjene).length) return; // zahtev se ne salje

    setSalje(true);
    try {
      // preusmerenje radi GuestRoute cim se korisnik upise u AuthContext
      await login(podaci.email.trim().toLowerCase(), podaci.password);
    } catch (err) {
      // 401 pogresni podaci, 429 blokada (poruka sa servera ima broj minuta)
      setGreske(greskePolja(err));
      setGreska(porukaGreske(err));
      setPodaci((p) => ({ ...p, password: "" }));
      setSalje(false);
    }
  };

  const polje = (name, label, props = {}) => (
    <FormField label={label} name={name} value={podaci[name]} onChange={promena} error={greske[name]} {...props} />
  );

  return (
    <AuthLayout slika="prijava">
      <h1>Prijava</h1>
      {uspeh && <div className="poruka-uspeha">{uspeh}</div>}
      {greska && <div className="poruka-greske" role="alert">{greska}</div>}

      <form onSubmit={posalji} noValidate>
        {polje("email", "Email", { type: "email", autoComplete: "email", maxLength: 120, autoFocus: !podaci.email })}
        {polje("password", "Lozinka", { type: "password", autoComplete: "current-password", maxLength: 128, autoFocus: Boolean(podaci.email) })}
        <button type="submit" className="btn sirok" disabled={salje}>
          {salje ? "Prijava..." : "Prijavi se"}
        </button>
      </form>

      <p className="ispod-forme">
        Nemate nalog? <Link to="/register">Registrujte se</Link>
      </p>
    </AuthLayout>
  );
}
