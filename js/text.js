// Porovnávání textových odpovědí. Čisté funkce bez závislosti na prohlížeči (testuje test/logika.test.mjs).

const ZNAKY = { ß: 'ss', ł: 'l', ø: 'o', đ: 'd', æ: 'ae', œ: 'oe', ı: 'i' };
const CISLOVKY = {
  nula: 0, jeden: 1, jedna: 1, jedno: 1, dva: 2, dve: 2, tri: 3, ctyri: 4, pet: 5, sest: 6, sedm: 7,
  osm: 8, devet: 9, deset: 10, jedenact: 11, dvanact: 12, trinact: 13, ctrnact: 14, patnact: 15,
  sestnact: 16, sedmnact: 17, osmnact: 18, devatenact: 19, dvacet: 20, tricet: 30, sto: 100, tisic: 1000,
};

/** malá písmena, bez háčků, bez interpunkce, číslovky na číslice */
export function norm(s) {
  let t = String(s ?? '').toLowerCase().replace(/[ßłøđæœı]/g, c => ZNAKY[c])
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  t = t.replace(/(\d) (?=\d{3}(\D|$))/g, '$1');      // 1 000 -> 1000
  t = t.replace(/^(the|a|an) (?=.)/, '');
  return t in CISLOVKY ? String(CISLOVKY[t]) : t;
}

const klic = s => norm(s).replace(/ /g, '');
const cislice = k => (k.match(/\d+/g) || []).join(',');

/** Damerau–Levenshtein (prohozená sousední písmena = 1 chyba) */
export function vzdalenost(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    const c = a[i - 1] === b[j - 1] ? 0 : 1;
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}

/** Počet překlepů, nebo Infinity, když to za totéž považovat nejde. */
export function preklepy(a, b) {
  const x = klic(a), y = klic(b);
  if (!x || !y) return Infinity;
  if (x === y) return 0;
  if (cislice(x) !== cislice(y)) return Infinity;    // 1988 není překlep 1989
  const L = Math.min(x.length, y.length);
  if (L <= 5 && x[0] !== y[0]) return Infinity;      // ruka / muka
  const max = L <= 3 ? 0 : L <= 7 ? 1 : 2;
  const d = vzdalenost(x, y);
  return d <= max ? d : Infinity;
}

/** Najde v seznamu uznávaných odpovědí ([[hlavní, alternativa…], …]) tu, které v odpovídá. Vrací index nebo -1. */
export function najdi(v, seznam) {
  const presne = seznam.findIndex(alts => alts.some(a => a.toLowerCase() === String(v).trim().toLowerCase()));
  if (presne >= 0) return presne;                    // „být“ a „byt“ se liší jen háčkem
  let nej = Infinity, idx = -1, shoda = false;
  seznam.forEach((alts, i) => {
    const d = Math.min(...alts.map(a => preklepy(v, a)));
    if (d < nej) { nej = d; idx = i; shoda = false; } else if (d === nej && d !== Infinity) shoda = true;
  });
  return shoda && nej > 0 ? -1 : idx;                // překlep na půl cesty mezi dvěma odpověďmi neuhádneme
}

/** Seskupí [{pid, v}] podle podobnosti. Vrací [{label, members}] od největší skupiny. */
export function seskup(odpovedi) {
  const presne = new Map();
  for (const o of odpovedi) {
    const k = klic(o.v) || o.v;
    if (!presne.has(k)) presne.set(k, { label: o.v, members: [] });
    presne.get(k).members.push(o);
  }
  const skupiny = [];
  for (const g of [...presne.values()].sort((a, b) => b.members.length - a.members.length)) {
    const cil = skupiny.map(s => [preklepy(s.label, g.label), s]).filter(([d]) => d < Infinity).sort((a, b) => a[0] - b[0])[0];
    if (cil) cil[1].members.push(...g.members); else skupiny.push(g);
  }
  return skupiny.sort((a, b) => b.members.length - a.members.length);
}

/** Text z mobilu na číslo: „1 500 000“, „3,5“, „1.500“ */
export function cislo(s) {
  let t = String(s ?? '').replace(/[\s\u00a0]/g, '');
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  t = t.replace(',', '.');
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}

export const fmt = n => Number(n).toLocaleString('cs-CZ', { maximumFractionDigits: 10 });

/** „1 500 000“ -> „1,5 milionu“, aby se lidi nesekli o nulu. Nezaokrouhluje. */
export function slovy(n, mist = 12) {
  for (const [r, nazev] of [[1e12, 'bilionu'], [1e9, 'miliardy'], [1e6, 'milionu'], [1e3, 'tisíce']])
    if (n >= r) return `${(n / r).toLocaleString('cs-CZ', { maximumFractionDigits: mist })} ${sklonuj(n / r, r, mist)}`;
  return '';
}
function sklonuj(k, r, mist) {
  const T = { 1e3: ['tisíc', 'tisíce', 'tisíc', 'tisíce'], 1e6: ['milion', 'miliony', 'milionů', 'milionu'],
    1e9: ['miliarda', 'miliardy', 'miliard', 'miliardy'], 1e12: ['bilion', 'biliony', 'bilionů', 'bilionu'] }[r];
  k = Number(k.toFixed(mist));
  return !Number.isInteger(k) ? T[3] : k === 1 ? T[0] : k < 5 ? T[1] : T[2];
}
