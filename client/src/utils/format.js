import { API_URL } from "../api/client";

export const imgUrl = (rel) => (rel ? `${API_URL}${rel}` : "/avatar-placeholder.svg");
export const formatDatum = (iso) => (iso ? new Date(iso).toLocaleDateString("sr-RS") : "");
export const porukaGreske = (err) =>
  err.response?.data?.error || "Server nije dostupan. Pokušajte ponovo.";
export const greskePolja = (err) => {
  const d = err.response?.data?.details || {};
  return Object.fromEntries(Object.entries(d).map(([k, v]) => [k, Array.isArray(v) ? v[0] : String(v)]));
};
// Gde korisnik ide posle prijave
export const pocetnaStrana = (user) => (user?.uloga === "ADMIN" ? "/admin/requests" : "/trails");
export const NAZIVI_ULOGA = { PLANINAR: "Planinar", AUTOR: "Autor", ADMIN: "Administrator" };
export const nazivUloge = (uloga) => NAZIVI_ULOGA[uloga] || uloga;
