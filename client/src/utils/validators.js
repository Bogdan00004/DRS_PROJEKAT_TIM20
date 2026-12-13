// Ista pravila kao marshmallow seme na serveru (engine/app/schemas/user.py)
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Danasnji datum u lokalnoj zoni, u obliku YYYY-MM-DD (za poredjenje i max na <input type="date">)
export const danasISO = () => {
  const d = new Date();
  const dd = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dd(d.getMonth() + 1)}-${dd(d.getDate())}`;
};

export const obavezno = (v) => (String(v ?? "").trim() ? "" : "Polje je obavezno.");
export const tekst = (maks) => (v) =>
  obavezno(v) || (String(v).trim().length > maks ? `Najviše ${maks} znakova.` : "");
export const email = (v) => {
  const e = String(v ?? "").trim();
  if (!e) return "Polje je obavezno.";
  if (!EMAIL_RE.test(e)) return "Unesite ispravan email.";
  return e.length > 120 ? "Najviše 120 znakova." : "";
};
export const lozinka = (v) =>
  !v ? "Polje je obavezno."
  : v.length < 8 ? "Lozinka mora imati bar 8 znakova."
  : v.length > 128 ? "Lozinka može imati najviše 128 znakova."
  : !/[A-Za-z]/.test(v) || !/\d/.test(v) ? "Lozinka mora imati bar jedno slovo i jednu cifru."
  : "";
// ISO datumi (YYYY-MM-DD) se porede kao stringovi
export const datumUProslosti = (v) =>
  !v ? "Polje je obavezno."
  : !/^\d{4}-\d{2}-\d{2}$/.test(v) ? "Unesite ispravan datum."
  : v >= danasISO() ? "Datum rođenja mora biti u prošlosti."
  : v < "1900-01-01" ? "Datum rođenja ne može biti pre 1900. godine."
  : "";
export const pol = (v) => (v === "MUSKI" || v === "ZENSKI" ? "" : "Izaberite pol.");

// Polja profila: ista za registraciju i izmenu profila (ProfilSchema na serveru)
export const PRAVILA_PROFILA = {
  ime: tekst(50),
  prezime: tekst(50),
  email,
  datum_rodjenja: datumUProslosti,
  pol,
  drzava: tekst(60),
  ulica: tekst(100),
  broj: tekst(10),
};

// Slike: isto kao save_image na serveru (engine/app/utils/upload.py)
export const MAKS_SLIKA = 2 * 1024 * 1024;
export const slika = (fajl) =>
  !fajl ? "Izaberite sliku."
  : !["image/jpeg", "image/png"].includes(fajl.type) || !/\.(jpe?g|png)$/i.test(fajl.name)
    ? "Dozvoljene su samo jpg i png slike."
  : fajl.size > MAKS_SLIKA ? "Slika je veća od 2 MB."
  : "";

// Pokrece pravila nad podacima forme; vraca samo polja sa greskom
export const proveri = (pravila, podaci) =>
  Object.fromEntries(
    Object.entries(pravila)
      .map(([polje, f]) => [polje, f(podaci[polje], podaci)])
      .filter(([, poruka]) => poruka)
  );
