import { useState } from "react";
import { Link } from "react-router-dom";
import { addFavorite, rateTrail, removeFavorite } from "../api/trails";
import { useAuth } from "../context/AuthContext";
import { porukaGreske } from "../utils/format";

export default function TrailActions({ staza, onChange }) {
  const { user, hasRole } = useAuth();
  const [salje, setSalje] = useState(false);
  const [greska, setGreska] = useState("");
  const [poruka, setPoruka] = useState("");

  const izmeni = async (poziv, tekst) => {
    setSalje(true);
    setGreska("");
    setPoruka("");
    try {
      const res = await poziv();
      onChange(res.data);
      setPoruka(tekst);
    } catch (err) {
      setGreska(porukaGreske(err));
    } finally {
      setSalje(false);
    }
  };

  if (!user)
    return (
      <p className="staza-odeljak staza-samo-tekst">
        <span>
          <Link to="/login">Prijavite se</Link> da ocenite stazu ili je dodate u omiljene.
        </span>
      </p>
    );
  const moje = user.id === staza.author_id;
  return (
    <section className="staza-odeljak">
      <h2>Vaš izbor</h2>
      <div>
      {hasRole("AUTOR", "PLANINAR") &&
        (moje ? (
          <p className="staza-sporedno">Ne možete oceniti svoju stazu.</p>
        ) : (
          <fieldset className="staza-ocenjivanje" disabled={salje}>
            <legend>Vaša ocena{staza.moja_ocena ? `: ${staza.moja_ocena} / 5` : ""}</legend>
            <div>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`staza-zvezdica${n <= staza.moja_ocena ? " izabrana" : ""}`}
                  aria-label={`Oceni stazu ocenom ${n}`}
                  aria-pressed={n === staza.moja_ocena}
                  onClick={() => izmeni(() => rateTrail(staza.id, n), "Vaša ocena je sačuvana.")}
                >
                  ★
                </button>
              ))}
            </div>
          </fieldset>
        ))}
      <button
        type="button"
        className="btn btn-sporedno"
        disabled={salje}
        onClick={() =>
          izmeni(
            () => (staza.omiljena ? removeFavorite(staza.id) : addFavorite(staza.id)),
            staza.omiljena ? "Staza je uklonjena iz omiljenih." : "Staza je dodata u omiljene.",
          )
        }
      >
        {staza.omiljena ? "Ukloni iz omiljenih" : "Dodaj u omiljene"}
      </button>
      {poruka && (
        <p className="poruka-uspeha" role="status">
          {poruka}
        </p>
      )}
      {greska && (
        <p className="poruka-greske" role="alert">
          {greska}
        </p>
      )}
      </div>
    </section>
  );
}
