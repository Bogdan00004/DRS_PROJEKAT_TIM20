import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  createTrail,
  getTrail,
  getTrailOptions,
  updateTrail,
  uploadTrailImage,
} from "../api/trails";
import FormField from "../components/FormField";
import TrailImage from "../components/TrailImage";
import TrailPreview from "../components/TrailPreview";
import { useAuth } from "../context/AuthContext";
import { greskePolja, porukaGreske } from "../utils/format";
import { slikaStaze } from "../utils/media";
import {
  formatTrajanje,
  izStaze,
  OZNAKE,
  praznaStaza,
  proveriStazu,
  TEZINE,
  TIPOVI,
  zaServer,
} from "../utils/trails";
import { slika as proveriSliku } from "../utils/validators";
import "./Trails.css";

function FormularStaze({ id, user }) {
  const navigate = useNavigate();
  const [podaci, setPodaci] = useState(praznaStaza);
  const [opcije, setOpcije] = useState({ tipovi: [], tezine: [] });
  const [greske, setGreske] = useState({});
  const [greska, setGreska] = useState("");
  const [greskaUcitanja, setGreskaUcitanja] = useState("");
  const [ucitano, setUcitano] = useState(null);
  const [salje, setSalje] = useState(false);
  const [osvezi, setOsvezi] = useState(0);
  const [fajl, setFajl] = useState(null);
  const [pregled, setPregled] = useState("");
  const [postojecaSlika, setPostojecaSlika] = useState("");
  const [sacuvanId, setSacuvanId] = useState(id || null);
  const ucitava = ucitano !== osvezi;
  const sledeciKorak = useRef(1);
  const forma = useRef(null);
  const aktivno = useRef(true);

  useEffect(() => {
    aktivno.current = true;
    return () => {
      aktivno.current = false;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getTrailOptions(controller.signal),
      id ? getTrail(id, controller.signal) : Promise.resolve(null),
    ])
      .then(([izbor, res]) => {
        if (controller.signal.aborted) return;
        if (res && res.data.author_id !== user.id) {
          setGreskaUcitanja("Samo autor staze može da je menja.");
          return;
        }
        setGreskaUcitanja("");
        setOpcije(izbor.data);
        setPodaci(res ? izStaze(res.data) : praznaStaza());
        setPostojecaSlika(res?.data.slika_url || "");
        sledeciKorak.current = res?.data.koraci.length || 1;
      })
      .catch((err) => {
        if (!controller.signal.aborted) setGreskaUcitanja(porukaGreske(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setUcitano(osvezi);
      });
    return () => controller.abort();
  }, [id, user.id, osvezi]);

  useEffect(
    () => () => {
      if (pregled) URL.revokeObjectURL(pregled);
    },
    [pregled],
  );

  const promena = (e) => {
    const { name, value, type, checked } = e.target;
    setPodaci((p) => ({ ...p, [name]: type === "checkbox" ? checked : value }));
    setGreske((g) => ({ ...g, [name]: "" }));
  };
  const promeniKorake = (novi) => {
    setPodaci((p) => ({ ...p, koraci: novi }));
    setGreske((g) =>
      Object.fromEntries(
        Object.entries(g).filter(([k]) => k !== "koraci" && !k.startsWith("korak_")),
      ),
    );
  };
  const pomeriKorak = (indeks, pomeraj) => {
    const novi = [...podaci.koraci];
    [novi[indeks], novi[indeks + pomeraj]] = [novi[indeks + pomeraj], novi[indeks]];
    promeniKorake(novi);
  };
  const izaberiSliku = (e) => {
    const nova = e.target.files?.[0];
    const poruka = nova ? proveriSliku(nova) || (nova.size === 0 ? "Fajl je prazan." : "") : "";
    setGreske((g) => ({ ...g, slika: poruka }));
    setFajl(poruka ? null : nova || null);
    setPregled(!poruka && nova ? URL.createObjectURL(nova) : "");
    if (poruka) e.target.value = "";
  };

  const sacuvaj = async (e) => {
    e.preventDefault();
    if (salje) return;
    setGreska("");
    const nadjene = proveriStazu(podaci, opcije);
    if (!fajl && !postojecaSlika) nadjene.slika = "Izaberite sliku staze.";
    setGreske(nadjene);
    if (Object.keys(nadjene).length) {
      setGreska("Proverite označena polja.");
      requestAnimationFrame(() => forma.current?.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }
    setSalje(true);
    let faza = "podaci";
    try {
      const res = sacuvanId
        ? await updateTrail(sacuvanId, zaServer(podaci))
        : await createTrail(zaServer(podaci));
      if (!aktivno.current) return;
      // Ako slika ne uspe, sledeci pokusaj menja ovu stazu umesto da pravi novu.
      setSacuvanId(res.data.id);
      if (fajl) {
        faza = "slika";
        await uploadTrailImage(res.data.id, fajl);
      }
      if (aktivno.current) navigate(`/trails/${res.data.id}`, { replace: true });
    } catch (err) {
      if (!aktivno.current) return;
      const polja = greskePolja(err);
      const koraci = err.response?.data?.details?.koraci;
      if (koraci && !Array.isArray(koraci) && typeof koraci === "object") {
        polja.koraci = "Proverite opise deonica.";
        for (const [i, problem] of Object.entries(koraci))
          polja[`korak_${i}`] = problem.opis?.[0] || "Neispravan opis.";
      }
      setGreske(polja);
      setGreska(
        faza === "slika"
          ? `Podaci staze su sačuvani, ali slika nije. ${polja.slika || porukaGreske(err)} Izaberite sliku i pokušajte ponovo.`
          : porukaGreske(err),
      );
    } finally {
      if (aktivno.current) setSalje(false);
    }
  };

  const polje = (name, label, props = {}) => (
    <FormField
      name={name}
      label={label}
      value={podaci[name]}
      onChange={promena}
      error={greske[name]}
      aria-invalid={Boolean(greske[name])}
      {...props}
    />
  );
  const ceoBroj = { type: "number", min: 1, max: 2147483647, step: 1 };
  const nazad = sacuvanId ? `/trails/${sacuvanId}` : "/trails";

  if (ucitava)
    return (
      <p className="center" role="status">
        Učitavanje forme...
      </p>
    );
  if (greskaUcitanja)
    return (
      <section>
        <Link to="/trails">Sve staze</Link>
        <div className="poruka-greske" role="alert">
          <p>{greskaUcitanja}</p>
          <button className="btn" onClick={() => setOsvezi((n) => n + 1)}>
            Pokušaj ponovo
          </button>
        </div>
      </section>
    );

  return (
    <section className="staza-forma">
      <h1>{id || sacuvanId ? "Izmena staze" : "Nova staza"}</h1>
      <p className="staza-sporedno">
        Unesite podatke, opišite deonice redom i dodajte sliku staze.
      </p>
      {greska && (
        <p className="poruka-greske" role="alert">
          {greska}
        </p>
      )}
      <div className="staza-forma-raspored">
      <form ref={forma} onSubmit={sacuvaj} noValidate>
        <fieldset disabled={salje} className="card staza-forma-grupa">
          <legend>Osnovni podaci</legend>
          {polje("naziv", "Naziv staze", { maxLength: 200, autoComplete: "off" })}
          <div className="staza-forma-red">
            {polje("masiv", "Planinski masiv", {
              maxLength: 100,
              placeholder: "npr. Stara planina",
            })}
            {polje("tip", "Tip staze", {
              as: "select",
              children: (
                <>
                  <option value="">Izaberite...</option>
                  {opcije.tipovi.map((k) => (
                    <option key={k} value={k}>
                      {TIPOVI[k] || k}
                    </option>
                  ))}
                </>
              ),
            })}
          </div>
          <div className="staza-forma-red">
            {polje("duzina_km", "Dužina (km)", { type: "number", min: 0, step: "any" })}
            {polje("uspon_m", "Ukupan uspon (m)", ceoBroj)}
            {polje("najvisa_tacka_m", "Najviša tačka (m)", ceoBroj)}
            {polje("tezina", "Težina", {
              as: "select",
              children: (
                <>
                  <option value="">Izaberite...</option>
                  {opcije.tezine.map((k) => (
                    <option key={k} value={k}>
                      {TEZINE[k] || k}
                    </option>
                  ))}
                </>
              ),
            })}
            {polje("vrh_lat", "Geografska širina vrha", {
              type: "number",
              min: -90,
              max: 90,
              step: "any",
            })}
            {polje("vrh_lon", "Geografska dužina vrha", {
              type: "number",
              min: -180,
              max: 180,
              step: "any",
            })}
          </div>
        </fieldset>
        <fieldset disabled={salje} className="card staza-forma-grupa">
          <legend>Preporuke za uspon</legend>
          <div className="staza-forma-red">
            {polje("sezona", "Preporučena sezona", {
              maxLength: 100,
              placeholder: "npr. proleće i leto",
            })}
            {polje("doba_dana", "Doba dana za polazak", {
              maxLength: 100,
              placeholder: "npr. rano jutro",
            })}
            {polje("sati", "Trajanje: sati", { type: "number", min: 0, max: 35791394, step: 1 })}
            {polje("minuti", "Trajanje: minuti", { type: "number", min: 0, max: 59, step: 1 })}
            {polje("velicina_grupe", "Preporučena veličina grupe", ceoBroj)}
          </div>
          <p className="staza-sporedno">
            Procenjeno trajanje:{" "}
            {Number(podaci.sati) >= 0 && Number(podaci.minuti) >= 0
              ? formatTrajanje(Number(podaci.sati) * 60 + Number(podaci.minuti))
              : "-"}
          </p>
          {polje("oprema", "Potrebna oprema", { as: "textarea", rows: 3, maxLength: 10000 })}
          <div className="staza-cekliste">
            {Object.entries(OZNAKE).map(([k, naziv]) => (
              <label key={k}>
                <input name={k} type="checkbox" checked={podaci[k]} onChange={promena} />
                {naziv}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset disabled={salje} className="card staza-forma-grupa">
          <legend>Deonice</legend>
          {greske.koraci && <p className="greska-polja">{greske.koraci}</p>}
          {podaci.koraci.map((korak, i) => (
            <div key={korak.kljuc} className="staza-korak-unos">
              <FormField
                name={`korak-${korak.kljuc}`}
                label={`Deonica ${i + 1}`}
                as="textarea"
                rows={3}
                maxLength={5000}
                value={korak.opis}
                error={greske[`korak_${i}`]}
                aria-invalid={Boolean(greske[`korak_${i}`])}
                onChange={(e) =>
                  promeniKorake(
                    podaci.koraci.map((k) =>
                      k.kljuc === korak.kljuc ? { ...k, opis: e.target.value } : k,
                    ),
                  )
                }
              />
              <div className="staza-korak-dugmad">
                <button
                  type="button"
                  className="btn btn-sporedno"
                  aria-label={`Pomeri deonicu ${i + 1} gore`}
                  disabled={i === 0}
                  onClick={() => pomeriKorak(i, -1)}
                >
                  Gore
                </button>
                <button
                  type="button"
                  className="btn btn-sporedno"
                  aria-label={`Pomeri deonicu ${i + 1} dole`}
                  disabled={i === podaci.koraci.length - 1}
                  onClick={() => pomeriKorak(i, 1)}
                >
                  Dole
                </button>
                <button
                  type="button"
                  className="btn btn-sporedno"
                  aria-label={`Ukloni deonicu ${i + 1}`}
                  disabled={podaci.koraci.length === 1}
                  onClick={() =>
                    promeniKorake(podaci.koraci.filter((k) => k.kljuc !== korak.kljuc))
                  }
                >
                  Ukloni
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            className="btn btn-sporedno"
            disabled={podaci.koraci.length >= 100}
            onClick={() =>
              promeniKorake([...podaci.koraci, { kljuc: sledeciKorak.current++, opis: "" }])
            }
          >
            Dodaj deonicu
          </button>
        </fieldset>
        <fieldset disabled={salje} className="card staza-forma-grupa">
          <legend>Slika staze</legend>
          <TrailImage
            className="staza-pregled"
            src={pregled || slikaStaze(postojecaSlika).src}
            alt="Pregled slike staze"
          />
          <div className="polje">
            <label htmlFor="slika_staze">Izaberite sliku</label>
            <input
              id="slika_staze"
              type="file"
              accept="image/jpeg,image/png"
              onChange={izaberiSliku}
              aria-invalid={Boolean(greske.slika)}
            />
            {greske.slika && <span className="greska-polja">{greske.slika}</span>}
          </div>
          <p className="staza-sporedno">
            JPG ili PNG, najviše 2 MB. Pri izmeni možete zadržati postojeću sliku.
          </p>
        </fieldset>
        <div className="staza-dugmad">
          <button type="submit" className="btn" disabled={salje}>
            {salje ? "Čuvanje..." : id || sacuvanId ? "Sačuvaj promene" : "Objavi stazu"}
          </button>
          <button
            type="button"
            className="btn btn-sporedno"
            disabled={salje}
            onClick={() => navigate(nazad)}
          >
            Otkaži
          </button>
        </div>
      </form>
      <TrailPreview podaci={podaci} slika={pregled || slikaStaze(postojecaSlika).src} />
      </div>
    </section>
  );
}

export default function TrailForm() {
  const { id } = useParams();
  const { user } = useAuth();
  return <FormularStaze key={`${id || "nova"}:${user.id}`} id={id} user={user} />;
}
