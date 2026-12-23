import { OSTALE_DRZAVE, REGION } from "../utils/countries";
import FormField from "./FormField";

// Izbor drzave iz liste. sacuvana je vrednost iz baze: ako nije u listi (ranije se kucala slobodno),
// ostaje kao posebna stavka, pa se ne gubi pri cuvanju profila.
export default function CountryField({ sacuvana = "", ...props }) {
  const vanListe = sacuvana && !REGION.includes(sacuvana) && !OSTALE_DRZAVE.includes(sacuvana);
  const stavke = (nazivi) => nazivi.map((n) => <option key={n} value={n}>{n}</option>);
  return (
    <FormField label="Država" name="drzava" as="select" autoComplete="country-name" {...props}>
      <option value="">Izaberite...</option>
      {vanListe && <option value={sacuvana}>{sacuvana}</option>}
      <optgroup label="Region">{stavke(REGION)}</optgroup>
      <optgroup label="Ostale države">{stavke(OSTALE_DRZAVE)}</optgroup>
    </FormField>
  );
}
