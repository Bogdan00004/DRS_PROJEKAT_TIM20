import assert from "node:assert/strict";
import test from "node:test";
import {
  formatTrajanje,
  izStaze,
  OZNAKE,
  praznaStaza,
  proveriStazu,
  TEZINE,
  TIPOVI,
  zaServer,
} from "../src/utils/trails.js";

const opcije = { tipovi: Object.keys(TIPOVI), tezine: Object.keys(TEZINE) };
const podaci = () => ({
  ...praznaStaza(),
  naziv: "  Midžor  ",
  masiv: "Stara planina",
  tip: "USPON_NA_VRH",
  duzina_km: "16.5",
  uspon_m: "700",
  najvisa_tacka_m: "2169",
  vrh_lat: "43.3947",
  vrh_lon: "22.6772",
  sezona: "Leto",
  doba_dana: "Jutro",
  sati: "3",
  minuti: "15",
  tezina: "SREDNJA",
  velicina_grupe: "4",
  oprema: " Cipele, voda ",
  koraci: [{ kljuc: 5, opis: " Polazak " }],
});

test("priprema JSON-a: brojevi, minuti i samo opis deonice", () => {
  const unos = podaci();
  assert.deepEqual(proveriStazu(unos, opcije), {});
  const json = zaServer(unos);
  assert.equal(json.naziv, "Midžor");
  assert.equal(json.trajanje_min, 195);
  assert.equal(json.duzina_km, 16.5);
  assert.deepEqual(json.koraci, [{ opis: "Polazak" }]);
  assert.equal(json.author_id, undefined);
  assert.equal(json.sati, undefined);
  for (const kljuc of Object.keys(OZNAKE)) assert.equal(typeof json[kljuc], "boolean");
});

test("prazna obavezna polja i pogresne vrednosti", () => {
  const pogresno = {
    naziv: [" ", "a".repeat(201)],
    masiv: [""],
    tip: ["NEPOZNATO"],
    tezina: ["laka"],
    duzina_km: ["", "0", "-1", "Infinity", "NaN", true],
    uspon_m: ["0", "1.5", "2147483648"],
    vrh_lat: ["-90.1", "90.1"],
    vrh_lon: ["-180.1", "180.1"],
    minuti: ["60", "-1", "1.5"],
    sati: ["-1", "35791395"],
    velicina_grupe: ["0"],
    koraci: [[], [{ opis: " " }]],
  };
  for (const [polje, vrednosti] of Object.entries(pogresno)) {
    for (const vrednost of vrednosti) {
      const greske = proveriStazu({ ...podaci(), [polje]: vrednost }, opcije);
      assert.ok(Object.keys(greske).length, `${polje}: ${JSON.stringify(vrednost)}`);
    }
  }
});

test("koordinate na granicama i trajanje krace od sat vremena", () => {
  for (const [vrh_lat, vrh_lon] of [
    ["0", "0"],
    ["-90", "-180"],
    ["90", "180"],
  ]) {
    assert.deepEqual(
      proveriStazu({ ...podaci(), vrh_lat, vrh_lon, sati: "0", minuti: "1" }, opcije),
      {},
    );
  }
  assert.ok(proveriStazu({ ...podaci(), sati: "0", minuti: "0" }, opcije).sati);
  assert.ok(proveriStazu({ ...podaci(), sati: "35791394", minuti: "59" }, opcije).sati);
});

test("redosled deonica se cuva bez lokalnih kljuceva", () => {
  const json = zaServer({
    ...podaci(),
    koraci: [
      { kljuc: 7, opis: "Vrh" },
      { kljuc: 3, opis: "Povratak" },
    ],
  });
  assert.deepEqual(json.koraci, [{ opis: "Vrh" }, { opis: "Povratak" }]);
});

test("podaci sa servera mogu ponovo da se sacuvaju", () => {
  const json = zaServer(podaci());
  const forma = izStaze({ ...json, koraci: [{ id: 42, redni_broj: 1, opis: "Polazak" }] });
  assert.deepEqual(proveriStazu(forma, opcije), {});
  assert.deepEqual(zaServer(forma), json);
  const druga = praznaStaza();
  druga.koraci[0].opis = "Promena";
  assert.equal(praznaStaza().koraci[0].opis, "");
});

test("prikaz sati i minuta", () => {
  assert.equal(formatTrajanje(15), "15 min");
  assert.equal(formatTrajanje(120), "2 h");
  assert.equal(formatTrajanje(135), "2 h 15 min");
});
