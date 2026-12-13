// Ista pravila kao marshmallow seme na serveru
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const obavezno = (v) => (String(v ?? "").trim() ? "" : "Polje je obavezno.");
export const email = (v) => (EMAIL_RE.test(v) ? "" : "Unesite ispravan email.");
export const lozinka = (v) =>
  v.length < 8 ? "Lozinka mora imati bar 8 znakova."
  : v.length > 128 ? "Lozinka može imati najviše 128 znakova."
  : !/[A-Za-z]/.test(v) || !/\d/.test(v) ? "Lozinka mora imati bar jedno slovo i jednu cifru."
  : "";
export const datumUProslosti = (v) => (v && new Date(v) < new Date() ? "" : "Datum rođenja mora biti u prošlosti.");
