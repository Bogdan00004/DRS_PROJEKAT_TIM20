import { imgUrl } from "./format";

// Fotografije iz public/media. Autore i licence prikazuje strana /izvori (CC BY i CC BY-SA to traze); isto je i u public/media/IZVORI.md.
export const FOTOGRAFIJE = {
  "staza-1": { naslov: "Babin zub, Stara planina", autor: "Aca94bg", licenca: "CC BY-SA 4.0", izvor: "https://commons.wikimedia.org/wiki/File:Babin_zub,_Stara_planina.jpg" },
  "staza-2": { naslov: "Midžur", autor: "Maoman", licenca: "CC BY-SA 3.0", izvor: "https://commons.wikimedia.org/wiki/File:Mid%C5%BEur.jpg" },
  "staza-3": { naslov: "Amazing Kopaonik sunset", autor: "Andrejnihil", licenca: "CC BY-SA 4.0", izvor: "https://commons.wikimedia.org/wiki/File:Amazing_Kopaonik_sunset.jpg" },
  "staza-4": { naslov: "A beautiful forest Kopaonik", autor: "Sapphicginger01", licenca: "CC BY-SA 4.0", izvor: "https://commons.wikimedia.org/wiki/File:A_beautiful_forest_Kopaonik.jpg" },
  "staza-5": { naslov: "Bele stene kopaonik", autor: "Andjela1993", licenca: "CC BY-SA 4.0", izvor: "https://commons.wikimedia.org/wiki/File:Bele_stene_kopaonik.jpg" },
  "staza-6": { naslov: "Tara Vidikovac Banjska Stena 01", autor: "Cedomir Zarkovic", licenca: "CC BY-SA 4.0", izvor: "https://commons.wikimedia.org/wiki/File:Tara_Vidikovac_Banjska_Stena_01.jpg" },
  "staza-7": { naslov: "Kanjon Rače sa vidikovca Crnjeskovo, Nacionalni park Tara", autor: "Vladimir Mijailović", licenca: "CC BY-SA 4.0", izvor: "https://commons.wikimedia.org/wiki/File:Kanjon_Ra%C4%8De_sa_vidikovca_Crnjeskovo,_Nacionalni_park_Tara.jpg" },
  "staza-8": { naslov: "Planina Tara (1)", autor: "Vera Bukvic", licenca: "CC BY-SA 4.0", izvor: "https://commons.wikimedia.org/wiki/File:Planina_Tara_(1).jpg" },
  "staza-9": { naslov: "Drvo bora na Torniku", autor: "Lukastefanovic", licenca: "CC BY-SA 4.0", izvor: "https://commons.wikimedia.org/wiki/File:Drvo_bora_na_Torniku.jpg" },
  "staza-10": { naslov: "Borovi na Čigoti", autor: "Lukastefanovic", licenca: "CC BY-SA 4.0", izvor: "https://commons.wikimedia.org/wiki/File:Borovi_na_%C4%8Cigoti.jpg" },
  "masiv-stara-planina": { naslov: "Babin zub sa Konjarnika", autor: "DjordjeMarkovic", licenca: "CC BY-SA 4.0", izvor: "https://commons.wikimedia.org/wiki/File:Babin_zub_sa_Konjarnika.jpg" },
  "masiv-kopaonik": { naslov: "Bajkovita brda Kopaonika", autor: "DjordjeMarkovic", licenca: "CC BY-SA 4.0", izvor: "https://commons.wikimedia.org/wiki/File:Bajkovita_brda_Kopaonika.jpg" },
  "masiv-tara": { naslov: "Jezero Zaovine, Nacionalni park Tara", autor: "TarjaMitrovic", licenca: "CC BY-SA 4.0", izvor: "https://commons.wikimedia.org/wiki/File:Jezero_Zaovine,_Nacionalni_park_Tara.jpg" },
  "masiv-zlatibor": { naslov: "Gajevi, Zlatibor, Serbia - panoramio", autor: "Andris Malygin", licenca: "CC BY 3.0", izvor: "https://commons.wikimedia.org/wiki/File:Gajevi,_Zlatibor,_Serbia_-_panoramio.jpg" },
  "prijava": { naslov: "Babin zub u daljini", autor: "DjordjeMarkovic", licenca: "CC BY-SA 4.0", izvor: "https://commons.wikimedia.org/wiki/File:Babin_zub_u_daljini.jpg" },
  "registracija": { naslov: "Na putu za planinarski dom", autor: "DjordjeMarkovic", licenca: "CC BY-SA 4.0", izvor: "https://commons.wikimedia.org/wiki/File:Na_putu_za_planinarski_dom.jpg" },
  "izgubljeni": { naslov: "Brzecka reka", autor: "Wlodzimierz", licenca: "Public domain", izvor: "https://commons.wikimedia.org/wiki/File:Brzecka_reka.JPG" },
};
export const SNIMCI = [
  { naslov: "Fog on the heights of the snowy mountains", izvor: "https://mixkit.co/free-stock-video/fog-on-the-heights-of-the-snowy-mountains-4396/" },
  { naslov: "Mountainous area in the Alps", izvor: "https://mixkit.co/free-stock-video/mountainous-area-in-the-alps-4132/" },
];

export const foto = (kljuc) => ({
  src: `/media/foto/${kljuc}-1000.webp`,
  srcSet: `/media/foto/${kljuc}-1000.webp 1000w, /media/foto/${kljuc}-1600.webp 1600w, /media/foto/${kljuc}-2400.webp 2400w`,
});

// Testne staze iz seed_trails.py imaju nacrtanu sliku; umesto nje se prikazuje prava fotografija.
// Slika koju je otpremio autor uvek se prikazuje onakva kakva jeste.
export const slikaStaze = (rel) => {
  const broj = rel?.match(/\/seed-staza-(\d+)\.png$/)?.[1];
  if (broj && FOTOGRAFIJE[`staza-${broj}`]) return foto(`staza-${broj}`);
  return { src: rel ? imgUrl(rel) : "", srcSet: undefined };
};
