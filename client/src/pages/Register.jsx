// Vlasnik: Aleksandar
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { register } from "../api/auth";
import FormField from "../components/FormField";
import { greskePolja, porukaGreske } from "../utils/format";
import * as v from "../utils/validators";
import "./Register.css";

const PRAZNO = {
  ime: "", prezime: "", email: "", password: "", potvrda: "",
  datum_rodjenja: "", pol: "", drzava: "", ulica: "", broj: "",
};

const PRAVILA = {
  ime: v.tekst(50),
  prezime: v.tekst(50),
  email: v.email,
  password: v.lozinka,
  // potvrda lozinke postoji samo na klijentu
  potvrda: (val, p) => (!val ? "Polje je obavezno." : val !== p.password ? "Lozinke se ne poklapaju." : ""),
  datum_rodjenja: v.datumUProslosti,
  pol: v.pol,
  drzava: v.tekst(60),
  ulica: v.tekst(100),
  broj: v.tekst(10),
};

export default function Register() {
  const navigate = useNavigate();
  const [podaci, setPodaci] = useState(PRAZNO);
  const [greske, setGreske] = useState({});
  const [greska, setGreska] = useState("");
  const [salje, setSalje] = useState(false);

  const promena = (e) => {
    const { name, value } = e.target;
    setPodaci((p) => ({ ...p, [name]: value }));
    if (greske[name]) setGreske((g) => ({ ...g, [name]: "" }));
  };

  const posalji = async (e) => {
    e.preventDefault();
    setGreska("");
    const nadjene = v.proveri(PRAVILA, podaci);
    setGreske(nadjene);
    if (Object.keys(nadjene).length) return; // zahtev se ne salje

    const zaServer = { ...podaci };
    delete zaServer.potvrda;
    setSalje(true);
    try {
      await register(zaServer);
      navigate("/login", {
        replace: true,
        state: { poruka: "Nalog je napravljen. Sada se možete prijaviti.", email: zaServer.email.trim().toLowerCase() },
      });
    } catch (err) {
      const poljaSaGreskom = greskePolja(err);
      setGreske(poljaSaGreskom);
      // 409 i 400 imaju poruku ispod polja; opsta poruka samo ako nema nijednog polja
      if (!Object.keys(poljaSaGreskom).length) setGreska(porukaGreske(err));
      setSalje(false);
    }
  };

  const polje = (name, label, props = {}) => (
    <FormField label={label} name={name} value={podaci[name]} onChange={promena} error={greske[name]} {...props} />
  );

  return (
    <section className="registracija card">
      <h1>Registracija</h1>
      {greska && <div className="poruka-greske">{greska}</div>}

      <form onSubmit={posalji} noValidate>
        <div className="red-dva">
          {polje("ime", "Ime", { autoComplete: "given-name", maxLength: 50 })}
          {polje("prezime", "Prezime", { autoComplete: "family-name", maxLength: 50 })}
        </div>
        {polje("email", "Email", { type: "email", autoComplete: "email", maxLength: 120 })}
        <div className="red-dva">
          {polje("password", "Lozinka", { type: "password", autoComplete: "new-password", maxLength: 128 })}
          {polje("potvrda", "Potvrda lozinke", { type: "password", autoComplete: "new-password", maxLength: 128 })}
        </div>
        <p className="napomena">Najmanje 8 znakova, bar jedno slovo i jedna cifra.</p>
        <div className="red-dva">
          {polje("datum_rodjenja", "Datum rođenja", { type: "date", min: "1900-01-01", max: v.danasISO() })}
          {polje("pol", "Pol", {
            as: "select",
            children: (
              <>
                <option value="">Izaberite...</option>
                <option value="MUSKI">Muški</option>
                <option value="ZENSKI">Ženski</option>
              </>
            ),
          })}
        </div>
        {polje("drzava", "Država", { autoComplete: "country-name", maxLength: 60 })}
        <div className="red-ulica">
          {polje("ulica", "Ulica", { autoComplete: "address-line1", maxLength: 100 })}
          {polje("broj", "Broj", { maxLength: 10 })}
        </div>

        <button type="submit" className="btn sirok" disabled={salje}>
          {salje ? "Slanje..." : "Napravi nalog"}
        </button>
      </form>

      <p className="ispod-forme">
        Već imate nalog? <Link to="/login">Prijavite se</Link>
      </p>
    </section>
  );
}
