import { useEffect, useState } from "react";

// Alat za crteze planina koji se prave u kodu

// isti niz "slucajnih" brojeva pri svakom prikazu
export const niz = (seme) => () => {
  seme = (seme * 16807) % 2147483647;
  return seme / 2147483647;
};

// Greben: izlomljena linija kroz zadate tacke, sa sve sitnijim zupcima
export function greben(tacke, seme, grubost) {
  const r = niz(seme);
  let t = tacke;
  for (let korak = 0, g = grubost; korak < 5; korak++, g *= 0.5)
    t = t.flatMap((a, i) => {
      const b = t[i + 1];
      return b ? [a, [(a[0] + b[0]) / 2 + (r() - 0.5) * (b[0] - a[0]) * 0.3, (a[1] + b[1]) / 2 + (r() - 0.5) * g]] : [a];
    });
  return t;
}
export const linija = (t) => t.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");

// Jele po grebenu, svaka malo drugacija
export function suma(ivica, seme, razmak, visina) {
  const r = niz(seme);
  let d = "";
  let sledeca = -Infinity;
  for (const [x, y] of ivica) {
    if (x < sledeca) continue;
    sledeca = x + razmak * (0.4 + r());
    const h = visina * (0.55 + r() * 0.75);
    const s = h * 0.2;
    const dno = y + 12;
    d += `M${x.toFixed(1)} ${(dno - h).toFixed(1)}`;
    for (const [dx, dy] of [[0.45, 0.32], [0.2, 0.32], [0.75, 0.62], [0.35, 0.62], [1, 1], [-1, 1], [-0.35, 0.62], [-0.75, 0.62], [-0.2, 0.32], [-0.45, 0.32]])
      d += `L${(x + dx * s).toFixed(1)} ${(dno - h + dy * h).toFixed(1)}`;
    d += "Z";
  }
  return d;
}

// ivice celije kroz koje prolazi izohipsa: 0 gore, 1 desno, 2 dole, 3 levo
const PRELAZI = [[], [[3, 2]], [[2, 1]], [[3, 1]], [[1, 0]], [[1, 0], [3, 2]], [[2, 0]], [[3, 0]], [[0, 3]], [[0, 2]], [[0, 3], [2, 1]], [[0, 1]], [[1, 3]], [[1, 2]], [[2, 3]], []];

// Izohipsa na mrezi visina W x H: zatvorene linije oko svega sto je iznad nivoa
export function izohipsa(visina, nivo, W, H, KORAK) {
  const v = (x, y) => visina[y * W + x];
  const u = (a, b) => (nivo - a) / (b - a);
  const veze = new Map();
  for (let y = 0; y < H - 1; y++)
    for (let x = 0; x < W - 1; x++) {
      const [a, b, c, d] = [v(x, y), v(x + 1, y), v(x + 1, y + 1), v(x, y + 1)];
      const tacka = [
        () => [`h${x},${y}`, x + u(a, b), y],
        () => [`v${x + 1},${y}`, x + 1, y + u(b, c)],
        () => [`h${x},${y + 1}`, x + u(d, c), y + 1],
        () => [`v${x},${y}`, x, y + u(a, d)],
      ];
      for (const [od, ka] of PRELAZI[(a > nivo) * 8 + (b > nivo) * 4 + (c > nivo) * 2 + (d > nivo)]) {
        const p = tacka[od]();
        veze.set(p[0], [p, tacka[ka]()[0]]);
      }
    }
  let put = "";
  while (veze.size) {
    let kljuc = veze.keys().next().value;
    const tacke = [];
    while (veze.has(kljuc)) {
      const [p, sledeca] = veze.get(kljuc);
      veze.delete(kljuc);
      tacke.push(`${(p[1] * KORAK).toFixed(1)} ${(p[2] * KORAK).toFixed(1)}`);
      kljuc = sledeca;
    }
    put += `M${tacke.join("L")}Z`;
  }
  return put;
}

// Sirina crteza visine V na delu ekrana zadate visine, da na svakom ekranu stane ceo
export function useSirinaCrteza(V, udeoVisine = 1) {
  const izracunaj = () => Math.min(4.5 * V, Math.max(0.44 * V, Math.round((V * window.innerWidth) / (window.innerHeight * udeoVisine) / 40) * 40));
  const [S, setS] = useState(izracunaj);
  useEffect(() => {
    // samo promena sirine: na telefonu se visina menja i kad se sakrije traka pregledaca
    let sirina = window.innerWidth;
    const promena = () => {
      if (window.innerWidth === sirina) return;
      sirina = window.innerWidth;
      setS(izracunaj());
    };
    window.addEventListener("resize", promena);
    return () => window.removeEventListener("resize", promena);
  });
  return S;
}
