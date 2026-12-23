import { tekst } from "./validators.js";

export const TIPOVI = {
  KRUZNA: "Kružna",
  JEDNOSMERNA: "Jednosmerna",
  USPON_NA_VRH: "Uspon na vrh",
  GREBENSKA: "Grebenska",
  UZ_REKU: "Staza uz reku",
};
export const TEZINE = { LAKA: "Laka", SREDNJA: "Srednja", ZAHTEVNA: "Zahtevna" };
export const OZNAKE = {
  markirana: "Markirana staza",
  izvor_vode: "Izvor vode",
  planinarski_dom: "Planinarski dom",
  pogodno_za_decu: "Pogodno za decu",
  kucni_ljubimci: "Dozvoljeni kućni ljubimci",
};
const BROJEVI = ["duzina_km", "uspon_m", "najvisa_tacka_m", "vrh_lat", "vrh_lon", "velicina_grupe"];
const TEKST = { naziv: 200, masiv: 100, sezona: 100, doba_dana: 100, oprema: 10000 };
const MAKS_INT = 2147483647;

export const formatTrajanje = (minuti) => {
  const sati = Math.floor(minuti / 60);
  const ostatak = minuti % 60;
  return (
    [sati ? `${sati} h` : "", ostatak ? `${ostatak} min` : ""].filter(Boolean).join(" ") || "0 min"
  );
};
// Kratak zapis za krupan prikaz: 300 -> "5", 200 -> "3:20"
export const formatSati = (minuti) => {
  const ostatak = minuti % 60;
  return `${Math.floor(minuti / 60)}${ostatak ? `:${String(ostatak).padStart(2, "0")}` : ""}`;
};
// Broj sa decimalnim zarezom: 16.5 -> "16,5"
export const formatBroj = (n, decimale) =>
  Number(n).toLocaleString("sr-RS", {
    useGrouping: false,
    minimumFractionDigits: decimale,
    maximumFractionDigits: decimale ?? 2,
  });
export const formatOcena = (ocena) =>
  ocena == null
    ? "Bez ocena"
    : `${ocena.toLocaleString("sr-RS", { maximumFractionDigits: 1 })} / 5`;

export const praznaStaza = () => ({
  naziv: "",
  masiv: "",
  tip: "",
  duzina_km: "",
  uspon_m: "",
  najvisa_tacka_m: "",
  vrh_lat: "",
  vrh_lon: "",
  sezona: "",
  doba_dana: "",
  sati: "0",
  minuti: "0",
  tezina: "",
  velicina_grupe: "",
  oprema: "",
  ...Object.fromEntries(Object.keys(OZNAKE).map((k) => [k, false])),
  koraci: [{ kljuc: 0, opis: "" }],
});

export const izStaze = (staza) => ({
  ...praznaStaza(),
  ...Object.fromEntries(
    [...Object.keys(TEKST), ...BROJEVI, "tip", "tezina"].map((k) => [k, String(staza[k])]),
  ),
  ...Object.fromEntries(Object.keys(OZNAKE).map((k) => [k, Boolean(staza[k])])),
  sati: String(Math.floor(staza.trajanje_min / 60)),
  minuti: String(staza.trajanje_min % 60),
  koraci: staza.koraci.map((k, i) => ({ kljuc: i, opis: k.opis })),
});

const broj = (v, min, max = Infinity, ceo = false) => {
  if (String(v ?? "").trim() === "" || typeof v === "boolean") return "Unesite broj.";
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max || (ceo && !Number.isInteger(n))) {
    return ceo ? `Unesite ceo broj od ${min} do ${max}.` : "Unesite broj u dozvoljenom opsegu.";
  }
  return "";
};

export function proveriStazu(podaci, opcije) {
  const greske = {};
  const dodaj = (polje, poruka) => {
    if (poruka) greske[polje] = poruka;
  };
  for (const [polje, maks] of Object.entries(TEKST)) dodaj(polje, tekst(maks)(podaci[polje]));
  for (const polje of ["uspon_m", "najvisa_tacka_m", "velicina_grupe"])
    dodaj(polje, broj(podaci[polje], 1, MAKS_INT, true));
  dodaj("duzina_km", broj(podaci.duzina_km, Number.MIN_VALUE));
  dodaj("vrh_lat", broj(podaci.vrh_lat, -90, 90));
  dodaj("vrh_lon", broj(podaci.vrh_lon, -180, 180));
  dodaj("sati", broj(podaci.sati, 0, Math.floor(MAKS_INT / 60), true));
  dodaj("minuti", broj(podaci.minuti, 0, 59, true));
  const trajanje = Number(podaci.sati) * 60 + Number(podaci.minuti);
  if (!greske.sati && !greske.minuti && (trajanje <= 0 || trajanje > MAKS_INT)) {
    greske.sati = "Ukupno trajanje mora biti veće od nule i do 2147483647 minuta.";
  }
  if (!opcije.tipovi.includes(podaci.tip)) greske.tip = "Izaberite tip staze.";
  if (!opcije.tezine.includes(podaci.tezina)) greske.tezina = "Izaberite težinu staze.";
  if (!podaci.koraci.length || podaci.koraci.length > 100)
    greske.koraci = "Unesite od 1 do 100 deonica.";
  podaci.koraci.forEach((korak, i) => dodaj(`korak_${i}`, tekst(5000)(korak.opis)));
  return greske;
}

export function zaServer(podaci) {
  return {
    ...Object.fromEntries(Object.keys(TEKST).map((k) => [k, podaci[k].trim()])),
    ...Object.fromEntries(BROJEVI.map((k) => [k, Number(podaci[k])])),
    ...Object.fromEntries(Object.keys(OZNAKE).map((k) => [k, podaci[k]])),
    tip: podaci.tip,
    tezina: podaci.tezina,
    trajanje_min: Number(podaci.sati) * 60 + Number(podaci.minuti),
    koraci: podaci.koraci.map((k) => ({ opis: k.opis.trim() })),
  };
}
