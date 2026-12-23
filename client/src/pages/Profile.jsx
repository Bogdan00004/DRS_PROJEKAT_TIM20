// Vlasnik: Aleksandar
import { useEffect, useRef, useState } from "react";
import { sendRoleRequest, updateMe, uploadAvatar } from "../api/users";
import CountryField from "../components/CountryField";
import LakeScene from "../components/LakeScene";
import FormField from "../components/FormField";
import FavoriteTrails from "../components/FavoriteTrails";
import { useAuth } from "../context/AuthContext";
import { formatDatum, greskePolja, imgUrl, nazivUloge, porukaGreske } from "../utils/format";
import * as v from "../utils/validators";
import "./Profile.css";

const POLJA = ["ime", "prezime", "email", "datum_rodjenja", "pol", "drzava", "ulica", "broj"];
const PRAZNE_LOZINKE = { stara_lozinka: "", nova_lozinka: "", potvrda: "" };

const izKorisnika = (user) => Object.fromEntries(POLJA.map((k) => [k, user?.[k] ?? ""]));

// Lozinka se menja samo ako je bar jedno polje popunjeno; tada su sva tri obavezna
const pravilaLozinke = (l) =>
  !l.stara_lozinka && !l.nova_lozinka && !l.potvrda
    ? {}
    : {
        stara_lozinka: v.obavezno,
        nova_lozinka: v.lozinka,
        potvrda: (val, p) =>
          !val ? "Polje je obavezno." : val !== p.nova_lozinka ? "Lozinke se ne poklapaju." : "",
      };

// Zahtev za ulogu autora (Issue #10): dugme samo za PLANINAR-a bez zahteva na cekanju
// Odluka admina (Issue #12) stize dogadjajem role_request_decided; SocketContext tada
// osvezi korisnika, pa se status i nova uloga vide bez osvezavanja stranice.
function ZahtevZaAutora({ user, refreshUser, updateUser }) {
  const [salje, setSalje] = useState(false);
  const [greska, setGreska] = useState("");
  const zahtev = user.role_request;

  if (user.uloga !== "PLANINAR") return null;

  const posalji = async () => {
    setSalje(true);
    setGreska("");
    try {
      const res = await sendRoleRequest();
      updateUser({ ...user, role_request: res.data });
    } catch (err) {
      setGreska(porukaGreske(err));
      // 409 ili 403: stanje na serveru je drugacije, osvezi profil
      if ([403, 409].includes(err.response?.status)) refreshUser().catch(() => {});
    } finally {
      setSalje(false);
    }
  };

  return (
    <div className="profil-zahtev">
      <h2>Uloga autora</h2>
      {zahtev?.status === "NA_CEKANJU" ? (
        <p className="zahtev-status na-cekanju" role="status">
          Zahtev je na čekanju (poslat {formatDatum(zahtev.created_at)}).
        </p>
      ) : (
        <>
          {zahtev?.status === "ODBIJEN" && (
            <p className="zahtev-status odbijen">
              Prethodni zahtev je odbijen{zahtev.razlog ? `: ${zahtev.razlog}` : "."}
            </p>
          )}
          <p className="profil-sporedno">Autori mogu da objavljuju nove staze.</p>
          <button type="button" className="btn" onClick={posalji} disabled={salje}>
            {salje ? "Slanje..." : "Postani autor"}
          </button>
        </>
      )}
      {greska && <span className="greska-polja">{greska}</span>}
    </div>
  );
}

export default function Profile() {
  const { user, refreshUser, updateUser, zameniToken } = useAuth();
  const [podaci, setPodaci] = useState(() => izKorisnika(user));
  const [lozinke, setLozinke] = useState(PRAZNE_LOZINKE);
  const [greske, setGreske] = useState({});
  const [poruka, setPoruka] = useState({ tip: "", tekst: "" });
  const [salje, setSalje] = useState(false);

  // slika: izabran fajl i lokalni pregled pre slanja
  const [fajl, setFajl] = useState(null);
  const [pregled, setPregled] = useState("");
  const [greskaSlike, setGreskaSlike] = useState("");
  const [saljeSliku, setSaljeSliku] = useState(false);
  const izborRef = useRef(null);

  // sveži podaci sa servera pri otvaranju stranice
  useEffect(() => {
    refreshUser()
      .then((u) => setPodaci(izKorisnika(u)))
      .catch(() => {}); // 401 obradjuje interceptor
  }, [refreshUser]);

  // oslobadja memoriju starog pregleda
  useEffect(() => () => pregled && URL.revokeObjectURL(pregled), [pregled]);

  const promena = (e) => {
    const { name, value } = e.target;
    if (name in PRAZNE_LOZINKE) setLozinke((l) => ({ ...l, [name]: value }));
    else setPodaci((p) => ({ ...p, [name]: value }));
    if (greske[name]) setGreske((g) => ({ ...g, [name]: "" }));
  };

  const sacuvaj = async (e) => {
    e.preventDefault();
    setPoruka({ tip: "", tekst: "" });
    const nadjene = {
      ...v.proveri(v.PRAVILA_PROFILA, podaci),
      ...v.proveri(pravilaLozinke(lozinke), lozinke),
    };
    setGreske(nadjene);
    if (Object.keys(nadjene).length) return; // zahtev se ne salje

    const zaServer = { ...podaci };
    if (lozinke.nova_lozinka) {
      zaServer.stara_lozinka = lozinke.stara_lozinka;
      zaServer.nova_lozinka = lozinke.nova_lozinka;
    }
    setSalje(true);
    try {
      const { token: noviToken, ...profil } = (await updateMe(zaServer)).data;
      // promena lozinke: stari tokeni vise ne vaze, ovaj tab nastavlja sa novim
      if (noviToken) zameniToken(noviToken);
      updateUser(profil);
      setPodaci(izKorisnika(profil));
      setLozinke(PRAZNE_LOZINKE);
      setPoruka({
        tip: "uspeh",
        tekst: zaServer.nova_lozinka
          ? "Profil i lozinka su sačuvani. Ostali uređaji su odjavljeni."
          : "Profil je sačuvan.",
      });
    } catch (err) {
      const poljaSaGreskom = greskePolja(err);
      setGreske(poljaSaGreskom);
      if (!Object.keys(poljaSaGreskom).length) setPoruka({ tip: "greska", tekst: porukaGreske(err) });
    } finally {
      setSalje(false);
    }
  };

  const ponistiSliku = () => {
    setFajl(null);
    setPregled("");
    setGreskaSlike("");
    if (izborRef.current) izborRef.current.value = "";
  };

  const izaberiSliku = (e) => {
    const izabran = e.target.files?.[0];
    ponistiSliku();
    if (!izabran) return;
    const greska = v.slika(izabran);
    if (greska) {
      setGreskaSlike(greska);
      e.target.value = "";
      return;
    }
    setFajl(izabran);
    setPregled(URL.createObjectURL(izabran));
  };

  const posaljiSliku = async () => {
    if (!fajl) return;
    setSaljeSliku(true);
    setGreskaSlike("");
    try {
      const res = await uploadAvatar(fajl);
      updateUser(res.data);
      ponistiSliku();
      setPoruka({ tip: "uspeh", tekst: "Slika profila je promenjena." });
    } catch (err) {
      setGreskaSlike(greskePolja(err).slika || porukaGreske(err));
    } finally {
      setSaljeSliku(false);
    }
  };

  if (!user) return null;

  const polje = (name, label, props = {}) => (
    <FormField
      label={label}
      name={name}
      value={name in PRAZNE_LOZINKE ? lozinke[name] : podaci[name]}
      onChange={promena}
      error={greske[name]}
      {...props}
    />
  );

  return (
    <section className="profil">
      <LakeScene><h1>Moj profil</h1></LakeScene>
      {poruka.tekst && (
        <div className={poruka.tip === "uspeh" ? "poruka-uspeha" : "poruka-greske"} role="status">
          {poruka.tekst}
        </div>
      )}

      <div className="profil-raspored">
        <aside className="card profil-kartica">
          <img
            src={pregled || imgUrl(user.slika_url)}
            alt="Slika profila"
            className={`profil-slika${pregled ? " pregled" : ""}`}
          />
          <p className="profil-ime">{user.ime} {user.prezime}</p>
          <p className="profil-uloga">
            Uloga: <span className={`oznaka-uloge uloga-${user.uloga.toLowerCase()}`}>{nazivUloge(user.uloga)}</span>
          </p>
          {user.created_at && <p className="profil-sporedno">Član od {formatDatum(user.created_at)}</p>}

          <div className="profil-slika-izbor">
            <label className="btn btn-sporedno" htmlFor="slika">Izaberi sliku</label>
            <input
              ref={izborRef}
              id="slika"
              type="file"
              accept="image/png, image/jpeg"
              onChange={izaberiSliku}
              hidden
            />
            {fajl && (
              <div className="profil-slika-dugmad">
                <button type="button" className="btn" onClick={posaljiSliku} disabled={saljeSliku}>
                  {saljeSliku ? "Slanje..." : "Sačuvaj sliku"}
                </button>
                <button type="button" className="btn btn-sporedno" onClick={ponistiSliku} disabled={saljeSliku}>
                  Otkaži
                </button>
              </div>
            )}
            {greskaSlike && <span className="greska-polja">{greskaSlike}</span>}
            <p className="profil-sporedno">JPG ili PNG, najviše 2 MB.</p>
          </div>
          <ZahtevZaAutora user={user} refreshUser={refreshUser} updateUser={updateUser} />
        </aside>

        <form className="card profil-forma" onSubmit={sacuvaj} noValidate>
          <h2>Lični podaci</h2>
          <div className="red-dva">
            {polje("ime", "Ime", { autoComplete: "given-name", maxLength: 50 })}
            {polje("prezime", "Prezime", { autoComplete: "family-name", maxLength: 50 })}
          </div>
          {polje("email", "Email", { type: "email", autoComplete: "email", maxLength: 120 })}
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
          <CountryField value={podaci.drzava} sacuvana={user.drzava} onChange={promena} error={greske.drzava} />
          <div className="red-ulica">
            {polje("ulica", "Ulica", { autoComplete: "address-line1", maxLength: 100 })}
            {polje("broj", "Broj", { maxLength: 10 })}
          </div>

          <h2>Promena lozinke</h2>
          <p className="profil-sporedno napomena">Popunite samo ako želite novu lozinku.</p>
          {polje("stara_lozinka", "Trenutna lozinka", { type: "password", autoComplete: "current-password", maxLength: 128 })}
          <div className="red-dva">
            {polje("nova_lozinka", "Nova lozinka", { type: "password", autoComplete: "new-password", maxLength: 128 })}
            {polje("potvrda", "Potvrda nove lozinke", { type: "password", autoComplete: "new-password", maxLength: 128 })}
          </div>

          <button type="submit" className="btn" disabled={salje}>
            {salje ? "Čuvanje..." : "Sačuvaj promene"}
          </button>
        </form>
      </div>
      <FavoriteTrails key={user.id} />
    </section>
  );
}
